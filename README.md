# yt-history

Kênh YouTube lịch sử bằng tiếng Anh: lịch sử Việt Nam và thế giới, kể qua góc nhìn đàm phán
("How a small nation out-negotiated superpowers").

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `CLAUDE.md` | Quy ước của kênh — Claude Code đọc file này mỗi lần làm việc |
| `docs/` | Lộ trình, danh sách ý tưởng, quy trình sản xuất |
| `episodes/` | Mỗi tập một thư mục: kịch bản, nguồn, danh sách cảnh, bảng ảnh |
| `episodes/_template/` | Mẫu để sao chép khi bắt đầu tập mới |
| `remotion/` | Code dựng hình (bản đồ, timeline, chữ động) |
| `assets/` | File nặng — KHÔNG đưa lên git, xem `.gitignore` |

## Bắt đầu một tập mới

```bash
cp -r episodes/_template episodes/02-ten-tap
```

Rồi làm theo thứ tự trong `docs/workflow.md`.
