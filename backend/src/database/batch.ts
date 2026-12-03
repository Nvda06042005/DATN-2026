/**
 * Gửi nhiều câu SQL trong MỘT lượt đi về (03/12/2026, người dùng: "đăng nhập lại lâu lắm").
 * Máy chủ web và cơ sở dữ liệu ở hai khu vực (khoảng 95 ms mỗi lượt), mà mỗi truy vấn theo trường cần mở giao dịch, đặt vai trò RLS, đặt trường rồi mới
 * chạy và đóng: 5 lượt nối đuôi nhau. Ở đây cả chuỗi đi cùng nhau theo đúng giao thức mở rộng của PostgreSQL, chỉ có một dấu Sync ở cuối:
 *   - một câu lỗi thì cơ sở dữ liệu BỎ QUA mọi câu phía sau, nên đặt vai trò RLS hỏng thì truy vấn không bao giờ chạy với quyền đầy đủ;
 *   - tham số vẫn gửi riêng (bind), không nối chuỗi.
 * Dùng kiểu truy vấn tự định nghĩa mà `pg` hỗ trợ (cùng cách với pg-cursor). Mỗi phần tử là một câu lệnh đơn, không nhận chuỗi nhiều lệnh.
 * Trong một giao dịch, các câu gọi cùng lúc (`Promise.all`) cũng tự đi chung một lượt – xem `transaction` ở database.service.ts.
 */
import { Query, type PoolClient, type QueryResult } from 'pg';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { prepareValue } = require('pg/lib/utils') as { prepareValue: (value: unknown) => unknown };

export type Statement = [sql: string, params?: unknown[]];

/** Hỏi nhiều con số độc lập cùng lúc rồi trả lại theo tên: `together({ lop: q1, hoc_sinh: q2 })` thay cho `{ lop: await q1, hoc_sinh: await q2 }` nối đuôi nhau */
export async function together<T extends Record<string, unknown>>(parts: T): Promise<{ [K in keyof T]: Awaited<T[K]> }> {
  return Object.fromEntries(await Promise.all(Object.entries(parts).map(async ([key, value]) => [key, await value]))) as { [K in keyof T]: Awaited<T[K]> };
}

/* eslint-disable @typescript-eslint/no-explicit-any -- phần nối với nội bộ của `pg` không có kiểu */
class Batch {
  callback: (err: Error | null) => void = () => undefined;
  readonly parts: any[];
  /** câu đang nhận kết quả; khi lỗi thì đây là câu lỗi, các câu trước nó đã có kết quả */
  at = 0;

  constructor(statements: Statement[]) {
    // chuyển tham số trước khi gửi: giá trị hỏng báo lỗi ngay, không để lại nửa chuỗi trên đường truyền
    this.parts = statements.map(([text, params = []]) => new (Query as any)({ text, values: params.map(prepareValue), queryMode: 'extended' }));
  }

  submit(connection: any): null {
    const quiet = Object.create(connection, { sync: { value: () => undefined } });
    connection.stream.cork?.();
    try {
      for (const part of this.parts) part.prepare(quiet);
      connection.sync();
    } finally { connection.stream.uncork?.(); }
    return null;
  }

  handleRowDescription(msg: unknown): void { this.parts[this.at].handleRowDescription(msg); }
  handleDataRow(msg: unknown): void { this.parts[this.at].handleDataRow(msg); }
  handleCommandComplete(msg: unknown, connection: unknown): void { this.parts[this.at].handleCommandComplete(msg, connection); this.at += 1; }
  handleEmptyQuery(): void { this.at += 1; }
  handlePortalSuspended(): void { /* luôn lấy đủ dòng */ }
  handleCopyInResponse(connection: any): void { connection.sendCopyFail('No source stream defined'); }
  handleCopyData(): void { /* không dùng COPY */ }
  handleError(err: Error): void { this.callback(err); }
  handleReadyForQuery(): void {
    const unreadable = this.parts.find((p) => p._canceledDueToError);
    this.callback(unreadable ? unreadable._canceledDueToError : null);
  }
}

/** Câu lỗi trong chuỗi: `done` là kết quả các câu đứng trước câu lỗi */
export interface BatchOutcome { done: QueryResult[]; error: Error | null }

/** Gửi cả chuỗi, không ném lỗi SQL: trả kết quả các câu đã chạy và lỗi (nếu có) để nơi gọi báo đúng cho từng câu */
export const tryBatch = (client: PoolClient, statements: Statement[]): Promise<BatchOutcome> => new Promise((resolve) => {
  const batch = new Batch(statements);
  batch.callback = (error) => resolve({ done: batch.parts.slice(0, error ? batch.at : undefined).map((p) => p._results), error });
  (client as any).query(batch);
});

export async function sendBatch(client: PoolClient, statements: Statement[]): Promise<QueryResult[]> {
  const { done, error } = await tryBatch(client, statements);
  if (error) throw error;
  return done;
}
