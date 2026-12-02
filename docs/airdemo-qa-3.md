# QA bản demo không chiến 3D đêm 18/12/1972 (AirDemo v3), lượt 3 (2/12/2026)

Người soát: agent QA độc lập, không sửa code. Bản xem: `remotion/out/airdemo-v3-1080.mp4` (2:28, 1080p30, 42 cảnh, không lời đọc).
Ảnh trích ở `remotion/out/qa-airdemo-v3/`:
- `every2s/` (1 khung mỗi 2 s) và `sheet01–05.jpg` (ảnh ghép, mỗi tấm 30 s);
- `seq/` gồm 12 khung liên tiếp ở 6 chỗ nhanh: `headon` 72,9 s, `break` 75,3 s, `scissors` 84,4 s, `missile` (migFire) 87,4 s, `evade` 90,0 s, `falling` 129,5 s;
- `still/<id>.png` (khung giữa mỗi cảnh, 1080p), `closeA/closeB.jpg`, `z_hands.png`, `z_pair.jpg` (cận cảnh).

Đo: luma trung vị từng cảnh (ffmpeg signalstats); âm thanh từng cảnh với nền là phân vị 20% RMS 100 ms, điểm nhấn là RMS 100 ms lớn nhất; EBU R128;
`tools/pacing_check.py`.

## 1. Kết luận

**Chưa gửi chủ kênh.** v3 tiến bộ rõ: có bản đồ, vụ trúng giờ đọc được là SAM, chủ thể to hơn ở phần lớn cảnh B-52, có khối không chiến 32 s
(11 cảnh 2,5–3,5 s, đối đầu, bẻ lái, cắt kéo), có vệt xoáy và vệt tốc độ, âm thanh khối không chiến đúng thứ bậc. Nhưng còn **7/14 cổng R không đạt**
(R1, R2, R6, R7, R9, R10, R12 một phần). Ba lời chê của chủ kênh mới sửa được một nửa:
- vệt xoáy có nhưng vẽ thành **đường trắng cứng như tia laser** và cục bông ở đầu cánh;
- máy quay **khóa chặt vào máy bay** nên lúc bẻ lái máy bay đứng yên trong khung, nhìn không thấy cơ động;
- `pacing_check` chỉ đạt **64%** (phút đầu 67%), vì phần lớn cảnh vẫn là "trời xám trên biển mây".

## 2. Cổng R1–R14

| # | Kết quả | Bằng chứng |
|---|---|---|
| R1 Tay trên vật | **KHÔNG ĐẠT** | radarRoom 20,3 s (`z_hands.png`): hai người ngồi đều xòe bàn tay **lơ lửng trên/sau vô lăng quay**, không nắm; người sau xòe tay giữa không khí |
| R2 Trang phục đúng thời kỳ | **KHÔNG ĐẠT** | Kíp radar mặc áo xanh trơn bó sát, đầu trọc, không cổ áo, cầu vai, thắt lưng hay mũ. Không tìm thấy dòng nguồn trang phục kíp tên lửa 1972 trong `sources*.md`/`visual-spec.md` |
| R3 Đủ sáng, chủ thể đủ to | Một phần | Luma trung vị mọi cảnh 58–131 (đạt). Chủ thể dưới 4% bề ngang: migClimb (MiG là chấm giữa trời sao, 3 s), scissorsWide (2 vệt + chấm), f4Evade (F-4 khoảng 1,5%), climbWide, cellWide, migDive |
| R4 Một thứ đỏ | Đạt, có ghi chú | Quân hiệu MiG đã giảm bão hòa. migTurn (`z_pair.jpg`): cánh đuôi ngang ánh **hồng cá hồi** cạnh lửa đốt sau. Nên chặn ánh lửa hắt lên cánh đuôi |
| R5 Khói/vệt thành chuỗi hạt | Đạt | falling (`seq/falling.jpg`): khói liền, nở dần. Flak hết cụm đen. Riêng **cục mây bông nhỏ trôi** trong escorts/headOn/migChase (cỡ đều, viền tròn) nhìn như dán vào |
| R6 Vệt như nét cứng | **KHÔNG ĐẠT** | Vệt xoáy ở break, migTurn, scissorsClose, f4Evade, escorts là **2 đường trắng đều bề, sáng đều, dài hàng trăm mét, không mờ, không tan** (`seq/evade.jpg`, `seq/break.jpg`). Vệt SAM ở hitApproach/burstWide là nét 1–2 px. Vệt tốc độ nhìn như mưa hay sao băng |
| R7 Mặt đất trống, phẳng | **KHÔNG ĐẠT** | roofRumble (`closeB.jpg`): nhà hộp, **vệt trắng giữa hai nhà vẫn còn** (lỗi từ QA-1), cây giờ là lá cắt phẳng kiểu khác hẳn phần còn lại. samSlew: 70% khung đen, bờ đất trơn |
| R8 Chỉ xem ảnh tĩnh | Không kiểm được quy trình | Lượt QA này đã xem 6 chuỗi 12 khung. Không thấy nháy hay giật, nhưng thấy lỗi "chuyển động không đọc được" (break) mà ảnh tĩnh không bắt được |
| R9 Vẽ thứ không có nguồn | **KHÔNG ĐẠT** | (a) `twoRows` bật đèn hành trình B-52 dựa vào **H1**. H1 là lời Phạm Tuân về **đêm 27/12**, và chính dòng H1 ghi "B-52 bật đèn? phía Mỹ cần kiểm", nên không dùng cho đêm 1. (b) Khối không chiến MiG-21 và F-4 hộ tống 19:44–19:46 đêm 18/12 **không có dòng nguồn** (chỉ có U29: xạ thủ đuôi Turner đêm 1, DF3: đêm 28/12). Giờ 19:44 trên `ClockBar` là giờ quả SAM đầu tiên (V4), không phải giờ không chiến |
| R10 Cảnh giống nhau, chậm | **KHÔNG ĐẠT** | `pacing_check`: **64%**, phút đầu **67%** (ngưỡng 85/90). Khoảng 25/42 cảnh cùng bảng màu xám xanh, đường chân trời mây giữa khung |
| R11 Nhãn | Đạt | "not to scale" có ở cellWide, deckPunch, climbWide, miss, flak, escorts, hitApproach, burstWide, panorama; thước độ cao ở 5 cảnh rộng |
| R12 Thứ bậc âm thanh | Một phần | Khối không chiến tốt: headOn 13 dB, break 16, migFire 19, f4Evade 21, tailGun 24. Chưa đạt ≥ 8 dB: chase 5,0 / side 4,4 (drone −13 dB quá to), escorts 2,7, migChase 2,1, scissorsClose 4,8, migTakeoff 5,7, bombString 3,4, roofRumble 6,4 (nền đêm −13,4). **Vụ trúng** burstWide nhấn −7,5 dB, to thứ 4 cả phim (sau samLaunch −5,9, f4Evade −6,2, roofRumble −6,9): trái luật "chỉ là tiếng thud xa". Tổng −13,6 LUFS, true peak −1,3 dBTP (đạt) |
| R13 Brief agent | Không áp dụng cho QA | Cần builder xác nhận từng cổng trong báo cáo |
| R14 QA trước khi gửi | Đang thực hiện | Bản này là QA đó. Chỉ gửi sau khi sửa mục 5 |

## 3. Trạng thái 12 mục của QA-1

| # | Mục QA-1 | Trạng thái v3 |
|---|---|---|
| 1 | Chủ thể đủ to ở cảnh rộng | **Một phần.** chase, side, size, bayDoors, bombString đạt. cellWide, climbWide, migClimb, scissorsWide, f4Evade vẫn là chấm |
| 2 | Vụ trúng đọc được là SAM | **Đã sửa.** hitApproach cho vệt SAM lên tới cell; burstWide vệt gặp máy bay; falling có khói liền |
| 3 | Mây nhìn từ dưới như ban ngày | **Chưa sửa.** roofSiren, trailUp, roofRumble: mặt dưới mây vẫn sáng lốm đốm |
| 4 | Hà Nội mặt đất thô | **Chưa sửa.** Nhà hộp, vệt trắng giữa nhà; cây đổi sang lá cắt phẳng (lệch phong cách) |
| 5 | Đa dạng hình phần trên mây | **Một phần.** Có thêm bản đồ, size, ptt, tailGun và khối không chiến, nhưng pacing vẫn 64% |
| 6 | Thứ bậc âm thanh | **Một phần.** Hết drone chạm trần, có limiter. Cảnh tiếp cận và vài cảnh không chiến vẫn chênh dưới 8 dB |
| 7 | Một-đỏ MiG, đèn hành trình | **Một phần.** Quân hiệu đã giảm. Đèn hành trình vẫn bật, nguồn sai đêm (R9) |
| 8 | Flak ban đêm, tracer thấp | **Đã sửa.** Hết khói đen; roofRumble có tracer vàng bắn lên |
| 9 | Chaff thấy được | **Đã giải quyết bằng cách bỏ cảnh** |
| 10 | Tổ bay B-52 là người | **Chưa đạt.** cockpit: kính buồng lái thành "lồng" crôm phát sáng, không thấy mũ bay; mũi vẫn tròn như điếu xì gà. Kíp radar thấy được mặt, nhưng tay và áo lỗi (R1, R2) |
| 11 | Dải màu, vật lạ | **Một phần.** Có grain, hết dải màu. trailUp **vẫn còn khối đen ở góc trên phải** (`z_pair.jpg`) |
| 12 | Bản đồ, ReconTag | **Đã sửa.** Bản đồ 5 s có vòng SAM, đường cell, nguồn OSM; nhãn đủ |

## 4. So với lời chê của chủ kênh

| Lời chê | v3 | Còn thiếu |
|---|---|---|
| Ít cảnh căng thẳng | Có chuỗi 32 s, cắt 2,5–3,5 s, đồng hồ hai thành phố, tiếng nổ | Hiếm khi thấy **mối đe dọa và nạn nhân trong cùng khung**. migFire: không phân biệt được quả R-3S với lửa đốt sau (vệt trắng từ đuôi MiG, đám khói tròn). f4Evade: F-4 1,5% khung, không thấy tên lửa. Đối thủ (Yarnhub) luôn có tiền cảnh là kẻ đuổi và hậu cảnh là kẻ bị đuổi |
| Tiêm kích không cơ động | Đường bay có roll, kéo, cắt kéo | Máy quay `PoseCam` bám cứng theo máy bay: break 12 khung liền **máy bay đứng yên, chỉ nghiêng sẵn**, mây trôi chậm. Đối đầu: MiG lướt qua nhỏ ở góc trên trái, không lấp khung; F-4 đứng giữa khung suốt. Cần máy quay trễ, vượt, lia theo, để người xem thấy máy bay **xoay trong khung** |
| Không có vệt xoáy | Có `Vortices` và vapour cánh | Vệt là đường cứng đều bề (R6). Vapour trên cánh là mảng trắng loang như tuyết phủ (`closeA.jpg`, escorts). Thật ra vapour là màn mỏng sát mặt trên cánh khi kéo g, mờ dần ra sau; vệt đầu cánh mảnh ở gốc, xoắn và tan sau khoảng 0,3–0,6 s |
| Cảm giác chậm | Có `SpeedField`, rung máy, mây lướt ở scissorsClose (tốt nhất) | Vệt tốc độ giống mưa; cục mây bông trôi chậm, cỡ đều; pacing 64% |

## 5. 10 việc sửa còn lại, theo thứ tự tác động

1. **Vệt xoáy và vapour đúng vật lý** (`components/battle3d/air/fighters.tsx`, `Vortices` và vapour cánh). Vệt dùng ribbon có alpha giảm theo tuổi
   (0,6 → 0 trong ~0,5 s), rộng dần 0,1 → 0,6 m, có nhiễu xoắn, chỉ hiện khi g > ~4, và đứt khi thả cần. Vapour cánh là lớp sprite mỏng bám mặt trên
   cánh, nhấp nháy theo g, không phủ mảng trắng lên vỏ. Kiểm bằng 12 khung `seq/break` và `seq/evade`: không còn nét thẳng dài.
2. **Máy quay cơ động** (`episodes/b02/demo/shotsCombat.tsx`, các `cam` trong ShotBreak, ShotMigTurn, ShotScissorsWide, ShotF4Evade, ShotHeadOn).
   Camera theo có trễ (lerp 0,15–0,3 s) và **không lăn theo máy bay**, để thấy máy bay lật 90° rồi kéo. Đối đầu: MiG phải lấp ≥ 30% khung trong 3–4 khung lúc lướt qua.
   scissorsWide: FOV hẹp hoặc lại gần đến khi mỗi máy bay ≥ 4% bề ngang.
3. **Mối đe dọa và mục tiêu trong một khung** (`shotsCombat.tsx` ShotMigFire, ShotF4Evade; `fighters.tsx` `AirMissile`). Tên lửa có thân thấy rõ, vệt
   khói xám mờ dần (không phải lõi trắng đặc), vệt cong theo hướng F-4. f4Evade: máy quay sau tên lửa nhìn về F-4 đang bẻ lái, F-4 ≥ 8% khung, kèm flare hoặc chaff nếu có nguồn.
4. **Nguồn cho khối không chiến và đèn B-52** (`episodes/b02-hanoi-1972/sources*.md`, `AirDemo.tsx` `twoRows`, `ClockBar`). Tìm nguồn MiG và F-4 đêm 18/12
   (cả hai phía). Nếu không có: gắn khối này với đêm có nguồn (DF3, 28/12) và đổi đồng hồ, hoặc ghi "illustrative". Tắt đèn hành trình ở đêm 1 đến khi có nguồn Mỹ.
5. **Kíp radar: tay nắm vô lăng, áo đúng 1972** (`air/sam.tsx` `RadarCabin` và cảnh radar-room trong lab SAM). Thêm `reach` tới anchor trên vành vô lăng
   (gate R1, SKILL lỗi #9); trang phục theo nguồn mới (áo quân phục cổ bẻ, có túi, mũ cứng hoặc mũ mềm) ghi vào sources trước khi vẽ.
6. **Đa dạng hình cho pacing ≥ 85%** (`AirDemo.tsx` `AIR_SHOTS`). Thay khoảng 6 cảnh "mây xám" bằng các góc nhìn khác: mặt đất có lửa, cận buồng lái, chiến hào SAM,
   tracer thấp, nhìn từ trên xuống thấy chớp dưới mây, tiền cảnh cánh B-52. Đổi màu theo nguồn sáng (cam lửa, xanh trăng). Đo lại bằng `pacing_check`.
7. **Hà Nội mặt đất** (`air/hanoi.tsx` `GroundView`, `demo/shotsGround.tsx` `ShotRooftop`). Vá vệt trắng giữa nhà; mái ngói, cửa chớp, ban công, dây điện;
   cây cùng kiểu với cây ở cảnh SAM, không dùng lá cắt phẳng; mặt dưới mây ban đêm tối đi ~70% (`air/sky.tsx`), chỉ sáng khi có `LightEvent`.
8. **Âm thanh** (`demo/sound.tsx`). Drone ở chase/side giảm ~5 dB; air_wind ở escorts/migChase/scissorsClose giảm 6 dB để jetpass và ab nổi lên ≥ 8 dB;
   bombString cần tiếng giá bom rõ; **air_burst ở burstWide giảm ~6 dB, lọc thấp** (thud xa, đúng luật cân bằng).
9. **Buồng lái B-52 và tổ bay** (`air/b52.tsx` mũi và kính, `demo/shotsAir.tsx` `ShotCockpitExt`). Khung kính phẳng nhiều ô theo ảnh B-52D, mũi có
   radome bầu, ánh đồng hồ hổ phách sau kính, 2 mũ bay chung chung ở 40% độ sáng. Bỏ "lồng" crôm phát sáng.
10. **Hoàn thiện nhỏ.** Khối đen góc trên phải ở trailUp (near-plane hoặc vật thể); ánh lửa đốt sau hắt hồng lên cánh đuôi ngang MiG (`fighters.tsx`
    `Afterburner` light distance); cục mây bông trong không chiến (`SpeedField`/`sky.tsx`) cần cỡ và độ mờ khác nhau, trôi theo tốc độ thật; lưới
    tấm vỏ MiG đều như giấy kẻ ô, nên giảm tương phản.

## 6. Ghi chú cân bằng
- Thứ tự đúng luật: bom → mặt đất ngay; vụ trúng rộng, xa, thời gian thật, kết bằng dù; súng đuôi chỉ bắn, không có đích; trong không chiến không ai trúng.
- Thẻ cuối "of 11 (U.S. count) · of 12 (Vietnamese count)" giữ được cân bằng.
- Khối không chiến dài 32 s, trong đó MiG được dựng như phía chủ động (cất cánh, leo, đuổi, bắn). Khi có lời đọc, cần nói rõ không ai trúng và mỗi phía tuyên bố gì,
  nếu không người xem dễ đọc thành "MiG thắng".
