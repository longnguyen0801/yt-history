# Kế hoạch công cụ làm video chạy trên máy

> **Cập nhật 01/12/2026:** đã có `tools/episode.py` (trạng thái, cổng duyệt, chạy phần máy móc) và skill `/episode`
> (`.claude/skills/episode/SKILL.md`). Tập 02 là lần chạy thật đầu tiên. Xem bảng "Lộ trình xây" bên dưới.

Nguồn: cuộc trò chuyện "Kênh YouTube tương tự" trên claude.ai (30/11/2026), đối chiếu với tiến độ trong repo ngày 30/11/2026.
Đây là kế hoạch để xem xét, **chưa viết dòng code nào**.

## Mục tiêu
Một lệnh (dự kiến `/episode <tên-tập>`) đi qua mọi bước từ nghiên cứu đến video, **tự dừng ở 3 cổng duyệt**.
Không làm kiểu "bấm một nút ra video, không ai xem": AI vẫn có thể bịa chi tiết lịch sử, và YouTube cắt kiếm tiền
với nội dung sản xuất hàng loạt (xem mục "An toàn kênh" trong `CLAUDE.md`).

## Tham khảo các công cụ có sẵn
| Công cụ | Lấy gì | Không dùng vì |
|---|---|---|
| OpenMontage | Ý tưởng: agent lập trình (Claude Code) làm đạo diễn, mọi video đi qua quy trình có tên và điểm kiểm tra | Giấy phép AGPL-3.0, quá lớn |
| claude-code-video-toolkit (MIT) | Cách nối giọng đọc ElevenLabs với Remotion | Thiên về video giới thiệu sản phẩm, không có bước kiểm chứng |
| MoneyPrinterTurbo | — | Làm video ngắn theo khuôn, đúng loại nội dung YouTube cắt kiếm tiền |

Không công cụ nào có bước kiểm chứng dữ kiện và theo dõi giấy phép ảnh. Kênh lịch sử cần hai bước này nhất, nên tự xây một công cụ mỏng trong repo.

## Quy trình 10 bước và tình trạng hiện tại
| # | Bước | Kết quả | Ai làm | Tình trạng (30/11/2026) |
|---|---|---|---|---|
| 1 | Phân tích đối thủ: tìm video vượt trội | `research/outliers.csv` | Script (YouTube Data API hoặc đọc trang công khai) | Đã làm tay một lần: `docs/content-plan.md` |
| 2 | Đề xuất 3 góc khai thác | `brief.md` | Claude | Chưa có file mẫu |
| — | **Cổng 1:** chủ kênh chọn góc | | Chủ kênh | |
| 3 | Nghiên cứu, gom nguồn | `sources.md` | agent **researcher** | Có; tập 01 có 37 dữ kiện |
| 4 | Viết kịch bản tiếng Anh | `script.md` | Session chính cùng chủ kênh | Tập 01: bản nháp 2.1 |
| 5 | Kiểm chứng và soát cân bằng | báo cáo | agent **fact-checker** + **balance-reviewer** | Có; đã chạy cho bản nháp 1 |
| — | **Cổng 2:** chủ kênh duyệt kịch bản và các chỗ bị đánh dấu | | Chủ kênh | Tập 01 đang ở đây |
| 6 | Chia cảnh | `shots.md` | agent **shot-planner** | Có agent, chưa chạy |
| 7 | Tìm ảnh tư liệu, ghi giấy phép | `assets.csv` | shot-planner gợi ý, chủ kênh duyệt giấy phép | Chưa |
| 8 | Thu giọng đọc kèm mốc thời gian từng ký tự | `assets/audio/` + `timing.json` | Script + ElevenLabs | MCP ElevenLabs đã thêm nhưng **đang lỗi kết nối**; cần gói Starter để có quyền thương mại |
| 9 | Dựng hình khớp mốc thời gian, xuất bản nháp | `out/draft.mp4` | Claude Code + Remotion | Mới có khung mẫu phong cách và component brand |
| — | **Cổng 3:** chủ kênh xem bản nháp, yêu cầu sửa | | Chủ kênh | |
| 10 | Xuất bản cuối, tiêu đề, mô tả, thumbnail, 3 Shorts | `out/final.mp4` + `publish.md` | Script + skill `yt-package`, `yt-seo`, `yt-chapters`, `yt-shorts` | Skill đã cài |

Bước 8 là chìa khóa kỹ thuật: ElevenLabs có lệnh trả về giọng đọc cùng thời điểm của từng ký tự, nên hình ở bước 9 tự khớp với lời.
**Việc đăng lên YouTube để chủ kênh làm tay**: không hoàn tác được và là lần kiểm tra cuối.

## Kiến trúc dự kiến
- **Điều phối:** một skill trong `.claude/skills/episode/`, gọi bằng `/episode 02-madame-binh`; Claude Code đọc skill và đi từng bước, gọi các agent đã có.
- **Việc máy móc:** script nhỏ trong `tools/` (YouTube API, ElevenLabs, render). Cùng đầu vào thì ra cùng kết quả.
- **Trạng thái:** mỗi tập một `state.json` ghi bước nào đã xong; chạy lại thì tiếp từ chỗ dừng, không tốn tiền làm lại.
- **Chi phí:** bước nào tốn tiền (giọng đọc, cảnh AI) in ước tính và chờ xác nhận trước khi chạy.
- **Bí mật:** API key (YouTube, ElevenLabs) chỉ nằm trong `.env`, không commit.

## YouTube Data API v3 (cho bước 1)
- Miễn phí, mặc định 10.000 đơn vị mỗi ngày mỗi dự án Google Cloud.
- Tìm theo từ khóa (`search.list`) đắt, chỉ khoảng 100 lần mỗi ngày. Đọc danh sách video của kênh và số liệu từng video
  (`playlistItems.list`, `videos.list`) chỉ tốn 1 đơn vị, nên quét thẳng danh sách kênh đối thủ đã biết.
- Lấy được: video, lượt xem, like, số bình luận, tiêu đề, mô tả, thumbnail, ngày đăng, độ dài, nội dung bình luận.
  Không lấy được: tỉ lệ giữ chân, CTR, doanh thu, nguồn lưu lượng (chỉ chủ kênh xem trong Studio).
- Chỉ số dùng: **độ vượt trội** = lượt xem / trung vị lượt xem của chính kênh đó. Học mẫu hình (chủ đề, cách đặt tiêu đề), không chép kịch bản.
- Thiết lập: Google Cloud Console → tạo dự án → bật "YouTube Data API v3" → tạo API key → thêm `YOUTUBE_API_KEY=...` vào `.env`.
- Không muốn code: vidIQ (có "outlier score", bản miễn phí giới hạn), Social Blade.

## Lộ trình xây
| Giai đoạn | Việc | Tình trạng |
|---|---|---|
| 1 | Làm tập 01 bằng tay, đi đủ 10 bước, ghi lại bước nào tốn thời gian | **Xong** (tập 01 đã lên lịch đăng) |
| 2 | Viết 3 script: đối thủ, giọng đọc, render | **Xong**: `competitors.py`, `tts.py` + `narration.py` + `subtitles.py` + `credits.py`; render qua `episode.py build --render` |
| 3 | Gom thành skill `/episode` với 3 cổng duyệt | **Đang làm** (01/12/2026): `tools/episode.py` + skill; chạy thử trên tập 02. Còn: `brief.md` mẫu, kiểm render đủ bài |
| 4 | Thêm cắt Shorts và báo cáo sau khi đăng | Chưa |

Ước chừng giai đoạn 2–3 khoảng một tuần làm buổi tối (chưa kiểm chứng; phụ thuộc những chỗ khó lộ ra ở tập 01).

## Rủi ro
- Ảnh tư liệu là bước khó tự động nhất: giấy phép từng ảnh cần người đọc, AI chỉ gợi ý.
- Hạn mức YouTube API đủ để quét kênh, không đủ để tìm theo từ khóa nhiều.
- Một số trang (nobelprize.org, báo trả phí) chặn công cụ tải tự động; trình duyệt trong app đọc được nobelprize.org, báo trả phí cần chủ kênh.

## Quyết định (đề xuất, chờ chủ kênh xác nhận)
| Câu hỏi | Đề xuất |
|---|---|
| Số cổng duyệt | Giữ 3 cổng. Không bỏ cổng kịch bản. |
| Thứ tự | Làm xong tập 01 bằng tay trước, rồi mới xây công cụ. |
| Cảnh AI | Bản đầu chỉ dùng ảnh tư liệu và Remotion; thêm cảnh AI (fal MCP) sau. |
