# Tiêu đề & thumbnail của đối thủ: phân tích và áp dụng cho tập 01

Ngày 30/11/2026. Công cụ: `tools/title_patterns.py` (tab "Tiêu đề & thumbnail" trong `tools/competitors_web.py`).
Dữ liệu: báo cáo quét 23 kênh, 676 video dài. "Nổi" = view gấp 2 lần trung vị của chính kênh (104 video);
"thường" = còn lại (569). Chữ thumbnail đọc bằng bộ nhận dạng chữ của macOS (40 video mỗi nhóm), chỉ chữ đủ to
để đọc ở cỡ feed. **Đây là tương quan, mẫu nhỏ, không phải công thức.**

## Tiêu đề: video nổi khác video thường ở đâu

| Đặc điểm | Nổi | Thường |
|---|---|---|
| Dạng "Entire/Complete History" | 6% | 2% |
| Có "Explained" | 10% | 4% |
| Có một từ VIẾT HOA để nhấn | 22% | 12% |
| Mở đầu "The ..." | 31% | 20% |
| Có năm (1945, 1973...) | 24% | 17% |
| Mở đầu Why/How/What | 24% | 32% (ít hơn ở nhóm nổi) |
| Là câu hỏi | 7% | 8% |

- Tiêu đề nổi **ngắn hơn**: trung vị 43 ký tự / 7 từ (thường: 46 / 8).
- Mẫu lặp lại: **"[Sự kiện] [năm]"**, **"The ENTIRE History of X"**, **"X Explained (in N Minutes)"**,
  "(Full Documentary)". Kênh World at War hay dùng "UNCENSORED", "Brutal Truth": **không theo** (CLAUDE.md:
  không câu khách bằng bạo lực, không chữ đánh giá).

## Thumbnail

- Video nổi **ít chữ hơn**: 62% có chữ (thường 88%); trung vị **2 từ** (thường 4).
- Khi có chữ: thường là **tên sự kiện + năm** ("VIETNAM 1955–1975", "DESERT STORM", "KOREA 1950–1953"), dạng
  "IN 13 MINUTES", hoặc một câu hỏi ngắn ("WHEN DID HE LOSE?").
- Nhiều thumbnail nổi nhất **không có chữ**: một ảnh tư liệu tô màu, một khuôn mặt hoặc cảnh người cận, cảm xúc rõ.
- Một mảng đỏ duy nhất làm điểm nhấn (trùng quy tắc màu đỏ của kênh).

## Áp dụng cho tập 01

- Tiêu đề **"The 1973 Nobel Peace Prize for a War That Didn't End"** khớp hai đặc điểm mạnh nhất phù hợp với kênh
  (mở đầu "The", có năm). Hơi dài (52 ký tự). Bản ngắn hơn, cùng điểm 98/100:
  **"The 1973 Peace Prize for a War That Didn't End"** (46 ký tự, sát trung vị nhóm nổi).
- Không dùng "Explained"/"ENTIRE History": đó là dạng video tổng quan; tập 01 là một câu chuyện, gắn nhãn sai
  sẽ làm người xem thất vọng và rời sớm.
- Thumbnail "HE SAID NO" (3 từ) nằm trong vùng của nhóm nổi (đa số ≤ 3 từ), nhưng **thiếu một khuôn mặt lớn**:
  ta chưa có ảnh chân dung Lê Đức Thọ đã xác định và có giấy phép. Việc đáng làm nhất cho thumbnail là xin giấy
  phép một ảnh chân dung (TTXVN hoặc Trung tâm Lưu trữ Quốc gia), rồi đặt khuôn mặt cạnh chữ "HE SAID NO".
- Phương án thử A/B khi đăng (YouTube "Test & compare"): thumbnail hiện tại so với một bản theo mẫu đối thủ
  "NOBEL 1973" (tên + năm).

## Đã chốt (30/11/2026)

Tiêu đề: **"Vietnam 1973: The Man Who Refused the Nobel Peace Prize"** (55 ký tự, 98/100; mở đầu bằng nước + năm
theo mẫu "[Sự kiện] [năm]"). Lưu ý: "The Man Who Refused" và chữ thumbnail "HE SAID NO" cùng nói một ý; phương án
thumbnail bổ sung thay vì lặp ý là "NOT YET" (đúng ý bức điện: sẽ xem xét nhận giải khi hòa bình được lập lại).
