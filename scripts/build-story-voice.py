#!/usr/bin/env python3
"""Tạo giọng đọc của Rồng Con cho video "Rồng Con kể chuyện" ở bước 1 · Nghe kể chuyện (01/12/2026).

Người dùng gửi video mẫu (nhân vật robot kể / hướng dẫn) và 8 tranh của câu chuyện chặng Bình Lệ Nguyên: "làm thành video tương tự nhưng là
con rồng, video chi tiết, có thể skip". Trang học sinh dựng video ngay trên trình duyệt từ câu chuyện của chặng (`content.story` trong cơ sở dữ liệu)
và tranh của website; tệp này chỉ tạo phần **giọng đọc** (MP3) + mốc thời gian từng câu để phụ đề chạy khớp lời.

Cách chạy (cần Python 3.10+ và gói edge-tts: `pip install edge-tts`; giọng đọc do dịch vụ đọc văn bản của Microsoft Edge tạo, chỉ gửi đi chữ của
câu chuyện – nội dung công khai, không có dữ liệu học sinh):
    python scripts/build-story-voice.py <stories.json | postgresql://…>   [--force] [--no-tts]
  (--force: đọc lại hết; --no-tts: chỉ ghi lại bảng tra từ các đoạn đã có, chặng thiếu giọng bị bỏ khỏi bảng tra)
  * stories.json: kết quả của truy vấn STORY_SQL bên dưới (psql … -At -c "<STORY_SQL>" > stories.json) trên cơ sở dữ liệu đã chạy đủ migration;
  * hoặc truyền thẳng địa chỉ PostgreSQL (cần psql trong PATH hoặc biến POSTGRES_BIN), ví dụ cơ sở dữ liệu thử nghiệm cục bộ.
Đầu ra:
  frontend/assets/story-voice/<mã chặng>/00.mp3   lời chào mở đầu (story.greeting)
  frontend/assets/story-voice/<mã chặng>/NN.mp3   trang NN: "tiêu đề. nội dung"
  frontend/assets/story-voice/ket-thuc.mp3         lời kết dùng chung
  frontend/assets/story-voice/index.json           bộ nhớ đệm: khóa nội dung, độ dài, mốc câu (chạy lại chỉ đọc lại trang đã đổi chữ)
  frontend/lib/story-voice-data.ts                 bảng tra cho trang học sinh (tự sinh – không sửa tay)
Khi một migration mới đổi chữ câu chuyện, chạy lại tệp này: khóa nội dung (FNV-1a trên từng ký tự của chữ hiển thị) không khớp thì trang học sinh
không phát giọng cũ mà chỉ chạy phụ đề theo thời gian ước tính; kiểm thử backend `saga.spec` báo chặng nào cần đọc lại.
"""
import asyncio, json, os, re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'frontend' / 'assets' / 'story-voice'
DATA_TS = ROOT / 'frontend' / 'lib' / 'story-voice-data.ts'
VOICE = {'voice': 'vi-VN-HoaiMyNeural', 'rate': '-4%', 'pitch': '+12Hz'}
KBPS = 48  # edge-tts trả MP3 24 kHz, 48 kbit/s, một kênh, tốc độ bit cố định → độ dài = số byte / 6 (ms)
OUTRO_TEXT = 'Chuyện đến đây là hết rồi. Giờ mình cùng nhận nhiệm vụ nhé!'
STORY_SQL = ("SELECT json_agg(json_build_object('code', code, 'title', title, 'campaign_no', campaign_no, 'position', position, "
             "'story', content->'story') ORDER BY campaign_no, position) FROM hk_saga_stages WHERE content ? 'story' AND status = 'published'")


def text_key(s: str) -> str:
    """FNV-1a 32 bit trên mã từng ký tự – giống `textKey` trong frontend/lib/story-voice.ts"""
    h = 0x811C9DC5
    for ch in s:
        h ^= ord(ch)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f'{h:08x}'


def page_display(title: str, text: str) -> str:
    """Chữ của một trang khi đọc: tiêu đề rồi nội dung – giống `pageDisplay` trong frontend/lib/story-voice.ts"""
    title = title.strip()
    return f"{title}{' ' if re.search(r'[.!?…]$', title) else '. '}{text.strip()}"


# Chuẩn hóa chữ trước khi đọc (chỉ cho máy đọc; phụ đề vẫn là chữ gốc): ngày tháng, khoảng số, đơn vị mét, dấu ba chấm lặp
NORM = re.compile(
    r'(?P<date>(?P<pre>ngày )?(?P<d>\d{1,2})/(?P<m>\d{1,2})/(?P<y>\d{3,4}))'
    r'|(?P<range>(?P<a>\d+(?:,\d+)?)\s*[–-]\s*(?P<b>\d+(?:,\d+)?)(?P<u> m(?=[\s,.;:)…]|$))?)'
    r'|(?P<meter>(?P<n>\d) m(?=[\s,.;:)…]|$))'
    r'|(?P<dots>…{2,})')


def normalize(src: str):
    """Trả (chữ cho máy đọc, các đoạn [đầu gốc, cuối gốc, đầu mới, cuối mới, có thay]) để đổi vị trí chữ đọc về vị trí chữ gốc"""
    out, segs, pos = [], [], 0
    for m in NORM.finditer(src):
        if m.start() > pos:
            n0 = sum(len(x) for x in out); out.append(src[pos:m.start()]); segs.append((pos, m.start(), n0, n0 + m.start() - pos, False))
        if m.group('date'):
            rep = f"{m.group('pre') or 'ngày '}{m.group('d')} tháng {m.group('m')} năm {m.group('y')}"
        elif m.group('range'):
            rep = f"{m.group('a')} đến {m.group('b')}{' mét' if m.group('u') else ''}"
        elif m.group('meter'):
            rep = f"{m.group('n')} mét"
        else:
            rep = '…'
        n0 = sum(len(x) for x in out); out.append(rep); segs.append((m.start(), m.end(), n0, n0 + len(rep), True))
        pos = m.end()
    if pos < len(src):
        n0 = sum(len(x) for x in out); out.append(src[pos:]); segs.append((pos, len(src), n0, n0 + len(src) - pos, False))
    return ''.join(out), segs


def to_orig(segs, npos: int, total: int) -> int:
    for o0, o1, n0, n1, rep in segs:
        if n0 <= npos <= n1:
            return (o1 if npos > n0 else o0) if rep else o0 + (npos - n0)
    return total


async def synth(text: str, sem: asyncio.Semaphore):
    import edge_tts
    async with sem:
        for attempt in range(10):
            try:
                com = edge_tts.Communicate(text, VOICE['voice'], rate=VOICE['rate'], pitch=VOICE['pitch'], boundary='SentenceBoundary')
                audio, marks = bytearray(), []
                async for ch in com.stream():
                    if ch['type'] == 'audio':
                        audio += ch['data']
                    elif ch['type'] == 'SentenceBoundary':
                        marks.append((ch['offset'] / 10000, ch['text']))
                if not audio:
                    raise RuntimeError('không nhận được âm thanh')
                await asyncio.sleep(1.0)  # giãn các lượt gọi: dịch vụ ngắt kết nối khi gọi dồn dập
                return bytes(audio), marks
            except Exception as e:  # mạng chập chờn / dịch vụ giới hạn tốc độ: chờ lâu dần rồi thử lại
                if attempt == 9:
                    raise
                wait = min(5 * 2 ** attempt, 120)
                print(f'  thử lại sau {wait} s ({type(e).__name__})', file=sys.stderr)
                await asyncio.sleep(wait)


async def make_clip(display: str, path: Path, sem: asyncio.Semaphore):
    """Đọc `display`, ghi MP3, trả {key, ms, at: mốc bắt đầu từng câu (ms), end: vị trí cuối từng câu trong chữ gốc}"""
    spoken, segs = normalize(display)
    audio, marks = await synth(spoken, sem)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(audio)
    ms = round(len(audio) * 8 / KBPS)
    at, end, cur = [], [], 0
    for off, said in marks:
        said = said.strip()
        i = spoken.find(said[:12], cur) if said else -1
        if i < 0:
            continue
        cur = i + len(said)
        at.append(max(0, round(off)))
        end.append(to_orig(segs, cur, len(display)))
    if not at:  # không có mốc câu: cả trang là một câu
        at, end = [0], [len(display)]
    end[-1] = len(display)
    return {'key': text_key(display), 'ms': ms, 'at': at, 'end': end}


def load_stories(arg: str):
    if arg.endswith('.json'):
        return json.loads(Path(arg).read_text(encoding='utf-8'))
    exe = 'psql'
    if os.environ.get('POSTGRES_BIN'):
        exe = str(Path(os.environ['POSTGRES_BIN']) / 'psql')
    r = subprocess.run([exe, arg, '-At'], input=(STORY_SQL + ';').encode('utf-8'), capture_output=True,
                       env={**os.environ, 'PGCLIENTENCODING': 'UTF8'})
    if r.returncode:
        sys.exit(r.stderr.decode('utf-8', 'replace'))
    return json.loads(r.stdout.decode('utf-8'))


async def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    force = '--force' in sys.argv
    offline = '--no-tts' in sys.argv  # chỉ ghi lại bảng tra từ các đoạn đã có (không gọi dịch vụ đọc, không xóa tệp, không ghi index.json)
    if not args:
        sys.exit(__doc__)
    stories = load_stories(args[0])
    index_path = OUT / 'index.json'
    old = json.loads(index_path.read_text(encoding='utf-8')) if index_path.exists() and not force else {}
    same_voice = old.get('voice') == VOICE
    old_clips = old.get('clips', {}) if same_voice else {}
    sem = asyncio.Semaphore(2)
    jobs, clips, missing = [], {}, set()

    def save_index() -> None:
        """Ghi sau mỗi đoạn: lần chạy sau (khi bị ngắt giữa chừng) chỉ đọc tiếp phần còn thiếu"""
        OUT.mkdir(parents=True, exist_ok=True)
        index = {'voice': VOICE, 'outro_text': OUTRO_TEXT, 'clips': {k: clips[k] for k in sorted(clips)}}
        index_path.write_text(json.dumps(index, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    def want(name: str, display: str):
        path = OUT / f'{name}.mp3'
        prev = old_clips.get(name)
        if prev and prev.get('key') == text_key(display) and path.exists():
            clips[name] = prev
            return
        if offline:
            missing.add(name.split('/')[0])
            return
        async def run():
            clips[name] = await make_clip(display, path, sem)
            save_index()
            print(f'  đã đọc {name} ({clips[name]["ms"] / 1000:.1f} s, {len(clips[name]["at"])} câu)', flush=True)
        jobs.append(run())

    want('ket-thuc', OUTRO_TEXT)
    for s in stories:
        st = s['story']
        want(f"{s['code']}/00", st['greeting'].strip())
        for i, p in enumerate(st['pages'], start=1):
            want(f"{s['code']}/{i:02d}", page_display(p['title'], p['text']))
    print(f'{len(stories)} chặng, {len(clips)} đoạn giữ nguyên, {len(jobs)} đoạn cần đọc', flush=True)
    await asyncio.gather(*jobs)

    if offline:
        if 'ket-thuc' in missing:
            sys.exit('chưa có lời kết (ket-thuc.mp3): chạy không kèm --no-tts')
        if missing:
            print(f'chưa đủ giọng, bỏ khỏi bảng tra (trang chạy phụ đề theo thời gian ước tính): {", ".join(sorted(missing))}')
        stories = [s for s in stories if s['code'] not in missing]
    else:
        # xóa tệp không còn dùng (trang đã bỏ, chặng đã đổi mã)
        keep = {OUT / f'{n}.mp3' for n in clips}
        for f in OUT.rglob('*.mp3'):
            if f not in keep:
                f.unlink()
        for d in sorted((p for p in OUT.iterdir() if p.is_dir()), reverse=True):
            if not any(d.iterdir()):
                shutil.rmtree(d)
        save_index()

    def clip_ts(name: str) -> str:
        c = clips[name]
        return (f"{{ src: require('@/assets/story-voice/{name}.mp3'), key: '{c['key']}', ms: {c['ms']}, "
                f"at: [{', '.join(map(str, c['at']))}], end: [{', '.join(map(str, c['end']))}] }}")

    lines = ['/**', ' * TỰ SINH bởi scripts/build-story-voice.py – không sửa tay. Giọng đọc của Rồng Con cho video "Rồng Con kể chuyện" (bước 1 · Nghe kể chuyện):',
             f" * {VOICE['voice']} (tốc độ {VOICE['rate']}, cao độ {VOICE['pitch']}). `key` = khóa chữ hiển thị, `at` = mốc bắt đầu từng câu (ms),",
             ' * `end` = vị trí cuối từng câu trong chữ hiển thị (để cắt phụ đề đúng chữ gốc).', ' */',
             "import type { VoiceClip } from '@/lib/story-voice';", '',
             f"export const OUTRO_TEXT = {json.dumps(OUTRO_TEXT, ensure_ascii=False)};",
             f"export const OUTRO_VOICE: VoiceClip = {clip_ts('ket-thuc')};", '',
             'export const STORY_VOICE: Record<string, { greeting: VoiceClip; pages: VoiceClip[] }> = {']
    for s in stories:
        code = s['code']
        lines.append(f"  '{code}': {{")
        lines.append(f"    greeting: {clip_ts(f'{code}/00')},")
        lines.append('    pages: [')
        for i in range(1, len(s['story']['pages']) + 1):
            lines.append(f"      {clip_ts(f'{code}/{i:02d}')},")
        lines.append('    ],')
        lines.append('  },')
    lines.append('};')
    DATA_TS.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    total = sum(f.stat().st_size for f in OUT.rglob('*.mp3'))
    secs = sum(c['ms'] for c in clips.values()) / 1000
    print(f'xong: {len(clips)} đoạn, {secs / 60:.1f} phút, {total / 1e6:.1f} MB → {OUT.relative_to(ROOT)}, {DATA_TS.relative_to(ROOT)}')


if __name__ == '__main__':
    asyncio.run(main())
