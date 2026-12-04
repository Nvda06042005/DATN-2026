/**
 * Cấu hình chung mà mọi lệnh đều đọc (giới hạn tần suất, cờ tính năng, phân quyền). Quá 5 giây thì trả ngay bản đang giữ và đọc lại ở nền;
 * chỉ chờ cơ sở dữ liệu khi chưa có bản nào hoặc bản đang giữ đã quá một phút. Nơi sửa cấu hình gọi `clear()` để có hiệu lực ngay.
 */
export class Kept<T> {
  private kept: { at: number; value: T } | null = null;
  private loading: Promise<T> | null = null;

  constructor(private readonly load: () => Promise<T>) {}

  async get(): Promise<T> {
    const age = this.kept ? Date.now() - this.kept.at : Infinity;
    if (age < 5_000) return this.kept!.value;
    const next = this.loading ?? this.refresh();
    if (age >= 60_000) return next;
    next.catch(() => undefined);
    return this.kept!.value;
  }

  clear(): void {
    this.kept = null;
    this.loading = null; // lượt đọc đang chạy có thể mang giá trị cũ: không giữ lại kết quả của nó
  }

  private refresh(): Promise<T> {
    const run: Promise<T> = this.load().then((value) => {
      if (this.loading === run) { this.kept = { at: Date.now(), value }; this.loading = null; }
      return value;
    }, (error) => {
      if (this.loading === run) this.loading = null;
      throw error;
    });
    this.loading = run;
    return run;
  }
}
