# Quy trình làm một tập

| Bước | Việc | File kết quả | Ai làm |
|---|---|---|---|
| 1 | Nghiên cứu, gom nguồn | `sources.md` | Bạn + Claude |
| 2 | Viết dàn ý, rồi kịch bản tiếng Anh | `script.md` | Claude nháp, bạn sửa góc nhìn |
| 3 | Kiểm chứng từng dữ kiện trong kịch bản | cột "Đã kiểm" trong `sources.md` | Bạn |
| 4 | Chia cảnh | `shots.md` | Claude |
| 5 | Tìm ảnh tư liệu, ghi giấy phép | `assets.csv` | Bạn + Claude |
| 6 | Thu giọng đọc | `assets/audio/` (không commit) | ElevenLabs |
| 7 | Dựng bản đồ, timeline, chữ | `remotion/` | Claude Code |
| 8 | Ghép, xuất video | `out/` (không commit) | Remotion / DaVinci |
| 9 | Kiểm tra lần cuối, đăng | — | Bạn |

## Danh sách kiểm trước khi đăng
- [ ] Mọi ngày tháng, con số, câu trích đã có 2 nguồn
- [ ] Mỗi bên chính trong tập có ít nhất một nguồn sơ cấp của chính họ, hoặc đã ghi rõ vì sao không tìm được
- [ ] Mọi ảnh có dòng trong `assets.csv` với giấy phép rõ ràng
- [ ] Đã bật nhãn nội dung AI nếu có cảnh trông như thật
- [ ] Tiêu đề, thumbnail, mô tả viết cho khán giả nước ngoài
- [ ] Phụ đề tiếng Anh đã soát lỗi
