# Quy trình làm một tập

| Bước | Việc | File kết quả | Ai làm |
|---|---|---|---|
| 1 | Nghiên cứu, gom nguồn (ưu tiên tài liệu gốc từng bên) | `sources.md` | agent **researcher**, bạn duyệt |
| 2 | Viết dàn ý, rồi kịch bản tiếng Anh | `script.md` | Claude nháp, bạn sửa góc nhìn |
| 3 | Kiểm chứng và soát cân bằng (chạy song song) | báo cáo; bạn tick cột "Đã kiểm" trong `sources.md` | agent **fact-checker** + agent **balance-reviewer**, bạn quyết định sửa |
| 4 | Chia cảnh | `shots.md` | agent **shot-planner** |
| 5 | Tìm ảnh tư liệu, ghi giấy phép | `assets.csv` | agent **shot-planner** lập danh sách, bạn kiểm giấy phép |
| 6 | Thu giọng đọc | `assets/audio/` (không commit) | ElevenLabs |
| 7 | Dựng bản đồ, timeline, chữ | `remotion/` | Claude Code |
| 8 | Ghép, xuất video | `out/` (không commit) | Remotion / DaVinci |
| 9 | Kiểm tra lần cuối, đăng | — | Bạn |

## Các agent (file trong `.claude/agents/`)
Gọi bằng cách nói với Claude Code, ví dụ: "dùng agent researcher gom nguồn cho tập 02".
- **researcher**: tìm nguồn, truy giai thoại, điền `sources.md`. Không tick cột "Đã kiểm".
- **fact-checker**: kiểm độc lập từng dữ kiện trong kịch bản. Chỉ đọc và báo cáo.
- **balance-reviewer**: soát tiếng nói của từng bên và chữ mang tính đánh giá. Chỉ đọc và báo cáo.
- **shot-planner**: lập `shots.md` và `assets.csv` theo phong cách đã chốt.
Viết kịch bản, dựng Remotion, chọn tiêu đề vẫn làm ở session chính, cùng chủ kênh.

## Danh sách kiểm trước khi đăng
- [ ] Mọi câu trong lời đọc đạt mức nguồn của nó (C/V/N, quy tắc 2 trong CLAUDE.md); câu mức C chỉ 1 nguồn thì đã nói rõ nguồn trong lời
- [ ] Mỗi bên chính trong tập có ít nhất một nguồn sơ cấp của chính họ, hoặc đã ghi rõ vì sao không tìm được
- [ ] Mọi ảnh có dòng trong `assets.csv` với giấy phép rõ ràng
- [ ] Đã bật nhãn nội dung AI nếu có cảnh trông như thật
- [ ] Tiêu đề, thumbnail, mô tả viết cho khán giả nước ngoài
- [ ] Phụ đề tiếng Anh đã soát lỗi
- [ ] Thumbnail và 30 giây đầu không có hình ảnh bạo lực; cờ, khẩu hiệu, tài liệu tuyên truyền đều có chú thích bối cảnh
- [ ] Nhạc nền có giấy phép (YouTube Audio Library hoặc ghi rõ nguồn)
- [ ] Đã lưu bản xuất cuối và các file `script.md`, `sources.md`, `assets.csv` để kháng nghị khi cần
