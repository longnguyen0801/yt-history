#!/usr/bin/env python3
"""Theo dõi một tập qua 10 bước của docs/pipeline-plan.md, dừng ở 3 cổng duyệt, và chạy phần máy móc.

    python3 tools/episode.py status 02-nguyen-thi-binh          # bước nào xong, bước tiếp theo, cổng nào đang chờ
    python3 tools/episode.py approve 02-nguyen-thi-binh script  # GHI cổng duyệt (chỉ khi chủ kênh đã nói đồng ý)
    python3 tools/episode.py build 02-nguyen-thi-binh           # phần máy móc: xem trước giọng đọc, ghép lời, phụ đề, credit
    python3 tools/episode.py build 02-nguyen-thi-binh --yes-tts --render   # thu giọng thật (tốn credit), render bản nháp, đo nhịp hình

Không phải công cụ "bấm một nút ra video" (CLAUDE.md, section "Channel safety"): nghiên cứu, kịch bản, soát và chọn hình do agent
và chủ kênh làm ở từng bước; công cụ này chỉ cho biết đang ở đâu, chặn khi cổng chưa duyệt, và chạy lại các bước máy móc
(mỗi bước bỏ qua nếu kết quả đã mới hơn đầu vào). Không tự thu giọng nếu thiếu --yes-tts.

Trạng thái ghi ở episodes/<tập>/state.json (nhỏ, được commit): các cổng đã duyệt (ngày, ghi chú) và lần chạy gần nhất.
Chỉ dùng thư viện chuẩn của Python.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

ROOT = Path(__file__).resolve().parent.parent
GATES = {
    "angle": "Cổng 1: chủ kênh chọn góc khai thác (brief.md)",
    "script": "Cổng 2: chủ kênh duyệt kịch bản và các câu bị chặn",
    "draft": "Cổng 3: chủ kênh xem bản nháp video",
}
FLAG_RE = re.compile(r"\[(CẦN NGUỒN|CHƯA KIỂM CHỨNG)")


# ---------- đường dẫn ----------

def paths(ep: str, root: Path = ROOT) -> dict[str, Path]:
    num = ep.split("-", 1)[0]
    epn = f"ep{num}"
    return {
        "dir": root / "episodes" / ep,
        "state": root / "episodes" / ep / "state.json",
        "brief": root / "episodes" / ep / "brief.md",
        "sources": root / "episodes" / ep / "sources.md",
        "script": root / "episodes" / ep / "script.md",
        "shots": root / "episodes" / ep / "shots.md",
        "assets": root / "episodes" / ep / "assets.csv",
        "srt": root / "episodes" / ep / f"{ep}.en.srt",
        "credits": root / "episodes" / ep / "description-credits.md",
        "upload": root / "episodes" / ep / "youtube-upload.md",
        "audio": root / "assets" / "audio" / ep,
        "public": root / "remotion" / "public" / "episodes" / ep,
        "timeline": root / "remotion" / "public" / "episodes" / ep / "timeline.json",
        "scenes": root / "remotion" / "src" / "episodes" / epn / "scenes.tsx",
        "draft": root / "out" / f"{epn}-full-draft.mp4",
        "final": root / "out" / f"{epn}-final.mp4",
        "comp": Path(f"Ep{num}Full"),  # id composition Remotion (không phải file)
    }


def load_state(p: dict) -> dict:
    if p["state"].exists():
        return json.loads(p["state"].read_text(encoding="utf-8"))
    return {"gates": {}, "runs": []}


def save_state(p: dict, state: dict) -> None:
    p["state"].write_text(json.dumps(state, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def find_timeline(p: dict) -> Path:
    """timeline.json (cả bài) của narration.py; tập cũ có thể là timeline-1-<N>.json phủ đủ N đoạn."""
    if p["timeline"].exists():
        return p["timeline"]
    manifest = p["audio"] / "manifest.json"
    if manifest.exists():
        n = len(json.loads(manifest.read_text(encoding="utf-8")).get("segments", []))
        alt = p["public"] / f"timeline-1-{n}.json"
        if alt.exists():
            return alt
    return p["timeline"]


def newer(out: Path, *inputs: Path) -> bool:
    """out tồn tại và mới hơn mọi input đang tồn tại."""
    if not out.exists():
        return False
    t = out.stat().st_mtime
    return all(t >= i.stat().st_mtime for i in inputs if i.exists())


# ---------- đọc trạng thái từ file ----------

def count_fact_rows(sources: Path) -> int:
    if not sources.exists():
        return 0
    return sum(1 for line in sources.read_text(encoding="utf-8").splitlines() if re.match(r"^\|\s*[A-Z]{0,2}\d+[a-z]?\s*\|", line))


def spoken_flags(script: Path) -> int:
    """Số câu còn nhãn trong phần lời đọc (từ Cold open tới Việc cần làm)."""
    if not script.exists():
        return 0
    text = script.read_text(encoding="utf-8")
    start, end = text.find("## Cold open"), text.find("## Việc cần làm")
    body = text[start:end if end > 0 else None] if start >= 0 else ""
    return sum(1 for line in body.splitlines() if not line.startswith(">") and FLAG_RE.search(line))


def assets_summary(assets: Path) -> dict:
    """Đếm tư liệu ĐANG DÙNG trong cảnh (cột used_in_shot), và số trong đó chưa có giấy phép (mã x../o.. hoặc license trống)."""
    if not assets.exists():
        return {"rows": 0, "missing": 0}
    with assets.open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    # dòng "không dùng ..." / "chưa dùng ..." không tính; chỉ tính dòng có số cảnh
    used = [r for r in rows if re.match(r"\s*\d", r.get("used_in_shot") or "")]
    missing = [r for r in used if r.get("file", "").startswith(("x", "o")) or not (r.get("license") or "").strip()]
    return {"rows": len(used), "missing": len(missing)}


def audio_todo(ep: str, root: Path = ROOT) -> dict | None:
    """Số đoạn lời đọc chưa thu và số ký tự (= credit ước tính), không gọi API."""
    p = paths(ep, root)
    if not p["script"].exists() or "## Cold open" not in p["script"].read_text(encoding="utf-8"):
        return None
    import tts  # noqa: E402  (chỉ dùng hàm plan, không gọi mạng)
    cfg = json.loads((root / "tools" / "tts_config.json").read_text(encoding="utf-8"))
    names = json.loads((root / "tools" / "pronunciations.json").read_text(encoding="utf-8"))["names"]
    old_root = tts.ROOT
    tts.ROOT = root
    try:
        segs, dropped, _ = tts.plan(p["dir"], cfg, names)
    finally:
        tts.ROOT = old_root
    todo = [s for s in segs if not s["cached"]]
    return {"segments": len(segs), "todo": len(todo), "credits": sum(len(s["speech"]) for s in todo),
            "dropped": len(dropped)}


def steps(ep: str, root: Path = ROOT, with_audio: bool = True) -> list[dict]:
    """Danh sách bước theo docs/pipeline-plan.md, mỗi bước có done (bool) và ghi chú."""
    p = paths(ep, root)
    state = load_state(p)
    gates = state.get("gates", {})
    facts = count_fact_rows(p["sources"])
    has_script = p["script"].exists() and "## Cold open" in p["script"].read_text(encoding="utf-8")
    script_text = p["script"].read_text(encoding="utf-8") if has_script else ""
    reviewed = has_script and ("Nhật ký sửa" in script_text
                               or ("fact-checker" in script_text and "balance-reviewer" in script_text))
    flags = spoken_flags(p["script"])
    assets = assets_summary(p["assets"])
    audio = audio_todo(ep, root) if with_audio else None
    tl = find_timeline(p)
    order = list(GATES)

    def gate(name, extra=""):
        g = gates.get(name)
        later = next((gates[k] for k in order[order.index(name) + 1:] if gates.get(k)), None)
        if not g and later:
            return {"name": GATES[name], "gate": name, "done": True, "note": "coi như xong (cổng sau đã duyệt)"}
        if not g and name == "angle" and facts > 0:
            return {"name": GATES[name], "gate": name, "done": True, "note": "coi như xong (đã sang bước nguồn)"}
        return {"name": GATES[name], "gate": name, "done": bool(g),
                "note": (f"duyệt {g['date']}" + (f": {g['note']}" if g.get("note") else "")) if g else ("CHỜ CHỦ KÊNH" + extra)}

    out = [
        {"name": "1–2 Góc khai thác (brief.md)", "done": p["brief"].exists() or bool(gates.get("angle")) or facts > 0,
         "note": "có brief.md" if p["brief"].exists() else ("không có brief.md (đã sang bước nguồn)" if facts else "chưa có brief.md")},
        gate("angle"),
        {"name": "3 Nguồn (sources.md, agent researcher)", "done": facts > 0, "note": f"{facts} dòng dữ kiện"},
        {"name": "4 Kịch bản (script.md)", "done": has_script, "note": "có" if has_script else "chưa có"},
        {"name": "5 Kiểm chứng + cân bằng (fact-checker, balance-reviewer)", "done": reviewed,
         "note": ("đã ghi việc soát trong script.md" if reviewed else "chưa thấy ghi chép soát trong script.md")
         + (f"; {flags} câu còn nhãn (không thu)" if flags else "")},
        gate("script"),
        {"name": "6 Chia cảnh (shots.md, agent shot-planner)", "done": p["shots"].exists(),
         "note": "có" if p["shots"].exists() else "chưa có"},
        {"name": "7 Tư liệu + giấy phép (assets.csv)", "done": assets["rows"] > 0 and assets["missing"] == 0,
         "note": f"{assets['rows']} tư liệu đang dùng, {assets['missing']} chưa có giấy phép"},
        {"name": "8 Thu giọng (tools/tts.py)",
         "done": bool(audio) and audio["todo"] == 0,
         "note": ("không kiểm (bỏ qua)" if not with_audio else "chưa có kịch bản" if audio is None else
                  f"{audio['segments'] - audio['todo']}/{audio['segments']} đoạn đã thu"
                  + (f"; còn {audio['todo']} đoạn ≈ {audio['credits']} credit" if audio["todo"] else ""))},
        {"name": "9a Ghép lời + timeline (tools/narration.py)",
         "done": newer(tl, p["audio"] / "manifest.json"),
         "note": f"{tl.name} mới" if newer(tl, p["audio"] / "manifest.json") else "chưa có hoặc cũ hơn bản thu"},
        {"name": "9b Phụ đề + chapter (tools/subtitles.py)", "done": newer(p["srt"], tl),
         "note": "có" if newer(p["srt"], tl) else "chưa có hoặc cũ"},
        {"name": "9c Dựng cảnh Remotion (scenes.tsx)", "done": p["scenes"].exists(),
         "note": str(p["scenes"].relative_to(root)) if p["scenes"].exists() else f"chưa có {p['scenes'].relative_to(root)}"},
        {"name": "9d Credit ảnh (tools/credits.py)", "done": newer(p["credits"], p["scenes"], p["assets"]),
         "note": "có" if newer(p["credits"], p["scenes"], p["assets"]) else "chưa có hoặc cũ"},
        {"name": "9e Render bản nháp", "done": newer(p["draft"], tl, p["scenes"]),
         "note": str(p["draft"].relative_to(root)) if p["draft"].exists() else "chưa render"},
        gate("draft"),
        {"name": "10 Bản cuối + gói đăng (youtube-upload.md)", "done": p["final"].exists() and p["upload"].exists(),
         "note": "có" if p["final"].exists() and p["upload"].exists() else "chưa"},
    ]
    return out


def next_step(st: list[dict]) -> dict | None:
    return next((s for s in st if not s["done"]), None)


# ---------- lệnh ----------

def cmd_status(ep: str, root: Path = ROOT, with_audio: bool = True) -> int:
    p = paths(ep, root)
    if not p["dir"].exists():
        print(f"Không có thư mục {p['dir'].relative_to(root)}", file=sys.stderr)
        return 1
    st = steps(ep, root, with_audio)
    print(f"Tập {ep}")
    for s in st:
        mark = "✔" if s["done"] else ("⏸" if s.get("gate") else "·")
        print(f"  {mark} {s['name']:<58} {s['note']}")
    nxt = next_step(st)
    if nxt is None:
        print("\nXong mọi bước. Đăng YouTube do chủ kênh làm tay.")
    elif nxt.get("gate"):
        print(f"\nĐANG CHỜ: {nxt['name']}. Khi chủ kênh đồng ý trong chat: python3 tools/episode.py approve {ep} {nxt['gate']}")
    else:
        print(f"\nBước tiếp theo: {nxt['name']}")
    return 0


def cmd_approve(ep: str, gate: str, note: str = "", root: Path = ROOT, today: str | None = None) -> int:
    if gate not in GATES:
        print(f"Cổng không hợp lệ: {gate}. Chọn: {', '.join(GATES)}", file=sys.stderr)
        return 2
    p = paths(ep, root)
    if not p["dir"].exists():
        print(f"Không có thư mục {p['dir'].relative_to(root)}", file=sys.stderr)
        return 1
    state = load_state(p)
    state.setdefault("gates", {})[gate] = {"date": today or dt.date.today().isoformat(), "note": note}
    save_state(p, state)
    print(f"Đã ghi: {GATES[gate]} ({state['gates'][gate]['date']}).")
    return 0


def run(cmd: list[str], cwd: Path = ROOT, runner=subprocess.run) -> bool:
    print("  $ " + " ".join(cmd), file=sys.stderr)
    return runner(cmd, cwd=cwd).returncode == 0


def cmd_build(ep: str, yes_tts: bool = False, render: bool = False, root: Path = ROOT, runner=subprocess.run) -> int:
    p = paths(ep, root)
    state = load_state(p)
    if not state.get("gates", {}).get("script"):
        print("Chặn: kịch bản chưa qua cổng 2 (chủ kênh duyệt). Không thu giọng, không dựng.", file=sys.stderr)
        return 3
    if spoken_flags(p["script"]):
        print(f"Lưu ý: {spoken_flags(p['script'])} câu còn nhãn sẽ bị bỏ khi thu (đúng quy tắc).", file=sys.stderr)
    log = {"date": dt.datetime.now().isoformat(timespec="seconds"), "steps": []}

    def step(name, ok):
        log["steps"].append({"step": name, "ok": ok})
        return ok

    # 8. giọng đọc
    audio = audio_todo(ep, root)
    if audio and audio["todo"]:
        if not yes_tts:
            print(f"Dừng ở bước 8: còn {audio['todo']} đoạn chưa thu, ≈ {audio['credits']} credit ElevenLabs.\n"
                  f"Hỏi chủ kênh; khi đồng ý chạy lại với --yes-tts.", file=sys.stderr)
            step("tts", False)
            _save_run(p, state, log)
            return 4
        if not step("tts", run([sys.executable, "tools/tts.py", f"episodes/{ep}", "--yes"], root, runner)):
            _save_run(p, state, log)
            return 1
    # 9a. ghép lời
    if not newer(find_timeline(p), p["audio"] / "manifest.json"):
        if not step("narration", run([sys.executable, "tools/narration.py", f"episodes/{ep}"], root, runner)):
            _save_run(p, state, log)
            return 1
    # 9b. phụ đề
    tl = find_timeline(p)
    if not newer(p["srt"], tl):
        if not step("subtitles", run([sys.executable, "tools/subtitles.py", ep, tl.name], root, runner)):
            _save_run(p, state, log)
            return 1
    # 9c/9d. credit (cần scenes.tsx do Claude dựng cùng chủ kênh)
    if not p["scenes"].exists():
        print(f"Dừng: chưa có {p['scenes'].relative_to(root)}. Dựng cảnh là việc của session chính (bước 9c).", file=sys.stderr)
        _save_run(p, state, log)
        return 0
    if not newer(p["credits"], p["scenes"], p["assets"]):
        if not step("credits", run([sys.executable, "tools/credits.py", ep, str(p["scenes"].relative_to(root))], root, runner)):
            print("credits.py báo lỗi: có ảnh trong video chưa có dòng trong assets.csv. Sửa trước khi render.", file=sys.stderr)
            _save_run(p, state, log)
            return 1
    # 9e. render
    if render and not newer(p["draft"], tl, p["scenes"]):
        (root / "out").mkdir(exist_ok=True)
        if not step("render", run(["npx", "remotion", "render", str(p["comp"]), f"../out/{p['draft'].name}"],
                                  root / "remotion", runner)):
            _save_run(p, state, log)
            return 1
    # 9f. nhịp hình: cùng thước đo với video đối thủ (tools/pacing_check.py, ngưỡng trong CLAUDE.md "Cách dựng")
    if render and p["draft"].exists():
        if not step("pacing", run([sys.executable, "tools/pacing_check.py", str(p["draft"].relative_to(root)),
                                   "--timeline", str(tl.relative_to(root))], root, runner)):
            print("Nhịp hình chưa đạt ngưỡng kênh: sửa scenes.tsx rồi render lại, CHƯA gửi bản nháp cho chủ kênh.",
                  file=sys.stderr)
            _save_run(p, state, log)
            return 5
    _save_run(p, state, log)
    print("Xong phần máy móc. Bước tiếp theo:", file=sys.stderr)
    cmd_status(ep, root)
    return 0


def _save_run(p, state, log):
    state.setdefault("runs", []).append(log)
    state["runs"] = state["runs"][-10:]
    save_state(p, state)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Theo dõi và chạy các bước máy móc của một tập (có 3 cổng duyệt).")
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("status")
    s.add_argument("episode", help="Tên thư mục tập, vd. 02-nguyen-thi-binh")
    a = sub.add_parser("approve", help="Ghi một cổng duyệt. Chỉ chạy khi chủ kênh đã đồng ý trong chat.")
    a.add_argument("episode")
    a.add_argument("gate", choices=list(GATES))
    a.add_argument("--note", default="")
    b = sub.add_parser("build")
    b.add_argument("episode")
    b.add_argument("--yes-tts", action="store_true", help="Thu giọng thật (tốn credit). Chỉ khi chủ kênh đã đồng ý.")
    b.add_argument("--render", action="store_true", help="Render bản nháp (lâu)")
    args = ap.parse_args(argv)
    ep = args.episode.rstrip("/").split("/")[-1]
    if args.cmd == "status":
        return cmd_status(ep)
    if args.cmd == "approve":
        return cmd_approve(ep, args.gate, args.note)
    return cmd_build(ep, args.yes_tts, args.render)


if __name__ == "__main__":
    sys.exit(main())
