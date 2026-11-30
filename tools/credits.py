"""Sinh danh sách nguồn ảnh (tiếng Anh) để dán vào phần mô tả video YouTube.

Lấy chú thích + ghi công tiếng Anh từ các lệnh shot(...) trong scenes.tsx của tập, và đường dẫn nguồn từ
assets.csv. Ghi theo thứ tự xuất hiện trong video, mỗi ảnh một lần. Ảnh CC BY / CC BY-SA có kèm đường dẫn
giấy phép (đủ điều kiện ghi công "hợp lý với phương tiện" của Creative Commons).

    python3 tools/credits.py 01-le-duc-tho-nobel remotion/src/episodes/ep01/scenes.tsx

Ghi ra episodes/<tập>/description-credits.md (chỉ ảnh bắt buộc ghi công: CC và kho yêu cầu ghi nguồn)
và credits-full.md (mọi ảnh, kể cả public domain, để kháng nghị). Báo lỗi (exit 1) nếu ảnh dùng trong video chưa có dòng trong assets.csv.
"""

import csv
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

CC_LINKS = {
    "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
    "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
    "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0/",
    "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
    "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
    "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
}

STR = r'"((?:[^"\\]|\\.)*)"'


def resolve(expr: str, consts: dict[str, str]) -> str:
    """Giải biểu thức ghi công kiểu "abc" + NAME hoặc NAME."""
    out = []
    for part in expr.split("+"):
        part = part.strip()
        m = re.fullmatch(STR, part)
        if m:
            out.append(m.group(1))
        elif part in consts:
            out.append(consts[part])
        else:
            raise ValueError(f"không giải được ghi công: {expr!r}")
    return "".join(out)


def shots_in_order(scenes: str):
    consts = dict(re.findall(r"^const ([A-Z0-9_]+) = " + STR + ";", scenes, re.M))
    seen = {}
    for m in re.finditer(r'shot\(\s*' + STR + r',\s*' + STR + r',\s*((?:' + STR + r'|[A-Z0-9_]+)(?:\s*\+\s*(?:' + STR + r'|[A-Z0-9_]+))*)', scenes):
        file, caption, credit = m.group(1), m.group(2), resolve(m.group(3), consts)
        seen.setdefault(file, (caption, credit))
    # Ảnh trong TwoAccounts: src: IMG + "file", credit: "caption · tác giả · giấy phép"
    for m in re.finditer(r'src:\s*IMG\s*\+\s*' + STR + r',\s*credit:\s*' + STR, scenes):
        file, full = m.group(1), m.group(2)
        caption, _, credit = full.partition(" · ")
        seen.setdefault(file, (caption, credit))
    return seen


# Gộp ghi công public domain theo kho lưu trữ (để phần mô tả gọn)
ARCHIVES = [
    ("NARA", "U.S. National Archives (NARA)"),
    ("Department of State", "U.S. Department of State"),
    ("Marine Corps", "U.S. Marine Corps"),
    ("Gallica", "Bibliothèque nationale de France (Gallica)"),
    ("Indochine", "Service géographique de l'Indochine"),
    ("Museum of History", "Vietnam National Museum of History"),
    ("Lưu trữ Quốc gia", "National Archives of Vietnam (Centre III)"),
]


def archive_of(credit: str) -> str:
    return next((name for key, name in ARCHIVES if key in credit), "Wikimedia Commons")


def main(episode: str, scenes_path: str):
    ep = ROOT / "episodes" / episode
    scenes = Path(scenes_path).read_text(encoding="utf-8")
    rows = {r["file"]: r for r in csv.DictReader(open(ep / "assets.csv", encoding="utf-8"))}
    shots = shots_in_order(scenes)
    missing = [f for f in shots if f not in rows]
    # Bản đầy đủ: mỗi ảnh một dòng (cho trang nguồn của kênh, và để kháng nghị khi bị khiếu nại)
    full = ["IMAGE SOURCES (full)", ""]
    cc, pd, attrib = [], {}, []
    for file, (caption, credit) in shots.items():
        url = (rows.get(file, {}).get("source_url") or "").split(" ; ")[0].strip()
        lic = next((k for k in CC_LINKS if k in credit), None)
        line = f"• {caption}. {credit}."
        if lic:
            line += f" Licence: {CC_LINKS[lic]}"
        if url:
            line += f" Source: {url}"
        full.append(line)
        holder = credit.split(" · ")
        if lic:
            # CC: bắt buộc ghi tác giả, nguồn, giấy phép
            cc.append(f"• {caption}: {holder[0]}, {lic} ({CC_LINKS[lic]}), via {url or 'Wikimedia Commons'}")
        elif "attribution" in credit.lower():
            # không phải public domain: giấy phép riêng của kho, bắt buộc ghi nguồn
            attrib.append(f"• {caption}: {holder[0]}, via {url or 'Wikimedia Commons'}")
        else:
            key = archive_of(credit)
            pd.setdefault(key, 0)
            pd[key] += 1
    # Mô tả chỉ ghi ảnh mà giấy phép bắt ghi công (CC, kho yêu cầu ghi nguồn). Ảnh public domain không bắt buộc:
    # không đưa vào mô tả (chủ kênh chốt 1/12/2026), vẫn có đủ từng ảnh trong credits-full.md để kháng nghị.
    full += ["", "Public domain, by archive: " + "; ".join(f"{k} ({v})" for k, v in pd.items()) + "."]
    short = []
    if cc or attrib:
        short = ["IMAGE CREDITS", ""]
        if cc:
            short += cc
        if attrib:
            short += attrib
    out = ep / "description-credits.md"
    out.write_text("\n".join(short) + "\n", encoding="utf-8")
    (ep / "credits-full.md").write_text("\n".join(full) + "\n", encoding="utf-8")
    n = len("\n".join(short))
    print(f"mô tả: {n} ký tự (YouTube tối đa 5000 cho cả phần mô tả)")
    print(f"{len(shots)} ảnh → {out.relative_to(ROOT)}")
    if missing:
        print("THIẾU dòng trong assets.csv:", ", ".join(missing))
        sys.exit(1)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
