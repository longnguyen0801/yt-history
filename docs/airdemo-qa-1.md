# QA bản demo không chiến 3D đêm 18/12/1972 (AirDemo) — lượt 1 (2/12/2026)

Người soát: agent QA độc lập (không sửa code). Bản xem: `remotion/out/airdemo-1080.mp4` (2:16, 1080p30, 29 cảnh).
Cách xem: 3 khung mỗi cảnh (đầu/giữa/cuối), 8 khung liên tiếp ở 6 chỗ nhanh (phóng SAM, MiG lướt, flak, súng đuôi, vụ trúng,
thả bom); ảnh nằm ở `remotion/out/qa-airdemo/` (`shot/pair_*.png`, `mo2/*.png`). Âm thanh: đo RMS/peak từng cảnh, EBU R128,
đối chiếu bảng cue `sound.tsx`. Đối thủ: storyboard công khai (không tải video) của The Operations Room *Linebacker II*
(aShr8VCCAOM), Dark Skies *Inside the Most Intense Air Raid in History* (y42_pK5xEik), Yarnhub *Yamato's Final Battle*
(dLR3UOdTJLU, phần không kích 2:30–6:00).

## 1. Kết luận chung (5 dòng)
1. Nền kỹ thuật tốt (biển mây raymarch đẹp, MiG cận cảnh và cất cánh đạt chuẩn, chuỗi phóng SAM có khoảng lặng trước khi đánh lửa), nhưng **khoảng 12/29 cảnh người xem không đọc được trong 1 giây** chuyện gì đang xảy ra: chủ thể là chấm vài pixel trên biển mây xám.
2. **Hình đơn điệu:** khoảng 15 cảnh có cùng một khung (trời đen phía trên, mây xám xanh phía dưới, một vệt trắng). Cắt cảnh 4,7 s một lần là đủ nhanh, nhưng mắt thấy như một cảnh kéo dài, nhất là 61–74 s và 104–136 s. pacing_check báo 15% là đúng với cảm nhận.
3. **Mặt đất và Hà Nội còn thô** (nhà hộp, cây khối cầu, mây nhìn từ dưới như nhiễu ban ngày, trời bị vạch dải màu), dưới chuẩn "chi tiết, đẹp" của chủ kênh. Cảnh "tổ bay như con người" không có người nào.
4. **Cân bằng:** thứ tự cảnh đúng luật (bom → mặt đất ngay, vụ bắn đang tranh cãi chỉ dựng lúc bắn), nhưng chuỗi MiG → súng đuôi → **vụ trúng mà gần như không thấy vệt SAM** khiến người xem dễ hiểu là MiG hoặc xạ thủ bắn rơi B-52. Như vậy hình đã trả lời một câu hỏi đang tranh cãi. MiG cận cảnh để quân hiệu đỏ bão hòa và số bort đỏ: 2 thứ đỏ trong một khung.
5. **Âm thanh** đủ to (−13,9 LUFS) nhưng ngược thứ bậc: tiếng nền (drone, buồng lái) chạm trần −1,5 dBFS suốt, còn tiếng phóng, nổ, vụ trúng không nổi lên. Chưa nên gửi chủ kênh: sửa ít nhất mục 1–6 dưới đây trước.

## 2. Từng cảnh

Cột "1 s?": người xem mới có hiểu cảnh trong 1 giây không (Có / Một phần / Không).

| # | Thời điểm | Cảnh | 1 s? | Được | Lỗi | Sửa |
|---|---|---|---|---|---|---|
| 1 | 0:00–0:05.5 | title | Một phần | Biển mây đêm đẹp, thẻ ngày Special Elite đúng luật | Không có máy bay, không có sự kiện; 5,5 s chỉ có mây | Cho cell B-52 hoặc vệt contrail vào khung từ giây 2; hoặc rút còn 3,5 s |
| 2 | 0:05.5–0:11 | cellWide | Không | Đúng ý "nhỏ trên biển mây" | B-52 dưới 1 px, chỉ thấy 2 vệt contrail mờ; ReconTag nằm đè lên vùng tối | Dùng `Glows` minPx (như mig-sees-cell) cho ánh trăng phản trên thân hoặc đầu contrail; FOV 34 → 24; contrail sáng hơn ở đầu vệt |
| 3 | 0:11–0:15 | chase | Có | B-52 rõ, contrail, đèn động cơ | Máy bay chỉ chiếm khoảng 25% bề ngang, đứng yên giữa khung | Lại gần hơn hoặc cho máy quay trôi ngang; thêm cái cánh của máy bay số 2 làm tiền cảnh |
| 4 | 0:15–0:19.5 | side | Có | Cảnh B-52 đẹp nhất, đuôi D cao, thùng dầu đầu cánh | Rằn ri phẳng như đồ chơi, không đường ghép tấm, không bóng; phần đen bóng ở hông không phản trăng | Thêm normal map ghép tấm, specular cho sơn đen bóng (visual-spec 1.3) trong `air/b52.tsx` |
| 5 | 0:19.5–0:23.5 | chaff | Không | F-4 đúng hình | **Không thấy chaff**; F-4 nhỏ, đứng yên 4 s, không có gì xảy ra | `ChaffCloud` (b52.tsx): hạt lấp lánh theo góc trăng (glint), 1–2 px minPx, kéo dải dài phía sau; máy quay gần hơn (−38,9,−62 → −20,4,−35) |
| 6 | 0:23.5–0:27.5 | radarRoom | Có | Mã màu xanh lá đúng phe, một đèn đỏ | Người quay lưng, đầu tròn không có tai, tóc hay mặt; "generic figures" nhưng trông như ma-nơ-canh | Góc qua vai 3/4 thấy nửa mặt (mặt chung chung theo SKILL), tay trên núm vặn |
| 7 | 0:27.5–0:31 | scope | Có | Nhiễu rồi 3 điểm hiện ra: kể chuyện tốt | Ổn | Giữ |
| 8 | 0:31–0:35 | bellyMoon | Một phần | Bóng B-52 trước trăng | Trăng là đốm trắng sát thân, đọc thành đèn trên máy bay; kiểm che khuất | Đặt trăng xa bóng máy bay ≥ 1 sải cánh, hoặc cho bóng máy bay cắt qua đĩa trăng hẳn |
| 9 | 0:35–0:40.5 | roofSiren | Không | Còi báo động là ý hay | 60% khung là mây nhìn từ dưới: sáng, lốm đốm, trông như ban ngày; một khối đen phẳng (nhà) chiếm bên phải; không thấy mái nhà nào | Hạ độ sáng mặt dưới biển mây ở `sky.tsx` (ban đêm mây từ dưới gần như đen, chỉ sáng khi có chớp); máy quay thấp sau lan can hoặc mái ngói làm tiền cảnh |
| 10 | 0:40.5–0:44.5 | samSlew | Một phần | Bệ phóng xoay, tên lửa rõ | Trời bị **vạch dải màu** rõ; 60% khung đen kịt | Thêm dither hoặc grain trước lượng tử 8 bit (Stage grading); nâng ánh trăng lên đất ruộng |
| 11 | 0:44.5–0:49 | cockpit | Một phần | Mũi B-52 | Không có người (luật cân bằng số 3 không đạt); ánh buồng lái là một đốm trắng; mũi tròn như điếu xì gà, không có kính buồng lái thật | Làm khung kính và ánh đồng hồ màu hổ phách; 2 mũ bay chung chung thấy qua kính ở 40% độ sáng (đủ là "người", chưa cần mặt) |
| 12 | 0:49–0:53.5 | samLaunch | Có | Lặng 0,5 s rồi đánh lửa, khói cuộn: cảnh mạnh nhất | **Cột sáng dọc** phía dưới (phản chiếu nước) đọc như lỗi ống kính; cây hình trụ thô | Giảm phản chiếu dọc, làm nhòe ngang; thay cây trụ bằng tre hoặc cây có tán |
| 13 | 0:53.5–0:57.5 | trailUp | Một phần | Vệt lên mây, chân trời cháy cam | Mây từ dưới lại sáng lốm đốm; một **tam giác đen ở mép phải** (vật cắt near-plane) | Sửa near/vị trí máy quay; cùng sửa mây như cảnh 9 |
| 14 | 0:57.5–1:01.5 | deckPunch | Một phần | Mây sáng ấm từ trong khi tên lửa xuyên qua: đẹp | Tên lửa là một nét mảnh; không thấy mục tiêu ở đâu | Cho cell B-52 ở 1/3 trên (luật "nối hai bên trong một khung") |
| 15 | 1:01.5–1:05.5 | climbWide | Không | Ý tưởng rộng | **Không thấy máy bay ở đầu 3 vệt contrail** (giống lỗi PoseCam t0); vệt SAM là một **cột sáng đặc** (giống lỗi A6, đọc như đèn pha) | Kiểm t0 và cell có nằm trong khung không; vệt khói SAM mờ dần theo tuổi như `Contrail`, lõi sáng chỉ ở đầu |
| 16 | 1:05.5–1:10 | miss | Một phần | Có quả trượt (điểm mình hơn đối thủ) | B-52 khoảng 3% bề ngang, nổ nhỏ ở xa; không thấy là "trượt" | Góc gần hơn: tên lửa bay qua sau đuôi, tự hủy cách khoảng 300 m, thấy rõ khoảng trống |
| 17 | 1:10–1:14 | flak | Không | — | Cụm khói **đen** trên mây trăng trông như vết bẩn; ban đêm chỉ thấy chớp (visual-spec 5); máy bay là chấm | `FlakBarrage` (sam.tsx): chớp trắng cam 2–3 khung + khói xám sáng do trăng rọi; ít hơn (100 mm thưa); máy quay gần cell |
| 18 | 1:14–1:18.5 | bayDoors | Có | Bụng đen, cửa khoang mở | Rất tối (đen trên xanh than) | Ánh trăng rim mạnh hơn hoặc chớp SAM xa chiếu lên bụng (visual-spec: "chớp phản chiếu lên bụng đen bóng") |
| 19 | 1:18.5–1:22 | bombString | Không | — | Máy bay nhỏ góc trên, không thấy chuỗi bom; nửa dưới khung trống | Máy quay dưới-sau gần hơn: chuỗi bom chiếm giữa khung, lấp lánh trăng |
| 20 | 1:22–1:26 | cityFlashes | Một phần | Chuỗi chớp xuyên mây: đọc được "bom rơi" | Dải đen cong (sông?) **nằm trên mặt mây** như vết mực; lưới phố hiện qua mây quá đều | Sông vẽ dưới mây với opacity theo độ dày mây; làm mờ lưới OSM |
| 21 | 1:26–1:31.5 | roofRumble | Một phần | Trời cháy cam là cảm xúc đúng | **Nhà hộp, cây cầu thô** (dưới chuẩn); một **vệt trắng sáng giữa các nhà** (mặt đường hở hoặc thiếu đất) | `GroundView` (hanoi.tsx): mái ngói, ban công, dây điện, cửa chớp; vá mặt đất; ánh cháy đỏ cam lên tường |
| 22 | 1:31.5–1:35.5 | migTakeoff | Có | Đẹp: đốt sau, đường băng, đèn | Ổn | Giữ |
| 23 | 1:35.5–1:38.8 | migPass | Có | Cận cảnh MiG-21 chi tiết, chuyển động mượt | Quân hiệu đỏ bão hòa + **bort đỏ + lửa cam** (luật một đỏ); 2 khung đầu có **2 đốm lửa** (đuôi + dưới cánh) | Giảm bão hòa quân hiệu (visual-spec 0, 2.4), bort đỏ trầm hoặc đen; sửa đốm phụ ở `Afterburner` |
| 24 | 1:38.8–1:44.3 | twoRows | Không | Ý "MiG thấy hai hàng" hay | 6 chấm đèn trên nền đen, không ai biết là B-52; **đèn hành trình B-52 bật không có nguồn** (đêm chiến dịch có tắt đèn không?) | Xem mục 3.7; dùng bóng máy bay che sao + contrail sáng trăng thay đèn; MiG chiếm 1/3 dưới (kiểu Made Unseen) |
| 25 | 1:44.3–1:48.3 | tailGun | Có | Tháp súng đuôi bắn loạt, đuôi D đen đúng | Không biết bắn vào ai (đúng luật) nhưng cũng không biết bắn từ đâu: thiếu 1 s toàn cảnh trước đó | Giữ; thêm 1 khung chuyển cảnh ngắn: MiG chớp đốt sau phía sau đuôi, xa |
| 26 | 1:48.3–1:53.3 | burstWide | Không | Rộng, xa, đúng luật | Vệt SAM gần như vô hình, nổ 3–4 px; **người xem không biết cái gì bắn trúng** (xem mục 1.4) | Vệt SAM rõ từ dưới mây lên (như cảnh 14) + chớp nổ đủ to (≥ 20 px); FOV 34 → 28 |
| 27 | 1:53.3–1:58.8 | falling | Có | Vệt khói đen, máy bay khác bay tiếp: đúng luật, không bi kịch hóa | Ổn; khói hơi đều như chuỗi hạt | Khói nở to dần, xoắn nhẹ |
| 28 | 1:58.8–2:03.8 | chutes | Một phần | Kết bằng dù xa: đúng luật | Dù đứng yên giữa mây xám 5 s | Rút còn 3,5 s; máy quay trôi chậm |
| 29 | 2:03.8–2:16.3 | panorama + thẻ cuối | Một phần | Thẻ NIGHT 1 cân bằng (11 Mỹ / 12 VN) | 12,5 s mây xám với vệt nhỏ; là cảnh mây thứ 4 liền nhau (khoảng 28 s) | Rút còn 8 s; cảnh rộng có thành phố cháy dưới khe mây, cell quay về tây (PTT, visual-spec 1.5) |

Lỗi nhỏ khác: ReconTag chỉ có ở 4 cảnh (cellWide, radarRoom, deckPunch, panorama) trong khi climbWide, miss, flak, burstWide cũng nén độ cao (luật "Scale" của SKILL). MiG-21: nón mũi không thấy rõ miệng hút khí ở vài khung; kiểm lại.

## 3. 12 việc sửa, xếp theo tác động lên người xem

1. **Chủ thể đủ to và đủ sáng ở mọi cảnh rộng** (cellWide, climbWide, miss, flak, bombString, burstWide, twoRows). Quy tắc: chủ thể ≥ 4% bề ngang hoặc có điểm sáng minPx ≥ 4 px. Dùng `Glows` (đã có trong `LabFighters.tsx`) cho ánh trăng phản trên thân hoặc ống xả, FOV hẹp hơn. File: `demo/shotsAir.tsx`; kiểm `PoseCam t0` ở `ShotClimbWide` (máy bay không có trong khung).
2. **Vụ trúng phải đọc được là SAM** (sửa cân bằng): trước `burstWide` cắt ngắn 1,5 s vệt SAM xuyên mây hướng tới cell (dùng lại `deckPunch` với `ENG.hit`), trong `burstWide` vệt khói rõ và chớp nổ ≥ 20 px. Hoặc đổi thứ tự trong `AirDemo.tsx` để khối MiG và súng đuôi không đứng ngay trước vụ trúng (chen một cảnh mặt đất giữa).
3. **Mây nhìn từ dưới ban đêm** (roofSiren, trailUp, roofRumble): hiện sáng lốm đốm như ban ngày. Trong `air/sky.tsx` (`CloudDeck`/`SkyCloudDeck`) giảm tán xạ trăng ở mặt dưới khoảng 70%; chỉ `LightEvent` (chớp bom, lửa tên lửa) mới làm mây sáng.
4. **Hà Nội mặt đất** (`hanoi.tsx` `GroundView`, `shotsGround.tsx` `ShotRooftop`): nhà hộp → mái ngói, tường vữa có vết, cửa chớp, ban công, dây điện, bể nước trên mái; cây có tán; vá vệt trắng giữa nhà; tiền cảnh lan can hoặc mái che 20–30% khung.
5. **Đa dạng hình cho phần trên mây:** đổi ít nhất 5 trong khoảng 15 cảnh "trời đen/mây xám" thành góc khác: gần sát thân (cánh, động cơ rung, ống xả), từ trên xuống thấy chớp dưới mây, cửa sổ buồng lái nhìn ra ngoài, xuyên qua chaff, contrail ngược sáng trăng. Cắt các cảnh mây cuối (chutes 5→3,5 s, panorama 12,5→8 s). File `AirDemo.tsx` (`AIR_SHOTS`).
6. **Âm thanh đúng thứ bậc** (`sound.tsx`): drone và buồng lái giảm 6–8 dB (hiện chạm −1,5 dBFS suốt ở 0:06–0:19 và 0:45–0:49; buồng lái là cảnh to nhất phim, −9,6 dB RMS); tiếng phóng SAM, nổ, rumble bom phải cao hơn nền ≥ 8 dB; vụ trúng (đang −19 dB RMS) phải nghe thấy, dù vẫn "thud xa không nhạc". Limiter cuối ở −1 dBTP.
7. **Luật một-đỏ và phù hiệu MiG** (`air/fighters.tsx` `MiG21`): quân hiệu giảm bão hòa khoảng 40% khi khung có lửa đốt sau; bort đỏ trầm hoặc đen (visual-spec 2.4); bỏ đốm lửa phụ dưới cánh ở `Afterburner`. **Đèn hành trình B-52** (`B52 navLights` trong `mig-sees-cell`) chưa có nguồn: tắt hoặc đưa vào visual-spec `[CHƯA KIỂM CHỨNG]` trước khi giữ.
8. **Flak đúng ban đêm** (`air/sam.tsx` `FlakBarrage`, `FlakBurst`): chớp trắng cam 2–3 khung (bloom), khói xám sáng do trăng, không đen; 100 mm thưa (visual-spec 5); thêm 1 cảnh tracer 37/57 mm cam-vàng dày **dưới thấp**, nhìn từ mái nhà (đối thủ đều có, mình đang thiếu).
9. **Chaff thấy được** (`air/b52.tsx` `ChaffCloud`): hạt nhấp nháy theo góc trăng (glint), minPx, dải dài; hoặc bỏ cảnh chaff nếu không làm được (4 s hiện tại không có gì xảy ra).
10. **Tổ bay B-52 là người** (luật cân bằng số 3): `ShotCockpitExt` cần kính buồng lái thật, ánh đồng hồ hổ phách, 2 bóng mũ bay; đối xứng với cabin radar Việt Nam (cảnh đó cũng nên quay 3/4 thấy nửa mặt).
11. **Vạch dải màu trời và vật lạ:** dither hoặc grain trước khi xuất 8 bit (Stage grading, `kit.tsx airLook`), nhất là trời ở samSlew và samLaunch; cột phản chiếu dọc ở samLaunch (`LabSam`); tam giác đen mép phải trailUp; trăng dính thân máy bay ở bellyMoon.
12. **Định vị người xem:** chưa có một khung bản đồ nào. Thêm 1 bản đồ phòng tác chiến (style B) 4–5 s sau cảnh chase: Hà Nội, sông Hồng, vòng SAM, mũi tên cell vào từ tây bắc và cua về tây (PTT), chú giải bên góc trên trái (luật SideLegend). Thêm ReconTag "not to scale" cho climbWide, miss, flak, burstWide.

## 4. Đối thủ làm gì mà mình nên học cho lượt sau

| Điểm | The Operations Room (bản đồ 2D) | Dark Skies (phim tư liệu) | Yarnhub (3D Unreal) | Mình hiện tại |
|---|---|---|---|---|
| Đọc trong 1 s | Luôn đọc được: biểu tượng trắng trên nền xanh, nhãn HANOI to | Mỗi khung một chủ thể to, ban ngày | Máy bay chiếm 20–50% khung, nổ to, sáng | Khoảng 40% cảnh không đọc được |
| Cỡ chủ thể | Biểu tượng cố định cỡ | Máy bay và mặt người kín khung | Cận mặt, nòng súng tiền cảnh | Phần lớn là chấm |
| Đêm, tương phản | (không có đêm) | Phim đen trắng hoặc màu, tương phản cao | Trời xám sáng, nổ là điểm sáng nhất | Đêm tối đều, không có điểm sáng chính |
| Máy quay | Zoom chậm trên bản đồ | Phim cầm tay thật | Lia nhanh theo máy bay, rung khi bắn, tiền cảnh | Trôi chậm, ít tiền cảnh |
| Quy mô | Đội hình hàng chục máy bay trên bản đồ | B-52 trên đường băng, núi bom | Hạm đội giữa sóng | 3 B-52, không thấy cả đợt (129 chiếc đêm 1) |
| SAM | Vòng trận địa quanh Hà Nội, vệt khói từ trận địa tới cell, tên cell (CHARCOAL, ASH, EBONY) | Phim phóng SAM thật, màn radar | (đạn phòng không dày, mây khói đen) | Phóng rất đẹp, nhưng khi tới cell thì mất dấu |
| Bản đồ, nhãn | Bản đồ là nội dung chính, nhãn căn cứ và mục tiêu | Thẻ chương chữ trắng trên nền đen | Không nhãn; bản đồ là đạo cụ | Không có bản đồ |

Nên áp dụng lượt sau:
1. **Bản đồ trận địa SAM kiểu Ops Room nhưng theo phong cách kênh** (phòng tác chiến B): vòng trận địa SAM quanh Hà Nội, đường vào của các đợt; dùng tên cell mã danh của Mỹ **và** tên đơn vị phòng không phía Việt Nam (khi có nguồn) để giữ cân bằng. Cắt xen bản đồ ↔ 3D để người xem biết cảnh 3D đang ở đâu.
2. **Chuỗi 4 nhịp có hình nối** (Made Unseen, Ops Room): phóng → khung rộng có **cả** vệt tên lửa và cell → nổ đủ to → hậu quả xa. Mình đã có nhịp 1 và 4 tốt; nhịp 2 và 3 đang hỏng (mục 3.1, 3.2).
3. **Tiền cảnh và người kiểu Yarnhub:** mỗi khối có một góc qua vai (kíp radar Việt Nam, sĩ quan EWO hoặc phi công B-52), một tiền cảnh che 20–30% khung (nòng pháo trên mái, mép cánh B-52, khung kính buồng lái).
4. **Quy mô:** một cảnh nhiều cell nối nhau trên mây (dòng contrail kéo dài tới chân trời) để nói "129 B-52 đêm đầu" (mức V, cần nguồn trong sources.md), thay cho 3 máy bay lẻ.
5. **Điểm sáng chính mỗi khung:** cảnh đêm của đối thủ luôn có một thứ sáng nhất (nổ, đốt sau, lửa). Quy tắc kiểm: mỗi khung có ≥ 1 vùng sáng ≥ 0,8 luma chiếm ≥ 0,1% diện tích, trừ cảnh cố ý lặng.
6. **Tài liệu gốc xen 3D** (Dark Skies dùng phim NARA): xen 1–2 khung phim hoặc ảnh public domain (NARA B-52D U-Tapao, ảnh Hải quân Mỹ SA-2 đang bay, ghi trong visual-spec mục 7) giữa các cảnh 3D để tăng độ tin và phá đơn điệu, theo luật kênh ≤ 6 s mỗi lần.
