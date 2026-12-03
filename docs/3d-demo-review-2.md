# Review 2: bản trình diễn 3D Điện Biên Phủ (1/12/2026)

Bản xem: `remotion/out/review-input-60fps-720p.mp4` (2:28, 60 fps, 720p). Cách xem: 74 khung (2 s/khung), 8 dãy 12 khung liên tiếp
(dân công, kéo pháo, xung phong, chiến hào, pháo mở màn, ném bom), đo âm bằng ebur128, astats theo giây và theo dải tần
(<200 Hz / 300–3400 Hz), silencedetect, phổ. Không tính lại các lỗi đã sửa sau bản này (tay phải trên bao gạo, thẻ chỉ huy/thẻ ảnh, tiếng "kịch kịch").

**Kết luận:** Tiến bộ rõ so với review 1: mở đầu có pháo khai hỏa, bản đồ vây hãm có ký hiệu và mũi tên dễ đọc, chiến hào đào thật,
lựu pháo bánh lốp, cận cảnh tay, chuyển cảnh cắt. Nhưng chưa đạt mức Yarnhub: **người xem gần như không thấy mặt ai**, quân phục Việt Minh
đọc như hình nộm trần, hiệu ứng nổ còn "đồ chơi", và **âm thanh bị tiếng trầm lấn lời đọc**. Chuyển động người mượt, không thấy chân trượt rõ.

## Cao
1. **Không thấy mặt người** (37–52 s, 104–112 s, 128–132 s). Nón che mặt dân công (máy cao hơn đầu), lính kéo pháo nhìn từ trên xuống,
   xung phong vẫn quay sau lưng (đã yêu cầu ở review 1, mục 2). Chủ kênh đòi "người có khuôn mặt". Sửa: hạ máy xuống ~1,2–1,5 m, chếch 3/4 trước
   mặt (`cam.from/to` trong `ShotPorters`, `ShotHaul`, `ShotAssault`); thêm 1 cảnh cận bán thân 3–4 s có mặt (nghiêng nón lên `hatTilt`).
2. **Quân phục Việt Minh đọc như người trần** (44–52 s). Cả thân một màu xanh nhạt từ cổ tới cổ chân, không đường áo/quần, không nếp, chân trần.
   Sửa trong `dress` (`troops.tsx`): áo và quần hai tông khác nhau, viền cổ áo, túi ngực, ống quần xắn có mép, gợi nếp vải (normal map nhiễu),
   dép cao su/xà cạp; đa dạng màu bạc (3–4 sắc độ).
3. **Nhạc nền lấn lời đọc, cả mix nặng trầm.** Mỗi giây, năng lượng <200 Hz gần bằng toàn mix; dải lời nói (300–3400 Hz) thấp hơn 8–15 dB.
   Nhạc tạm hầu như chỉ có tiếng trầm (89–94 s: toàn mix −16 dB, dải lời −47 dB). Nhạc chỉ hạ 0,42→0,12 = **−10,9 dB** khi có lời
   (`sound.tsx`, `base = 0.42 - 0.3*duck`), không phải ~18 dB như CLAUDE.md. Sửa: `0.42 - 0.37*duck` (≈ −18 dB); highpass ~120 Hz cho nhạc và
   gió (`amb_*`) khi có lời; thay nhạc tạm bằng bài có dải trung (YouTube Audio Library). Trên loa điện thoại, nhạc hiện tại gần như không nghe thấy.
4. **Bản đồ Đông Dương (4–9 s):** lớp địa hình chỉ phủ một dải dọc, Lào/Thái/Miến bên trái hiện màu xanh đen như biển, mép phải cắt thẳng.
   Sửa trong `MapIndochina` (`MapScenes.tsx`): ảnh hillshade phủ hết khung ở mức zoom rộng nhất (hoặc mặt nạ đất liền tô màu đất).
5. **Chớp đầu nòng là đa giác trắng cạnh sắc** (≈1,0–1,3 s, khung mở màn quan trọng nhất), che nửa khung. Sửa trong `fx.tsx` (`Blast`/muzzle):
   dùng sprite mềm hình nón hướng theo nòng + plate `shell`, giảm kích thước ~50%, cường độ bloom thấp hơn. Ụ pháo: bao cát trông như gạch cam,
   tấm chắn pháo hình hộp; tăng chi tiết `Sandbag` (bo tròn, vải bố) và cho kíp pháo hiện rõ (2–3 người nạp đạn).

## Vừa
6. **Nổ ở cảnh xung phong (106–112 s) như cây bồ công anh đen**, cột khói xoáy ở 104–106 s như lốc xoáy. Sửa: plate Blender có lõi lửa,
   bụi đất nâu thay vì tia đen; bỏ/giảm `SmokeColumn` xoắn.
7. **Nội suy 60 fps tạo lỗi**: đạn vạch nhân đôi, chớp/tắt luân phiên từng khung (105–108 s); chớp mở màn vỡ khối. Sửa: render thẳng 60 fps
   cho các cảnh có hiệu ứng nhanh (assault, air, guns, open) hoặc `minterpolate mi_mode=blend` cho các đoạn đó; tracer kéo dài ≥3 khung.
8. **Đồi ném bom (112–120 s) là đảo nổi trên biển sương**, cây xếp lưới đều, máy bay chỉ là chấm đen (lặp review 1, mục 11). Sửa: đặt cảnh
   trên DEM thật (`DemTerrain` + `modElev`), rải cây bằng Poisson-disk, máy bay bay qua gần máy (≥15% chiều ngang khung) lúc thả bom.
9. **Lòng chảo 3D (96–104 s):** sông Nậm Rốm là đường gấp khúc thẳng như biểu đồ; đáy thung lũng một màu vàng nhiễu, ruộng không đọc ra; ghim
   cứ điểm là que trắng nhỏ không tên. Sửa trong `valleyFeatures.tsx`: làm mượt sông (Catmull-Rom, nhiều điểm), ô ruộng có bờ và màu xanh/nước,
   ghim to hơn kèm nhãn tên 3–4 cứ điểm chính khớp bản đồ.
10. **Bản đồ vây hãm 75–96 s: ~21 s không lời đọc**, chỉ tiếng tích tắc và tiếng trầm. Nhịp hụt. Thêm 1–2 câu lời (chủ kênh duyệt) hoặc rút ngắn còn ~12 s.
11. **Cận cảnh tay (40–44 s):** tấm phẳng xám vuông ở vai dân công (cạnh sắc, trông như thẻ dán); đầu tóc đen như mũ bơi. Kiểm vật đeo vai trong
    `TroopLineup {"close":true}`; thay bằng nón đeo sau lưng tròn hoặc bỏ.
12. **Xung phong:** lính tiền cảnh mang ba lô hộp phẳng chiếm 1/4 khung, mờ DOF; lính xa mờ như ma trong sương (`fogDensity: 0.004` quá dày).
    Giảm sương ~0,0015, đổi ba lô sang túi vải bo tròn, tránh để người tiền cảnh chắn khung.
13. **Tiếng xung phong lớn nhất video** (105–111 s ~ −11 dB RMS, cao hơn đoạn có lời ~10 dB) và chủ yếu là tiếng trầm: tiếng súng trường thiếu tiếng
    "chát". Trong `battle_sfx.py` thêm lớp tiếng nổ đanh 2–5 kHz cho `rifle.wav`; giảm `vol` cue rifle ~3 dB.

## Thấp
14. Cùng một `gun_close.wav` dùng cho mở màn, nổ xung phong, pháo phòng không và cảnh pháo: tạo 3 biến thể (pháo 105, cối, phòng không).
15. File chưa chuẩn hóa: −15,8 LUFS, true peak −0,6 dBTP. Bản giao phải qua bước loudnorm (−14 LUFS, TP −1,5).
16. Sân bay (120–128 s): núi nền đã có nhưng mờ và xa; cây thông hình nón không hợp Tây Bắc; mặt đất trống. Cây nhiệt đới, núi gần hơn.
17. Ánh sáng vẫn xám đục ở mọi cảnh (review 1, mục 13). Ít nhất một cảnh nắng xiên/hoàng hôn (cảnh pháo 132–144 s là ứng viên).
18. Lính Pháp chiến hào: rằn ri đọc như sọc vằn ngang; mẫu TAP 47 là vệt dọc. Chỉnh hướng texture rằn ri trong `dress`.

## Đã tốt
- Mở đầu bằng pháo khai hỏa có rung máy, ngày giờ máy đánh chữ; bản đồ vào sau.
- Bản đồ vây hãm: ký hiệu NATO, mũi tên vẽ dần, vòng vây co lại, ô ngày chạy theo mốc; mỗi khung chỉ một thứ đỏ.
- Màn so sánh lực lượng (≈15.000 / 50.000+) dạng chấm, có ghi "totals are approximate".
- Chiến hào đào thật, sương đã mỏng, camera trong hào: cảnh đẹp nhất video.
- Dân công: đi bên trái xe, tay nắm ghi-đông, bước khớp tốc độ (12 khung liên tiếp không thấy trượt chân); kéo pháo dây vai, ngả người.
- Chuyển cảnh 3D–3D bằng cắt, không còn người trong suốt. Không có thương vong, không cờ, chú thích "3D reconstruction" đầy đủ.
- Âm thanh: không có khoảng lặng hỏng (chỉ 1 s cuối), không clip, LRA 10,4 LU hợp lý.
