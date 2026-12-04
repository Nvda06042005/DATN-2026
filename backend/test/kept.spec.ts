import { Kept } from '../src/platform/kept';

describe('Cấu hình giữ sẵn (đọc ở mọi lệnh)', () => {
  let now = 0, reads = 0, value = 'a';
  const make = () => new Kept(async () => { reads += 1; return value; });
  beforeEach(() => { now = 1_000_000; reads = 0; value = 'a'; jest.spyOn(Date, 'now').mockImplementation(() => now); });
  afterEach(() => jest.restoreAllMocks());

  test('còn mới thì không đọc lại; quá 5 giây trả ngay bản cũ và đọc lại ở nền; quá một phút thì chờ bản mới', async () => {
    const kept = make();
    expect([await kept.get(), await kept.get(), reads]).toEqual(['a', 'a', 1]);
    value = 'b'; now += 6_000;
    expect(await kept.get()).toBe('a');
    await new Promise((r) => setImmediate(r));
    expect([await kept.get(), reads]).toEqual(['b', 2]);
    value = 'c'; now += 61_000;
    expect([await kept.get(), reads]).toEqual(['c', 3]);
  });

  test('sửa cấu hình có hiệu lực ngay, kể cả khi đang có lượt đọc giá trị cũ; đọc lỗi không giữ lại', async () => {
    const kept = make();
    await kept.get();
    now += 6_000;
    const late = kept.get(); // lượt đọc nền bắt đầu với giá trị cũ
    value = 'b'; kept.clear();
    await late;
    expect(await kept.get()).toBe('b');
    let fail = true;
    const shaky = new Kept(async () => { if (fail) throw new Error('mất kết nối'); return 'ổn'; });
    await expect(shaky.get()).rejects.toThrow('mất kết nối');
    fail = false;
    expect(await shaky.get()).toBe('ổn');
  });
});
