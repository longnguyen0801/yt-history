# Soát lần 3: chú giải bên (cờ) và nhãn 3D (2/12/2026)

Phạm vi: `SideLegend`/`MiniFlag`/`DBP_SIDES` (`map/mapKit.tsx`, dùng ở `MapIndochina`, `MapSiege`) và `ReconTag` (`DbpDemo.tsx`).
Ảnh kiểm: `out/stills/b0–b3, a1–a2, legend_zoom, recon, r1–r2` và hai ảnh mới `out/stills/chk-mapB-130.png`, `chk-mapB-195.png`
(cảnh mapB, khung 130 = 4,3 s; 195 = 6,5 s). Mức: **Cao** = phá luật CLAUDE.md, **Vừa** = người xem dễ hiểu sai hoặc không đọc được, **Thấp** = nên sửa.

1. **Cao: cờ trùng mũi tên đỏ, khung có hai thứ đỏ.** Cờ hiện từ 1,2 s đến 6,8 s của mapB (`flagK`), mũi tên Béatrice đỏ 3,4–5,0 s,
   mũi tên Gabrielle đỏ từ 6,2 s. `chk-mapB-130.png` cho thấy rõ: hai lá cờ + mũi tên đỏ cùng khung. Ảnh b1 (3,3 s) và b3 (6,0 s) rơi đúng
   khe trống nên không lộ. Bộ đếm `reds` không tính cờ nên `console.warn` im lặng.
   Sửa: cho cờ tắt hẳn trước `ev.mar13` (vd. `1 - fs(ev.mar13 - 0.5, ev.mar13 - 0.1)`; cờ vẫn được ~1,7 s, đủ nếu dời lên sớm hơn, xem mục 2),
   hoặc dời `ev.units` sớm hơn; và thêm `red(flagK > 0.05)` vào bộ đếm để lần sau tự báo.

2. **Vừa: cờ không hiện ở "lần đầu" hai bên xuất hiện.** Chú giải xuất hiện trước ở mapA (`MapIndochina`, không có `flagK`), cờ chỉ hiện ở mapB,
   tức lần thứ hai. Nghiên cứu đối thủ (mục 2) và SKILL ghi "lần đầu hai bên cùng lên bản đồ". mapA có chấm đỏ Điện Biên Phủ nhấp nháy nên không
   thể thêm cờ mà giữ luật một thứ đỏ ở mọi lúc.
   Sửa (chọn một): (a) mapA hiện cờ ~4 s ở đoạn trước khi chấm đỏ ĐBP lên (chấm ĐBP dùng màu kem trong lúc đó); hoặc (b) giữ như hiện tại
   nhưng sửa chữ trong SKILL/nghiên cứu đối thủ thành "lần đầu ở bản đồ vây hãm".

3. **Vừa: chữ chú giải quá nhỏ ở 720p.** Dòng phụ 16 px, dòng số quân 16 px, dòng chú thích cờ 15 px (1080p) → ~10–11 px ở 720p
   (xem `legend_zoom.png` thu nhỏ: dòng "French, Legion, ..." và "Flags: ..." gần như không đọc được trên điện thoại). Tên bên 22 px → ~15 px, tạm đạt.
   Sửa: dòng phụ và chú thích cờ ≥ 20 px, số quân ≥ 20 px; nếu chật thì rút dòng phụ (mục 5) thay vì giảm chữ. Cờ 44 px (2,3% bề ngang) giữ được.

4. **Vừa: dòng số quân hiện quá ngắn và hai bên lệch nhau.** `garrisonK` ~1,4–3,0 s, `vmK` ~2,6–3,8 s: mỗi dòng ~1,5 s, trùng lúc cờ và chú thích
   cờ cũng đang hiện, hộp chú giải dài ra rồi co lại (giật). Hai dòng lại khác đơn vị đếm: "4 INFANTRY DIVISIONS + 1 HEAVY DIVISION" vs
   "12 INFANTRY BATTALIONS · 13 MARCH", người xem không so được.
   Sửa: mỗi dòng ≥ 3 s (đủ đọc hai lần); hoặc bỏ số khỏi chú giải vì cảnh `mapForces` ngay trước đã so quân số bằng chấm (F4, F5).

5. **Vừa: "4 INFANTRY DIVISIONS" chưa khớp nguồn và khung hình.** F1 ghi 304 **chỉ có một phần** ở ĐBP (Peccavet: 3 tiểu đoàn). Trên bản đồ lúc dòng
   này hiện chỉ có ba ký hiệu bộ binh 308, 312, 316 (304 lên muộn ở Isabelle) → người xem đếm thấy 3.
   Sửa: "308, 312, 316 + PART OF 304 · 351 HEAVY" hoặc "3½ INFANTRY DIVISIONS + 1 HEAVY", và hiện ký hiệu 304 cùng lúc.

6. **Thấp–Vừa: hai dòng phụ không cùng kiểu.** Việt Minh được tên chính thức ("People's Army of Vietnam"), phía Pháp được liệt kê thành phần.
   Thành phần đúng nguồn (F3; Pentagon Papers F4: 5.480 người Việt trong 15.105), từ ngữ trung tính. Nhưng không song song: một bên là "tên quân đội",
   một bên là "đa quốc tịch", dễ đọc thành ẩn ý. Sửa: cùng một kiểu cho cả hai, vd. VM: "People's Army of Vietnam (Democratic Republic of Vietnam)";
   Pháp: "French Far East Expeditionary Corps: French, Legion, North African, Vietnamese, Thai units" (cần thêm nguồn V cho tên CEFEO),
   hoặc rút gọn cả hai về tên. Ở mapA nhãn "VIỆT MINH (PEOPLE'S ARMY OF VIETNAM)" lặp lại đúng chữ trong chú giải: bỏ phần trong ngoặc (ít chữ).

7. **Thấp: hình ngôi sao cờ VNDCCH có thể là kiểu sau 1955.** `MiniFlag` dùng sao tỉ lệ trong/ngoài 0,4 (sao nhọn chuẩn). Cờ 1945–55 có sao cánh
   bầu hơn; bản sửa 30/11/1955 mới làm sao nhọn. U4 chỉ có nguồn cho "cờ đỏ sao vàng từ 1945", chưa có nguồn cho hình sao.
   Sửa: tìm nguồn (Hiến pháp 1946 / Sắc lệnh 1945 và văn bản sửa 1955) rồi chỉnh bán kính trong (~0,5) nếu đúng; hoặc ghi trong U4 rằng cờ vẽ ở
   kích thước 44 px không phân biệt được hai kiểu. Ngoài ra nghiên cứu đối thủ tự mâu thuẫn ("giảm bão hòa ~50%" và "cờ không đổi màu"): ghi rõ
   giảm bão hòa là chấp nhận được, không đổi bố cục.

8. **Thấp: chồng chữ ở mapB (thấy trong `chk-mapB-130.png`).** Đường gạch cầu hàng không cắt ngang "DAY 1 OF 56"; biểu tượng máy bay chạy dưới
   chữ footer góc phải dưới; nhãn "ÉLIANE" bị ký hiệu tiểu đoàn đè một phần. Footer 17 px, độ mờ 0,55 → ~11 px ở 720p, khó đọc.
   Sửa: dừng đường cầu hàng không ở mép trước ô ngày, hoặc ẩn nó khi `DayCounter` lên; nhãn Éliane dời xuống/ra phải; footer ≥ 20 px, độ mờ 0,75.

9. **Thấp: `mapForces` không có `SideLegend`.** SKILL ghi "mọi khung bản đồ có `SideLegend`". Cảnh có tiêu đề màu cho mỗi bên nên đủ hiểu.
   Sửa: ghi ngoại lệ vào SKILL ("thẻ so quân số dùng tiêu đề màu thay chú giải"), không cần thêm chú giải.

10. **Vừa: `ReconTag` đủ để công khai, nhưng dễ đọc chưa tốt và có khe hở.**
    - Trong bản dựng nối liền, mỗi cảnh 3D (10 cảnh: open, porters, hands, haul, valley, assault, air, drop, trench, guns) đều có nhãn ở 0,13–4,2 s,
      nên người xem không đi quá ~8 s mà không thấy nhãn: đủ cho luật CLAUDE.md đã sửa. Ở cảnh cắt cứng (`cut: true`) nhãn bật lại mỗi lần cắt,
      cảnh ngắn như `hands` (5,5 s) có nhãn 64% thời gian: hơi rối mắt.
    - Chữ 18 px, kem độ mờ 0,8, bóng nhẹ → ~12 px ở 720p; trên trời sáng hoặc đồi sáng (`recon.png`) độ tương phản thấp.
    - Khe hở: clip cắt ra làm Shorts hoặc người xem tua vào giữa cảnh (vd. cảnh nổ có lớp Blender `Plate` trông khá thật) sẽ không thấy nhãn.
    Sửa: chữ ≥ 22 px, bóng `0 1px 4px rgba(0,0,0,0.9)` hoặc dải nền mờ; giữa hai cảnh 3D liền nhau (không có bản đồ xen giữa) giữ nhãn liên tục qua
    điểm cắt thay vì tắt rồi bật; khi cắt Shorts thì để nhãn suốt clip (ghi vào SKILL). Điều kiện `s.id === "commanders"` trong `DbpDemo` là thừa
    (không có cảnh nào tên đó): bỏ, hoặc đổi thành cờ `noRecon` trên `Shot` để rõ cảnh nào không phải 3D.

Điểm đạt: cờ vẽ bằng code, có dòng chú thích tên cờ và năm, cờ chỉ ở chú giải (không gắn lên đơn vị), mờ đi chỉ còn ô màu; tên có dấu
("VIỆT MINH", "ĐIỆN BIÊN PHỦ") dùng Inter/Playfair đúng luật; chú giải góc trên trái không đè ô ngày và footer; nhãn 3D không đè nhãn cứ điểm.
