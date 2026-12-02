# b02 Phần 2 · Độ đa dạng cảnh: mình lặp ở đâu, đối thủ xử lý thế nào (2/12/2026)

Phản hồi của chủ kênh về bản cắt Phần 2 (`remotion/out/b02-part2-720p.mp4`, 6:02):
màn ra-đa và bệ phóng lặp lại; B-52 lặp cùng một góc ("nothing fresh"); không chiến ở 4:00 trông như bay đội hình;
xạ thủ đuôi ở 4:10 bắn vào khoảng không; sau khi thả bom (4:36) phải cắt xuống mặt đất cho thấy bom nổ.
File này chỉ học **kỹ thuật** (cách đặt máy, cách nối cảnh), không chép thiết kế. Đọc cùng bảng R1–R17 trong `CLAUDE.md`
(nhất là R3, R9, R10, R15, R16, R17) và các study trước: `docs/madeunseen-study-2026-12-02.md`,
`docs/competitor-study-2026-12-02.md`, `docs/competitor-gap-b02-2026-12-02.md`, `docs/airdemo-qa-3.md`.

**Cách làm.** Bản của mình: danh sách đoạn lấy thẳng từ `layout()` trong `remotion/src/episodes/b02/part2/script.ts` (mốc chính xác
tới khung hình), đối chiếu với 121 khung trích mỗi 3 s ở `remotion/out/gap-p2/` (`sheet0–4.jpg` là ảnh ghép, `hisheet.jpg` là 12 khung
3:40–4:50 ở 640 px). Lưu ý: lúc trích, `b02-part2-720p.mp4` đang được ghi lại (21:14); khung 3 s lấy từ bản 21:05, khung độ phân giải cao lấy
từ `b02-part2-std.mp4` (bản 21:14), cùng dựng hình. Đối thủ: **storyboard công khai** của YouTube (ô 320×180, mỗi 5 s hoặc 10 s, nên mốc
±5–10 s), tiêu đề và độ dài qua trang xem; không tải video, không nghe âm thanh. Ảnh storyboard để trong scratchpad, không đưa vào repo.

---

## 1. Bản của mình: nhật ký cảnh và số lặp

**Tổng:** 91 đoạn hình trong 6:02 (15 đoạn/phút, trung bình 4,0 s). Nhưng chỉ có **44 thiết kế cảnh khác nhau**:
**47/91 đoạn (52%) là chiếu lại một thiết kế đã dùng** (cùng component, cùng máy quay, cùng ánh sáng). Nhịp cắt đạt (≥ 85% khoảng 10 s có
đoạn mới), nhưng "đoạn mới" phần lớn là **cảnh cũ quay lại**, nên mắt người xem thấy lặp. Đây chính là lỗi R15: các cảnh chèn thêm để đạt
nhịp (`ALT_SHOT`, `PLAN` trong `script.ts`) đều lấy lại cảnh có sẵn.

Thiết kế mới xuất hiện theo phút (đoạn / thiết kế khác nhau / thiết kế lần đầu xuất hiện trong phim):

| Phút | Đoạn | Thiết kế khác nhau | Lần đầu |
|---|---|---|---|
| 0:00–0:59 | 16 | 9 | 9 |
| 1:00–1:59 | 17 | 10 | 8 |
| 2:00–2:59 | 16 | 12 | 8 |
| 3:00–3:59 | 15 | 14 | 8 |
| 4:00–4:59 | 12 | 10 | **5** |
| 5:00–6:02 | 15 | 10 | 6 |

### Lặp nhiều nhất (thiết kế · số lần · tổng thời lượng · mốc)

| Thiết kế (component) | Lần | Giây | Mốc | Ghi chú từ khung |
|---|---|---|---|---|
| **Màn ra-đa** `ShotScope` (scope, scope2–6) | **11** | 38,3 | 1:11, 1:19, 1:26, 1:34, 1:37, 1:46, 2:11, 2:43, 3:33, 5:40, 5:54 | cùng một khung tròn xanh, cùng cỡ, chỉ khác có/không có đốm sáng. Thêm `radarRoom` 1:17 (2 s). Riêng 1:11–1:49: 6 lần trong 38 s |
| **B-52 nhìn từ dưới, có trăng** `ShotBellyMoon` | **6** | 22,9 | 0:21, 0:50, 1:30, 1:49, 4:04, 5:26 | cùng bóng máy bay giữa khung, trăng bên phải, 3 vệt khói ngang |
| Bản đồ đường bay `ShotMapRoutes` | 6 | 21,0 | 0:25, 0:32, 0:37, 0:43, 4:30, 5:32 | chấp nhận được (bản đồ có tiến triển), nhưng 4:30 lặp đúng khung 0:43 |
| **Mũi B-52 bổ lớp có người** `ShotCockpitExt` + `crewCockpit` | **5** | 21,7 | 0:11, 0:35, 2:49, 4:13, 4:51 | cùng góc 3/4 trước mũi, cùng mảng mây |
| Ruộng Phù Lỗ `phulo-fields` | 4 | 15,3 | 5:35, 5:43, 5:50, 5:57 | xen với scope 2 lần; trời xám **trông như ban ngày** trong khi đang kể đêm 18/12 (nên kiểm, R3/R9) |
| Cell 3 vệt khói `ShotCellWide` | 3 | 13,3 | 0:05, 1:42, 2:14 | cùng 3 đường chéo trên nền đen |
| **Bệ phóng xoay** `ShotSamSlew` | **3** | 9,5 | 1:23, 2:05, 2:46 | cùng góc thấp sau ụ đất, cùng ánh sáng; thêm `SamLaunch` 2:53, 3:03 cùng chỗ → **5 lần bệ phóng từ cùng một phía** |
| Đường phố Hà Nội `street` | 3 | 10,8 | 1:55, 1:58, 4:46 | |
| Tên lửa xuyên mây `ShotDeckPunch` | 3 | 9,2 | 2:30, 3:01, 3:09 | |
| Còn lại 2 lần mỗi thiết kế | — | — | chase 0:16/0:29, bayDoors 0:40/4:22, side, escorts 0:58/3:44, explain-site, halfangle, climbWide 2:37/3:13, trailUp 2:57/3:05, tailGun, cityFlashes 4:35/5:47, panorama | |

**Theo chủ thể** (đoạn / giây): B-52 ngoài trời 20 đoạn / 78,7 s, nhưng chỉ **6 thiết kế**; ra-đa 12 / 40,3 s, **2 thiết kế**;
bệ phóng và phóng 7 / 22,9 s, **3 thiết kế**; thành phố, mặt đất 9 / 34 s.

### Đoạn chủ kênh chỉ ra (khung trong `hisheet.jpg`)
- **3:37–3:45 `migClimb`**: khung gần đen, MiG là một chấm vài pixel (lỗi R3). Người xem không biết đang xem gì.
- **3:47 `headOn`**: máy quay **bám sau F-4**, F-4 chiếm giữa khung, không có đối thủ trong hình → đọc thành "bay theo đồng đội".
- **3:52 `break`**: một máy bay lao về máy quay có chớp sáng, rồi lộn vòng với vệt hơi; không có máy bay thứ hai trong cùng khung.
- **3:59 `size`**: B-52 với F-4 bay **song song phía trên**, cùng hướng, cùng tốc độ → đúng hình ảnh "wingmen" mà chủ kênh phàn nàn.
- **4:08–4:22 `tailGun`**: đuôi đứng và cánh đuôi chiếm nửa khung, lửa đầu nòng, **phía sau là trời trống**; xen `noseB` (lần thứ 3 của mũi bổ lớp).
- **4:25–4:35 `bombString` → `mapTargets`**: ở 720p gần như chỉ thấy mây (chuỗi bom quá nhỏ), rồi bản đồ (lặp 0:43).
- **4:35 `cityFlashes`**: nhìn thẳng xuống mây, một hàng 7 đốm sáng và vài quầng cam: đây là chỗ duy nhất "bom chạm đất", và nó vẫn ở trên trời.
- **4:40–4:51 `roofRumble`, `street`**: tán cây và đạn vạch ở Hà Nội (không phải sân bay hay ga đang bị đánh), rồi phố (lần thứ 3).

---

## 2. Đối thủ: họ giải đúng mấy bài này thế nào

| # | Video | Kênh | Dài | Storyboard |
|---|---|---|---|---|
| A | [When Only One B-17 Came Home](https://www.youtube.com/watch?v=Sfuftai5uj0) | Yarnhub | 15:19 | 10 s/ô |
| B | [How Did a German Spook Shoot from Below?](https://www.youtube.com/watch?v=kkVJWqgZX-s) (tiêm kích đêm vs Lancaster) | Yarnhub | 8:06 | 5 s/ô |
| C | [Phantom vs MiG 21](https://www.youtube.com/watch?v=H4VaslXwV7U) (Bolo 1967) | Yarnhub | 7:04 | 5 s/ô (160 px) |
| D | [The Dam Busters](https://www.youtube.com/watch?v=v4PUxf6mNAE) (đêm, thả bom → mục tiêu) | Yarnhub | 8:07 | 5 s/ô |
| E | [Operation Linebacker II – The B-52s go to Hanoi](https://www.youtube.com/watch?v=aShr8VCCAOM) | The Operations Room | 15:42 | 10 s/ô |
| F | [How Wild Weasels Hunted SAMs](https://www.youtube.com/watch?v=p50LO0B-6JU) (3D, trận địa SAM, Bắc Việt 1967) | Black Box Files | 59:51 | 10 s/ô |

Mustard, Real Engineering, Dark Skies, Ridgeline đã xem ở study trước: Mustard/Real Engineering chưa có tập Việt Nam, Dark Skies
toàn phim tư liệu, Ridgeline gần như không có hình dựng; không giúp gì cho bài "đặt máy 3D" nên không xem lại.
Made Unseen (Hà Nội 1972) đã phân tích từng cảnh ở `docs/madeunseen-study-2026-12-02.md` mục 3–4.

### Đo độ đa dạng (trên storyboard)
- **A (B-17), 3:00–5:50 (18 ô):** 18/18 ô là cảnh khác nhau. Đội hình B-17 xuất hiện ở **7 ô**, nhưng mỗi lần từ một vị trí khác:
  qua súng đuôi (3:10), qua vòng ngắm (3:20), qua cửa sổ thân (3:30, 3:40), qua tháp pháo trên lưng (3:50), từ trên cao nhìn xuống (4:30),
  qua kính mũi (4:40). Tức là **máy bay giữ nguyên, máy quay đổi chỗ ngồi**: mỗi lần quay lại là từ chỗ của một thành viên tổ bay.
- **B (đêm), 0:00–2:55 (36 ô):** khoảng 30 cảnh khác nhau. Mặt tổ bay quay lại ~10 lần nhưng xen kẽ 4 cỡ cảnh (cận mặt, qua vai,
  trung có cabin, rộng ngoài cửa kính). Đêm nhưng **sáng xanh trăng, chủ thể to**: không ô nào đen như 3:37 của mình.
- **D (Dam Busters), 3:00–4:45 (22 ô):** quả bom xuất hiện 5 lần với **5 ống kính khác nhau** (cận trục quay 3:05, dưới bụng 3:20, nghiêng
  3:45, lăn trên mặt nước từ góc thấp 4:25, cột nước từ mặt nước 4:30); con đập 5 lần với 5 góc (rộng có phao 3:25, từ đỉnh đập nhìn xuống 3:55,
  ngang mặt nước có trăng 4:30, cận vết nứt 4:40, từ trên xuống lúc vỡ 4:45).
- **E (Ops Room):** gần như toàn bản đồ, nhưng **đổi cỡ bản đồ** liên tục: cận Hà Nội có nhãn CHARCOAL và vệt SAM (6:00–6:20), rộng Bắc Bộ
  địa hình (6:40–7:00), cận nhất sân bay Gia Lâm (7:50), Guam xanh biển (10:30–11:00); chèn **ảnh tư liệu nhỏ** vào góc (SA-2 trên bệ 6:30,
  B-52 cất cánh 9:20, ảnh trinh sát 10:10). Không có hai ô bản đồ liền nhau cùng cỡ.
- **Mình:** cùng phép đo (khung mỗi 3 s): trong 3:00–5:50, 9/57 khung là màn ra-đa hoặc bụng B-52 đã thấy; 4:00–4:59 chỉ 5 thiết kế mới.

### Màn ra-đa và trận địa SAM: không lặp bằng cách nào
- **F 6:30–11:50:** mỗi thiết bị một lần, mỗi lần một góc khác: bệ phóng góc thấp giữa chuối (6:30), toàn trận địa (6:40), **từ trên cao
  thấy hình ngôi sao** (6:50), bệ phóng nghiêng phải có nhãn "V-750" (7:20), tên lửa cận có nhãn bộ phận (7:30–7:50), ra-đa Spoon Rest (8:00, 8:10
  "170 Miles"), Fan Song có búp sóng tới F-105 (8:30–8:40), pháo S-60 có tiền cảnh thân cau che nửa khung (10:10–10:30), ra-đa Fire Can (11:20,
  "37 miles"), trận địa từ trên ngọn cây (11:40). **Ảnh trinh sát thật** của một trận địa đặt cạnh bản 3D cùng bố cục (7:10).
  Khi trận địa quay lại ở 47:20–47:50 thì là **ngang mặt đất, máy đặt cố định**: trước (47:40) và sau, khói đen bốc lên (47:50).
- **F 42:00–42:20:** ghép **mặt đất → trên trời**: kíp pháo bắn lên (42:00) → F-105 lao về phía máy (42:10) → đĩa ra-đa tiền cảnh, khói
  (42:20). Cảnh mặt đất luôn đi kèm "nó đang nhắm vào cái gì".
- **C 2:30–2:45:** phía Việt Nam: ăng-ten ra-đa nhìn từ dưới (2:30), **phòng điều khiển có người và màn tròn** (2:35), phi công chạy ra máy bay
  (2:40). Màn ra-đa chỉ xuất hiện **một lần**, sau đó câu chuyện chuyển sang người.
- **E:** trận địa SAM là cụm biểu tượng quanh Hà Nội; mỗi lần kể một lượt phóng thì đổi cỡ bản đồ và vẽ vệt khói từ biểu tượng tới cell, không lặp
  một hình động.

### Không chiến đọc thành đối đầu
- **C 3:20:** **qua vai phi công F-4**, đối thủ là chấm nhỏ phía trước với vệt khói: người xem biết ai đuổi ai trong 1 s.
  3:10, 3:25: **vệt tên lửa và vệt hơi vẽ thành đường cong lớn** trên trời, hai đường cắt nhau. 4:40: F-4 **ngược sáng mặt trời**.
  4:50–4:55: cận mặt phi công MiG; 5:20: cận mặt phi công F-4 (cắt xen hai phía, cùng cỡ cảnh). 5:00: **vòng ngắm có mục tiêu** trong vòng.
  (C có kết quả trúng/rơi vì Bolo có ghi nhận; mình không làm phần đó.)
- **B 1:55–2:05, 4:30–5:10:** máy quay **trong buồng lái kẻ tấn công nhìn lên** qua kính (1:55) → nòng súng tiền cảnh, Lancaster ở xa phía trên
  (4:30, 4:35) → vòng ngắm trên kính (4:45) → đạn vạch hội tụ về phía mục tiêu (5:05–5:10). Kẻ tấn công và mục tiêu **luôn cùng khung**.
- **F 44:50, 46:40:** MiG-21 trắng **lao thẳng vào máy quay** (đối đầu) rồi cắt sang buồng lái F-105 (47:00).

### Súng phòng vệ bắn thì phải thấy bắn vào ai (đúng lỗi 4:10)
Mẫu của Yarnhub (A) ổn định qua nhiều đoạn:
1. **Qua vai xạ thủ**, súng và mục tiêu cùng khung: súng đuôi khai hỏa, đội hình phía sau (3:10); xạ thủ ngắm, tiêm kích ở xa (4:10, 5:10).
2. **Góc ngược: kẻ tấn công lao vào máy quay, đầu nòng chớp** (4:20): đây là cảnh "đối thủ" mà mình thiếu.
3. **POV vòng ngắm**: vòng tròn ngắm có tiêm kích bên trong, đạn vạch đi về phía nó (3:20, 11:30).
4. **Nhìn vào xạ thủ từ bên ngoài** (từ phía kẻ tấn công): mặt xạ thủ trong ụ súng đuôi (10:40).
5. Đạn vạch kẻ thành **đường từ máy quay đi ra** (5:30) nên hướng bắn rõ.
Không ô nào cho thấy súng bắn mà không có mục tiêu trong khung hoặc ở cảnh ngay sau.

### Thả bom → mặt đất
- **D 3:15–4:45:** chuỗi đủ nhịp: **từ trên nhìn xuống** máy bay và quả bom rời bụng trên mặt nước (3:15) → **cận quả bom dưới bụng** (3:20) →
  **rộng mục tiêu** (đập, phao, vùng nổ, 3:25) → **góc thấp ngang mặt nước**, bom lăn về đập (4:25) → **cột nước trước đập, có trăng** (4:30) →
  **cận vết nứt** (4:40) → **từ trên, đập vỡ** (4:45). Máy quay **xuống tới mục tiêu**, ở lại đó 3–4 cảnh, đổi cỡ mỗi cảnh.
- **F 47:30–47:50:** F-105 bổ nhào từ trên nhìn xuống (47:30) → **máy cố định ngang mặt đất ở trận địa** (47:40) → **cùng khung đó, khói đen**
  (47:50). Kỹ thuật "trước / sau cùng một khung máy" rẻ và rõ.
- **E 10:00–10:20:** ảnh tư liệu: chớp nổ đêm ở chân trời, **ảnh trinh sát ga sau trận** có vệt hố bom, B-52 thả chuỗi bom. Ops Room nối trời →
  đất bằng ảnh thật, không bằng 3D.
- **Made Unseen 1:40–1:48** (study trước): B-52 thả bom nhìn ngang → nổ dưới đất → nhà cháy → ban ngày dọn dẹp. Mình không làm người và nhà dân,
  nhưng nhịp "trời → đất → sáng hôm sau" dùng được cho mục tiêu quân sự.

### Chuyển trời ↔ đất
- **Theo âm thanh và ánh sáng:** chớp dưới mây (trời) → cắt xuống đất, nền mây phía trên bị chớp soi từ dưới (D 4:30 có trăng và cột nước cùng khung).
- **Theo hướng chuyển động:** vật rơi ra khỏi đáy khung ở cảnh trên → vào từ đỉnh khung ở cảnh dưới (D 3:20 → 3:25; F 47:30 → 47:40).
- **Bản đồ làm cầu** (E): bản đồ cận mục tiêu → ảnh thật của mục tiêu.

---

## 3. Bộ thực đơn cảnh cho Phần 2 (mỗi chủ thể 8–10 thiết kế khác nhau)

**Quy tắc dùng:** mỗi thiết kế dùng **một lần** trong một phần (tối đa 2 lần nếu lần 2 đổi ít nhất 2 trong 4 thứ: góc, ống kính, ánh sáng, thời
điểm câu chuyện). Cảnh chèn để giữ nhịp phải lấy từ thực đơn này, không lấy lại cảnh đã chiếu. Ghi vào nhật ký cảnh của phần (R15).
Mọi cảnh: luma trung vị ≥ 60, chủ thể ≥ 8% bề ngang trừ cảnh nói về quy mô (R3), một thứ đỏ (R4), chi tiết không nguồn mặc định tắt (R9).

### 3.1 Màn ra-đa và kíp ra-đa (Việt Nam)
| # | Thiết kế | Góc / ống kính | Chuyển động | Ánh sáng | Trong khung |
|---|---|---|---|---|---|
| R-1 | Ngoài xe ra-đa, đêm | thấp, 24 mm | ăng-ten quay, máy đứng | trăng + khe cửa sáng xanh | xe, ăng-ten trên nền mây, ruộng |
| R-2 | Toàn cabin từ cửa | ngang mắt, 28 mm | dolly vào chậm | chỉ ánh màn hình | 3 bóng người trước 3 màn, dây cáp |
| R-3 | Qua vai trắc thủ | 50 mm, màn hơi mờ nét | rack focus từ vai sang màn | xanh lục hắt lên mặt | mũ, vai, nửa màn |
| R-4 | Cận tay trên tay quay | 85 mm, nghiêng | tay xoay (R1: tay chạm tay quay) | màn phản chiếu lên kim loại | tay, núm, vạch chia |
| R-5 | Macro mặt màn | 100 mm macro | không | nhiễu kín khung | hạt nhiễu, rồi 3 điểm sáng hiện ra: **chỉ dùng cho câu Nghiêm Đình Tích** |
| R-6 | Màn nhìn nghiêng 60° | 35 mm | trượt ngang | xanh, mặt kính có phản chiếu bóng người | mép màn, kim đồng hồ đo |
| R-7 | Bàn tiêu đồ / điện thoại | 50 mm | tay cầm ống nghe lên | đèn bàn vàng | ống nghe, bảng ghi `[CẦN KIỂM nguồn bố trí sở chỉ huy]` |
| R-8 | Đồng hồ treo tường 19:10 | 85 mm, rack focus ra màn | | | khớp mốc 6:50/7:10 trong lời đọc (đồng hồ là vật chung, không cần nguồn riêng) |
| R-9 | Đối xứng hai phía | chia đôi 50/50 | | | trái: màn nhiễu VN, phải: màn cảnh báo của sĩ quan EW B-52 (`[CẦN KIỂM hình dạng màn ALR]`) |

### 3.2 Bệ phóng và lượt phóng SA-2
| # | Thiết kế | Góc / ống kính | Chuyển động | Ánh sáng | Trong khung |
|---|---|---|---|---|---|
| S-1 | Sau bệ, góc thấp (cảnh hiện có) | 24 mm | bệ xoay | trăng | **dùng một lần** |
| S-2 | Toàn trận địa từ trên, đêm | 35 mm, cao 300 m | xoay chậm | trăng, mái ụ đất có viền sáng | hình 6 bệ quanh ra-đa (bản đêm của explain-site) |
| S-3 | Tilt dọc thân tên lửa | 50 mm, sát | tilt từ đuôi lên mũi | trăng viền | cánh lái, thân, mũi chĩa lên mây |
| S-4 | Từ sau mép ụ đất | 35 mm, máy sát đất | | | chỉ mũi tên lửa ló trên mép ụ, đang nâng |
| S-5 | Từ xa bên kia ruộng | 135 mm | cố định | | trận địa nhỏ, ruộng nước phía trước; lúc phóng chớp phản chiếu trên mặt ruộng |
| S-6 | Phản chiếu dưới nước | 50 mm hướng xuống ruộng | | | ảnh ngược của tên lửa rời bệ |
| S-7 | Sau đuôi, luồng phụt | 24 mm, rung máy | | lửa booster lấp tiền cảnh | bụi bay về máy quay |
| S-8 | Rack focus giữa hai bệ | 85 mm | | | bệ gần nét, bệ xa phóng (`[CẦN KIỂM: đêm 18/12 có bắn loạt hai quả không]`) |
| S-9 | Nhìn ngang tầm xa (long lens) | 200 mm | | | tên lửa rời ray, hàng tre làng nén lại phía sau |
| S-10 | Từ tên lửa nhìn xuống | 18 mm gắn thân | | | trận địa lùi xa, ruộng, rồi mây ập vào |

### 3.3 Cell B-52
| # | Thiết kế | Góc / ống kính | Chuyển động | Ánh sáng | Trong khung |
|---|---|---|---|---|---|
| B-1 | Nhìn từ dưới có trăng (cảnh hiện có) | 50 mm | | | **dùng một lần** |
| B-2 | Từ trên cao xuống | 35 mm, cao hơn cell 2 km | đi theo | trăng | 3 B-52 nhỏ trên biển mây sáng, **bóng máy bay in trên mây** |
| B-3 | Đối đầu, bay qua đầu | 24 mm, thấp hơn | cell lao tới rồi vượt qua máy | | 1 s bụng máy bay lấp khung |
| B-4 | Qua kính buồng lái chiếc số 2 | 35 mm từ trong | | đồng hồ hổ phách | bóng chiếc dẫn đầu phía trước trên mây |
| B-5 | Từ đuôi nhìn về sau | 35 mm từ vị trí súng đuôi | | | 2 chiếc bám sau theo hàng |
| B-6 | Tele nghiêng, nén 3 chiếc | 300 mm | trượt | | ba chiếc chồng lên nhau, lệch độ cao |
| B-7 | Cận động cơ, vệt hơi sinh ra | 85 mm | | | 2 động cơ, vệt trắng hình thành ngay sau ống xả |
| B-8 | Bóng qua mặt trăng | 600 mm | | | đĩa trăng lớn, bóng B-52 đi ngang |
| B-9 | Vòng sau thả bom (PTT) từ đầu cánh | 18 mm gắn đầu cánh | chân trời nghiêng 30° | | cánh, thân, mây nghiêng |
| B-10 | Mũi bổ lớp có người (hiện có) | | | | **dùng một lần** cho câu "six men to a crew" |

### 3.4 Tiêm kích (MiG-21, F-4)
| # | Thiết kế | Góc / ống kính | Trong khung |
|---|---|---|---|
| F-1 | Qua vai phi công MiG | 28 mm từ trong buồng lái | kính trước tối, **đường vệt hơi của dòng B-52 ở xa phía trên** là mục tiêu |
| F-2 | Qua vai ghế sau F-4 | 35 mm | màn ra-đa có đốm, mũ người lái phía trước, kính đen |
| F-3 | Bám đuổi (chase) | 50 mm sau kẻ đuổi | kẻ đuổi 1/3 dưới, mục tiêu là chấm sáng phía trên giữa |
| F-4 | Giao nhau đối đầu | 24 mm giữa hai máy bay | hai máy lao vào nhau, vượt qua máy quay, 8–12 khung |
| F-5 | Góc trời, hai vệt cong rẽ ra | 35 mm từ trên cao | hai vệt hơi hình chữ Y rẽ hai phía (vẽ trận bằng vệt, kiểu C 3:25) |
| F-6 | Góc ngược từ mục tiêu | 50 mm | kẻ đuổi hiện phía sau, mục tiêu nghiêng cánh rẽ |
| F-7 | Lướt mặt mây | 35 mm thấp | MiG sát nóc mây, F-4 cao phía trên ngược sáng trăng |
| F-8 | Cận ống xả đốt sau | 85 mm | MiG đốt sau, kéo lên |
| F-9 | Cắt xen mặt đất ↔ phi công | 50 mm | sĩ quan dẫn đường cầm micro / phi công MiG nghe tai nghe (cùng cỡ cảnh hai bên) |
| F-10 | Vào mây | máy theo MiG vào lớp mây | sợi mây lướt, tối dần (thay "chấm biến mất") |

### 3.5 Mặt đất (mục tiêu quân sự, thành phố)
| # | Thiết kế | Góc / ống kính | Trong khung |
|---|---|---|---|
| G-1 | Sân bay đêm, trước | máy cố định trên bờ ruộng, 35 mm | đường băng, ụ che máy bay, nền mây thấp, trăng mờ |
| G-2 | Cùng khung, trong lúc bom | như G-1 | chuỗi chớp **đi dọc đường băng** trái → phải, nền mây sáng cam từ dưới |
| G-3 | Cùng khung, sau | như G-1 | cột khói, đám cháy rải rác, bụi lắng |
| G-4 | Ga Yên Viên | 50 mm dọc đường ray | ray hội tụ, toa xe đen; chớp đi dọc ray, tia lửa (`[CẦN KIỂM: ga có toa xe đêm 18/12 không]`) |
| G-5 | Nền mây từ dưới | 24 mm ngửa lên | đáy mây bị chớp soi đỏ cam, bóng ngọn tre (nối với cảnh trên mây) |
| G-6 | Chân trời thành phố từ ngoại ô | 135 mm | đường chân trời, chớp xa, phản chiếu trên hồ |
| G-7 | Cửa hầm trú ẩn trống | 35 mm | bụi rơi từ trần, bóng đèn đung đưa; **không người** |
| G-8 | Loa trên cột | 85 mm ngược sáng | loa, chớp phía sau (thay một lần roofSiren) |
| G-9 | Uy Nỗ sáng hôm sau | 24 mm, sương sớm | ruộng đầy hố bom có nước phản chiếu trời; không người (khớp câu 36) |
| G-10 | Cửa sổ, ánh chớp qua chớp lá | 50 mm từ trong nhà | khung cửa, ánh sáng hắt vào tường; không người |

---

## 4. Dựng lại hai đoạn

Thời lượng giữ nguyên theo lời đọc đã thu (mốc dòng lấy từ `layout()`). Nhãn "Illustration · not a recorded engagement" giữ suốt đoạn 27–31
(đã có). Không có cảnh trúng nào lên tiêm kích; không có người hay xác dưới đất; mỗi khung một thứ đỏ.

### 4.1 Tiêm kích và xạ thủ đuôi (dòng 27–32, 3:37–4:22)

| Mốc | Dòng | s | Cảnh (thực đơn) | Mô tả | Thay cho |
|---|---|---|---|---|---|
| 3:37.7 | 27 | 3,5 | F-9 | sĩ quan dẫn đường VN trước bàn tiêu đồ, micro (đối xứng với tổ bay Mỹ) | `migClimb` đen |
| 3:41.2 | 27 | 3,7 | F-1 | qua vai phi công MiG trong mây, thoát lên nóc mây: dải vệt hơi dòng B-52 xa phía trên | `migClimb` |
| 3:44.8 | 28 | 3,0 | F-2 | ghế sau F-4: màn ra-đa có đốm tiến lại, mũ người lái phía trước | `escorts` (lặp 0:58) |
| 3:47.8 | 29 | 1,6 | F-3 | sau MiG (bám đuổi mục tiêu), F-4 là chấm sáng **trước mặt**, đang lại gần | `headOn` (bám sau F-4) |
| 3:49.4 | 29 | 0,4 | F-4 | giao nhau: hai máy vượt qua máy quay, 12 khung, rung + tiếng rít Doppler | |
| 3:49.8 | 29 | 2,6 | F-6 | ngược: từ sau F-4, MiG vừa vượt qua đang nghiêng cánh rẽ phải ở xa | |
| 3:52.4 | 29 | 4,5 | F-5 | từ trên cao: hai vệt hơi rẽ thành chữ Y trên biển mây, "both turn away" | `break` |
| 3:56.9 | 30 | 2,9 | F-10 | máy theo MiG chìm vào nóc mây, tối dần | `migDive` (chấm nhỏ) |
| 3:59.8 | 31 | 4,5 | B-6 + F-7 | tele nghiêng: B-52 dài kín khung, F-4 **cắt ngang phía sau đuôi theo hướng vuông góc** (đi tuần, không bay đội hình), nhãn "B-52: 48 m · F-4: 19 m" `[CẦN KIỂM số đo]` | `size` (song song) |
| 4:04.3 | 31 | 4,3 | B-8 | B-52 qua đĩa trăng (thay lần thứ 5 của bellyMoon) | `bellyMoonD` |
| 4:08.6 | 32 | 3,0 | (mới) | ngoài đuôi B-52D, nhìn vào ụ súng: mũ xạ thủ sau kính, 4 nòng (từ phía kẻ tấn công, kiểu A 10:40) | `tailGun` |
| 4:11.6 | 32 | 3,0 | (mới) | màn ra-đa điều khiển súng của xạ thủ: một đốm tiến vào từ phía sau (`[CẦN KIỂM: B-52D xạ thủ ngắm bằng ra-đa ban đêm; hình dạng màn]`) | `noseB` (lặp lần 3) |
| 4:14.6 | 32 | 4,0 | (mới) | **qua vai, súng đuôi tiền cảnh**: phía sau xa, một bóng mờ có ánh đốt sau đang áp sát; súng khai hỏa, đạn đi về phía bóng đó (đạn vạch chỉ bật nếu có nguồn, R9) | `tailGun` |
| 4:18.6 | 32 | 3,6 | (mới) | rộng từ bên hông: B-52 và bóng kẻ tấn công cùng khung; bóng **rẽ khỏi và chìm vào mây trước khi có kết quả**; cắt | |

Vì sao đúng: kẻ tấn công và mục tiêu luôn cùng khung hoặc ở cảnh ngược ngay sau (R16); súng bắn có thứ để bắn; kết quả không dựng (USAF ghi
nhận, tài liệu VN đã đọc không nhắc: lời đọc nói rõ). Đỏ duy nhất: ánh đốt sau / lửa đầu nòng; huy hiệu, số trên máy bay giảm bão hòa.

### 4.2 Thả bom → mặt đất (dòng 33–36, 4:22–4:51)

| Mốc | Dòng | s | Cảnh | Mô tả | Thay cho |
|---|---|---|---|---|---|
| 4:22.2 | 33 | 3,2 | (hiện có, đổi góc) | bayDoors nhìn **từ ngay dưới khoang**, thấy dàn bom trong khoang (lần 0:40 nhìn nghiêng) | `bayDoors` |
| 4:25.4 | 34 | 2,0 | (mới) | cận dàn giá: bom rời giá từng quả, rơi khỏi đáy khung (kiểu D 3:20) | `bombString` |
| 4:27.4 | 34 | 2,5 | (mới) | rộng ngang, 3 B-52 xếp bậc, ba chuỗi bom chéo xuống **xuyên vào nóc mây** | |
| 4:29.9 | 34 | 2,2 | G-5 | dưới mây: đáy mây ở đỉnh khung, bom ló ra từ đáy mây (vào từ đỉnh khung) | `mapTargets` |
| 4:32.1 | 34 | 3,0 | G-1 → G-2 | sân bay (lời đọc: "airfields"), máy cố định trên bờ ruộng: chuỗi chớp đi dọc đường băng, nền mây cháy cam từ dưới. Bản đồ mục tiêu thu nhỏ vào góc trên trái 2 s cho chữ "on the map" (kiểu E: bản đồ làm cầu) | `mapTargets` |
| 4:35.1 | 35 | 2,5 | G-4 | ga Yên Viên: chớp đi dọc đường ray, tia lửa | `cityFlashes` |
| 4:37.6 | 35 | 2,5 | (hiện có) | **"From above"**: cityFlashes, giờ có nghĩa vì người xem vừa ở dưới đó | `cityFlashes` |
| 4:40.1 | 36 | 3,0 | G-3 | cùng khung G-1: khói cột, cháy rải rác, bụi lắng | `roofRumble` |
| 4:43.1 | 36 | 7,9 | G-9 | Uy Nỗ sáng hôm sau: sương, ruộng hố bom đọng nước, máy trượt chậm ngang; không người. Có thể chen 2 s ruộng từ trên cao để thấy số hố | `roofRumble`, `street` (lặp lần 3) |

Đỏ: chỉ một đám cháy cam/đỏ mỗi khung (nền mây cam nhạt không tính là đỏ nếu dưới ngưỡng bão hòa trong SKILL). Không tòa nhà dân, không người, không
thương tích (R17). Nguồn cần: mục tiêu đêm 1 (Hòa Lạc, Phúc Yên, Kép, Yên Viên, Kinh Nỗ: đã có trong `mapRoutes.tsx`), cảnh Uy Nỗ theo câu trích Nhân Dân
đã kiểm (dòng 36); hình dạng đường băng Hòa Lạc/Phúc Yên dựng chung chung, ghi "illustration".

### 4.3 Các chỗ lặp khác nên thay (không bắt buộc trong vòng này)
- 1:11–1:49: 6 lần `ShotScope` trong 38 s → dùng R-1, R-2, R-3, R-4, R-5 (câu Tích), R-8; mỗi thiết kế một lần.
- `ShotSamSlew` 1:23, 2:05 → S-2 (đêm, từ trên) và S-4; giữ S-1 ở 2:46 cho câu "The launcher turns".
- `ShotBellyMoon` 0:21, 0:50, 1:30, 1:49, 5:26 → B-2, B-3, B-6, B-1 (giữ một), B-9 (đúng câu 42 "the turn away").
- `ShotCockpitExt` 0:11, 0:35, 4:13 → B-4, B-7; giữ 2:49 (câu "six men").
- `phulo-fields` 5:35–5:57: kiểm lại ánh sáng (trông như ban ngày); thay hai lần chen scope bằng S-5 và G-6.
- `mapTargets` 4:30 lặp khung 0:43 → bản đồ thu nhỏ vào góc (4.2).

## 5. Quy tắc kiểm được (đề xuất thêm vào skill `battle-3d`, mục R15–R17)
1. Nhật ký cảnh mỗi phần: in ra từ `layout()` (id → component → camera). **Một thiết kế ≤ 2 lần một phần**; lần 2 phải khác ≥ 2/4 (góc, ống kính,
   ánh sáng, thời điểm). Đo: số đoạn lặp / tổng đoạn ≤ 20% (hiện 52%).
2. Mỗi phút ≥ 8 thiết kế lần đầu xuất hiện (hiện 5–9).
3. Cảnh chèn giữ nhịp (`ALT_SHOT`, `PLAN`) không được trỏ vào component đã dùng trong cùng phần.
4. Mỗi cảnh có súng hoặc tên lửa khai hỏa: mục tiêu trong khung hoặc trong cảnh liền sau (có/không).
5. Mỗi cảnh hai tiêm kích: ít nhất một trong (qua vai kẻ đuổi thấy mục tiêu, giao nhau đối đầu, cảnh ngược); không cảnh nào hai máy bay khác phe
   bay song song cùng hướng quá 1 s.
6. Mỗi lượt thả bom: ≥ 2 cảnh ở mặt đất mục tiêu (trước/trong/sau cùng một khung máy), trước khi quay lại trên trời.

## Nguồn
- Storyboard và trang xem công khai trên YouTube (i.ytimg.com), xem ngày 2/12/2026: các video A–F ở bảng mục 2.
- Bản của mình: `remotion/src/episodes/b02/part2/script.ts`, `Part2.tsx`; khung trong `remotion/out/gap-p2/`.
