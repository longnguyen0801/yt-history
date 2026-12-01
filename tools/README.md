# tools/

Script nhỏ cho các bước máy móc trong `docs/pipeline-plan.md`. Chỉ dùng thư viện chuẩn của Python 3, không cần cài gì thêm.

## competitors.py — tìm video vượt trội của kênh đối thủ (bước 1)

**Độ vượt trội** = lượt xem của video / trung vị lượt xem các video cùng loại của **chính kênh đó**. Nhờ vậy so được kênh
nhỏ với kênh lớn. Video dài và Shorts (≤ 3 phút) tính riêng. Video dưới 7 ngày tuổi không đưa vào trung vị.

### Lấy API key (một lần, miễn phí)
1. Vào Google Cloud Console, tạo một dự án.
2. Mục "APIs & Services" → "Library" → bật **YouTube Data API v3**.
3. "Credentials" → "Create credentials" → "API key". Nên giới hạn key chỉ dùng cho YouTube Data API v3.
4. Thêm vào file `.env` ở gốc repo (file này không bao giờ được commit):
   ```
   YOUTUBE_API_KEY=key-của-bạn
   ```

Bạn tự làm các bước này. Không dán key vào chat hay vào bất kỳ file nào khác.

### Chạy bằng giao diện web (dễ nhất)
```bash
python3 tools/competitors_web.py
```
Rồi mở http://127.0.0.1:8765 trên trình duyệt. Trang này chỉ chạy trên máy bạn; API key đọc từ `.env` và không bao giờ gửi ra trình duyệt.

Trang chia thành 8 tab (thêm **Tiêu đề & thumbnail**, xem `title_patterns.py`):
- **Tổng quan**: 3 việc làm nhanh (quét, video về Việt Nam đang nổi, tìm kênh đang lên) và top 5 video của lần quét gần nhất.
- **Quét đối thủ**: form quét, mức hoạt động từng kênh, đặc điểm tiêu đề, bảng video có lọc và tải CSV.
- **Kênh đang lên**: tìm kênh nhỏ có video được xem nhiều, bấm "Theo dõi" để thêm vào danh sách.
- **Danh sách kênh**: thêm, bỏ, đổi nhóm, xem trạng thái từng kênh; nhớ bấm "Lưu danh sách".
- **Phân tích video**: dán link vài video của kênh khác để xem số liệu, cách đóng gói, chương, nhịp hình và lời thoại (xem `video_analysis.py` bên dưới).
- **Báo cáo**: mở lại các lần quét và tìm kênh đã lưu.
- **Hướng dẫn**: cách lấy key, ý nghĩa các chỉ số.

Góc trên bên phải có thanh **hạn mức đã dùng hôm nay** (ước tính trên máy này, ghi ở `research/quota-<ngày>.json`).
Trang nhớ các giá trị bạn nhập lần trước.
- Chọn nhóm kênh hoặc gõ handle, số video, ngưỡng, từ khóa → bấm **Quét**. Ước tính hạn mức hiện ngay dưới form.
- Chưa có key thì bấm **Thử dữ liệu mẫu** để xem giao diện.
- Bảng kết quả: bấm tiêu đề cột để sắp xếp; lọc theo loại (video dài/Shorts), kênh, ngưỡng, chữ trong tiêu đề; **Tải CSV** theo bộ lọc.
- Sửa danh sách kênh ngay trên trang (Thêm, ×, **Lưu danh sách** ghi vào `tools/channels.json`).
- Mỗi lần quét có bảng **mức hoạt động**: active (đăng trong 30 ngày, ít nhất 2 video/90 ngày), slow (còn đăng nhưng thưa),
  inactive (quá 90 ngày không đăng), kèm trung vị lượt xem 90 ngày. Nút "Bỏ kênh inactive" để dọn danh sách.
- Mục **Tìm kênh đang lên**: nhập từ khóa, chọn khoảng thời gian (30 ngày, 90 ngày, 1 năm) → công cụ tìm video nổi gần đây,
  gom theo kênh, xếp theo **điểm bứt phá** (lượt xem video tốt nhất / số người đăng ký), rồi đo mức hoạt động từng kênh.
  Bấm "Thêm" để đưa kênh vào danh sách theo dõi. Mỗi từ khóa tốn **100 đơn vị** (lệnh tìm kiếm của API đắt), nên 3–5 từ khóa
  mỗi lần là vừa.
- Báo cáo đã lưu nằm trong `research/` (không đưa lên GitHub).

### Chạy bằng dòng lệnh
```bash
python3 tools/competitors.py --estimate                  # xem tốn bao nhiêu hạn mức, chưa gọi API
python3 tools/competitors.py                             # quét mọi kênh trong tools/channels.json
python3 tools/competitors.py --group history --videos 100
python3 tools/competitors.py --keyword vietnam --keyword treaty --keyword negotiat
python3 tools/competitors.py --discover "vietnam war history,cold war history" --days 90   # tìm kênh đang lên
```
Kết quả nằm ở `research/`:
- `outliers-<ngày>.md`: bản tóm tắt để đọc (top video dài vượt trội, đặc điểm tiêu đề, lọc từ khóa, top từng kênh).
- `outliers-<ngày>.csv`: toàn bộ video, mở bằng Excel hoặc Google Sheets.

### Hạn mức
Mặc định 10.000 đơn vị mỗi ngày. Phần quét chỉ dùng các lệnh 1 đơn vị (`channels`, `playlistItems`, `videos`): quét 21 kênh × 50 video tốn khoảng 63 đơn vị.
Phần tìm kênh đang lên dùng lệnh tìm kiếm, 100 đơn vị mỗi từ khóa, cộng khoảng 2 đơn vị mỗi kênh tìm được.

### Sửa danh sách kênh
`tools/channels.json`: mỗi dòng một handle (không cần @) và một nhóm. Muốn quét kênh tạm thời thì dùng
`--channels TenKenh1,TenKenh2`.

### Lưu ý
- Chỉ đọc dữ liệu công khai, không đăng nhập, không ghi gì lên YouTube.
- Chính sách dành cho nhà phát triển của YouTube có giới hạn việc lưu dữ liệu lấy từ API lâu dài (theo hiểu biết hiện tại:
  phải làm mới hoặc xóa sau một thời gian, khoảng 30 ngày). Đọc lại chính sách trước khi lưu kết quả lâu; cách an toàn là
  chạy lại khi cần thay vì giữ file cũ.
- Bảng "đặc điểm tiêu đề" chỉ mô tả chữ trên tiêu đề, không giải thích vì sao video nổi.
- Học mẫu hình, không chép kịch bản (CLAUDE.md).

### Test
```bash
python3 -m unittest tools/test_competitors.py
```
Test dùng dữ liệu giả, không cần API key.

## video_analysis.py — học cấu trúc từ vài video tham khảo
Dùng trong tab **Phân tích video** của trang web, hoặc chạy:
```bash
python3 tools/video_analysis.py https://youtu.be/XXXXXXXXXXX https://www.youtube.com/watch?v=YYYYYYYYYYY
```
Mỗi video (tối đa 10 mỗi lần): số liệu, mô tả, tag, chapter; hệ số so với trung vị view của kênh (50 video gần nhất);
đặc điểm tiêu đề và đối chiếu mẫu video nổi (tab Tiêu đề & thumbnail); chữ trên thumbnail (Vision của macOS);
nhịp hình đo trên ảnh xem trước (storyboard) của YouTube; lời thoại từ phụ đề công khai.
- Hạn mức: 1 đơn vị cho cả lô video + 3 đơn vị mỗi kênh. Thumbnail, storyboard, phụ đề lấy từ trang công khai, không tốn hạn mức.
- Nhịp hình: storyboard có một khung mỗi 10 giây (video dài có thể thưa hơn), nên chỉ đo được "khoảng 10 giây nào có hình mới",
  không đếm từng lần cắt cảnh. Cần Pillow.
- Lời thoại: YouTube hiện thường trả phụ đề rỗng khi yêu cầu không đến từ trình phát thật. Khi đó kết quả ghi lý do;
  mở video và bấm *Show transcript* để đọc phần mở đầu.
- Kết quả ghi `research/video-<id>.json`.
- **Dùng để học cấu trúc, không làm nguồn dữ kiện, không chép kịch bản** (CLAUDE.md).

Test: `cd tools && python3 -m unittest test_video_analysis` (dữ liệu giả, không gọi mạng).

## episode.py — một tập đang ở bước nào, chạy phần máy móc (skill `/episode`)

```bash
python3 tools/episode.py status 02-nguyen-thi-binh            # 10 bước + 3 cổng: bước nào xong, bước tiếp theo
python3 tools/episode.py approve 02-nguyen-thi-binh script --note "..."   # ghi cổng duyệt (chỉ khi chủ kênh đồng ý)
python3 tools/episode.py build 02-nguyen-thi-binh             # ghép lời, phụ đề, chapter, credit (không tốn credit)
python3 tools/episode.py build 02-nguyen-thi-binh --yes-tts --render     # thu giọng thật và render bản nháp
```
- Đọc trạng thái từ chính các file của tập; chỉ các cổng duyệt và lịch sử chạy ghi vào `episodes/<tập>/state.json`.
- `build` **chặn** nếu cổng 2 (duyệt kịch bản) chưa ghi; **dừng** trước khi thu giọng nếu thiếu `--yes-tts` và in số credit.
  Mỗi bước bỏ qua nếu kết quả đã mới hơn đầu vào, nên chạy lại không tốn gì.
- Không viết kịch bản, không chọn ảnh: các bước đó do agent và chủ kênh làm (xem `.claude/skills/episode/SKILL.md`).
- Tên chương YouTube: `episodes/<tập>/chapter-names.json` nếu có, không thì chương đầu lấy tiêu đề `# ` của `script.md`.
- Test: `python3 -m unittest tools/test_episode.py`.

## pacing_check.py — đo nhịp hình bản xuất video (so với đối thủ)

```bash
python3 tools/pacing_check.py out/ep02-full-draft.mp4 --timeline remotion/public/episodes/02-nguyen-thi-binh/timeline.json
```
- Cùng thước đo với tab "Phân tích video" (khung mỗi 10 s, 32x18 xám, lệch > 28 = hình mới), nên số so được với `research/video-*.json`.
- Ngưỡng kênh (CLAUDE.md): ≥ 85% khoảng 10 s có hình mới, phút đầu ≥ 90%, không đứng hình quá 15 s. In các đoạn đứng hình kèm số đoạn lời đọc.
- `tools/episode.py build --render` tự chạy sau khi render; chưa đạt thì trả mã 5 và nhắc chưa gửi bản nháp.

## tts.py — đọc kịch bản thành giọng nói (ElevenLabs)

Giọng, model và thông số nằm ở `tools/tts_config.json` (giọng kênh: Daniel Santorro, xem mục "Giọng đọc" trong CLAUDE.md).
Cách đọc tên tiếng Việt nằm ở `tools/pronunciations.json`.

### Chuẩn bị (một lần)
1. Trên web ElevenLabs, mở trang giọng Daniel Santorro và bấm "Use voice" / "Add to My Voices".
2. Tạo API key: bật Restrict Key; **Text to Speech → Access**, **Voices → Read**, mọi mục khác **No Access**;
   nên đặt mức trần credit (vd. 20000).
3. Thêm `ELEVENLABS_API_KEY=...` vào `.env`. Không dán key vào chat hay file khác.

### Chạy
```bash
python3 tools/tts.py episodes/01-le-duc-tho-nobel            # xem trước: số đoạn, số credit, câu bị bỏ (không tốn gì)
python3 tools/tts.py episodes/01-le-duc-tho-nobel --show     # xem văn bản thật sẽ gửi đi đọc
python3 tools/tts.py episodes/01-le-duc-tho-nobel --only 1-5 --yes   # đọc thật vài đoạn để nghe thử
python3 tools/tts.py episodes/01-le-duc-tho-nobel --yes      # đọc thật cả bài
```
- Không có `--yes` thì **không bao giờ tốn credit**.
- Câu còn `[CẦN NGUỒN]` / `[CHƯA KIỂM CHỨNG]` tự bị bỏ (CLAUDE.md: không thu âm câu chưa đạt mức nguồn).
- Mỗi đoạn có mã băm: đoạn không đổi thì không đọc lại. Sửa một câu chỉ tốn credit cho đoạn chứa câu đó.
  Đổi giọng hoặc thông số trong `tts_config.json` thì mọi đoạn sẽ được đọc lại.
- Kết quả ở `assets/audio/<tập>/`: file `.mp3` từng đoạn, file `.json` mốc thời gian từng ký tự (để Remotion khớp hình với lời),
  và `manifest.json` theo thứ tự đọc. Thư mục này không đưa lên GitHub.

### Test
```bash
python3 -m unittest tools/test_tts.py
```
