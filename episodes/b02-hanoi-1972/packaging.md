# b02: phương án tiêu đề và thumbnail (3/12/2026, chưa chốt, chờ chủ kênh)

Soát bằng `.claude/skills/yt-package/title.py` (độ dài, trùng chữ với thumbnail) và `tools/title_patterns.py --thumbs 0 --check`
(so với mẫu 23 kênh đối thủ, `docs/packaging-review-2026-11-30.md`). Chạy ở bản checkout chính.
Áp dụng bài học tập 01, 02: mở đầu "Vietnam" + năm; chữ thumbnail tối đa 3 từ, không lặp chữ của tiêu đề; một thứ màu đỏ.

## Ràng buộc riêng của tập này
- **Không nói ai thắng.** Không dùng "Vietnam won", "the U.S. lost", "forced Hanoi back", "bombed into accepting": phía Mỹ
  coi ném bom đưa Hà Nội trở lại bàn, phía Việt Nam nói hiệp định "về cơ bản không thay đổi" [V44, U14]. Tập không kết luận.
- **Không đưa "34 vs 15" (số B-52 rơi) hay số người chết** lên tiêu đề, thumbnail (outline.md). "Two counts" chỉ nói là có hai cách đếm.
- **Ba cái tên ngang nhau trong video** (Linebacker II / "Điện Biên Phủ trên không" / Christmas bombing). Tiêu đề dùng
  "Christmas bombing" vì đó là từ người xem Mỹ, Anh gõ khi tìm; mô tả nêu đủ cả ba tên ngay câu đầu.
- Thumbnail chỉ dùng **3D của chính kênh** (người chung chung, không giống người thật). Không có ảnh chân dung người thật nào
  có giấy phép mở hợp cho tập này, và không làm ảnh AI giống người thật. Không cảnh trúng máy bay, không xác, không người bị thương.

## Ứng viên tiêu đề (điểm title.py khi chưa ghép thumbnail / khi ghép)

| # | Tiêu đề | Ký tự | Điểm | Ghi chú |
|---|---|---|---|---|
| 1 | Vietnam 1972: What Did the Christmas Bombing Change? | 52 | 98 / **100** với "PEACE AT HAND?" | Câu hỏi xương sống của tập (outline mục 0), không chọn đáp án. Chọn → **A** |
| 2 | Vietnam 1972: The Eleven Days Hanoi Calls Twelve | 48 | 94 / **98** với "TWO COUNTS" | Nghịch lý có thật: Mỹ "Eleven Days" [U11], Việt Nam "12 ngày đêm" [V23]. Gây tò mò, đúng cấu trúc "hai đồng hồ". Chọn → **B** |
| 3 | Vietnam 1972: B-52s Over Hanoi, a Deadlock in Paris | 51 | 94 / **98** với "WHO BLINKED?" | Nói đúng hai nửa câu chuyện (trời Hà Nội, bàn Paris). Có "B-52" (từ khóa tìm). Chọn → **C** |
| 4 | Vietnam 1972: The Christmas Bombing and the Paris Deal | 54 | 94 / 98 với "PEACE AT HAND?" | Gần tên làm việc; đúng, nhưng phẳng hơn #1 (không có câu hỏi). Dự phòng cho A |
| 5 | Vietnam 1972: The Christmas Bombing, Told by Both Sides | 55 | 94 | Đúng tinh thần kênh nhưng "told by both sides" là lời tự giới thiệu, không gây tò mò |
| 6 | Linebacker II: The Christmas Bombing of Hanoi, 1972 | 51 | 98 | Tốt cho tìm kiếm, nhưng là tên một phía (tên chiến dịch Mỹ) đứng đầu; trái bài học "Vietnam + năm". Dùng làm tag |
| 7 | Vietnam 1972: Bombs Over Hanoi, a Peace Deal Stuck in Paris | 59 | 94 | Sát 60 ký tự; "Peace Deal Stuck" là bản dài hơn của #3 |
| 8 | Vietnam 1972: 129 B-52s, One Night, and a Peace Deal | 52 | 94 | Có con số (129, đêm 1 theo Mỹ [U17]), nhưng con số chỉ của một phía và một đêm; dễ hiểu nhầm là cả chiến dịch |

Mọi phương án đều qua mốc 60 ký tự (desktop). Trên mobile (~40 ký tự) còn "Vietnam 1972: What Did the Christmas…" (A),
"Vietnam 1972: The Eleven Days Hanoi…" (B), "Vietnam 1972: B-52s Over Hanoi, a…" (C): chủ thể vẫn còn.
title_patterns: cả ba có năm (nhóm nổi dùng nhiều hơn 1,45 lần); không mở đầu "The", không chữ VIẾT HOA nhấn, không "Explained"/
"Truth" (cố ý, giống tập 01, 02: đây là câu chuyện, không phải video tổng quan; không hứa "sự thật bị giấu").

### Đã loại
- "Vietnam 1972: The B-52 Raids That Forced Hanoi Back to Paris": **khẳng định nhân quả mà phía Việt Nam bác** (Hà Nội đề nghị gặp
  lại 8/1 trong bức điện 26/12 và nói lập trường không đổi [FRUS d224, V44]). Đúng cách đọc của Nixon, Kissinger; không phải sự thật chung.
- "Vietnam 1972: The Night the B-52s Lost the War": sai và một chiều (không đêm nào "thua cả cuộc chiến"; chiến tranh còn tới 1975).
- "Hanoi's Dien Bien Phu in the Air" (đứng đầu tiêu đề): tên của một phía làm khung cho cả tập; giữ trong mô tả và tag.
- Mọi dạng "Vietnam Won / America Lost / Who Won the Christmas Bombing?": ai thắng là chuyện đang tranh cãi; tập không trả lời.
- Chữ thumbnail "15 OR 34?", "1,318": số tổn thất và thương vong, outline cấm đưa lên tiêu đề, thumbnail.
- Chữ thumbnail "11 OR 12?": lặp ý "Eleven ... Twelve" của tiêu đề B; "18 DEC 1972": lặp "1972" của tiêu đề.

## Ba cặp cho A/B test

| | Tiêu đề | Chữ thumbnail (đỏ) | Hình (3D của kênh) | Điểm cặp |
|---|---|---|---|---|
| **A** (mặc định) | Vietnam 1972: What Did the Christmas Bombing Change? | PEACE AT HAND**?** | Bóng B-52 cắt ngang trăng tròn, vệt khói tốp ba phía sau (cảnh `moonCross`, Phần 2; trăng tròn 20/12/1972) | 100 |
| **B** | Vietnam 1972: The Eleven Days Hanoi Calls Twelve | TWO COUNTS (không chữ đỏ: lửa phóng là điểm nóng duy nhất) | Tên lửa SA-2 vừa rời bệ, bụi phóng vàng dưới trời đêm (cảnh `launch-near`) | 98 |
| **C** | Vietnam 1972: B-52s Over Hanoi, a Deadlock in Paris | WHO BLINKED**?** | Hai nửa của cùng một đêm, ngăn bằng vạch vàng: B-52 trên biển mây (trái), SA-2 dựng trên bệ (phải) | 98 |

- **A:** "Peace is at hand" là câu Kissinger nói ngày 26/10/1972 [U2], có trong video; thêm dấu hỏi là khung của kênh, không gán cho ông.
  Thumbnail hỏi "hòa bình đã gần chưa", tiêu đề hỏi "ném bom thay đổi được gì": hai câu hỏi khác nhau, cùng một lời hứa.
- **B:** "TWO COUNTS" nói đúng chương 9 ("Hai cách đếm") và cách kênh trình bày (hai cột, mỗi cột ghi nguồn), không nêu con số.
- **C:** "WHO BLINKED?" là câu hỏi mở đầu tập dưới dạng người xem Mỹ quen (bức điện 26/12: lùi bước hay giữ thế?). **Rủi ro:** có người
  đọc thành "phải có một bên chịu thua". Nếu chủ kênh thấy nghiêng, đổi thành **"NIGHT ONE"** (đã soát: 98, không trùng chữ).
- Cả ba đều đúng với video, không bên nào có thể gọi là sai. Mô tả không phụ thuộc phương án nào thắng.

## Thumbnail: file và cách làm lại

- `remotion/out/b02-thumb-A.png`, `-B.png`, `-C.png` (1280x720, 1,2–1,5 MB, dưới giới hạn 2 MB của YouTube).
  Composition `B02ThumbA/B/C`: `remotion/src/episodes/b02/Thumbnail.tsx` (đăng ký trong `Root.tsx`).
- Nền là khung hình render từ chính `B02Part2` (chất lượng high): khung 7414 (moonCross), 5268 (launch-near), 200 (chase),
  `railNose` khung 60. Chép vào `remotion/public/episodes/b02/thumb/` (ngoài git). Lệnh làm lại ghi ở đầu `Thumbnail.tsx`;
  render cả ba: `remotion/out/thumb-render.sh` (Node 20).
- Đã xem ở 1280x720 và ở 320x180 (cỡ mobile): chữ đọc được cả ba; nhãn nhỏ "3D reconstruction" in sẵn trong khung được cắt
  bằng zoom (góc đó YouTube che bằng ô thời lượng).
- Quy tắc kênh: không người thật, không người trong khung hình; một thứ đỏ (dấu "?" ở A, C; B không có chữ đỏ, lửa phóng là điểm nóng);
  đèn động cơ B-52 là chấm vàng rất nhỏ. Làm tối chỉ bằng dải gradient phía có chữ.
- **Khi các phần 1, 3, 4 xong:** có thể thay nền bằng cảnh mới đẹp hơn (Hà Nội dưới trăng nhìn từ mái nhà, bàn đàm phán Paris dựng 3D
  nếu Phần 1 có). Hiện chưa có cảnh bàn đàm phán 3D nào, nên chưa làm thumbnail theo ý này.
