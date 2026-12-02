# Soát tay cầm, bản trình diễn 3D Điện Biên Phủ (review 4, 2/12/2026)

Checker chỉ đọc, không sửa code. Bundle riêng `remotion/out/bundle-handchk`, ảnh tĩnh `remotion/out/stills/hc-*.png`
(mức `standard`), ảnh phóng tay `remotion/out/stills/hc-crop-*.png`. Mọi crop nêu dưới đây đã được mở xem.

Khung đã render (khung tính trong cảnh, có ít nhất 2 khung mỗi góc máy):
porters 40, 95, 130, 230, 270, 345 · hands 20, 90, 155 · haul 30, 85, 110, 155, 185, 230 · hqVM 30, 100, 160 ·
hqFrench 30, 100, 160 · sandTable 30, 95, 170 · assault 40, 110, 165, 210 · night 40, 120, 190 · drop 60, 140, 240 ·
trench 60, 120, 160, 200 · rain 40, 110, 180 · guns 60, 150, 220, 300 · flak 60, 160 · air 120 ·
DevShots `handsRope`, `handsRifle`, `handsRifle1` (khung 10).

## Bốn nguyên nhân gốc (sửa ở đây thì hết phần lớn lỗi bên dưới)

- **G1. Ngón tay lấy dáng của clip, không lấy dáng gốc.** `curlFingers` (`troops.tsx`) bắt đầu từ góc của clip nếu clip có
  điều khiển ngón (`base = ... : c.bone.quaternion.clone()`). Clip `Idle_Loop` nắm sẵn tay, nên: tay "úp lên bàn"
  (`palmDown`, k = 0,12) vẫn là nắm đấm; ngón trỏ "chỉ" (`open: ["index"]`) vẫn co; tay cầm súng co thêm 0,8–0,9 lên nắm
  đấm sẵn. Cùng tư thế nhưng dùng `Idle_Talking_Loop` (sở chỉ huy VM) thì ngón duỗi được. **Sửa:** thêm tham số
  `fromBind = true` cho `curlFingers` và luôn bắt đầu từ `c.bind` khi gọi từ `workPose` và tư thế `aim`
  (`const base = fromBind ? c.bind : ...`).
- **G2. Tư thế `bike` không chỉnh cổ tay, không co ngón.** `bindWork` chỉ chạy khi tư thế có `wrist`, là `aim` hoặc tư thế
  trong nhà (`attach`, dòng `if (pose && (WORK_POSES... || IK_POSES[pose]?.wrist || pose === "aim"))`), nên `bike` không có
  `userData.work`; tay theo `WRIST_DEFAULT` (Euler cố định) và ngón theo clip `Walk_Loop`. **Sửa:** gọi `bindWork` cho cả
  `bike`; trong nhánh `IK_POSES` (không `wrist`) dùng `orientHand` + `curlFingers(…, fromBind)` như ghi ở mục 8, 9.
- **G3. Tâm nắm tay đặt sai chỗ.** `fistCentre` (`kit2.tsx`) = giữa `middle_01` và `middle_02`, tức là nằm TRÊN đốt ngón
  thứ nhất, không phải trong lỗ nắm (giữa ngón co và lòng bàn tay). Dây vì vậy chạy dọc mép ngón hoặc xuyên ngón.
  **Sửa:** tâm = trung điểm `middle_01` và `middle_03` (đầu ngón co chạm lòng bàn tay), hoặc giữ công thức cũ rồi cộng
  thêm 2 cm theo pháp tuyến lòng bàn tay.
- **G4. Hướng tay cầm súng tính theo khung người, không theo khung súng.** Nhánh `aim` dùng hằng số
  `orientHand(o, "r", (0.35, -0.55, 0.55), (1, 0, 0))`, `orientHand(o, "l", (-1, 0.25, 0.25), (0, 1, 0))` trong khung người;
  súng thì xoay theo `rifle.rotation` và giật. **Sửa:** lấy ba trục của súng (`gun.matrixWorld`: phải +X, trên +Y, nòng +Z)
  rồi đặt: tay phải: cổ tay = `gripR` − 0,03·nòng + 0,02·trên − 0,035·phải, ngón chỉ theo −trên nghiêng +phải (ôm cổ báng),
  lòng bàn tay hướng −phải; tay trái: cổ tay = `gripL` − 0,045·trên − 0,02·phải, ngón chỉ theo +phải rồi cong lên, lòng bàn tay
  hướng +trên (gỗ nằm trong lòng bàn tay).

## Danh sách lỗi

1. **haul, DevShots `handsRope` khung 10, người kéo dây đầu hàng** — ảnh cận dùng để kiểm tay kéo dây **không xem được**:
   máy đặt SAU lưng người (người kéo quay mặt về −z, máy ở `z + 0.5` là phía sau), khung bị lưng và hông người khác lấp kín.
   Mức: **CAO** (không kiểm được yêu cầu chính của chủ kênh). Crop: `remotion/out/stills/hc-handsRope.png`,
   `hc-crop-handsRope-left.png`. Sửa (`ShotsCheck.tsx`, `HandsRope`, checker không được sửa nên đề xuất): người đầu hàng
   bên `+0.75`, máy phía trước bên phải, ngang ngực: `from: [x + 0.55, y + 1.25, z - 0.85]`, `lookFrom: [x + 0.1, y + 1.2, z - 0.15]`,
   `fov: 30`, `focus: 0.95`; thêm góc thứ hai nhìn ngang bên phải: `from: [x + 1.0, y + 1.2, z - 0.1]`,
   `lookFrom: [x, y + 1.2, z - 0.1]`, `fov: 26`.
2. **haul khung 110 và 155 (góc mặt `faceH`), người kéo gần máy** — hai nắm tay **không xếp chồng trước ngực**: nắm trên ở
   ngang **cằm**, nắm dưới ở ngang **thắt lưng**, cách nhau ~25–30 cm. Mức: **CAO**. Crop: `hc-crop-haul110-fists.png`,
   `hc-crop-haul155-fists.png`. Sửa (`sets3d.tsx`, `HaulSet`, mốc trong khung đứng thẳng): `hr = [-0.14, 1.30, 0.20]`,
   `hl = [-0.14, 1.18, 0.21]` (hai nắm cách ~10–12 cm, cùng một đường dọc dưới vai phải); `toWorld` đang nghiêng
   `LEAN * 0.9` quanh hông 1 m trong khi thân thật gập ở 3 đốt sống (tổng `lean` + dao động ±0,04), nên đặt hệ số 1,0 hoặc
   đọc vị trí xương `spine_03` để mốc đi theo thân thật.
3. **haul khung 110 và 155, nắm tay dưới (tay trái)** — dây **không xuyên qua nắm tay**: dây chạy dọc mép các đầu ngón, lòng
   bàn tay quay ngang sang bên chứ không áp vào ngực, các đốt ngón không quay ra trước. Mức: **CAO** (đúng lỗi chủ kênh nhắc).
   Crop: `hc-crop-haul110-fists.png`, `hc-crop-haul155-fists.png`. Sửa: G3 (tâm nắm tay vào lỗ nắm); kiểm lại hướng tay
   trái trong nhánh `fist` (`orientHand(o, "l", (-1, 0, 0), (0, 0, -1))`): sau khi có G1 phải thấy đốt ngón quay ra trước
   ở góc `faceH`.
4. **haul khung 110, 155, đoạn dây từ vai xuống nắm tay trên** — dây đi sát **cằm và cổ**, có chỗ cắt vào hàm, không phải
   "vắt qua vai phải rồi rơi thẳng xuống ngực". Mức: **VỪA**. Crop: `hc-crop-haul155-fists.png`. Sửa (`sets3d.tsx`):
   điểm vai `sh = [-0.16, 1.5, -0.14]` đổi thành `[-0.15, 1.53, -0.03]` (đỉnh vai, không ở sau lưng) và đặt nắm tay
   `x = -0.14` như mục 2 để đoạn vai → nắm tay gần thẳng đứng.
5. **haul khung 230 (góc thấp), người thứ hai bên trái khung** — dây chạy dọc **giữa mặt** lên dưới vành mũ, không qua vai
   phải; nắm tay trên nằm **cạnh** dây (lệch ~3 cm sang trái), không ôm dây. Mức: **VỪA**. Crop: `hc-crop-haul230-front.png`.
   Sửa: như mục 2–4 (vai, `x` của nắm tay, G3).
6. **haul khung 185, 230, đầu dây của người dẫn đầu** — đầu dây cụt lơ lửng chĩa xuống đất trước mặt (thấy mặt cắt ống).
   Mức: **THẤP**. Crop: `hc-small-haul-230.png`. Sửa (`sets3d.tsx`): điểm cuối `[last.x, last.y + 0.6, last.z - 1.2]` hạ xuống
   `last.y + 0.02` và kéo dài 2 m để đuôi dây nằm trên đất; hoặc bo đầu ống.
7. **handsRope khung 10, người kéo bên trái khung** — cả hai nắm tay ở ngang **thắt lưng**, dây gập gấp khúc tại nắm dưới; ngón
   tay hở. Mức: **VỪA**. Crop: `hc-crop-handsRope-left.png`. Sửa: mục 2, G1, G3.
8. **hands khung 20, 90, 155 (cận tay), tay phải trên bao gạo** — tay **không đặt phẳng lên bao**: cổ tay gập ~90°, ngón co
   như móng vuốt, chỉ đầu ngón chạm bao, lòng bàn tay lơ lửng trên bao. Mức: **CAO** (chủ kênh yêu cầu "đặt lòng bàn tay lên
   bao gạo"). Crop: `hc-crop-hands20-sack.png`, `hc-crop-hands155.png`. Sửa (`troops.tsx`, nhánh `IK_POSES` không có `wrist`):
   sau `ikArm` tay phải, gọi `orientHand(o, "r", (0, -0.25, 1) /*ngón chỉ về trước, hơi úp theo bao*/, (0, -1, 0))` và
   `curlFingers(o, "r", 0.15, [], fromBind)`; đích cổ tay = `sackRef` − 7 cm theo hướng ngón + 3,5 cm lên (giống `palmDown`)
   thay cho `ar[1] - 0.02` với `palm 0.06`; cần G2.
9. **hands khung 20, 90, 155, tay trái trên ghi-đông** — tay nằm **sau và trên** thanh thép, lệch vào trong so với tay nắm cao su
   nâu; nhìn từ phía trước không thấy ngón vòng qua mặt trước thanh. Mức: **VỪA**. Crop: `hc-crop-hands20-grip.png`,
   `hc-crop-hands90-grip.png`, `hc-crop-hands155.png`. Sửa: `orientHand(o, "l", (0, -0.7, 0.7), (0, -1, 0.3))`,
   `curlFingers(o, "l", 1, [], fromBind)`; đích cổ tay = `gripRef` + 1 cm ra ngoài (x 0.36 → 0.37) − 3,5 cm theo hướng ngón,
   bỏ `palm 0.075` tính theo hướng vai (đang kéo tay vào trong).
10. **porters khung 130 (máy chính), người thồ gần máy** — tay với tới ghi-đông **vắt ngang qua thân** (cẳng tay chéo ngang bụng/
    lưng từ bên kia người sang), trông như vòng tay. Mức: **VỪA**. Crop: `hc-crop-porters130-full.png`. Nguyên nhân: người đứng
    `x = 0.5`, tay nắm `x = 0.36`, vai trái ở ~`0.68` nên tay trái phải với chéo ~0,3 m. Sửa (`sets3d.tsx`, `PorterAndBike`):
    đặt người `x = 0.55` và mốc nắm ở **đầu ngoài** tay lái (`gripRef x 0.40`), hoặc vẽ đòn tre nối dài tay lái ra bên trái như xe
    thồ thật (cần nguồn ảnh trước khi vẽ, CLAUDE.md).
11. **hqVM khung 100 (góc trung), người ngồi viết** — hai tay **không úp phẳng**: ngón dốc ~60° xuống giấy, cổ tay cao, chỉ đầu
    ngón chạm; bút chì gần như không thấy, không chạm giấy. Mức: **VỪA**. Crop: `hc-crop-hqVM100-writer.png`. Sửa: G1; trong
    `palmDown` bỏ `-0.12` ở hướng ngón (`back + (-sx*0.3, -0.12, 0)` → `(…, -0.03, 0)`), hạ cổ tay `0.035 → 0.03`; đo bằng số:
    góc giữa (`middle_01` − `hand`) và mặt bàn < 15°. Tay viết: ngón chỉ xuống 30°, bút chì nghiêng 45° chạm giấy.
12. **hqVM khung 100, người đứng chỉ bản đồ (không cầm que)** — ngón trỏ tay phải chỉ vào **mép bàn tre**, không chạm bản đồ;
    tay trái **buông ở mép bàn**, lòng bàn tay dựng đứng, ngón rủ xuống mép (không úp lên bàn). Mức: **VỪA**. Crop:
    `hc-crop-hqVM100-pointer.png`. Sửa (`sets3d4.tsx`): dời `reachB.r` vào giữa bản đồ (ví dụ +0,25 m về phía bàn) và
    `reachB.l` vào trong mép bàn ≥ 12 cm; G1 cho tay trái.
13. **hqVM khung 160 và hqFrench khung 160 (cận mặt), tay cầm ống nghe** — tay **nắm đầu trên của ống nghe** ngay thái dương,
    loa nghe bị giấu trong nắm tay, thân ống chạy dọc theo ngón như cầm que (không nằm ngang lòng bàn tay); ngón co như gãi
    đầu. Mức: **CAO** (cận mặt, chiếm nhiều khung). Crop: `hc-crop-hqVM160-phone.png`, `hc-crop-hqFr160-phone.png`. Sửa
    (`troops.tsx`): trong `heldProp` với `receiver`, trục dài của ống (+y của prop) phải theo **đường đốt ngón**
    (`index_01` → `pinky_01`), không theo hướng ngón `d`; trong `workPose` phone: `orientHand(o, "r", hướng ngón = ra sau đầu
    (0, 0.2, -1), lòng bàn tay = về phía má (1, 0, 0.35))` và đặt cổ tay sao cho tâm nắm tay ở giữa tai và miệng; loa nghe
    phải chạm tai, nằm TRÊN ngón trỏ.
14. **hqFrench khung 30 và 100, sĩ quan đội mũ vải (tư thế `point`)** — tay chỉ là **nắm đấm tì đốt ngón lên bản đồ** (ngón
    trỏ co); tay kia ở khung 100 **lơ lửng ngang thắt lưng**, nắm hờ (cầm không khí). Mức: **CAO**. Crop:
    `hc-crop-hqFr30-table.png`, `hc-crop-hqFr100-officer.png`. Sửa: G1 (ngón trỏ duỗi, tay trái mở); sau `FR_HIT` (khung 82)
    `lean` giảm nên tay không với tới mốc: hoặc nhấc tay lên có chủ đích (thêm tư thế đứng thẳng, tay buông theo clip), hoặc
    giữ `lean` ≥ 0,5 khi còn ghim tay vào bàn.
15. **hqFrench khung 30, sĩ quan đội mũ sắt (tư thế `table`)** — **nắm đấm** tì lên mép bàn thay vì lòng bàn tay úp. Mức:
    **CAO**. Crop: `hc-crop-hqFr30-table.png`. Sửa: G1.
16. **hqFrench khung 30, 100, người gọi điện phía sau** — tay trái mở, lơ lửng trước ngực (cử chỉ của clip `Idle_Talking_Loop`).
    Mức: **THẤP**. Crop: `hc-crop-hqFr30-table.png`. Sửa: cho `reach.l` lên mép bàn hoặc cầm hộp điện thoại.
17. **sandTable khung 30 (toàn), người bên trái (seed 15, `table` có `reach`)** — hai **nắm đấm** ở **cạnh** khung sa bàn, nắm
    dưới lơ lửng thấp hơn mép khung (cầm không khí). Mức: **CAO**. Crop: `hc-crop-sand30-left.png`. Sửa: G1; mốc `reachB` đặt
    **trên mặt** gờ khung (y = mặt gờ, vào trong 3 cm), hai mốc cách nhau ≥ 35 cm theo mép.
18. **sandTable khung 95 (góc tay), hai người phía xa (seed 17, 19, `table` không có `reach`)** — hai **nắm đấm treo lơ lửng**
    trên sa bàn (tay về vị trí nghỉ `restL/restR` giữa không khí). Mức: **CAO**. Crop: `hc-crop-sand95.png`. Sửa
    (`sets3d4.tsx` dòng 676–677): thêm `reach` lên gờ khung như người seed 15, hoặc bỏ `pose="table"` để tay buông theo clip.
19. **sandTable khung 30, người cầm que (tay trái)** — nắm đấm ép vào **mặt bên** khung, không úp lên gờ. Mức: **VỪA**. Crop:
    `hc-crop-sand30-right.png`. Sửa: G1 và đưa mốc `reach.l` lên mặt gờ.
20. **DevShots `handsRifle` (nhìn bên phải), lính Pháp MAS-36** — tay phải ở **dưới** cổ báng ~5–8 cm (cầm không khí dưới vòng
    cò); tay trái là **nắm đấm úp trên/cạnh ốp lót tay**, đốt ngón hướng lên, không đỡ dưới gỗ. Mức: **CAO**. Crop:
    `hc-crop-handsRifle-grips.png`. Sửa: G4, G1; `ikArm(o, "r", toL("gripR"), …, 0.06)`: bỏ `palm 0.06` (đang kéo cổ tay
    lùi theo hướng vai, tức xuống dưới), đặt cổ tay theo khung súng như G4.
21. **DevShots `handsRifle1` (nhìn trước trái)** — tay trái đỡ dưới ốp lót tay: **ĐẠT** phần lòng bàn tay; nhưng cánh tay phải
    đi **từ dưới lên, bắt chéo** cẳng tay trái (khuỷu phải khép sát bụng), báng tì ở **cổ áo/xương ức** chứ không ở hõm vai
    phải; đầu không áp vào báng (mắt cao hơn đường ngắm ~10 cm). Mức: **VỪA**. Crop: `hc-crop-handsRifle1-grips.png`. Sửa:
    cực khuỷu phải `[-0.55, 0.9, 0.0]` → `[-0.6, 0.3, -0.1]` (khuỷu ra ngoài, ngang vai); `pocket = sh + (0.07, -0.05, …)` →
    `(0.04, -0.02, …)`; cúi đầu bằng `turnHead` về mốc `sight` (k ≈ 0,6).
22. **trench khung 160 và 200 (góc `aimer`), lính Pháp bắn qua gờ** — tay phải **dưới** cổ báng (nắm đấm treo dưới vòng cò); tay
    trái **vượt quá đầu ốp gỗ**, ngón dựng lên giữa không khí. Mức: **CAO** (cận, 2,2 s). Crop: `hc-crop-trench160-aimer.png`,
    `hc-crop-trench200-aimer.png`. Sửa: G4, G1; kiểm thêm khoảng cách vai trái → `gripL`: nếu > `(a + b) * 0.999` thì IK duỗi
    thẳng và tay trượt khỏi gỗ; khi đó kéo súng lùi/hạ (`pocket`) hoặc dời `gripL` MAS-36 `z 0.25 → 0.20`.
23. **assault khung 165 (góc `defender`), lính Pháp MAT-49** — tay phải trên tay nắm súng: **ĐẠT**; tay trái ở **phía trước** hộp
    tiếp đạn, ôm đầu thân súng, không nắm hộp tiếp đạn. Mức: **VỪA**. Crop: `hc-crop-assault165-mat49.png`. Sửa
    (`weapons.tsx`, MAT-49): đo tâm hộp tiếp đạn trong `WeaponsLineup` rồi đặt `gripL` đúng tâm đó (hiện `[0, -0.08, 0.095]`,
    ước chừng phải lùi 3–4 cm); hướng tay trái cho MAT-49: ngón ôm quanh hộp từ bên trái (lòng bàn tay hướng +phải của súng),
    không dùng hướng "đỡ dưới ốp" của súng trường.
24. **assault (khung 40, 110, 210) và night (khung 120): bộ đội xung phong** (`Crouch_Fwd_Loop`, không có `pose`) **tay không**,
    súng đeo sau lưng; tay đánh theo clip, không cầm gì khi xông lên. Ở các khung đã xem, tay < 40 px nên không soi được ngón,
    nhưng ở nhịp xem thường thấy rõ "chạy tay không". Mức: **VỪA**. Crop: `hc-small-assault-40.png`, `hc-small-night-120.png`.
    Sửa (`sets3d3.tsx` dòng 118, `ShotsNight.tsx`): thêm tư thế mang súng khi chạy (`port`: báng ngang hông phải, nòng chéo lên
    trái, hai tay IK vào `gripR`/`gripL`) và chỉ đeo súng sau lưng cho người không chiến đấu.
25. **drop khung 140 (góc `upFace`), lính Pháp đi bộ** — súng đeo chéo lưng **cắt vào mũ sắt/gáy** (nòng đi qua vành mũ). Mức:
    **VỪA**. Crop: `hc-crop-drop140-sling.png`. Sửa (`troops.tsx`, súng đeo lưng): `rifle.rotation.z` ±0,55 → ±0,35 và
    `hang(..., [0, -0.05, -0.27])` → `[0, -0.08, -0.31]`; kiểm lại cận mặt bên trái và phải.
26. **guns khung 150 (góc `crewFace`), pháo thủ** — clip `PickUp_Table` **nhặt không khí** (tay với xuống chỗ không có đạn, hòm);
    người phía sau trái giơ tay trái ra trước không cầm gì. Mức: **VỪA**. Crop: `hc-crop-guns150-crew.png`. Sửa (`sets3d2.tsx`
    dòng 252 và các `PickUp_Table` khác ở 162, 196): đặt hòm đạn/viên đạn đúng chỗ tay hạ xuống, hoặc đổi clip.
27. **night khung 190, ba lính Pháp bắn từ gờ bao cát** — tay < 40 px, không soi được. Ghi chú ngoài phạm vi tay: chớp nòng của
    người bên trái nằm **sau lưng** anh ta (phía báng) trong khi nòng chĩa sang phải; kiểm lại nguồn chớp đó. Mức: **THẤP**.
    Crop: `hc-crop-night190-def.png`.

## ĐẠT

- **porters khung 270, 345 (góc chân)**: tay trái nắm tròn quanh tay lái, ngón ôm trên, ngón cái dưới
  (`hc-crop-porters270.png`).
- **sandTable khung 95, 170**: que chỉ nằm giữa ngón cái và các ngón, đầu que chỉ vào sa bàn (`hc-crop-sand95.png`).
- **hqVM khung 100**: ngón trỏ duỗi khi chỉ (người `Idle_Talking_Loop`), dù chỉ sai chỗ (mục 12).
- **rain khung 110**: lính ngồi xổm, bàn tay đặt trên đầu gối tự nhiên (`hc-crop-guns220-rain110.png`, nửa phải).
- **assault khung 165**: tay phải ôm tay nắm MAT-49.
- **handsRifle1**: lòng bàn tay trái đỡ dưới ốp lót tay.
- **haul khung 110, 155**: nắm tay trên có dây đi vào từ trên và ra ở dưới (dây xuyên nắm), chỉ sai độ cao (mục 2).
- flak, air, guns 60/220/300, drop 60/240, porters 40/95: không có tay ≥ 40 px.

## Quy trình đề xuất cho lần sửa sau

- Sau G1–G4, render lại đúng các crop trên (cùng khung) và thêm số đo trong `DevShots`: khoảng cách tâm nắm tay (`fistCentre`
  đã sửa) tới trục dây < 1,5 cm; khoảng cách lòng bàn tay tới mặt bàn/bao < 2 cm; góc ngón–mặt bàn < 15°; cổ tay phải cách
  `gripR` < 3 cm. In ra `console.log` để checker đọc số chứ không chỉ nhìn ảnh.
- Thêm ba ảnh cận vào `ShotsCheck.tsx`: `handsRope` với máy ở mục 1; `handsBike` (máy trước xe, ngang ghi-đông,
  `from` = `gripRef` + (0.5, 0.15, 0.6), nhìn vào `gripRef`); `handsTable` (cận hai tay trên sa bàn, máy 0,6 m trên mép khung).

## [B] Đã sửa (2/12/2026, `sets3d4.tsx`, `ShotsInterior.tsx`; ảnh `remotion/out/stills/hfb-*.png`)

Đo bằng số trước khi sửa (đầu dò tạm, đã gỡ): vai, cổ tay, mốc của từng người. Kết luận chung: cánh tay hình nộm chỉ
0,53–0,57 m tới cổ tay, nên người đứng cạnh bàn 0,74–0,76 m phải đứng cách mép 0,1–0,2 m và `lean` ≥ 0,55; vai phải trong
clip `Idle_Loop` cao hơn vai trái 6–10 cm. Sau khi sửa, mọi cổ tay đều tới đúng đích (sai < 2 cm), trừ ghi chú dưới.
Ảnh tổng: `hfb-sheet-hqFrench.png`, `hfb-sheet-hqVM.png`, `hfb-sheet-sandTable.png` (khung 30, trước/sau mỗi cắt, giữa, cuối).

| Mục | Kết quả | Đã làm | Crop |
|---|---|---|---|
| 12 hqVM người chỉ bản đồ | **sửa** | đứng đầu phải bàn (1.0, −0.6), cách mép 0,2 m, `lean` 0,5; cầm que chỉ (ngón trần không với tới bản đồ, đo được thiếu 15 cm); bản đồ dời +0,14 m về phía anh ta; tay trái úp trên bàn, trong mép 0,16 m | `hfb-crop-hqVM100-hands.png` |
| 11 hqVM người viết | **sửa phần mốc** | ngồi sát bàn hơn 0,14 m (ghế dời theo), `lean` 0,46; hai tay trước đây thiếu 15 cm, nay tới đích; sổ dọc, tay phải nằm trên sổ. Bút chì vẫn khó thấy trong nắm tay (phần động cơ, agent A) | `hfb-crop-hqVM100-hands.png` |
| 13 hqVM ống nghe | không thuộc phần B (động cơ) | người gọi dời 0,1 m về phía bàn, góc cận dời theo 0,1 m (giữ khung); tay trái úp lên nắp máy điện thoại (máy xoay để hai chạc nằm hai bên lòng bàn tay) | `hfb-crop-hqVM30-caller.png`, `hfb-crop-hqVM160-phone.png` |
| 14 hqFrench sĩ quan chỉ (mũ vải) | **sửa** | `lean` giữ 0,62 → 0,58 sau tiếng nổ (trước giảm còn 0,48 nên tay trái rơi xuống thắt lưng); mốc tay trái lùi 4 cm; ngón chỉ chỉ nhấc 2 cm khi nổ (trước 8 cm, lơ lửng) | `hfb-crop-hqFr30-table.png`, `hfb-crop-hqFr100-hands.png` |
| 15 hqFrench sĩ quan mũ sắt (`table`) | **sửa, đổi việc tay phải** | đứng cách mép 0,18 m (trước 0,42 m), `lean` 0,72; tay trái úp trên bàn. Tay phải không thể úp phẳng (vai phải cao, thiếu 7 cm cả khi `lean` 0,85) nên đổi tư thế `point`: ngón trỏ đặt lên mép phải bản đồ. Sổ và bút chì dời sang đầu trái bàn (lòng bàn tay trái từng đè lên sổ) | `hfb-crop-hqFr30-table.png` |
| 16 hqFrench người gọi điện, tay trái | **sửa** | thêm chồng hai hòm đạn bên trái trước mặt; lòng bàn tay trái úp lên hòm (thấy ở góc trung) | `hfb-crop-hqFr100-hands.png` |
| 13 hqFrench ống nghe | không thuộc phần B | cận mặt giữ nguyên | `hfb-crop-hqFr160-phone.png` |
| 17 sandTable người seed 15 | **sửa** | khung sa bàn rộng 10 cm (trước 4 cm, không đủ chỗ đặt tay); người đứng cách mép ván 0,18 m; hai mốc trên mặt khung, cách nhau 0,4 m, tâm lòng bàn tay 4 cm ra ngoài đường giữa khung để ngón không cắm vào mô hình | `hfb-crop-sand30-rim.png` |
| 18 sandTable seed 17, 19 | **sửa** | thêm `reach` lên khung (như seed 15), đứng cách mép 0,18 m, `lean` 0,42 | `hfb-crop-sand30-rim.png`, `hfb-sheet-sandTable.png` |
| 19 sandTable người cầm que, tay trái | **sửa** | mốc lên mặt khung, người dời 0,12 m vào gần, `lean` 0,4. Đầu ngón còn chạm sát mép mô hình ở góc cận (khung 95), chấp nhận được | `hfb-crop-sand95-hands.png` |

Không thay đổi độ dài cảnh, điểm cắt, khung máy (chỉ góc cận người gọi ở hqVM dời 0,1 m theo người).
Còn lại cho động cơ (agent A): bút chì của người viết gần như bị nắm tay che (mục 11); ống nghe (mục 13).

## [C] Đã sửa (cảnh ngoài trời: `sets3d2.tsx`, `sets3d3.tsx`, `ShotsNight.tsx`; 2/12/2026)

Bundle `remotion/out/bundle-hfc` (đã bundle lại sau khi engine của A đổi `troops.tsx`: tư thế `port`, tay theo khung súng),
ảnh `remotion/out/stills/hfc-*.png` (mức `standard`). Độ dài cảnh, mốc nổ, mốc cắt máy (hằng số xuất cho âm thanh) giữ nguyên.
`npx tsc --noEmit` qua.

| Mục | Kết quả | Ảnh kiểm |
|---|---|---|
| 24. assault, night: bộ đội xung phong tay không | **Đã sửa.** Người chạy (`Crouch_Fwd_Loop`) dùng tư thế engine `port` (súng chéo trước ngực, hai tay trên súng, không chớp nòng); súng theo `gunKind` của engine (MAS-36 / MAT-49 thu được). Lúc chưa có `port` đã thử `aim` (súng ở vai) rồi đổi sang `port` khi A thêm vào. | `hfc-crop-night120-rushers-m.png`, `hfc-crop-assault210-rushers-l.png`, `hfc-assault40-l.png` |
| 26. guns: `PickUp_Table` nhặt không khí (và hai chỗ `PickUp_Table` khác) | **Đã sửa cả 3.** Ụ pháo: người ngồi xổm trước máy `crewFace` giữ nguyên dáng (mặt vẫn thấy) nhưng tay phải đặt trên nắp hòm đạn; người phía sau trái đổi sang `Fixing_Kneeling` quỳ bên hòm mở, hai tay trên các viên đạn 105 ly. Hào Pháp: người nhặt đổi thành quỳ trên ván lót, tay trên nắp hòm đạn (không đổi sang ngồi xổm khi pháo nổ nữa: đã thấp hơn gờ, tránh giật dáng). Căn cứ: người nhặt cạnh đống hòm thành quỳ bên hòm có nắp. Thành phần mới `AmmoBox`, `kneelT` (chạy `Fixing_Kneeling` qua lại trong đoạn 0,95–4,05 s, không bao giờ tới đoạn đứng dậy ở hai đầu clip); vị trí tay đo trên xương clip: cổ tay 0,31–0,39 m, đầu ngón 0,16–0,25 m, trước chân 0,37–0,6 m. | `hfc-hfcCrew30-m.png` (tay trên đạn), `hfc-hfcCrew230-m.png` (tay trên nắp), `hfc-hfcTrench75-m.png`, `hfc-hfcBase30-m.png` (góc máy kiểm tạm, đã gỡ khỏi code), `hfc-guns150-final.png` |
| 22. trench: súng lính bắn qua gờ | **Phần cảnh đã sửa**, phần tay do A (G4). Gờ bao cát cao 1,19 m trên hào sâu 1,3 m, súng ở ~0,3 m trên mặt đất nên **đâm vào bao cát**. Mở lỗ châu mai rộng 0,8 m (x 45,8–46,6) ngay trước người bắn, một lớp bao làm bệ; hai đoạn tường hai bên dời sát vào (lùi 3 cm, xoay 0,015 rad để mặt không trùng). Sau engine mới: tay phải ở cổ báng, tay trái đỡ dưới ốp gỗ, nòng ra qua lỗ. | `hfc-crop-trench200-aimer-k.png`, `hfc-crop-trench160-aimer-k.png` |
| 27. night 190: chớp sáng sau lưng lính Pháp bên trái | **Đã sửa.** Đó là đạn vạch của phía xung phong cắm vào lưng anh ta. Đạn vạch nay bị loại nếu đường bay qua cách thân bất kỳ ai (hông, ngực) < 1,8 m, trừ chính người bắn (`tracerClear`, dùng chung cho assault và night). Thêm: người bắn yểm trợ **ngừng bắn khi đồng đội đang chạy trước nòng** (trong 4 m ngang, 12 m phía trước; `lineBlocked`), cả chớp nòng lẫn đạn vạch; ở assault 210 trước đó có chớp nòng ngay sau lưng một người chạy. | `hfc-crop-night190-def-final.png`, `hfc-crop-assault210-rushers-l.png` |
| Đường đi trong hào (phát hiện thêm) | **Đã sửa.** Người đi dọc hào từng đi xuyên qua người nhặt hòm (khoảng giây 6) và sượt vai người đang nói. Nay dừng ở x 51,5 sau lưng người quỳ (đứng `Idle_Loop`), đi ở z −89,35, người nói dời sang z −88,72. | `hfc-trench200-final.png`, `hfc-rain180-m.png` |
| 25. drop 140: súng đeo lưng cắt mũ | Không thuộc phần C (`troops.tsx`, A đã đổi độ lệch đeo). Ảnh mới: nòng đi sát vành sau mũ, gần như không còn cắt; A soát tiếp. | `hfc-crop-drop140-sling-m.png` |
| 23. assault 165: tay trái MAT-49 | Không thuộc phần C (`weapons.tsx`/engine của A). | `hfc-assault165-k.png` |
| flak, air, rain | Không có tay ≥ 40 px; không đổi gì ngoài hào (rain dùng chung `BaseSet2`). | `hfc-flak60-m.png`, `hfc-air120-m.png`, `hfc-rain40-m.png`, `hfc-rain110-m.png` |

Chưa có nguồn riêng: hình dáng hòm đạn gỗ và viên đạn 105 ly (vỏ đồng, đầu đạn xanh ô liu) là minh họa chung; nguồn chỉ có
"Việt Minh có lựu pháo 105 ly" (F6). Hòm ở căn cứ Pháp và trong hào để **đóng nắp** (không vẽ loại đạn). Nếu chủ kênh muốn
chặt hơn: đổi hòm mở trong ụ pháo thành hòm đóng nắp (`AmmoBox` bỏ `open`).

Cần ghi vào skill `battle-3d` (C không được sửa file đó): `PickUp_Table` không dùng ngoài trời nếu không có vật trong tay;
`Fixing_Kneeling` chỉ dùng trong đoạn 0,95–4,05 s (hàm `kneelT`) với vật ở 0,15–0,2 m dưới tay; đạn vạch phải qua
`tracerClear`, người bắn yểm trợ qua `lineBlocked`; gờ bao cát cao hơn vai người bắn thì phải có lỗ châu mai.

## [A] Đã sửa (2/12/2026, động cơ: `troops.tsx`, `kit2.tsx`, `weapons.tsx` (mốc), `sets3d.tsx`, `ShotsCheck.tsx`)

Ảnh sau khi sửa: `remotion/out/stills/hf-*.png` (bundle `out/bundle-handfix`, mức `standard`), crop `hf-crop-*.png`,
bảng trước/sau `remotion/out/stills/hf-contact-sheet.png`. Script render: `remotion/out/hf.sh name:frame:shot` (hoặc
`name:frame:dev:<id>`). Mọi crop dưới đây đã mở xem.

Nguyên nhân gốc:
- **G1 sửa:** `curlFingers` luôn bắt đầu từ dáng gốc (`fromBind = true`), không chồng lên nắm đấm của clip. Bàn tay úp phẳng,
  ngón trỏ chỉ duỗi thẳng, cả khi clip là `Idle_Loop` (`hf-crop-table.png`).
- **G2 sửa:** `bike` có `bindWork`; tay trái `orientHand` + co ngón 0,95 quanh tay nắm cao su, tay phải úp phẳng (co 0,18) trên bao.
- **G3 sửa:** `fistCentre` = lỗ nắm tay (0,4·`middle_01` + 0,45·`middle_03` + 0,15·`hand`); thêm `shoulderTop` (kit2) để nút dây ở
  vai đọc từ xương thật. Tư thế `pull` tự tính hai nắm tay theo khung ngực của xương (`chestFrame`: theo lưng gập), không còn
  dựa vào mốc ước lượng của cảnh: nắm trên (tay phải) giữa ngực ngay dưới vai phải, nắm dưới (tay trái) thấp hơn 10,5 cm, cùng
  một đường dọc; đốt ngón ra trước, lòng bàn tay áp ngực, ngón cái lên. Dây mảnh lại (r 0,017).
- **G4 sửa:** tay cầm súng tính trong khung SÚNG (quaternion thế giới của súng): tay phải ôm cổ báng / tay nắm, ngón chạy xuống
  và quấn dưới; tay trái: súng trường đỡ dưới ốp gỗ, ngón cong lên hai bên; MAT-49 nắm hộp tiếp đạn từ bên trái. Báng gần hõm
  vai hơn (`pocket` 0,04/−0,02), đầu cúi dọc theo nòng (`turnHead`, k 0,6).
- **Phát hiện thêm (ngoài báo cáo):** `weapons.tsx` dựng bolt MAS-36 và cửa thoát vỏ / tay kéo MAT-49 ở +X, mà người nhìn +z có
  bên phải là −X: súng bị ngược tay. Súng cầm tay và súng đeo lưng trong `troops.tsx` giờ lật gương (`scale.x = -1`).
  `<Rifle>` đặt thẳng trong cảnh khác CHƯA lật (cần sửa gốc trong `weapons.tsx`, ghi cho chủ kênh quyết).

| Mục | Kết quả | Ghi chú | Ảnh sau |
|---|---|---|---|
| 1 handsRope máy sau lưng | **sửa** | `handsRope` máy trước-phải ngang ngực; thêm `handsRopeSide`, `handsRopeFront`, `handsRopeMarks` (chấm màu mốc, `DEV_MARKS`) | `hf-crop-ropeFront.png`, `hf-ropeS.png`, `hf-rope0.png` |
| 2 haul nắm tay cằm/thắt lưng | **sửa** | xem G3; nắm trên giữa ngực, nắm dưới 10,5 cm dưới | `hf-crop-haul155-fists.png`, `hf-crop-haul110-fists.png` |
| 3 dây không xuyên nắm tay dưới | **sửa** | `fistCentre` mới + hướng tay; dây đi qua lòng nắm cả hai tay (nắm dưới ở góc thấp vẫn hơi lệch về phía ngón cái) | như trên |
| 4 dây sát cằm | **sửa** | nút vai = `shoulderTop` (đỉnh vai phải thật), nắm tay ngay dưới vai: dây rơi thẳng xuống ngực | `hf-crop-haul155-fists.png` |
| 5 haul230 dây giữa mặt | **sửa** (mờ DOF) | cùng sửa mục 4; ở góc thấp dây đi lên vai phải, không qua mặt | `hf-crop-haul230-front.png` |
| 6 đầu dây cụt lơ lửng | **sửa** | đuôi dây từ nắm tay người dẫn đầu rơi xuống, nằm trên đất 2,4 m | `hf-haul185.png` (tiền cảnh) |
| 7 handsRope người trái | **sửa** | như mục 2–3 | `hf-ropeS.png` |
| 8 tay trên bao gạo | **sửa** | lòng bàn tay úp lên bao, ngón thả lỏng theo mặt bao | `hf-crop-bike-sack.png`, `hf-crop-hands20-sack.png` |
| 9 tay trên ghi-đông | **sửa** | nắm tròn quanh tay nắm cao su, ngón vòng xuống trước; mốc `gripRef` x 0,37 | `hf-crop-bike-grip.png`, `hf-crop-hands20-grip.png` |
| 10 tay vắt ngang thân | **sửa** | người đứng x 0,55; tay trái với thẳng ra trước tới tay nắm | `hf-crop-bike-full.png` |
| 11 hqVM người viết | **sửa phần động cơ** | G1 (tay úp phẳng), `palmDown` cổ tay thấp, ngón ít dốc; bút chì dài ra quá đầu ngón (thấy được mũi bút, vẫn nhỏ) | `hf-crop-hqVM100-writer.png` |
| 12 hqVM người chỉ | phần động cơ: G1. Mốc: agent B | | xem mục [B] |
| 13 tay cầm ống nghe | **sửa** | ống nghe nằm NGANG lòng bàn tay (trục = đường đốt ngón, loa nghe phía ngón trỏ); khung tay tính từ ống nghe: loa nghe ở tai, loa nói ở miệng/cằm | `hf-crop-hqFr160-phone.png`, `hf-crop-hqVM160-phone.png`, `hf-ph.png`, `hf-phF.png` |
| 14, 15, 17, 19 nắm đấm trên bàn | **sửa** (G1) + mốc của B | | `hf-crop-table.png`; ảnh cảnh ở mục [B] |
| 16, 18 | agent B (mốc) | | mục [B] |
| 20 handsRifle tay phải dưới cổ báng | **sửa** | G4 | `hf-rifR.png`, `hf-crop-rifle-L.png`, `hf-rif0.png` |
| 21 handsRifle1 khuỷu/báng/đầu | **sửa một phần** | báng sát hõm vai hơn, đầu cúi theo nòng, khuỷu phải đẩy ra ngoài (pole mới); ở góc trước-trái cẳng tay phải vẫn thấy chéo dưới súng | `hf-crop-rifle1.png` |
| 22 trench tay trái vượt ốp | **sửa** | G4 + `gripL` MAS-36 z 0,25 → 0,21 (trong tầm tay) | `hf-crop-trench200-aimer.png`, `hf-crop-trench160-aimer.png` |
| 23 MAT-49 tay trái | **sửa** | nắm hộp tiếp đạn từ bên trái, ngón vòng ra trước | `hf-crop-assault165-mat49.png`, `hf-crop-mat49.png` |
| 24 xung phong tay không | **động cơ xong**: tư thế mới `pose="port"` (súng ôm trước ngực, hai tay trên súng, theo lưng gập); agent C gắn vào cảnh | | `hf-crop-port.png` (DevShots `handsPort`, `handsPortR`) |
| 25 súng đeo lưng cắt mũ | **sửa** | `rotation.z` ±0,28, treo `[0, −0,1, −0,34]`; nòng đi sau mũ, có khe hở | `hf-crop-drop140-sling.png` |
| 26, 27 | agent C | | |

Ảnh cận mới trong `ShotsCheck.tsx` (DevShots): `handsRope`, `handsRopeSide`, `handsRopeFront`, `handsRopeMarks`, `handsBike`,
`handsBikeSack`, `handsBikeFull`, `handsTable`, `handsPhone`, `handsPhoneFront`, `handsRifleR`, `handsRifleL`, `handsMat49`,
`handsMat49R`, `handsPort`, `handsPortR`.

Chưa làm / còn thấy: dây kéo vẫn dày so với nắm tay ở cận (hiện 3,4 cm); đoạn dây từ vai xuống nắm trên hơi cong ra trước ở góc
nghiêng; vòng thắt lưng của dân công (torus) lơ lửng quanh eo ở góc cận (`dress`, không thuộc tay); `holds="shell"` (yêu cầu tuỳ
chọn của C) chưa làm.

## Soát lại sau sửa (2/12/2026)

Checker chỉ đọc. Bundle riêng `remotion/out/bundle-recheck` (bundle sau khi có cả A, B, C), mức `standard`. Ảnh tĩnh
`remotion/out/stills/rc-<id>.png` (DevShots khung 10 cho mọi ảnh cận trong `CHECK_SHOTS`; khung trong cảnh như báo cáo gốc),
ảnh phóng `remotion/out/stills/rc-crop-*.png`. Mọi crop dưới đây đã mở xem.

Đã render: DevShots `handsRope`, `handsRopeSide`, `handsRopeFront`, `handsRopeMarks`, `handsBike`, `handsBikeSack`, `handsBikeFull`,
`handsTable`, `handsPhone`, `handsPhoneFront`, `handsRifle`, `handsRifle1`, `handsRifleR`, `handsRifleL`, `handsMat49`, `handsMat49R`,
`handsPort`, `handsPortR`; cảnh: haul 110, 155, 185, 230 · hands 20, 90, 155 · porters 130, 270 · trench 160, 200 ·
assault 40, 165, 210 · drop 140 · guns 150 · hqVM 30, 100, 160 · hqFrench 30, 100, 160 · sandTable 30, 95 · night 120, 190 · rain 110.

**Kết quả: 25 ĐẠT, 2 CHƯA ĐẠT (13 mức VỪA, 21 mức THẤP). Không còn mục CAO nào trong 27 mục gốc.** Có 1 lỗi mới mức CAO (dép, N1).

| # | Kết quả | Ghi chú (crop) |
|---|---|---|
| 1 | **ĐẠT** | `handsRope` máy trước-phải ngang ngực: hai nắm tay xếp chồng trước ngực, dây dọc đi vào đầu nắm trên, ra dưới nắm dưới (`rc-crop-ropeA.png`); góc bên `rc-crop-ropeSide.png` cũng rõ. |
| 2 | **ĐẠT** | haul 110, 155: nắm trên giữa ngực ngay dưới vai phải, nắm dưới thấp hơn ~10 cm, cùng một đường dọc (`rc-crop-haul110-fists.png`, `rc-crop-haul155-fists.png`). |
| 3 | **ĐẠT** | nắm dưới: ngón cái lên trên, đốt ngón quay ra trước, dây vào từ trên. Đoạn dây giữa hai nắm lệch xiên ~2–3 cm (dưới lệch về phía ngón cái), chấp nhận được. |
| 4 | **ĐẠT** | dây từ đỉnh vai phải rơi gần thẳng xuống nắm trên, không còn sát cằm. |
| 5 | **ĐẠT** | haul 230: dây không còn chạy qua mặt (người tiền cảnh mờ DOF) (`rc-crop-haul230-front.png`). |
| 6 | **ĐẠT** | haul 185: đuôi dây người dẫn đầu rơi xuống đất, không còn đầu ống cụt lơ lửng (`rc-haul185.png`). |
| 7 | **ĐẠT** | như mục 2–3 ở góc bên (`rc-crop-ropeSide.png`). |
| 8 | **ĐẠT** | `handsBikeSack`: lòng bàn tay úp lên bao, ngón thả theo mặt bao (`rc-handsBikeSack.png`). Ở cảnh `hands` 20/155 (máy sau-phải) tay phẳng, ngón duỗi, nhưng góc máy không cho thấy chỗ chạm bao (`rc-crop-hands20.png`). |
| 9 | **ĐẠT** (còn nhỏ, THẤP) | nắm kín quanh tay nắm cao su, nằm ngang (`rc-crop-bike-grip.png`). Còn: tâm nắm thấp hơn trục tay nắm ~2 cm (đầu ngón co xuống dưới mặt dưới tay nắm 3–4 cm, nhìn như ngón "treo" dưới tay nắm; thấy cả ở `rc-crop-bike-full.png`, `rc-crop-porters270-grip.png`). Sửa (`troops.tsx`, nhánh `bike`): đặt cổ tay theo `fistCentre` như dây kéo: cổ tay = `gripRef` − (`fistCentre` − `hand`), hoặc nâng đích cổ tay 1,5–2 cm theo pháp tuyến lòng bàn tay. |
| 10 | **ĐẠT** | tay trái với thẳng ra trước tới tay nắm, không vắt ngang thân (`rc-handsBikeFull.png`, `rc-crop-porters130-mid.png`). |
| 11 | **ĐẠT** | hqVM 100: tay trái úp trên bản đồ, tay phải trên sổ, thấy bút chì. Mũi bút chạm đúng mép trước sổ, hơi lố ra ngoài (`rc-crop-hqVM100-writer.png`); nếu sửa: dời sổ 3 cm về phía người viết. |
| 12 | **ĐẠT** | cầm que, đầu que trên bản đồ; tay trái úp phẳng trên bàn (`rc-crop-hqVM100-pointer.png`). |
| 13 | **CHƯA ĐẠT** (VỪA, trước CAO) | Phần cầm đã đúng (ống nằm ngang lòng bàn tay, các ngón quấn quanh thân ống, đầu ngón chạm má). Còn sai: **ống nghe gần như thẳng đứng**, loa nghe ngang thái dương/tai, nhưng **loa nói ở dưới quai hàm, sát cổ**, thấp hơn miệng 6–10 cm và lệch ra ngoài 4–5 cm, ở cả 4 ảnh: `rc-crop-phoneFront.png`, `rc-handsPhone.png`, `rc-crop-hqVM160-phone.png`, `rc-crop-hqFr160-phone.png` (cả hqVM 30). Sửa (`troops.tsx`, `workPose` phone): tính trục ống từ hai mốc trên đầu: loa nghe = tai phải + 1 cm ra ngoài, loa nói = khóe miệng phải + (2 cm ra ngoài, −1 cm, +3 cm ra trước); dựng khung tay từ trục đó (tương đương xoay ống ~25–30° quanh loa nghe về phía mặt). Kiểm: ảnh `handsPhoneFront` thấy loa nói ngang miệng. |
| 14 | **ĐẠT** | hqFrench 100: ngón trỏ duỗi chạm bản đồ, tay kia úp trên bản đồ (`rc-crop-hqFr100-hands.png`). |
| 15 | **ĐẠT** | hqFrench 30: người mũ sắt ngón trỏ ở mép bản đồ, tay trái úp phẳng trên mép bàn (`rc-crop-hqFr30-table.png`). |
| 16 | **ĐẠT** | người gọi điện: tay trái đặt trên nắp hòm (`rc-crop-hqFr100-caller.png`). |
| 17 | **ĐẠT** | sandTable 30, người bên trái: hai lòng bàn tay úp trên mặt khung (`rc-crop-sand30-left.png`). |
| 18 | **ĐẠT** | hai người phía xa: tay trên khung, không còn treo lơ lửng (`rc-sand95.png`). |
| 19 | **ĐẠT** | người cầm que: tay trái úp trên khung, que nằm trong nắm tay phải (`rc-crop-sand30-right.png`). |
| 20 | **ĐẠT** | nhìn bên phải: tay phải ôm cổ báng, tay trái đỡ dưới ốp gỗ, ngón ôm lên hai bên (`rc-crop-rifle-side.png`, `rc-handsRifleR.png`, `rc-handsRifleL.png`). |
| 21 | **CHƯA ĐẠT** (THẤP) | Đã đạt: khuỷu phải ra ngoài, báng nằm sau cánh tay giơ ngang (hõm vai), lòng bàn tay trái đỡ dưới ốp. Còn: **má chưa áp báng**, mắt cao hơn khe ngắm ~4–5 cm, đường ngắm đi dưới cằm (`rc-crop-rifle1.png`, `rc-crop-rifle-side.png`). Sửa: `turnHead` về mốc `sight` k 0,6 → 0,85 cộng nghiêng đầu (roll) 8–10° về phía báng; hoặc nâng `pocket` 2–3 cm. Đo: khoảng cách mắt phải → đường khe ngắm–đầu ruồi ≤ 1,5 cm. |
| 22 | **ĐẠT** | trench 160, 200: tay phải ở cổ báng, tay trái đỡ dưới ốp gỗ, nòng ra lỗ châu mai (`rc-crop-trench160-aimer.png`, `rc-crop-trench200-aimer.png`). |
| 23 | **ĐẠT** (còn nhỏ, THẤP) | assault 165: tay trái nắm đầu hộp tiếp đạn, tay phải ở tay nắm (`rc-crop-assault165-mat49.png`). Ở `handsMat49R` ngón trỏ tay trái dựng chéo, đè lên ngón giữa (`rc-crop-mat49R-left.png`), xem N6. |
| 24 | **ĐẠT** | người xung phong cầm súng (`port`) ở assault 40, 210, night 120 (nhỏ); cận `rc-crop-portR.png`: tay phải ở cổ báng, tay trái dưới ốp. Xem N7. |
| 25 | **ĐẠT** | drop 140: nòng đi sau vành mũ, có khe hở (`rc-crop-drop140-sling.png`). |
| 26 | **ĐẠT** | guns 150: không còn ai "nhặt không khí" trong khung (`rc-guns150.png`). |
| 27 | **ĐẠT** | night 190: chớp nòng ở trước nòng, không sau lưng ai (`rc-night190.png`). |

### Lỗi mới phát hiện

- **N1. Dép cao su dựng đứng cạnh gót, không nằm dưới gan bàn chân** (porters 270, chính là góc **chân**; cả `handsBikeFull`).
  Mức: **CAO**. Crop: `rc-crop-porters270-feet.png`. Nguyên nhân (`troops.tsx`, khoảng dòng 351): dép là hộp phẳng gắn xương
  `foot_*` theo dáng gốc; ở pha nhấc gót của clip đi bộ, xương xoay nên tấm dép dựng đứng sau gót. Sửa: tính lại dép mỗi khung theo
  mặt gan bàn chân (`foot` → `ball`, pháp tuyến = trục lên của xương `ball`), hoặc gắn nửa trước vào `ball_*`, nửa sau vào `foot_*`;
  kiểm hai ảnh cách nhau 15 khung ở góc chân. (Bộ đội ngồi xổm trong `handsPortR` thì dép đúng.)
- **N2. Dây đeo ngực (hộp 0,03 × 0,4 m, gắn cứng `spine_03`) chĩa ra trước bụng thành các thanh tối khi người ngả** (haul 110,
  155, `handsRope`, `handsRopeFront`), cắt qua cẳng tay. Mức: **VỪA**. Crop: `rc-crop-ropeA.png`, `rc-crop-haul110-fists.png`.
  Sửa (`troops.tsx` dòng ~386): chia dây làm hai đoạn (`spine_03` và `spine_01`) hoặc dùng `cloth` theo xương, hoặc rút còn 0,2 m.
- **N3. Viền DOF răng cưa trắng quanh hình người trước nền trời sáng** (haul 110, 155; lỗ châu mai trench 160, 200, nòng súng
  bị kéo thành vệt; porters 270 cạnh tay; drop 140 viền nhiều lớp quanh mũ). Mức: **VỪA** (trench là cận 2,2 s).
  Crop: `rc-crop-trench200-aimer.png`, `rc-crop-haul155-fists.png`, `rc-crop-drop140-sling.png`. Sửa: giảm `aperture` ở các góc này,
  hoặc kẹp bán kính nhòe ở vùng nền xa sáng; kiểm lại ảnh tĩnh đúng các khung trên.
- **N4. `handsTable`: tay phải người bên trái treo trong không khí ngoài góc bàn** (mốc `reachA.r` nằm ngoài mặt bàn). Mức: **THẤP**
  (chỉ ảnh kiểm, cảnh thật đã ĐẠT). Crop: `rc-crop-table-leftR.png`. Sửa (`ShotsCheck.tsx`): dời `reachA.r` vào trong bàn ≥ 12 cm.
- **N5. `handsRopeFront` mờ sương gần trắng**, không soi được ngón. Mức: **THẤP** (ảnh kiểm). Crop: `rc-crop-ropeFront.png`. Sửa: tắt
  sương hoặc kéo máy gần hơn trong góc kiểm này.
- **N6. MAT-49, tay trái: ngón trỏ dựng chéo đè lên ngón giữa** (`handsMat49R`). Mức: **THẤP**. Crop: `rc-crop-mat49R-left.png`.
  Sửa: co ngón trỏ bằng các ngón còn lại (bỏ ngón trỏ khỏi danh sách `open`, hoặc giảm độ dạng ngón trỏ).
- **N7. Tư thế `port`**: bộ đội cầm MAT-49 có tay phải mở, ngửa dưới thân súng, không thấy nắm tay nắm (`rc-crop-port-vm.png`);
  lính Pháp có một chấm trắng sáng ở miệng nòng, sát cằm (`rc-crop-port-fr.png`, có thể là điểm sáng phản chiếu hoặc hạt chớp nòng
  còn sót). Mức: **THẤP** (người chạy ở cảnh thật < 40 px). Sửa: `curlFingers` tay phải trong `port` cho MAT-49 lên 0,9 quanh tay
  nắm; kiểm nguồn chấm trắng (`fx` chớp nòng phải tắt hẳn khi `port`).
- **N8. Bọc vải trên lưng dân công** (capsule ngang) nhìn từ bên thành quả cầu lơ lửng sau vai, không có dây buộc (`hands` 20, 90,
  155). Mức: **THẤP**. Crop: `rc-crop-hands20.png`. Sửa: thêm dây chéo ngực hoặc đặt bọc sát lưng hơn.

## Sửa lượt 5 (2/12/2026)

Bundle riêng `remotion/out/bundle-fix5`, mức `standard`. Ảnh `remotion/out/stills/f5-*.png` (DevShots khung 10 trừ khi ghi khác;
cảnh DbpDemo `only`). Sửa trong `troops.tsx`, `assets.tsx` (Model), `ShotsCheck.tsx`. `npx tsc --noEmit` qua.

| # | Kết quả | Cách sửa, ảnh |
|---|---|---|
| N1 (CAO) | **Đã sửa** | Dép dựng từ chính lưới bàn chân (tư thế gốc): đế = viền gan bàn chân + 7 mm, dày 1,3 cm; nửa gót gắn `foot_*`, nửa mũi gắn `ball_*` (chồng 3 cm quanh khớp ngón) nên đế gập theo ngón khi nhấc gót. Thêm hai quai chéo mu bàn chân và quai sau gót (bố cục quai chung chung, chưa có nguồn riêng). `f5-handsFeet-10/25/40.png`, `f5-crop-feet10.png`, `f5-crop-feet25.png`; cảnh thật `f5-porters270.png`, `f5-crop-porters270-feet.png`. Còn: thấy đường nối nhỏ giữa hai nửa đế ở cận. |
| 13 (VỪA) | **Đã sửa** | Mốc mặt đo trên lưới (`out/f5-head.mjs`, `out/f5-eye.mjs`), lưu trong hệ xương `Head`: loa nghe ở tai, trục ống hướng tới điểm ngay trên-trước khóe miệng phải. Mốc "miệng" cũ thấp 5 cm (dưới cằm). Loa nói giờ ngang khóe miệng: `f5-handsPhoneFront-10.png`, `f5-crop-phoneFront.png`, `f5-handsPhone-10.png`. Chưa render lại hqVM/hqFrench 160. |
| N2 (VỪA) | **Đã sửa** | Dây đeo ngực dựng thành nhiều đoạn trên bề mặt áo (bao lồi của mặt cắt thân, qua túi ngực), mỗi đoạn gắn xương sống ở độ cao của nó (`spine_01/02/03`), nên gập theo lưng. `f5-handsRifle1-10.png`, `f5-handsRopeFront-10.png`, `f5-haul155.png`. Còn: bậc nhỏ chỗ dây lên túi ngực (`f5-handsMat49R-10.png`). |
| 21 (THẤP) | **Đã sửa** | Áp má: đầu nhìn dọc nòng, cổ (`neck_01`) gập tối đa 0,65 rad để mắt phải về điểm 7 cm sau khe ngắm; phần thiếu (≤ 3 cm) nâng súng trong hõm vai. `f5-handsAimEye-10.png`, `f5-crop-aimEye.png`, `f5-handsRifle1-10.png`. |
| 9 (THẤP) | **Đã sửa** | Cổ tay nâng 2 cm theo mu bàn tay: nắm tay ôm giữa tay nắm. `f5-crop-porters270-grip.png`, `f5-handsBike-10.png`. |
| 23/N6 (THẤP) | **Đã sửa** | MAT-49 tay trái: ngón cái để duỗi dọc mặt trái hộp tiếp đạn (co ngón cái chéo lòng bàn tay làm các ngón bắt chéo). `f5-handsMat49R-10.png`. |
| N4 (THẤP) | **Chưa đạt** | Đã dời mốc và người (mốc cách cạnh bàn 14 cm), kẹp hướng ngón luôn ra trước. Tay phải người bên trái vẫn treo trên mép bàn: tay phải (clip Idle) không với tới khi `lean` 0,55. Chỉ là ảnh kiểm; cảnh thật đã ĐẠT. `f5-handsTable-10.png`, `f5-handsTableMarks-10.png` (chấm: tím = lòng bàn tay, xanh = cổ tay). |
| N5 (THẤP) | **Đã sửa** | Góc trước nhìn từ trên xuống nắm tay (máy cũ thấp, ngửa lên trời sáng nên trắng cả khung); sương 0,001. `f5-handsRopeFront-10.png`. |
| N7 (THẤP) | **Đã sửa** (MAT-49 một phần) | Chấm trắng là núm lưỡi lê thép bóng ở miệng nòng MAS-36: mọi phần thép bóng của súng trên người đổi sang thép mờ (`dullBright`). Tay phải `port` co 0,95. `f5-crop-port-fr.png` (hết chấm trắng); `f5-crop-port-vm.png`: tay phải bộ đội đã nắm, nhưng vẫn nằm dưới thân súng, chưa thấy rõ tay nắm súng. |
| N8 (THẤP) | **Đã sửa** | Bọc vải đặt sát lưng (theo mặt lưng của thân, dẹt 0,75) và buộc bằng dải vải vòng quanh ngực dưới nách, thắt nút trước ngực. Dải qua vai cũ thành quai lơ lửng trên vai khi người ngả. `f5-handsBundle-10.png`. |

Thêm theo yêu cầu chủ kênh (2/12/2026):
- **MAT-49 bắn loạt**: 3–6 viên/loạt, 10 viên/giây, nghỉ `shootEvery` giữa hai loạt; giật nhỏ mỗi viên, nòng ngóc dần trong loạt rồi hạ lại; chớp nòng một khung mỗi viên. MAS-36 bắn phát một, cách nhau ít nhất 1,2 s, tay phải đưa lên khóa nòng rồi về giữa hai phát. `shotTimes(kind, shootEvery, seed, t0, t1)` và `trooperGun(side, seed)` (troops.tsx) cho `sound.tsx` đặt một tiếng súng mỗi viên. Ảnh `f5-handsBurst-31/34/40.png` (chưa soát kỹ chớp nòng; video có loạt bắn phải qua `tools/flash_check.py`).
- **Chuyển clip mềm**: `Model`/`Trooper` thêm `clipB`, `blend` (0 = `clip`, 1 = `clipB`, cùng đồng hồ `t`); cảnh tăng `blend` trong ~0,35 s. Không có `clipB` thì chạy như cũ.
- **Khuôn mặt mới nối vào `Trooper`** (`faces.tsx`, `upgradeFace(o, { seed })` ngay sau `dress`; bỏ nửa quả cầu tóc trong `face()`).
  Chỉnh trong `faces.tsx`: lông mày phẳng hơn (giữ độ cao giữa, độ dốc còn 20%, độ cong 35%, đuôi cao hơn đầu trong 1 mm, sợi đầu
  trong bớt dựng), chân tóc gọn (bớt nhiễu, vùng thưa hẹp hơn), môi đậm hơn. Sửa lỗi: gọi `upgradeFace` hai lần (FaceLab bọc một
  Trooper đã nâng mặt) làm chèn shader hai lần và thân người biến mất; nay đánh dấu trên chính lưới thân. Ảnh:
  `f5-face-close-fr-warm.png`, `f5-face-close-vm-day.png`, `f5-hqFrench-170.png`, `f5-hqVM-185.png` (loa nói ống nghe cũng đúng
  ở cảnh thật), cảnh xa `f5-porters50.png` (ảnh tĩnh không thấy lỗi; nhấp nháy chỉ kiểm được trên video).
