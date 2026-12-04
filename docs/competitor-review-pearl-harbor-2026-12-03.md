# Review đối thủ: "Trân Châu Cảng 7/12/1941" (video Facebook, 3/12/2026)

File chủ kênh gửi: `~/Downloads/FDown.vn_Tai_video_Facebook_720p (HD)_d7b7.mp4` (không đưa vào repo).
Chủ kênh nhận xét: "làm rất chất lượng". Mục đích: tách ra cái gì làm nó trông đắt, cái gì mình đã có, cái gì nên thử.

## Cách xem (để lần sau làm lại được)
- Lưới 1 khung/giây toàn video (75 khung), 8 khung độ phân giải đầy đủ.
- Chuỗi 6 khung/giây, mỗi chuỗi 4 s, cho 4 đoạn có chuyển động: đội hình bay (18,5 s), không chiến (44,8 s),
  Arizona nổ (57 s), thủy thủ trên boong (30 s).
- Đo bằng ffmpeg: phát hiện cắt cảnh (`scene>0.25`), độ sáng YAVG mỗi giây, lượng chuyển động
  (`tblend difference`), độ to EBU R128, độ rộng stereo (kênh side), phổ âm thanh (`showspectrumpic`).
- Chưa làm được: nghe trực tiếp (máy không có whisper). Kết luận về âm thanh suy ra từ phổ, cần chủ kênh nghe xác nhận.

## Số đo
| Mục | Giá trị | So với b02 của mình |
|---|---|---|
| Định dạng | 1280×720, 24 fps, khung 2.39:1 có dải đen | mình 16:9 đầy khung |
| Thời lượng / số cảnh | 75 s / ~18 cảnh, trung bình ~4 s | combat của mình 2–4 s là đúng |
| Độ sáng (YAVG) | phần lớn 75–117; chỉ màn tiêu đề tối | b02 trung vị 35 (R3) |
| Âm lượng | −14,1 LUFS tích hợp, LRA 9,4 LU | cùng chuẩn |
| Độ rộng stereo | side thấp hơn tổng ~10 dB (stereo rộng) | cần kiểm tra lại SFX của mình |
| Chuyển động camera | gần như mọi cảnh có đẩy hoặc lia chậm; vài cảnh gần đứng yên 3–5 s | — |

## Dòng thời gian
| Thời gian | Cảnh | Ghi chú |
|---|---|---|
| 0–3 | Thiết giáp hạm cháy, camera sát mặt nước, giọt nước trên ống kính | mở bằng cao trào (flash-forward) |
| 3–7 | Màn đen, tiêu đề chữ có chân giãn chữ "TRÂN CHÂU CẢNG / 7 THÁNG 12, 1941" | tiêu đề mờ vào và mờ ra, khoảng 4 s |
| 7–11 | Đồi Aiea, một người đứng nhỏ, nhãn góc dưới "ĐỒI AIEA – OAHU, HAWAII · 07:55 · 7/12/1941" | khoảnh khắc yên bình |
| 12–15 | USS Arizona cận cảnh, nhãn "USS ARIZONA (BB-39)" | giới thiệu nhân vật chính là con tàu |
| 15–22 | Trên cao nhìn xuống cảng, rồi đội hình B5N trên bản đồ vệ tinh | "Đợt tấn công thứ nhất · 183 máy bay" |
| 22–24 | Cận cảnh buồng lái B5N, 3 tổ lái | |
| 24–29 | Zero bay trên nền bản đồ | **yếu: gần đứng yên khoảng 5 s** |
| 29–32 | Thủy thủ Mỹ trên boong, một người chạy ngang sát ống kính | tiền cảnh đi ngang tạo chiều sâu |
| 32–35 | B5N "Kate" bay thấp qua hàng thiết giáp hạm, **thả ngư lôi** | có hành động, không chỉ bay qua |
| 35–38 | Mặt nước, vệt ngư lôi, cột nước và khói bên mạn tàu | |
| 38–43 | Nhìn lên qua hàng pháo chính, "Không một lời cảnh báo." / "Chỉ có tiếng súng." | **khoảng lặng âm thanh ở ~39–40 s** trước cú đánh |
| 43–46 | Phi công Zero cận mặt, mặt trời sau lưng | |
| 46–50 | Camera đuổi sau một máy bay đang bắn, "P-40 Mỹ đối đầu Zero Nhật" | hình học đối đầu đúng (R16) |
| 50–55 | Nhìn từ đất lên trời: vệt đạn, máy bay rơi, cột khói, hàng dừa | |
| 55–60 | Lặp lại cảnh mở đầu (tàu cháy, giọt nước), "8 giờ 06 phút, hầm đạn Arizona nổ tung." | **cảnh mở đầu quay lại** |
| 60–65 | Toàn cảnh Arizona nổ: cầu lửa, sóng tròn lan trên mặt nước, mảnh văng | cao trào |
| 65–70 | Cận vụ nổ, xong trên cao nhìn xuống cảng, ánh lửa | "Chín phút sau, Arizona chìm." / "1.177 người nằm lại cùng con tàu." |
| 70–75 | Tiêu đề kết, dòng nhỏ "Tổng cộng 2.403 người Mỹ thiệt mạng ngày hôm ấy" | |

## Cái làm nó trông "đắt" (theo mức tác động)
1. **Sáng, ban ngày, dễ đọc.** Gần như mọi cảnh đều rõ trong 1 giây. Đây là khác biệt lớn nhất với b02.
2. **Ngôn ngữ ống kính điện ảnh:** khung 2.39:1; hậu cảnh mờ mạnh ở cảnh cận; camera sát mặt nước có giọt nước trên ống kính;
   ngược sáng với lóa và tia nắng; tiền cảnh đi ngang sát ống kính.
3. **Vật chủ đạo có chi tiết cao:** tháp lưới, nòng pháo, gỉ sét, bóng đổ, người trên boong.
   Họ đặt camera sát vật chủ đạo thay vì nhìn rộng mọi thứ nhỏ.
4. **Bầu trời:** mây cumulus thể tích được chiếu sáng, cột khói đen dài uốn theo gió và có bóng.
5. **Nổ có quy mô:** cầu lửa, mảnh văng, **sóng tròn lan trên mặt nước**, ánh lửa phản chiếu dài trên nước.
6. **Chữ tối giản và có hệ thống:** tiêu đề chữ có chân giãn rộng; nhãn góc dưới gồm dòng chính in hoa và dòng phụ nhỏ (giờ, số liệu);
   phụ đề tối đa một câu ngắn. Giờ xuất hiện như một "đồng hồ" xuyên suốt (07:55 → 08:06 → chín phút sau).
7. **Cấu trúc:** mở bằng cao trào, quay về buổi sáng yên bình, đếm giờ, cao trào, con số, kết.
   Cảnh mở đầu quay lại đúng lúc cao trào (ghép vòng tròn).
8. **Âm thanh (suy từ phổ):** dường như chỉ có nhạc nền (dải hài âm 260–900 Hz liên tục) cộng SFX trầm nặng (20–100 Hz),
   **không có lời đọc** (chuyện kể bằng phụ đề). Có một khoảng lặng có chủ đích trước cú đánh, cú dội âm trầm ở vụ nổ, stereo rộng.

## Điểm yếu của họ (mình đã làm tốt hơn hoặc không được lặp)
- Nhân vật như búp bê, ít polygon; tổ lái B5N mặt đơn giản; thủy thủ cử động cứng. Khuôn mặt và quân phục của mình kỹ hơn.
- Vệt khói máy bay rơi thành **chuỗi hạt**, đạn phòng không là **quả cầu đen** (đúng lỗi R5 của mình).
- Zero bay trên bản đồ gần như đứng yên khoảng 5 s; màn tiêu đề đầu khoảng 4 s; đội hình trên cao khoảng 4 s ít thay đổi (lỗi R10/R18).
- Mái kính buồng lái B5N chỉ là khung, không có kính và phản chiếu.
- Bản đồ trên cao là ảnh vệ tinh phẳng: không nhãn, không hướng bay, không chú giải.
- Giọt nước trên ống kính giữ nguyên ở cả những cảnh không hợp lý (camera bay trên cao vẫn có giọt nước).
- Không có nhãn "dựng lại 3D", không ghi nguồn, không có góc nhìn phía Nhật ngoài hình ảnh: kênh mình bắt buộc phải có.
- Không có lời đọc: phù hợp video ngắn trên Facebook, không phù hợp tập dài 18–20 phút trên YouTube.

## Mình đã có sẵn gì (Stage.tsx, kiểm tra 3/12/2026)
DOF theo độ sâu, bloom 2 tầng, tia nắng (`tRays`), ACES, split tone cream/slate, vignette, grain.
Nghĩa là pipeline hậu kỳ **đã có gần đủ**. Khoảng cách nằm ở **cách dùng**: phơi sáng, độ mở DOF ở cảnh cận, ánh sáng ban ngày hoặc ngược sáng,
đặt camera sát vật chủ đạo. Phần chưa có: dải letterbox, giọt nước hoặc bụi ống kính, lóa ống kính, sóng tròn trên mặt nước.

## Danh sách tối ưu để thử sau (backlog)
Đánh dấu khi đã thử, ghi kết quả và commit bên cạnh.

### A. Hình ảnh (rẻ, tác động lớn)
- [ ] **A1. Letterbox 2.39:1** cho cảnh 3D (prop `letterbox` trong `Stage` hoặc lớp phủ Remotion). Cần chủ kênh quyết:
      cả tập, hay chỉ cảnh 3D để phân biệt với ảnh lưu trữ. Kiểm tra nhãn và phụ đề không bị che.
- [ ] **A2. Phơi sáng:** mục tiêu YAVG ban ngày 85–110, ban đêm 75–90 (R3); đo mọi cảnh bằng `signalstats` trước khi gửi.
- [ ] **A3. Cận cảnh dùng DOF mạnh:** `aperture` lớn hơn và `focus` khóa vào chủ thể ở cảnh cận người hoặc máy; cảnh rộng giữ nét.
- [ ] **A4. Hiệu ứng ống kính có điều kiện:** giọt nước hoặc bụi chỉ khi camera ở sát mặt nước hay mặt đất; lóa và tia khi ngược sáng.
      Không bật ở camera trên cao (lỗi của họ).
- [ ] **A5. Tiền cảnh đi ngang** (người, cây, cột, cánh máy bay) sát ống kính, 1 lần mỗi 20–30 s, để có chiều sâu.
- [ ] **A6. Vật chủ đạo mỗi phần** (B-52, bệ SAM, cabin radar): một mô hình chi tiết cao, camera cận và thấp, nhìn lên.
- [ ] **A7. Bầu trời:** xem lại mây và cột khói cho đúng dạng thể tích, có bóng, uốn theo gió (R5/R6).
- [ ] **A8. Nổ trên nước hoặc đất:** sóng tròn lan ra, ánh lửa phản chiếu dài, mảnh văng (phần nổ lớn vẫn dùng lớp Blender, chạy `flash_check.py`).

### B. Chữ và nhãn
- [ ] **B1. Nhãn góc dưới 2 dòng** (dòng chính in hoa giãn chữ + dòng phụ nhỏ: giờ · ngày · số liệu) làm component dùng chung,
      theo bảng màu và font của kênh (Inter, hoặc Playfair khi có dấu).
- [ ] **B2. "Đồng hồ" xuyên tập:** giờ địa phương hiện ở mỗi mốc (ví dụ 19:40 → 20:05 → …) cho các đợt Linebacker II, có nguồn.
- [ ] **B3. Tiêu đề chữ có chân giãn rộng** cho thẻ chương, rút còn 2–2,5 s (họ để 4 s là chậm).

### C. Cấu trúc và nhịp
- [ ] **C1. Mở bằng cao trào** rồi quay về đầu câu chuyện; cảnh mở quay lại ở cao trào (ghép vòng tròn). Thử cho cold open b02.
- [ ] **C2. Cận người xen giữa các cảnh rộng** (phi công, kíp radar, kíp SAM): mỗi cảnh rộng ≤ 2 cảnh liên tiếp rồi cắt vào người.
- [ ] **C3. Mỗi cảnh máy bay có hành động** (thả bom, thả ngư lôi, bắn, rải chaff) như cảnh Kate (R18).
- [ ] **C4. Khoảng lặng có chủ đích** khoảng 1 s trước cú đánh lớn (đã có trong luật ≤ 3 s, chưa dùng có hệ thống).

### D. Âm thanh
- [ ] **D1. Kiểm tra stereo SFX của mình** (`tools/battle_sfx.py`): mục tiêu side thấp hơn tổng khoảng 8–12 dB như họ; nếu đang mono thì pan theo vị trí.
- [ ] **D2. Lớp trầm 20–100 Hz** cho nổ, động cơ B-52, pháo; cú dội âm trầm đúng khung hình vụ nổ.
- [ ] **D3. Nhạc nền có hài âm** (pad hoặc dây) chạy dưới giọng đọc −18 dB, lên ở thẻ chương (đã có luật, cần nguồn nhạc có giấy phép).

### E. Công cụ mới (đánh giá 3/12/2026, chủ kênh: "note vào, xem xét sau")
- [ ] **E1. WhisperX** (chạy trên máy, miễn phí, không tài khoản): lấy lời video đối thủ (xác nhận mục âm thanh ở trên: có giọng đọc hay không);
      canh giờ phụ đề và nhãn theo từng từ của file ElevenLabs; tự kiểm luật "giọng đọc không ngừng quá ~4 s"; kiểm cách đọc tên Việt.
- [ ] **E2. rembg**: tách người khỏi nền ảnh lưu trữ để làm parallax 2.5D. Chỉ dùng cho chuyển động, không thay nền, vẫn ghi nguồn ảnh gốc;
      ghi giấy phép công cụ và model vào `assets.csv` nếu cần.
- Không dùng: GSAP, Motion (chạy theo đồng hồ thật, Remotion cần tính theo khung); HyperFrames, Motion Canvas, Manim (trùng Remotion
  hoặc không hợp thể loại); auto-editor, LosslessCut (không có cảnh quay thô để cắt). Lottie chỉ cân nhắc cho biểu tượng nhỏ trên bản đồ,
  phải kiểm giấy phép. **video-use**: không dùng, vì có nguy cơ thành công cụ "tự động làm video" mà CLAUDE.md cấm.

### F. Mở rộng Blender (đánh giá 3/12/2026, chờ chủ kênh quyết)
Bối cảnh: một bình luận Facebook khuyên dùng Eevee thay Cycles, GPU + ít samples + khử nhiễu AI, hybrid với Three.js, render farm.
Nhận định: điểm nghẽn của mình không phải thời gian render mà là chất lượng khói, mây, ánh sáng (R3, R5, R6), chính là thế mạnh của Blender.
- [ ] **F1. Thử một cảnh chủ đạo của b02 Phần 4 bằng Blender Eevee** (Blender 4.2+), điều khiển bằng script Python trong `tools/blender/`.
      Nên chọn cảnh nhiều khói và mây (B-52 trên mây, bệ SAM phóng, Hà Nội đêm có lửa). Đặt cạnh bản Three.js, ghi thời gian render và
      dung lượng vào `docs/battle-3d-style.md`, chủ kênh xem rồi quyết.
- [ ] **F2. Nếu đạt:** Blender Eevee cho cảnh chủ đạo (khoảng 20–30% thời lượng), Three.js giữ bản đồ, cảnh đông người, cảnh cần đổi nhanh;
      ghép bằng `Plate` như lớp nổ hiện nay.
- Ghi chú kỹ thuật: máy là Mac, nên GPU qua Metal, khử nhiễu bằng OpenImageDenoise (OptiX chỉ chạy trên NVIDIA). Cycles chỉ cho vài khung cận đặc biệt.
- Không làm lúc này: cloud GPU hoặc render farm (cần tài khoản và trả tiền, chủ kênh phải tự làm; tập 18–20 phút chưa cần).

### Không làm theo họ
- Bỏ lời đọc (kênh mình lời đọc liên tục).
- Giọt nước ống kính ở mọi cảnh; giữ một cảnh gần đứng yên quá 3 s.
- Thiếu nhãn dựng lại 3D, thiếu nguồn, thiếu góc nhìn các bên.
