# So sánh phong cách hình ảnh: tập 01 (Cold open + Part 1) với các kênh đang làm tốt

Ngày 30/11/2026. Cách làm: xem ảnh xem trước (storyboard, 1 khung mỗi 10 giây) của video nổi bật nhất
(theo hệ số outlier trong `research/outliers-2026-11-30.json`) ở 4 kênh gần phong cách mình nhất.
Chỉ xem trên trình duyệt, không tải video.

| Kênh | Video mẫu | Hình chủ đạo | Chữ trên hình | Bản đồ | Người thật trên hình |
|---|---|---|---|---|---|
| The Entire War | ENTIRE History of the Vietnam War (37x) | Tranh AI hoạt hình tràn màn hình | Một từ khóa/con số in to (13 MARCH 1954, 98 PERCENT) | Bản đồ đơn giản, thỉnh thoảng | Không |
| Real Time History | Desert Storm (7x) | Phim tư liệu có chuyển động | Khung trích dẫn đặt trên phim, nhãn nhỏ | Nhiều: nền sáng, ký hiệu đơn vị, mũi tên | Người dẫn đứng trước máy, phỏng vấn tư liệu |
| Yesterday | How Bin Laden Planned 9/11 (5x) | Người dẫn trước máy (khoảng 40% thời lượng) + phim thời sự | Ít, đồ họa động | Bản đồ phát sáng, biểu đồ | Người dẫn |
| Imperial War Museums | Turning Point of WW2 (6x) | Phim tư liệu đen trắng, để nguyên khổ 4:3 (viền đen hai bên, không cắt) | Rất ít | Một bản đồ nền giấy dùng lại nhiều lần, có mũi tên | Nhà sử học phỏng vấn |

## Video của mình (Part 1, 2 phút 50)

- Khoảng 30 khung ảnh, 24 ảnh khác nhau, trung bình 5,7 giây một khung. Nhịp đổi hình **ngang các kênh trên**.
- Ảnh Kissinger–Thọ 1973 (a01) dùng 5 lần: lặp lại dễ thấy.
- 21/22 cảnh có chữ in đè: **nhiều chữ hơn hẳn** các kênh trên.
- **Toàn ảnh tĩnh**, chỉ có Ken Burns; không có phim chuyển động.
- **Không có bản đồ** (đã bỏ ở bản này).
- **Không có nhạc nền, không có tiếng động.**

## Khoảng cách lớn nhất, theo thứ tự nên làm

1. **Nhạc nền và âm thanh.** Kênh nào cũng có. Nhạc nền nhỏ dưới lời đọc (YouTube Audio Library, theo CLAUDE.md),
   tự hạ khi có lời; tiếng máy đánh chữ cho điện tín, tiếng giấy, tiếng phòng. Rẻ nhất, hiệu quả nhất.
2. **Phim tư liệu có chuyển động.** 3/4 kênh lấy phim làm chủ đạo. Nguồn public domain: NARA (phim quân đội Mỹ,
   USIA, Nhà Trắng), Thư viện Johnson/Nixon. Mỗi đoạn phim cần một dòng trong assets.csv như ảnh.
   Phim thời sự của hãng tin (AP, British Pathé, TTXVN) mặc định có bản quyền: không dùng nếu chưa có giấy phép.
3. **Đưa bản đồ trở lại, nhưng tràn màn hình và có đường bờ biển thật** (Natural Earth, public domain; cần đồng ý tải).
   Một bản đồ dùng lại nhiều lần trong tập (kiểu IWM) giúp người xem định hướng: Hà Nội, Paris, Washington, Sài Gòn.
4. **Bớt chữ.** Chỉ in chữ cho tên người lần đầu, ngày tháng, con số, câu trích. Khoảng 1/3 số cảnh, không phải mọi cảnh.
   Kiểu một từ khóa hoặc con số in to (The Entire War) hợp với mình.
5. **Bớt lặp ảnh a01**: tìm thêm ảnh Paris 1968–1973 (NARA, Thư viện Nixon) và ảnh phía Việt Nam
   (xin giấy phép TTXVN hoặc Trung tâm Lưu trữ Quốc gia).
6. Tài liệu và phim khổ 4:3: để nguyên khổ với viền tối hai bên thay vì cắt (như IWM).

## Không theo

- **Tranh AI kiểu The Entire War.** CLAUDE.md cấm ảnh AI trông như thật về người thật, và rủi ro YouTube coi là
  nội dung hàng loạt. Một kênh khác đặt "[NO AI]" ngay trong tiêu đề: khán giả đang để ý chuyện này.
- **Người dẫn trước máy:** chưa có kế hoạch; giọng đọc ElevenLabs là lựa chọn đã chốt.
