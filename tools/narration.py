#!/usr/bin/env python3
"""Ghép các đoạn lời đọc (từ tts.py) thành một file liền mạch + timeline.json để Remotion khớp hình với lời.

    python3 tools/narration.py episodes/01-le-duc-tho-nobel                # cả bài
    python3 tools/narration.py episodes/01-le-duc-tho-nobel --only 1-22    # một khúc (vd. bản mẫu)

Mỗi đoạn: cắt khoảng lặng đầu/cuối theo mốc thời gian ký tự (không đoán), cân bằng độ to (loudnorm, -16 LUFS),
rồi nối với quãng nghỉ: 0,6 giây giữa các đoạn cùng phần, 1,2 giây khi sang phần mới.
Kết quả ở remotion/public/episodes/<tập>/: narration[-<khúc>].mp3 và timeline[-<khúc>].json
(thời điểm bắt đầu/kết thúc từng đoạn và từng ký tự, tính theo file đã ghép). Thư mục này không đưa lên GitHub.
Cần ffmpeg. Không gọi API, không tốn credit.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tts import parse_range  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
PAUSE_SAME, PAUSE_SECTION = 0.25, 0.8
LEAD, TAIL = 0.05, 0.15
SR = 44100


def ff(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def probe_duration(path: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def build(episode: Path, only: set[int] | None, tag: str) -> Path:
    src = ROOT / "assets" / "audio" / episode.name
    manifest = json.loads((src / "manifest.json").read_text(encoding="utf-8"))
    segs = [s for s in manifest["segments"] if s["file"] and (not only or s["n"] in only)]
    if not segs:
        raise SystemExit("Không có đoạn nào đã đọc. Chạy tools/tts.py trước.")
    work = src / "processed"
    work.mkdir(exist_ok=True)
    out = ROOT / "remotion" / "public" / "episodes" / episode.name
    out.mkdir(parents=True, exist_ok=True)

    # Khoảng nghỉ riêng sau một số đoạn (vd. chỗ đặt thẻ chương), từ episodes/<tập>/pauses.json: {"after": {"39": 10.6}}
    extra = {}
    pf = episode / "pauses.json"
    if pf.exists():
        extra = {int(k): float(v) for k, v in json.loads(pf.read_text(encoding="utf-8")).get("after", {}).items()}
    pauses = {}
    for p in (PAUSE_SAME, PAUSE_SECTION, *extra.values()):
        pauses[p] = work / f"pause-{p}.wav"
        if not pauses[p].exists():
            ff("-f", "lavfi", "-t", str(p), "-i", f"anullsrc=r={SR}:cl=mono", str(pauses[p]))

    timeline, parts, t = [], [], 0.0
    for i, s in enumerate(segs):
        meta = json.loads((src / (s["file"][:-4] + ".json")).read_text(encoding="utf-8"))
        al = meta.get("alignment") or {}
        starts, ends, chars = al.get("character_start_times_seconds", []), al.get("character_end_times_seconds", []), al.get("characters", [])
        cut0 = max(0.0, (starts[0] if starts else 0) - LEAD)
        cut1 = (ends[-1] + TAIL) if ends else None
        proc = work / (s["file"][:-4] + ".wav")  # tên theo mã băm của đoạn: đoạn đổi thì file đổi
        if not proc.exists():
            trim = f"atrim=start={cut0:.3f}" + (f":end={cut1:.3f}" if cut1 else "") + ",asetpts=PTS-STARTPTS"
            ff("-i", str(src / s["file"]), "-af", f"{trim},loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", str(SR), "-ac", "1", str(proc))
        if i:
            gap = extra.get(segs[i - 1]["n"]) or (PAUSE_SECTION if s["section"] != segs[i - 1]["section"] else PAUSE_SAME)
            parts.append(pauses[gap])
            t += gap
        dur = probe_duration(proc)
        timeline.append({
            "n": s["n"], "section": s["section"], "start": round(t, 3), "end": round(t + dur, 3),
            "text": s["script_text"], "speech": s["speech_text"],
            "chars": chars,
            "char_start": [round(t + x - cut0, 3) for x in starts],
            "char_end": [round(t + x - cut0, 3) for x in ends],
        })
        parts.append(proc)
        t += dur

    listfile = work / f"concat{tag}.txt"
    listfile.write_text("\n".join(f"file '{p}'" for p in parts), encoding="utf-8")
    mp3 = out / f"narration{tag}.mp3"
    ff("-f", "concat", "-safe", "0", "-i", str(listfile), "-c:a", "libmp3lame", "-b:a", "192k", str(mp3))
    total = probe_duration(mp3)
    (out / f"timeline{tag}.json").write_text(json.dumps({
        "episode": episode.name, "audio": f"episodes/{episode.name}/narration{tag}.mp3",
        "duration": round(total, 3), "segments": timeline}, ensure_ascii=False), encoding="utf-8")
    print(f"{len(segs)} đoạn, {total / 60:.2f} phút → {mp3.relative_to(ROOT)}", file=sys.stderr)
    return mp3


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Ghép lời đọc + timeline cho Remotion.")
    ap.add_argument("episode")
    ap.add_argument("--only", help="Khúc đoạn, vd. 1-22")
    a = ap.parse_args(argv)
    episode = (ROOT / a.episode).resolve()
    manifest = json.loads((ROOT / "assets" / "audio" / episode.name / "manifest.json").read_text(encoding="utf-8"))
    only = parse_range(a.only, len(manifest["segments"])) if a.only else None
    tag = f"-{a.only}" if a.only else ""
    build(episode, only, tag)
    return 0


if __name__ == "__main__":
    sys.exit(main())
