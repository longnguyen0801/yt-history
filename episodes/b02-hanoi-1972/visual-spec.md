# Visual spec 3D — B02 Hà Nội tháng 12/1972 (Linebacker II / "Hà Nội – Điện Biên Phủ trên không")

Người soạn: agent researcher. Ngày tra cứu tất cả URL: **02/12/2026**. Dùng cho các agent dựng mô hình three.js.
Mức nguồn (theo CLAUDE.md): thông số kỹ thuật là **V** (1 nguồn đáng tin là đủ). Mục nào ghi `[CHƯA KIỂM CHỨNG]`
là chưa có nguồn đủ tin hoặc nguồn lệch nhau: dựng theo phương án "an toàn" ghi kèm, đừng nhấn mạnh chi tiết đó trên hình.
Không tick "đã kiểm": chủ kênh / fact-checker làm sau.

## 0. Quy tắc chung cho mọi mô hình (đọc trước)
- **Không người thật nhận ra được.** Phi công, xạ thủ, kíp tên lửa đều là nhân vật chung chung, mũ kín/kính che mặt, không
  tên trên ngực, không số hiệu máy bay khớp một chiếc thật bị bắn rơi (xem mục số hiệu dưới). Mặt người theo quy ước
  battle3d hiện có, không mô phỏng ảnh ai.
- **Đỏ chỉ cho MỘT thứ mỗi khung hình** (bảng màu kênh: kem `#F2E8D5`, mực `#1E1B18`, đỏ `#B3261E`, xanh xám `#3E5C76`,
  vàng `#C9A45C`). Quân hiệu, số hiệu đỏ trên máy bay là chi tiết thật nhưng nhỏ; nếu khung hình đã có "thứ đỏ chính"
  (vd. vệt lửa tên lửa, chớp nổ) thì giảm bão hòa phù hiệu đỏ, đừng cho nó cạnh tranh.
- **Biểu tượng:** quân hiệu Mỹ và quân hiệu Không quân Nhân dân Việt Nam là dấu hiệu quốc gia, dùng được khi đúng ngữ cảnh,
  không phóng to làm thumbnail. Không dùng logo hãng (Boeing, McDonnell Douglas), không phù hiệu phi đội có thiết kế riêng
  (patch, nose art) vì có thể vướng bản quyền/nhãn hiệu.
- **Số hiệu đuôi / bort:** dùng số **hư cấu** đúng kiểu chữ (không trùng serial một chiếc B-52 bị bắn rơi hay một MiG của
  một phi công cụ thể còn sống/đã mất), để không gán chiến công cho máy bay cụ thể khi chưa kiểm chứng (mức C).

## 1. B-52D và B-52G

### 1.1 Kích thước (đơn vị: m; ft trong ngoặc)
| Thông số | B-52D ("tall tail") | B-52G ("short tail") | Nguồn | Mức |
|---|---|---|---|---|
| Sải cánh | 56,4 (185 ft) | 56,4 (185 ft) | NMUSAF fact sheet B-52D (qua kết quả tìm kiếm; trang trả 403 khi fetch) https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/195815/boeing-b-52d-stratofortress/ ; Pima B-52G https://pimaair.org/museum-aircraft/boeing-b-52g/ | V |
| Dài | 47,7 (156 ft 6 in) | 49,0 (160 ft 10 in) | như trên | V |
| Cao (tới đỉnh đuôi) | 14,7 (48 ft 4 in) | 12,4 (40 ft 7 in – 40 ft 8 in) | như trên; Wikipedia B-52 (spec B-52H 40 ft 8 in) https://en.wikipedia.org/wiki/Boeing_B-52_Stratofortress | V |
| Chênh đuôi | — | đuôi đứng ngắn hơn ~8 ft (2,4 m) | Wikipedia B-52; Pima B-52G | V |

Ghi chú nguồn lệch nhỏ: B-52D dài 156 ft 6 in (NMUSAF) hay 156 ft 7 in (Travis AFB museum); cao 48 ft 4 in hay 48 ft 3 in
(bia Maxwell AFB). Chênh vài cm, bỏ qua. Dấu hiệu nhận dạng chính cho người xem: **D đuôi đứng cao, nhọn; G đuôi thấp,
rộng gốc**. Đuôi đứng gập được (folding fin) không cần dựng.

### 1.2 Hình khối, động cơ, càng
- **8 động cơ turbojet** ghép đôi trong **4 pod** (2 pod mỗi cánh), treo trên 4 pylon **phía trước và dưới mép trước cánh**;
  pylon kiêm wing fence. D: J57-P-19W/-29W (10.500 lbf); G: J57-P-43WB (13.750 lbf, phun nước). Nguồn: Wikipedia B-52. V.
  - Khi cất cánh có phun nước (water injection): khói đen dày sau động cơ. `[CHƯA KIỂM CHỨNG]` nguồn cụ thể — hiệu ứng chỉ
    dùng nếu có cảnh cất cánh, có thể bỏ.
- Cánh xuôi ~35°, gắn trên cao (high wing), **cánh rất dẻo**: trên mặt đất đầu cánh chúc xuống, đỡ bằng **bánh phụ đầu cánh
  (wingtip outrigger wheels)**; càng chính kiểu **bicycle** (4 cụm càng dưới thân). Trong bay đầu cánh cong lên; thử tĩnh
  đầu cánh di chuyển 32 ft giữa tải −1G và +4G. Nguồn: Wikipedia B-52 (dẫn Tex Johnston). V. Gợi ý dựng: cánh bay bằng
  cong lên nhẹ (dihedral hiệu dụng vài độ), đầu cánh lắc nhẹ khi rung động.
- **Thùng dầu phụ dưới gần đầu cánh:** D mang thùng lớn (thường ghi 3.000 US gal), G mang thùng nhỏ cố định (700 US gal).
  `[CHƯA KIỂM CHỨNG]` (chưa mở được nguồn ghi số gallon) — dựng: D thùng dài, to; G thùng ngắn, nhỏ; đặt giữa pod ngoài và đầu cánh.
- G muộn bỏ aileron, chỉ dùng spoileron (không thấy ở mức chi tiết video). Nguồn Wikipedia B-52. V.

### 1.3 Sơn tháng 12/1972
- **B-52D (U-Tapao, Thái Lan và Andersen, Guam):** sơn "SEA" mặt trên 3 màu tan/xanh lá/xanh đậm, **mặt dưới và hông thân
  đen bóng (gloss/specular black)** để chống đèn pha ban đêm; phần đen lên cao trên hông thân và phủ phần lớn đuôi đứng.
  - Nguồn: Wikipedia B-52 ("camouflage color scheme with black bellies to defeat searchlights"); air-and-space.com
  ("standard Southeast Asia (SEA) over specular (gloss) black undersides") https://www.air-and-space.com/b-52a.htm . V.
  - Màu (FS 595, chỉ là quy đổi gần đúng, nguồn hobby): **SAC Bomber Tan FS 34201**, **SAC Bomber Green FS 34159**,
    **Dark Green FS 34079**, **Black FS 17038 (bóng)** / 37038 (mờ). Nguồn: Cybermodeler paint guide
    https://cybermodeler.com/aircraft/b-52/b-52_profile03.shtml ; IPMS USAF-SIG https://www.usaf-sig.org/index.php/references/reference/112-color-schemes/141-b-52-stratofortress-boeing/252-b-52-siop-scheme . V (nguồn hobby; chỉ dùng làm màu tham khảo).
  - Hex gợi ý (quy đổi gần đúng, tự tính, không phải nguồn): tan `#A08262`, green `#6B7A4E`, dark green `#3F4A36`,
    black `#141414` (bóng, specular cao). Trong cảnh đêm, toàn bộ máy bay gần như tối; cho ánh sáng chớp tên lửa/pháo phản
    chiếu lên bụng đen bóng.
  - Độ cao ranh giới đen/màu: giữa đến 2/3 hông thân, đuôi đứng gần như đen hết. `[CHƯA KIỂM CHỨNG]` mô tả chi tiết; tham
    khảo ảnh NMUSAF/Commons trước khi chốt texture.
  - **Số đuôi trên nền đen: chữ đỏ**, thường được nói tới trong giới mô hình. `[CHƯA KIỂM CHỨNG]` — chưa tìm được nguồn đáng
    tin. Phương án an toàn: số đuôi màu đỏ trầm/xám nhạt, nhỏ, không nổi bật (cũng hợp quy tắc "một thứ đỏ").
- **B-52G (Andersen, Guam):** các nguồn tôi mở được **không ghi rõ** sơn của B-52G trong Linebacker II. Phổ biến được mô tả
  là sơn **SIOP**: mặt trên ba tông xanh/tan như trên, **mặt dưới trắng bóng (anti-flash)**, radome mũi trắng hoặc màu be.
  Nguồn cho sơn SIOP nói chung: air-and-space.com ("three tone green over gloss white", ảnh B-52H 1975). `[CHƯA KIỂM CHỨNG]`
  cho riêng B-52G tháng 12/1972. Phương án an toàn cho cảnh đêm: G mặt dưới **xám nhạt/trắng ngà** (khác D rõ ràng ở bụng
  sáng), mặt trên giống D. Cần kiểm lại bằng ảnh USAF tháng 12/1972 tại Andersen.
- **Quân hiệu Mỹ (star-and-bar):** sao trắng 5 cánh trong vòng tròn xanh dương, hai thanh trắng viền đỏ, viền xanh. Vị trí
  trên B-52 SEA: hông thân sau / cánh. `[CHƯA KIỂM CHỨNG]` vị trí chính xác và có giảm cỡ trên D hay không. An toàn: quân hiệu
  nhỏ ở hông thân phía sau cánh, hai bên; chữ "U.S. AIR FORCE" bỏ (không chắc có trên sơn SEA). Viền đỏ của quân hiệu: giảm
  bão hòa.

### 1.4 Vũ khí, khoang bom
- **B-52D "Big Belly"** (cải tiến từ cuối 1965): trong khoang **84 bom 500 lb** (Mk 82) **hoặc 42 bom 750 lb** (M117);
  ngoài: **24 bom** 500 lb hoặc 750 lb trên **2 giá dưới cánh** (giữa thân và pod động cơ trong), mỗi bên 12; tổng tối đa
  108 bom, ~60.000 lb. Nguồn: Wikipedia B-52 (đoạn Big Belly). V.
  Dựng: hai giá dài dưới gốc cánh, bom xếp nhiều hàng; bom Mk 82 thân thon xanh ô liu đậm có đai vàng ở mũi (đai vàng =
  thuốc nổ thật, quy ước chung). `[CHƯA KIỂM CHỨNG]` nguồn cho màu bom.
- **B-52G:** không có cải tiến Big Belly; trong Linebacker II mang bom **trong khoang** (thường được ghi là 27 quả M117
  750 lb), không giá ngoài. `[CHƯA KIỂM CHỨNG]` số 27 cho G (Wikipedia cho con số 27 là khoang **trước** Big Belly của D).
- **Cửa khoang bom:** hai cánh cửa dài mở sang hai bên ở bụng giữa thân, giữa hai cụm càng trước/sau. `[CHƯA KIỂM CHỨNG]` chi
  tiết cơ cấu; dựng đơn giản hai tấm bản lề dọc.
- **Súng đuôi:**
  - D: **4 súng máy .50 (12,7 mm)** trong ụ đuôi, **xạ thủ ngồi trong đuôi** (có kính nhìn), ngắm quang học + radar. Phải
    phóng bỏ ụ súng để nhảy dù. Nguồn: Wikipedia B-52. V.
  - G: **4 × .50** ở đuôi điều khiển **từ xa**; xạ thủ ngồi ở khoang trước cùng tổ lái, ngắm bằng radar, có ghế phóng.
    Nguồn: Wikipedia B-52; Pima B-52G ("guns by remote control"). V. Dựng: đuôi G không có kính xạ thủ, chỉ cụm súng + radome.
  - Trong Linebacker II, xạ thủ đuôi B-52 được Mỹ ghi bắn rơi 2 MiG-21; phía Việt Nam không công nhận (Wikipedia Linebacker II:
    "U.S. claimed 6 MiG-21s shot down (2 by B-52 tail gunners); PAVN claimed 3"). Đây là **mức C, tranh cãi** — nếu dựng cảnh
    súng đuôi bắn thì chỉ là bắn, không dựng MiG nổ tung như sự thật.
- **ECM:** B-52D mang nhiều máy gây nhiễu mạnh hơn G ("B-52Gs carried fewer jammers with less power than B-52Ds", Wikipedia
  Linebacker II https://en.wikipedia.org/wiki/Operation_Linebacker_II ). V. Hình: các ăng-ten lưỡi (blade) nhỏ dưới bụng,
  bầu nhỏ ở đuôi; không cần chính xác từng cái.

### 1.5 Đội hình, độ cao, tốc độ
- **Cell 3 chiếc**, xếp **tam giác lệch**, cách nhau **~1 dặm (1,6 km) ngang và 500 ft (~150 m) độ cao**.
  Nguồn: Air & Space Forces Magazine, "Linebacker II" (11/1997) https://www.airandspaceforces.com/article/1197linebacker/ ;
  HistoryNet "The 11-Day War" https://www.historynet.com/the-11-day-war.htm . V.
- Ba đêm đầu: các đợt bay **cùng đường vào, cùng độ cao, cùng điểm IP**, hàng một; **cua sau mục tiêu (post-target turn,
  PTT) gắt sang phía tây**, vào gió ngược mạnh làm giảm tốc độ mặt đất ~100 kn, kéo dài thời gian trong vùng tên lửa và để
  lộ bụng/radar cross-section lớn nhất; đặt ăng-ten gây nhiễu quay ra xa radar. Từ 26/12: bỏ PTT gắt, tấn công từ nhiều hướng,
  nhiều độ cao, vào ra trong ~20 phút. Nguồn: Wikipedia Linebacker II. V.
  - Lệch nguồn: Wikipedia ghi gió ngược làm giảm ~100 kn; một bài HistoryNet ghi "gần 250 knots" (có thể là chênh từ
    gió xuôi thành gió ngược). Ghi cả hai, không đưa con số lên màn hình.
- **Độ cao:** khoảng **30.000–38.000 ft (~9.100–11.600 m)**; về cuối chiến dịch hạ xuống **34.500 và 35.000 ft (~10.500–10.700 m)**
  để nằm trong hành lang chaff do F-4 rải. Nguồn: Air & Space Forces 11/1997 (con số 34.500/35.000). Dải 30.000–38.000
  `[CHƯA KIỂM CHỨNG]` (chưa mở được "A View from the Rock" chương chiến thuật).
- **Tốc độ:** B-52H bay hành trình 442 kn (819 km/h), tối đa 560 kn; trần 50.000 ft (Wikipedia spec B-52H; D/G xấp xỉ). V.
  Trong cảnh: máy bay trôi chậm, nặng nề; tên lửa và MiG nhanh hơn rõ rệt.
- **Chaff:** F-4 rải hành lang chaff trước đội hình; 26/12 có "dense chaff blanket" (Wikipedia Linebacker II). V. Hình: dải
  lấp lánh bạc rơi chậm, gần như vô hình trừ khi bị đèn chiếu/chớp nổ rọi.
- Nguồn sơ cấp phía Mỹ nên đọc thêm: McCarthy & Allison, *Linebacker II: A View from the Rock* (USAF, 1979; tái bản AFGSC
  2025) https://media.defense.gov/2025/Jun/12/2003737813/-1/-1/0/LINEBACKER%20NEW%20ED.PDF — chưa đọc chương chiến thuật.

### 1.6 Không được dựng
- Không dựng tổ lái B-52 có mặt người nhận ra; không ghi tên phi hành đoàn, không dựng một chiếc cụ thể (vd. serial của
  chiếc bị rơi ở Hồ Hữu Tiệp) với số thật trừ khi tập quyết định và có nguồn mức C.
- Không nose art, không logo hãng.

## 2. MiG-21 của Không quân Nhân dân Việt Nam (KQNDVN), 1972

### 2.1 Phiên bản, số lượng
- Trong chiến tranh KQNDVN dùng MiG-21F-13, PF, PFM và MF (Wikipedia VPAF https://en.wikipedia.org/wiki/Vietnam_People%27s_Air_Force). V.
- Đầu Linebacker II: 31 MiG-21 trong 47 máy bay sẵn sàng chiến đấu; chỉ 13 phi công MiG-21 bay được đêm/thời tiết xấu
  (Wikipedia Linebacker II). V (số liệu phía Mỹ/Wikipedia; nếu đọc lên lời thì nâng mức C).
- **Chọn dựng: MiG-21MF** (chiếc 5121 của Trung đoàn 921 mà phía Việt Nam ghi Phạm Tuân lái đêm 27/12/1972 là MiG-21MF;
  nguồn: vietnamnet https://vietnamnet.vn/en/hero-pham-tuans-mig21-becomes-national-treasure-E53482.html ). V cho loại máy;
  chiến công bị phía Mỹ phủ nhận và lệch ngày (26 hay 27/12) → mức C, không gắn lên hình.
  - **Không dựng số 5121** (bảo vật quốc gia, gắn với người còn sống là Phạm Tuân) trừ khi tập quyết định và có nguồn C.
    Dùng số hư cấu 4 chữ số.
- Khác biệt hình dáng PFM/MF: cả hai có sống lưng (dorsal spine) to, kính buồng lái mở ngang về phải, 4 pylon dưới cánh;
  MF có **pháo GSh-23L 23 mm gắn trong dưới bụng** (bầu nhỏ dưới thân trước), PFM không có pháo trong (có thể treo pod GP-9).
  `[CHƯA KIỂM CHỨNG]` (Wikipedia MiG-21 không nói rõ ở phần đã đọc) — với mức chi tiết video, dựng MF có bầu pháo dưới bụng.

### 2.2 Kích thước (MiG-21bis, MF xấp xỉ)
- Dài 14,7 m không tính ống pitot (pitot dài thêm ~1 m ở mũi, lệch phía trên), sải cánh 7,154 m (cánh tam giác xuôi 57°
  mép trước), cao 4,1 m. Tốc độ tối đa M2,05 (2.175 km/h) ở 13.000 m; trần 17.500 m. Nguồn: Wikipedia MiG-21 (Jane's)
  https://en.wikipedia.org/wiki/Mikoyan-Gurevich_MiG-21 . V.
- So sánh tỉ lệ trong cảnh: MiG-21 dài chưa bằng **1/3** B-52; sải cánh chỉ ~1/8.
- Nón hút gió (shock cone) ở mũi, ống xả lớn ở đuôi, đuôi ngang toàn động, 1 vây bụng nhỏ dưới đuôi.

### 2.3 Sơn 1972
- Phần lớn MiG-21 VN 1972 **kim loại trần (natural metal)**, một số chiếc sơn ngụy trang **xanh lá** tại chỗ: vd. MiG-21PFM
  Trung đoàn 927 tháng 5/1972 "dark green over its entire surface" với mảng xanh nhạt hơn ở mặt trên; PFM 921 năm 1968 có
  mảng xanh phun viền mềm. Nguồn: Eduard markings guide (nguồn hobby, thứ cấp)
  https://info.eduard.com/en/04-2024-1/markings-for-mig-21pfm-1-48 ; https://info.eduard.com/en/06-2025-1/markings-for-mig-21pfm-1-48 . V (thấp).
- **Chọn dựng:** kim loại trần bạc mờ (`#B8BCC0`, metalness cao, roughness ~0,4), có tấm panel lệch tông nhẹ; khung kính,
  ăng-ten kim loại. Một chiếc thứ hai có thể xanh đậm `#3D4F33` với mảng `#5E7046`. Ban đêm: kim loại trần bắt sáng
  pháo sáng / chớp nổ, nên là mục tiêu ánh sáng đẹp.
- Radome/nón mũi: màu sẫm (xanh-xám hoặc đen). `[CHƯA KIỂM CHỨNG]`.

### 2.4 Quân hiệu KQNDVN (từ 1965)
- **Đĩa đỏ, viền vàng; ngôi sao vàng 5 cánh chạm mép đĩa; phía sau là một thanh ngang đỏ viền vàng** (tỉ lệ toàn bộ ~3:1).
  **Không có fin flash** (không vẽ cờ trên đuôi). Mẫu 1955–1965 là sao vàng viền đỏ (không dùng cho 1972).
  Nguồn: Flags of the World https://crwflags.com/FoTW/FLAGS/vn-round.html ; Commons File:Roundel_of_Vietnam.svg
  (public domain, hình học đơn giản; có cảnh báo "official insignia") https://commons.wikimedia.org/wiki/File:Roundel_of_Vietnam.svg . V.
- Màu: đỏ cờ ~`#DA251D`, vàng ~`#FFFF00`/`#FFCD00` (Commons ghi đã chỉnh màu theo quốc kỳ). Với quy tắc kênh, có thể kéo
  đỏ về `#B3261E` cho hài hòa; vẫn đúng ý.
- Vị trí: hai bên **thân sau** (giữa cánh và đuôi) và trên/dưới cánh (FOTW: "Roundels appeared on the fuselage"). Vị trí trên
  cánh `[CHƯA KIỂM CHỨNG]` — ảnh tham khảo trước khi dựng; cảnh bay đêm khó thấy nên ưu tiên thân.
- **Số hiệu (bort):** 4 chữ số ở hai bên mũi, phía trước buồng lái, thường thấy màu đỏ trên ảnh bảo tàng (vd. 4324, 5121).
  `[CHƯA KIỂM CHỨNG]` màu và viền (chưa có nguồn văn bản). An toàn: số đỏ trầm cỡ nhỏ, hoặc đen.
- **Sao chiến công** (sao đỏ nhỏ trên mũi, mỗi sao một máy bay được ghi bắn rơi, vd. 4324 có 14 sao): **không vẽ**, vì gắn
  máy bay với phi công cụ thể và là số liệu tranh cãi (mức C).

### 2.5 Vũ khí
- **R-3S (K-13, NATO "AA-2 Atoll")**, dẫn đường hồng ngoại, giống AIM-9B: dài 2,83 m, đường kính 127 mm, sải cánh lái
  0,53 m, nặng 75 kg, tầm 0,9–7 km (hiệu quả ~2 km), đầu nổ phá mảnh 11,3 kg. Nguồn: Wikipedia Vympel K-13
  https://en.wikipedia.org/wiki/Vympel_K-13 . V. Thường mang 2 quả trên pylon trong (dựng 2). Màu: thân xám nhạt/bạc, đầu dò
  kính tròn ở mũi `[CHƯA KIỂM CHỨNG]`.
- **Pháo GSh-23L 23 mm** (MF), 200 viên (Wikipedia MiG-21, spec bis). V.
- Thùng dầu phụ dưới bụng (~490 l hoặc 800 l): thường mang trong đánh chặn. `[CHƯA KIỂM CHỨNG]` dung tích.

### 2.6 Chiến thuật để dựng cảnh (V, Wikipedia MiG-21)
- Đánh chặn do mặt đất dẫn (GCI), một lượt công kích rồi rút ("one pass, then haul ass"), thường lao từ phía sau.
  Đêm B-52: MiG bay một mình hoặc đôi, tắt đèn, đến từ dưới/sau đội hình. Lửa phụt (afterburner) cam-trắng, hình nón có
  vòng sáng (shock diamonds) nhẹ.

### 2.7 Phi công
- Phi công chung chung, không nhận ra mặt: mũ bay cứng (kiểu Liên Xô ZSh, trắng/xám), mặt nạ dưỡng khí che miệng, bộ bay
  màu kaki/xanh xám. `[CHƯA KIỂM CHỨNG]` chi tiết trang phục KQNDVN 1972 — giữ chung chung, không cấp hiệu.
- **Không dựng Phạm Tuân, Vũ Xuân Thiều hay bất kỳ phi công cụ thể nào** (Phạm Tuân còn sống → mức C).

## 4. Tên lửa SA-2 / S-75 "Dvina" (phía Việt Nam gọi: tên lửa SAM-2) — làm trước mục 3 vì là nhân vật chính của tập

### 4.1 Tên lửa V-750 (họ 11D/20D)
| Thông số | Giá trị | Nguồn | Mức |
|---|---|---|---|
| Dài toàn bộ | 10,6 m (34 ft 9 in) | Wikipedia S-75 https://en.wikipedia.org/wiki/S-75_Dvina ; FAS https://nuke.fas.org/guide/russia/airdef/v-75.htm | V |
| Đường kính | tầng tăng tốc 0,65 m; tầng hành trình 0,5 m (infobox ghi 0,70 m) | Wikipedia S-75 | V (lệch nhỏ, dùng 0,65/0,5) |
| Khối lượng phóng | ~2.300 kg | Wikipedia; FAS | V |
| Tầng 1 (booster) | nhiên liệu rắn, cháy **~4–5 giây**, có **4 cánh ổn định lớn hình thang** ở đuôi | Wikipedia S-75 | V (cánh: `[CHƯA KIỂM CHỨNG]` hình dáng, xem ảnh) |
| Tầng 2 (sustainer) | nhiên liệu lỏng, cháy **~20–22 giây**; có 4 cánh giữa thân (cánh chính) + 4 cánh lái nhỏ ở mũi | Wikipedia S-75 | V |
| Tốc độ | ~Mach 3 lúc tắt máy (text) / Mach 3,5 (infobox); FAS ghi tới Mach 4 cho bản B/C/D | Wikipedia; FAS | V (lệch nguồn, không in số lên màn hình) |
| Độ cao | tối đa ~20.000–25.000 m; tối thiểu ~450 m (bản đầu) | Wikipedia | V |
| Tầm | ~45 km | Wikipedia | V |
| Đầu nổ | 195 kg phá mảnh; ngòi **cận đích (proximity)**, chạm, lệnh; bán kính sát thương ~65 m ở thấp, tới ~250 m ở cao | Wikipedia | V |

- Biệt danh phi công Mỹ: **"flying telephone pole"** (Air & Space Forces Magazine 04/2005
  https://airandspaceforces.com/PDF/MagazineArchive/Magazine%20Documents/2005/April%202005/0405flash.pdf ). Nếu đọc lên lời
  là câu trích mức C: cần nguồn thứ hai hoặc nói rõ "as American pilots called it".
- **Màu tên lửa:** `[CHƯA KIỂM CHỨNG]` — chưa tìm được nguồn văn bản. Ảnh bảo tàng thường thấy thân sáng (trắng/xám nhạt
  hoặc xanh-xám nhạt), cánh cùng màu. Phương án an toàn: **xám nhạt `#C9CCC6`**, mũi hơi sẫm, không số/chữ lớn. Không vẽ
  chữ Nga trên thân (không chắc đúng).
- **Hình học dựng:** thân trụ dài, mũi nhọn có 4 cánh lái nhỏ (canard); 4 cánh tam giác lớn giữa-sau thân tầng 2; khúc nối
  côn; tầng 1 to hơn, 4 cánh đuôi lớn. Tỉ lệ booster ≈ 1/3 chiều dài.

### 4.2 Bệ phóng và trận địa
- **Bệ phóng một ray (SM-63)**, xoay được, đặt cố định (không tự hành); tên lửa nằm trên ray nghiêng, đầu hướng lên.
  Tên SM-63: `[CHƯA KIỂM CHỨNG]` (Wikipedia/FAS chỉ ghi "single rail, ground mounted"). V cho kiểu bệ.
- **Trận địa tiểu đoàn:** **6 bệ phóng** bố trí **lục giác ("hoa")**, cách nhau **~60–100 m**, đường nội bộ nối các bệ
  để xe nạp đạn chạy; ở **giữa**: radar dẫn bắn **SNR-75 "Fan Song"**, xe chỉ huy, radar cảnh giới **P-12 "Spoon Rest"**,
  ~6 tên lửa dự trữ trên xe moóc. Bệ đặt trong **ụ đất đắp (revetment)** hình móng ngựa, có thể hạ trong hố.
  Nguồn: FAS; Wikipedia S-75; CIA study về trận địa SAM Bắc Việt: "all revetments ... are of earthen construction"
  (kết quả tìm kiếm CIA Reading Room https://www.cia.gov/readingroom/node/2015852 — chưa mở trực tiếp). V.
  - Từ sau thắng lợi của Wild Weasel, phía Việt Nam bố trí trận địa **không đều** cho khó phát hiện (chú thích ảnh USAF, qua
    kết quả tìm kiếm NMUSAF fact sheet SA-2 https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/196037/ ). V.
    Gợi ý dựng: lục giác hơi méo, không hoàn hảo.
  - NMUSAF: "well-camouflaged sites", thường xuyên chuyển khí tài giữa các trận địa. V. Dựng: lưới ngụy trang/cành lá phủ
    xe radar và bệ, ụ đất có cỏ; bên ngoài ruộng lúa, làng tre.
- **Radar Fan Song:** đặt trên moóc, cabin có thể nghiêng; **hai ăng-ten quét hình "máng" vuông góc nhau** (một ngang, một dọc,
  "Lewis scanners") đung đưa thấy được khi làm việc; bám 6 mục tiêu. Nguồn: FAS. V. Đây là hình nhận diện quan trọng nhất.
- Mỗi trận địa Hà Nội có mã CIA (vd. "SAM SITE A31-2 (159) HA NOI", CIA Reading Room https://www.cia.gov/readingroom/node/410397):
  ảnh trinh sát CIA là public domain, nên tìm làm tham chiếu bố cục và làm cảnh scan tài liệu.

### 4.3 Lúc phóng (để dựng hiệu ứng)
- Booster nhiên liệu rắn: **chớp lửa trắng-cam rất sáng, mây bụi + khói lớn quanh bệ** (thổi bụi ruộng/đất ụ), tên lửa rời
  ray chậm rồi tăng tốc rất nhanh. Booster cháy **~4–5 s** rồi **tách, rơi xuống** (thân booster rơi xoay, không cháy).
  Sustainer cháy tiếp **~20 s**, để lại **vệt khói/lửa sáng** — ban đêm là chấm lửa cam-trắng bay lên kèm vệt mờ.
  Thời gian cháy: Wikipedia S-75 (V). Mô tả "mây bụi, vệt khói, booster rơi": `[CHƯA KIỂM CHỨNG]` (suy ra từ cấu tạo; cần đối
  chiếu ảnh/phim; Museum of Flight có ảnh Hải quân Mỹ "SA-2 Guideline missile in flight, 1971", ghi "No copyright - United States"
  https://digitalcollections.museumofflight.org/items/show/25225 ).
- Tên lửa bay theo lệnh vô tuyến (dẫn bằng lệnh từ radar), quỹ đạo cong vượt lên rồi chúc vào mục tiêu; thường phóng loạt
  2–3 quả cách nhau vài giây. "Loạt 2–3 quả": `[CHƯA KIỂM CHỨNG]`.
- Nổ cận đích: quả cầu lửa cam + khói đen-xám, mảnh văng hình cầu, hiệu quả trong vài chục tới ~250 m (V như trên). Ở trần
  đêm, B-52 trúng tên lửa thường bốc cháy trên không rồi rơi thành vệt lửa dài (mô tả chung, dùng làm không khí). Không dựng
  cảnh tổ lái chết, không xác người (CLAUDE.md).

### 4.4 Con số chiến dịch (chỉ để tham khảo, **mức C** nếu đọc lên)
- Tên lửa phóng: 266 quả (Wikipedia, cả trang S-75 và Linebacker II; phía Mỹ). 68 quả đêm đầu. Liên Xô giao 95 bộ S-75 và
  7.658 tên lửa cho VN (Wikipedia S-75). B-52 bị bắn rơi: Mỹ nhận 15–16 (17 trong một nguồn), Việt Nam công bố 34. **Lệch nguồn
  lớn → mức C, không gắn lên hình 3D; dựng cảnh không đếm số.**

## 3. F-4 Phantom II và máy bay hỗ trợ (chỉ cần hình khối nhận diện)

### 3.1 F-4 (USAF F-4D/E; Hải quân F-4J)
- **Kích thước F-4E:** dài 19,2 m (63 ft), sải cánh 11,7 m (38 ft 5 in), cao 5 m (16 ft 5 in); tối đa Mach 2,23.
  Nguồn: Wikipedia F-4 (spec F-4E) https://en.wikipedia.org/wiki/McDonnell_Douglas_F-4_Phantom_II . V.
- Hình khối nhận diện: hai chỗ ngồi nối tiếp, **đầu cánh gập lên (dihedral ~12°)**, **đuôi ngang chúc xuống (anhedral ~23°)**,
  hai động cơ, cửa hút gió hai bên buồng lái. Góc độ `[CHƯA KIỂM CHỨNG]` (số quen thuộc, chưa mở nguồn) — dựng đúng "dáng gãy".
- **F-4E có pháo M61A1 20 mm gắn trong dưới mũi** (mũi dài, có bầu pháo dưới); F-4D không có pháo trong (mũi ngắn hơn).
  Nguồn: Wikipedia F-4. V.
- Vũ khí: **4 × AIM-7 Sparrow trong hốc âm thân** (bụng), **4 × AIM-9 Sidewinder trên pylon cánh trong** (2 mỗi bên). V
  (Wikipedia F-4). Thường có thùng dầu phụ dưới thân/cánh ngoài. Pod ECM (vd. ALQ-87/-101/-119) treo ở hốc Sparrow trước
  hoặc pylon cánh: `[CHƯA KIỂM CHỨNG]` tên/vị trí; dựng một pod dài nhỏ, màu như thân.
- Vai trò trong Linebacker II: hộ tống, rải hành lang **chaff** trước B-52 (bom chaff/pod), săn MiG (Wikipedia Linebacker II;
  Air & Space Forces 11/1997). V.
- **Sơn USAF "SEA" (T.O. 1-1-4):** mặt trên tan **FS 30219**, xanh vừa **FS 34102**, xanh đậm **FS 34079**; mặt dưới xám
  nhạt **FS 36622**. Nguồn: Modeling Madness decal review https://mail.modelingmadness.com/scott/decals/super/ss72112.htm ;
  Detail & Scale "Standard Southeast Asia Camouflage Scheme" https://www.detailandscale.com/meetup/f-4-phantom-usaf . V (hobby).
  Hex gợi ý (tự quy đổi): `#8A6A4A`, `#55683F`, `#3F4A36`, bụng `#D9DAD3`.
- **Mã đuôi (tail code):** 2 chữ cái trắng/đen lớn trên đuôi đứng + số serial nhỏ ("AF 69 287" kiểu). **Dùng mã hư cấu**
  hoặc để trống; không dùng mã phi đội cụ thể (cần nguồn từng đơn vị, mức C nếu gắn với sự kiện). Quân hiệu Mỹ nhỏ ở hông
  thân sau cửa hút gió, "U.S. AIR FORCE" nhỏ ở thân trước `[CHƯA KIỂM CHỨNG]` vị trí.
- **F-4J Hải quân:** xám hải âu (gull grey FS 16440) trên, trắng bóng (FS 17875) dưới; đuôi tàu sân bay thường có hình vẽ
  phi đội rất sặc sỡ. `[CHƯA KIỂM CHỨNG]` (chưa mở nguồn). **Không vẽ phù hiệu phi đội** — xám/trắng trơn với mã hư cấu.

### 3.2 Máy bay hỗ trợ (chỉ dáng; nguồn: trang Wikipedia từng loại, **chưa mở trong phiên này** → `[CHƯA KIỂM CHỨNG]` chi tiết)
- **EB-66 Destroyer (gây nhiễu):** hai động cơ treo dưới cánh xuôi gắn vai, thân béo, nhiều ăng-ten/bầu dưới bụng; SEA camo.
  Vai trò gây nhiễu đêm đầu: Wikipedia Linebacker II (V).
- **F-111A "Aardvark":** **cánh cụp cánh xòe (swing-wing)**, hai chỗ ngồi cạnh nhau, thân dẹt rộng, đuôi đứng cao; bay thấp
  về đêm, đánh độc lập. SEA camo, bụng đen. 1 chiếc bị bắn rơi đêm đầu khi đánh Đài phát thanh Hà Nội (Wikipedia LB II, V;
  số bị bắn: Mỹ vs VN lệch → C).
- **F-105G Wild Weasel ("Thud"):** một động cơ, thân dài, cửa hút gió **xuôi ngược ở gốc cánh**, hai chỗ ngồi (bản G), mang
  tên lửa chống radar AGM-45 Shrike / AGM-78; SEA camo. Vai trò: Wikipedia LB II (V).
- **KC-135 Stratotanker:** dáng như Boeing 707 (4 động cơ treo pod đơn), **cần tiếp dầu (boom) ở đuôi**; bạc/xám nhạt, sọc
  trắng trên nóc `[CHƯA KIỂM CHỨNG]` màu 1972. Chỉ dùng cảnh tiếp dầu ngoài biển/Lào, không trên Hà Nội.
- Hải quân: **EA-6B Prowler** gây nhiễu (Wikipedia LB II, V) — 4 chỗ, mũi dài có cần tiếp dầu, xám/trắng.

## 5. Pháo phòng không quanh Hà Nội

- **Chênh độ cao là điểm quan trọng để dựng:** B-52 bay ~10–11 km. **Pháo 57 mm S-60** hiệu quả nhất 460–1.500 m, tầm bắn
  hiệu quả 6.000 m có radar (Wikipedia AZP S-60 https://en.wikipedia.org/wiki/AZP_S-60 , V) → **không với tới B-52**; chỉ
  đe dọa máy bay chiến thuật bay thấp (F-111, F-4 khi bổ nhào). **Pháo 100 mm KS-19**: tầm cao thẳng đứng 15 km (ngòi cận đích)
  / 12,7 km (ngòi hẹn giờ), 15 phát/phút, radar "Fire Can" SON-9 (Wikipedia KS-19
  https://en.wikipedia.org/wiki/100_mm_air_defense_gun_KS-19 , V) → về lý thuyết với tới tầng B-52.
  Hệ quả dựng cảnh: dưới thấp là **lưới đạn vạch dày** (37/57 mm), trên cao chỉ **chớp nổ thưa** của 100 mm và tên lửa.
- **Màu đạn vạch:** Wikipedia Tracer ammunition: "Burning strontium yields a bright red light" (chuẩn NATO/Mỹ); "Russian and
  Chinese tracer ammunition generates green light using barium salts" https://en.wikipedia.org/wiki/Tracer_ammunition . V
  cho nguyên tắc chung. **Áp dụng cho đạn pháo 37/57 mm của Liên Xô/Trung Quốc ở Hà Nội 1972: `[CHƯA KIỂM CHỨNG]`** — nhiều
  hồi ức phi công Mỹ tả đạn phòng không cam/đỏ; chưa tìm được nguồn riêng cho cỡ pháo. **Phương án an toàn:** đạn vạch
  **cam-vàng ấm** (`#FFB347` → trắng ở lõi), không xanh lá thuần, không đỏ bão hòa (giữ đỏ cho "một thứ" của khung hình).
  Súng đuôi B-52 (.50 Mỹ): đạn vạch đỏ theo chuẩn trên (V nguyên tắc; ít khi cần dựng).
- **Chớp nổ pháo cao xạ:** chớp sáng ngắn trắng-cam, để lại cụm khói xám-đen nhỏ lơ lửng (ban đêm chỉ thấy chớp). Ngòi hẹn
  giờ/cận đích (KS-19) và tự hủy (S-60, Wikipedia). Mô tả hình: `[CHƯA KIỂM CHỨNG]`, dùng như hiệu ứng chung.

## 6. Hà Nội đêm tháng 12/1972

### 6.1 Ánh sáng, thời tiết
- **Mất điện, còi báo động:** đêm 26/12 "the whole city lost electricity while air raid sirens sounded"; người dân xuống hầm.
  Nguồn: VnExpress International 25/12/2017
  https://e.vnexpress.net/news/travel-life/the-us-christmas-bombings-that-failed-to-crush-hanoi-s-spirit-3689604.html . V.
  Dựng: thành phố **gần như tối**, chỉ lác đác đèn; ánh sáng chủ yếu từ đám cháy, chớp bom, lửa tên lửa. Có sơ tán một phần.
- **Đèn pha (searchlight):** sơn bụng đen B-52 là để "defeat searchlights" (Wikipedia B-52), nhưng **chưa có nguồn** về đèn pha
  hoạt động ở Hà Nội tháng 12/1972. `[CHƯA KIỂM CHỨNG]` — nếu dựng thì vài cột sáng mờ, không làm trọng tâm.
- **Pháo sáng (flare):** chưa có nguồn cho Linebacker II (B-52 ném bom bằng radar trên mây). `[CHƯA KIỂM CHỨNG]` — không dựng.
- **Thời tiết:** "bad weather" trong chiến dịch, phải dùng drone AQM-34 để đánh giá thiệt hại (Wikipedia LB II, V). Khí hậu
  tháng 12 (chuẩn 1991–2020, Láng): cao TB 21,3 °C, thấp TB 13,8 °C, mưa 19,5 mm, 5,1 ngày mưa, độ ẩm 75%; mùa đông khô do gió
  mùa đông bắc; mưa phùn thuộc mùa xuân (Wikipedia Hanoi https://en.wikipedia.org/wiki/Hanoi , V). **Không dựng mưa phùn**
  làm chủ đạo; dựng **trời nhiều mây tầng thấp-giữa, lạnh, sương mù nhẹ**, B-52 bay trên mây, chớp nổ rọi sáng mây từ dưới.
- Ngày tháng: chiến dịch 18–29/12/1972, ngừng ~36 giờ dịp Giáng sinh, nối lại đêm 26/12 (Wikipedia LB II; VnExpress). V.

### 6.2 Địa danh và tọa độ cho bản đồ đêm cách điệu (WGS84, nguồn: infobox Wikipedia từng trang, tra 02/12/2026)
| Địa danh | Vĩ độ N | Kinh độ E | Ghi chú dựng | Nguồn |
|---|---|---|---|---|
| Hồ Gươm (Hoàn Kiếm) | 21.0289 | 105.8525 | hồ nhỏ dài 700 m × 250 m, trung tâm cũ | https://en.wikipedia.org/wiki/Ho%C3%A0n_Ki%E1%BA%BFm_Lake |
| Hồ Tây | 21.0550 | 105.8200 | hồ lớn ~5 km², chu vi 17 km — mốc dễ thấy nhất từ trên cao | https://en.wikipedia.org/wiki/West_Lake_(Hanoi) |
| Cầu Long Biên | 21.0433 | 105.8589 | cầu thép dài ~2,3–2,4 km qua sông Hồng (hai nguồn trong trang lệch); bị đánh nhiều lần 1972 bằng bom laser | https://en.wikipedia.org/wiki/Long_Bi%C3%AAn_Bridge |
| Sân bay Gia Lâm | 21.0410 | 105.8860 | bờ đông (tả ngạn) sông Hồng | https://en.wikipedia.org/wiki/Gia_Lam_Airport |
| Bệnh viện Bạch Mai | 21.0010 | 105.8407 | phía nam trung tâm; trúng bom 22/12/1972 | https://en.wikipedia.org/wiki/Bach_Mai_Hospital |
| Hồ Hữu Tiệp (xác B-52) | 21.0379 | 105.8271 | phường Ngọc Hà, xác B-52 còn trong hồ | https://en.wikipedia.org/wiki/H%E1%BB%AFu_Ti%E1%BB%87p_Lake |
- **Sông Hồng:** chảy từ tây bắc xuống đông nam, ôm phía đông thành phố, rộng, có bãi bồi; là đường chỉ dẫn tự nhiên trên radar.
  Hướng chảy: V (bản đồ bất kỳ). Dựng: dải sáng bạc mờ phản chiếu lửa.
- Khâm Thiên (phố bị đánh đêm 26/12), ga Hàng Cỏ, Yên Viên, Đông Anh, Nội Bài: **chưa tra tọa độ** trong phiên này.
- **Lệch nguồn cần ghi:** trang Wikipedia "Hữu Tiệp Lake" ghi B-52 bị bắn "December 12, 1972" — **mâu thuẫn** với khung chiến dịch
  18–29/12; nhiều khả năng là lỗi (nguồn Việt Nam thường ghi đêm 27/12). `[CHƯA KIỂM CHỨNG]` ngày — không in ngày lên hình cho tới
  khi đối chiếu nguồn Việt Nam (vd. Bảo tàng Chiến thắng B-52).

### 6.3 Thương vong, tranh cãi (chỉ để biết, **mức C**)
- Hà Nội 1.318 người chết (số liệu chính thức VN), Khâm Thiên 287 người một đêm (VnExpress). Bạch Mai: 28 nhân viên (Wikipedia
  dẫn VnExpress); phía Mỹ biện minh "frequently housed anti-aircraft positions" (Wikipedia dẫn Gordon & Perugini 2019).
  **Số thương vong không có ngoại lệ: cần 2 nguồn độc lập, không đưa lên hình 3D.** Không dựng xác người, người bị thương.

### 6.4 Không được dựng ở Hà Nội
- Không dựng lại người thật (lãnh đạo, phi công, tù binh Mỹ ở "Hilton Hà Nội"); không dựng cảnh tù binh.
- Không dựng ảnh AI trông như phim tư liệu về sự kiện cụ thể; cảnh 3D phải trông rõ là minh họa (đúng phong cách kênh).
- Cờ, khẩu hiệu tuyên truyền (của bất kỳ bên nào) chỉ xuất hiện kèm lời dẫn và chú thích bối cảnh.

## 7. Còn thiếu / nên làm tiếp
- Đọc chương chiến thuật của McCarthy & Allison, *Linebacker II: A View from the Rock* (PDF AFGSC 2025, link ở 1.5) để chốt
  dải độ cao, khoảng cách giữa các cell, tốc độ ném bom, góc PTT, và **sơn B-52G 12/1972**.
- Nguồn sơ cấp phía Việt Nam cho hình ảnh: hồi ký/tư liệu Quân chủng Phòng không - Không quân, Bảo tàng Chiến thắng B-52 và
  Bảo tàng PK-KQ (màu tên lửa trưng bày, số bort, quân hiệu trên MiG thời chiến); ảnh TTXVN có bản quyền, chỉ dùng tham chiếu
  nội bộ, không đưa lên video.
- Ảnh public domain để tham chiếu và có thể đưa lên màn hình: ảnh trinh sát CIA Reading Room các trận địa SAM Hà Nội; ảnh USAF/
  NARA B-52D tại U-Tapao/Andersen 1972; ảnh Hải quân Mỹ SA-2 đang bay (Museum of Flight, "No copyright - United States").
- Kiểm: màu đạn vạch pháo 37/57 mm; đèn pha; tọa độ Khâm Thiên, ga Hàng Cỏ, Yên Viên, Nội Bài; ngày B-52 rơi xuống hồ Hữu Tiệp.

## Trăng tháng 12/1972 (thêm 2/12/2026, agent dựng bầu trời)
- Pha trăng (giờ Hà Nội), nguồn timeanddate.com (tính từ lịch thiên văn, không phải quan sát):
  https://www.timeanddate.com/moon/phases/vietnam/hanoi?year=1972 — trăng non 06/12 03:24; thượng huyền 14/12 01:35;
  **trăng tròn 20/12 16:45**; hạ huyền 27/12 17:27. Mức V.
- Mọc/lặn, độ rọi: https://www.timeanddate.com/moon/vietnam/hanoi?month=12&year=1972 (đọc tự động; cột trang khó tách, cần
  người mở lại kiểm tra trước khi dùng con số trên hình). Đọc được: 18/12 mọc 15:06, lặn 03:51 sáng 19/12, qua kinh tuyến ~22:02
  cao ~87°, rọi ~95%; 19/12 ~99%; 24/12 mọc ~21:31 (~84%); 26/12 mọc ~23:19 (~65%); 28–29/12 mọc sau nửa đêm (~45–35%).
- Dựng: đêm 18–22/12 trăng gần tròn, cao trên trời đông → nam suốt buổi tối (ánh trăng rọi nóc mây, B-52 in bóng trên mây sáng).
  Đêm 26/12 đợt đầu (~22h30) trăng **chưa mọc**: trời tối hơn, chỉ chớp nổ và lửa cháy rọi mây. Không vẽ trăng to quá cỡ thật
  (MOON_1972.scale mặc định 1.6 là cách điệu nhẹ; có thể đặt 1.0).
- Mây/thời tiết từng đêm: chưa có nguồn từng đêm `[CHƯA KIỂM CHỨNG]`.

## 8. Trang phục dân thường và tự vệ Hà Nội 12/1972 (thêm 3/12/2026, agent nghiên cứu; tra cứu 3/12/2026)

Dùng cho người nền chung chung (R2). **Không dựng người thật nhận ra được**; ảnh dưới đây chỉ để tham chiếu hình khối, màu,
không dựng lại khuôn mặt trong ảnh. Không tìm được ảnh mở nào chụp **đúng** Hà Nội tháng 12/1972: các ảnh mở gần nhất là
ảnh quân đội Mỹ ở Hà Nội năm 1973 (đợt trao trả tù binh). Mọi chi tiết bên dưới là V (ảnh, hồi ức) hoặc N (bối cảnh).

### 8.1 Nguồn ảnh mở đã xem (public domain, chính phủ Mỹ: SC, phía Mỹ chụp)
| Mã | Ảnh | Ngày | Giấy phép | Thấy gì (người nhìn ảnh mô tả, 3/12/2026) |
|---|---|---|---|---|
| P1 | "A view of a downtown street in north Vietnam", USAF DF-ST-83-05463, https://commons.wikimedia.org/wiki/File:Vietnam1973.jpg (bản rộng hơn: https://commons.wikimedia.org/wiki/File:Vietnam1973.JPEG) | 1973, **không rõ tháng** | PD (USAF), có cảnh báo quyền nhân thân | Ảnh màu phố Hà Nội, đường ướt, trời xám, cây nửa trụi lá. Nam: áo sơ mi dài tay và quần **xanh ô liu kiểu quân phục** (nhiều người), áo **nâu đất**, áo **xanh đậm/tím than**; **mũ cối** màu ô liu và màu kaki nhạt, không lá ngụy trang, không thấy phù hiệu; một người đội **mũ nồi** xanh đậm. Nữ: **nón lá**, áo sơ mi xanh nhạt, hồng nhạt, áo kẻ ô nâu đỏ, **quần đen**. Chân: **dép quai** (dép nhựa/cao su) và đi chân đất. Xe đạp khung tối màu, **sọt tre to** buộc sau yên. Ụ đất (có thể là hầm, hố) ven đường. Không thấy áo bông dày → có thể ảnh chụp lúc không rét |
| P2 | "U.S. POWs at Gia Lam Airport awaiting release", TSGT Eddie P. Boaz, NARA 6504309, https://commons.wikimedia.org/wiki/File:DD-ST-99-04423.jpg | 18/2/1973 | PD (chính phủ Mỹ) | Quân nhân Việt Nam: quân phục xanh ô liu, mũ cối ô liu có lỗ thông hơi, mũ mềm có lưỡi trai. Người Việt mặc thường phục ở sau: **áo khoác tối màu, mũ lưỡi trai xám, kính râm**. Có tù binh Mỹ: **không dựng cảnh này** (6.4) |
| P3 | DD-ST-99-04424, Gia Lâm 1973, https://commons.wikimedia.org/wiki/File:DD-ST-99-04424.jpg | 1973 (cùng đợt) | PD (chính phủ Mỹ) | Đám đông sau rào: nam áo khoác xám, áo kaki, áo ô liu; vài mũ cối, mũ nồi, mũ lưỡi trai; nữ áo len cài khuy (hồng, xanh), áo khoác tối. Màu chung: xám, ô liu, xanh đậm, kaki |
| P4 | DD-ST-99-04434, Gia Lâm 1973, https://commons.wikimedia.org/wiki/File:DD-ST-99-04434.jpg | 1973 | PD | Trong xe buýt có một người **áo choàng trắng, mũ trắng** (có thể là nhân viên y tế; không có chú thích xác nhận) |

Ghi chú ảnh: P1 là ảnh thường phục tốt nhất tìm được nhưng **không rõ tháng**; P2–P4 là tháng 2–3/1973 (trời còn mát). Không gán
"12/1972" lên các ảnh này nếu đưa lên màn hình (quy tắc không đặt nhãn sai thời điểm). Ảnh AP (Saigoneer, "Hanoi in 1973",
https://www.saigoneer.com/hanoi-heritage/25192-photos-black-and-white-photos-depict-a-spirited-hanoi-in-1973 ) và ảnh TTXVN trên báo
chỉ được **xem để tham khảo**, không đưa lên video.

### 8.2 Thời tiết (để chọn độ dày quần áo)
- "Ngày 18-12-1972 là 13-11 âm lịch, đã vào tiết đông chí, Hà Nội rét lắm." Anh Chi, "Một chút hồi ức Mười hai ngày đêm B52 Hà Nội",
  *Nhân Dân* 25/12/2012, https://nhandan.vn/mot-chut-hoi-uc-muoi-hai-ngay-dem-b52-ha-noi-post385362.html (hồi ức, VNDCCH). V.
- "thời tiết hanh khô, rét ngọt"; "Trời đêm se lạnh"; ngủ hầm dùng "vải mưa trải trên màn cho đỡ lạnh". Trần Văn Thịnh, *Tạp chí Công
  Thương* 14/12/2022, https://tapchicongthuong.vn/ky-uc-ve-12-ngay-dem-thang-12-1972-101354.htm (như AD36). V.
- Nhiệt độ chuẩn tháng 12 ở mục 6.1. Kết luận dựng: **đêm lạnh, khô**; người ngoài đường mặc nhiều lớp.

### 8.3 Dân thường: đồ mặc mùa đông
| Món | Mô tả dựng | Mức | Nguồn | Ghi chú |
|---|---|---|---|---|
| Ít quần áo | "nhà nào cũng chỉ có một chiếc chăn bông, mỗi người 2 bộ quần áo" | V | Trần Văn Thịnh, Tạp chí Công Thương 14/12/2022 (trên) | Quần áo cũ, bạc màu, vá; không ai ăn mặc mới, sặc sỡ |
| Áo bông nam | **Áo bông** (áo trần bông) "màu xanh sĩ lâm to sụ", bạc ở hai vai sau một mùa | V | Đỗ Phấn (họa sĩ, nhà văn Hà Nội), "Sắc màu chớm đông", *Sài Gòn Giải Phóng* 6/12/2015, https://www.sggp.org.vn/sac-mau-chom-dong-139312.html (hồi ức, kể chung "thời chiến", không ghi riêng 1972) | "Xanh sĩ lâm": sắc độ chính xác chưa kiểm; dựng **xanh chàm đậm bạc màu**. Áo phồng, cổ đứng hoặc cổ bẻ, khuy giữa |
| Áo đại cán cũ | "Rất nhiều đàn ông mặc chiếc áo đại cán của sĩ quan quân đội thải ra cũng bạc màu" | V | Đỗ Phấn, SGGP 2015 | Áo 4 túi kiểu cán bộ, ô liu/kaki bạc. **Không phù hiệu, không quân hàm** |
| Áo len | "Áo len, sợi tự đan mặc trong áo sơ mi nhuộm xám"; áo trẻ em đan từ len cũ "lốm đốm" | V | Đỗ Phấn, SGGP 2015 | Len tự đan, mặc **bên trong** áo sơ mi hoặc áo khoác; màu xỉn, pha lẫn |
| Áo khoác | "Áo khoác hầu như không có" | V | Đỗ Phấn, SGGP 2015 | Không dựng áo khoác dạ, áo phao. P2–P3 có vài áo khoác tối, nhưng ở Gia Lâm 1973 (đám đông có cả cán bộ, phóng viên) |
| Khăn quàng | Khăn quàng cổ cũ (gấp chỗ rách vào trong) | V | Đỗ Phấn, SGGP 2015 | Len hoặc sợi, màu tối |
| Khăn nữ | "Đàn bà đội chiếc khăn vuông bằng sợi dệt buộc nút dưới cằm" | V | Đỗ Phấn, SGGP 2015 | Dùng cho nữ ban đêm thay nón lá. Màu: nâu, đen, xanh đậm (màu là phương án an toàn, chưa có nguồn) |
| Màu chung | "Tất cả áo quần một màu cỏ úa, xanh và đen" | V | Đỗ Phấn, SGGP 2015 | Khớp với P1, P3: ô liu, xanh đậm, đen, nâu, kaki, xám. Sơ mi nữ có màu nhạt (xanh nhạt, hồng nhạt, kẻ ô) theo P1 |
| Quần | Nam: quần ô liu, kaki, xanh đậm; nữ: **quần đen** | V | P1, P3 | Quần ống rộng, dài chấm mắt cá |
| Nón, mũ | **Mũ cối** (ô liu hoặc kaki nhạt, trơn), **nón lá** (nữ), **mũ nồi** tối màu, mũ lưỡi trai mềm | V | P1, P3 | Đêm lạnh: nữ dùng khăn vuông; nón lá nên dùng cho cảnh ban ngày |
| Mũ rơm | Mũ rơm dày đan tay để che mảnh bom (học sinh đi học thời chiến) | V | Vũ Công Chiến, *Hà Nội trong tôi* (trích trên Znews 29/12/2023, https://znews.vn/nhip-song-ha-noi-thoi-tem-phieu-post1451629.html ): "hàng ngày mang mũ rơm đến lớp"; VnExpress International 28/12/2022, https://e.vnexpress.net/photo/news/how-hanoians-cope-with-christmas-bombings-of-1972-4553686.html : học sinh đi học "with straw hats" | Thường thấy ở nơi sơ tán, trẻ em; dùng ít trong nội thành |
| Chân | **Dép quai** (dép nhựa, dép cao su), **chân đất** | V | P1; Trần Văn Thịnh: "chân đi đất dắt xe"; Tiền Phong 16/2/2013 (Dương Phương Vinh, liệt kê đồ bao cấp: "dép cao su, dép nhựa, mũ lá, mũ cối") https://tienphong.vn/van-nghe/611716/An-mac-choi-xem-nghe-doc-mot-thoi-tpp.html | Ít giày. Đêm rét vẫn dép, có thể đi tất (chưa có nguồn) |
| Xe đạp | Mỗi nhà "1 đến 2 xe đạp"; xe khung tối màu, **sọt tre** sau yên chở đồ | V | Trần Văn Thịnh (trên); P1 | Đạp xe đi sơ tán, đi học, đi làm: khớp AD51 |
| Khăn tang | Khăn trắng chít đầu (người có tang) | V | Anh Chi, Nhân Dân 2012 ("nhiều mái đầu mang khăn tang"); PLO/Tuổi Trẻ 22/12/2022 (nữ tự vệ "chít khăn tang") | **Nhạy cảm**: chỉ dùng xa, không làm trọng tâm, không đi kèm cảnh xác người |

Mức "Đỗ Phấn": một người viết, hồi ức chung về thời chiến, không riêng tháng 12/1972. Đủ V cho dựng người nền; không đọc thành câu
khẳng định trong lời bình.

### 8.4 Tự vệ (dân quân tự vệ cơ quan, nhà máy)
| Món | Mô tả dựng | Mức | Nguồn | Ghi chú |
|---|---|---|---|---|
| Ai là tự vệ | Công nhân, nhân viên vừa làm việc chuyên môn "vừa làm tự vệ"; tự vệ cơ quan, xí nghiệp tập bắn máy bay tầm thấp từ 4/1972 | V | Tuyết Lựu, Báo Quốc tế 23/12/2022 (AD47); Viết Thịnh, PLO 22/12/2022, nay ở https://tuoitre.vn/plo/chuyen-ke-nhung-nguoi-quyet-bao-ve-troi-xanh-ha-noi-post713237.html | Nghĩa là **mặc thường phục công nhân** + một vài đồ quân dụng, không phải quân phục đồng bộ |
| Có cả nữ | Nữ tự vệ trong khẩu đội 14,5 ly ("súng trên vai, sao vuông đầu mũ") | V | PLO 22/12/2022 (lời ông Nguyễn Văn Hùng) | Nữ: áo bông/áo len + khăn hoặc mũ cối |
| Mũ | **Mũ cối**; tự vệ đeo **sao vuông** trên mũ (khác "sao tròn" của bộ đội) | V (có sao), **hình dạng huy hiệu 1972: `[CHƯA KIỂM CHỨNG]`** | PLO 22/12/2022: "sao vuông đầu mũ", "bộ đội sao tròn" | **Mặc định an toàn: mũ cối trơn, không huy hiệu** (người nền nhìn xa, đỡ sai). Các file huy hiệu dân quân trên Commons là mẫu hiện nay, không dùng cho 1972 |
| Lá ngụy trang trên mũ | Chưa tìm được nguồn cho tự vệ nội thành Hà Nội 12/1972; P1 không thấy | `[CHƯA KIỂM CHỨNG]` | (đã tìm: báo VN, Commons) | Mặc định: **không lá**, hoặc vòng lưới đơn giản cho khẩu đội ngoài trời. Không làm điểm nhấn |
| Vũ khí tập thể | Súng máy cao xạ **14,5 ly** (khẩu đội nhà máy, cách nhau 50–70 m; trên nóc nhà C9 Bách khoa 2 khẩu cách nhau ~5 m), có nơi **12,7 ly** | V | PLO 22/12/2022 (AD48); Nguyễn Minh Châu, VOV 12/10/2026, https://vov.vn/quan-su-quoc-phong/viet-nam/trung-doi-phao-phong-khong-tren-noc-nha-c9-dai-hoc-bach-khoa-ha-noi-post1340630.vov ; AD34 (12,7 ly thay 14,5 ly) | Hình khối khẩu đội: xem mô hình súng phòng không riêng |
| Súng cá nhân | "súng trường bộ binh" của tự vệ | V (có súng trường); **loại súng `[CHƯA KIỂM CHỨNG]`** | PLO 22/12/2022 | Không tìm được nguồn ghi K44, CKC (SKS) hay AK cho tự vệ Hà Nội 12/1972. Wikipedia SKS chỉ nói Trung Quốc làm Type 56 "for North Vietnam" (https://en.wikipedia.org/wiki/SKS ), không nói tự vệ. **Mặc định: súng trường báng gỗ, nòng dài, hình khối chung kiểu CKC, không chi tiết lưỡi lê, không AK**. Đặt dựng cạnh bàn (AD47) hoặc đeo vai |
| Băng tay | Chưa tìm được nguồn băng tay tự vệ 1972 | `[CHƯA KIỂM CHỨNG]` | — | Mặc định **không băng tay** |
| Dân phòng | Người dân phòng "giơ cao cờ hiệu" chặn xe | V | Trần Văn Thịnh (AD51) | Cờ hiệu: màu chưa có nguồn, không dùng đỏ (AD51) |

### 8.5 Nhân viên y tế, thợ điện, thợ sửa chữa
- **Y tế (Bạch Mai, AD49):** áo choàng trắng, mũ vải trắng. P4 có một người mặc vậy nhưng không có chú thích; nguồn chữ (Tiền Phong 2012,
  bài BS Nguyễn Bá Kinh) **không tả trang phục**. Mức N (áo blouse trắng là trang phục bệnh viện phổ biến) `[CHƯA KIỂM CHỨNG]` cho 12/1972.
  Dựng: áo trắng **đã bẩn bụi**, mặc ngoài áo bông/áo len (rét), có thể đội mũ cối. Không chữ thập đỏ (chưa có nguồn, và giữ đỏ).
- **Thợ điện (AD50), thợ sửa đường dây (AD47):** nguồn chỉ kể việc, **không tả quần áo**. Mặc định: quần áo bảo hộ hoặc thường phục
  màu xanh đậm/ô liu bạc, mũ cối, dây đai leo cột, túi đồ nghề. `[CHƯA KIỂM CHỨNG]` cho đồ bảo hộ cụ thể.
- **"Đoàn quân áo xanh cùng xe máy"** (Trần Văn Thịnh) là bộ đội, không phải thợ: dùng quân phục ô liu nếu dựng.

### 8.6 Mặc định an toàn cho người dựng (tóm tắt)
1. Nhiều lớp, cũ, bạc màu: áo bông xanh chàm/ô liu hoặc áo len tự đan trong sơ mi; khăn quàng tối màu.
2. Bảng màu quần áo: ô liu `#5B5E3C`, xanh chàm đậm `#2F3A4A`, nâu đất `#5A4632`, đen bạc `#2A2826`, kaki `#9A8F6E`, xám `#6E6E68`
   (mã màu là **chọn để dựng**, không phải đo từ nguồn). Nữ có thể có một chi tiết nhạt (sơ mi xanh nhạt, hồng nhạt). **Không đỏ** trên quần áo.
3. Mũ cối trơn (ô liu/kaki), mũ nồi, khăn vuông nữ buộc dưới cằm; nón lá chỉ ban ngày.
4. Dép quai hoặc chân đất; xe đạp khung tối, sọt tre.
5. Tự vệ: thường phục như trên + mũ cối trơn + súng trường báng gỗ chung; không huy hiệu, không băng tay, không quân hàm.
6. Mặt người: không chi tiết nhận ra được, không dựng lại người trong ảnh P1–P4.

### 8.7 Còn thiếu
- Ảnh mở chụp đúng Hà Nội 12/1972: chưa tìm được (Commons "1972 in Hanoi" chỉ có ảnh cầu Long Biên và hồ Hữu Tiệp). Nên tra NARA
  catalog (RG 330, RG 342) và ảnh CIA Reading Room; ảnh Bundesarchiv (CC BY-SA 3.0 DE) về Hà Nội 1972–73: tìm trên Commons chưa ra.
- Nguồn phía Việt Nam về trang bị tự vệ: *Lịch sử dân quân tự vệ Hà Nội* hoặc *Lịch sử Bộ Tư lệnh Thủ đô* (loại súng, huy hiệu sao vuông
  1972, lá ngụy trang); hiện vật Bảo tàng Chiến thắng B-52 (mũ rơm, áo tự vệ). Ảnh TTXVN chỉ xem để mô tả.
- Tháng chụp của P1 (DF-ST-83-05463): tra bản ghi DVIDS/NARA.
