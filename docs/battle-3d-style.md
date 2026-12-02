# Loạt trận đánh dựng bằng hoạt hình 3D: phong cách và cách làm

Ngày 1/12/2026. Prototype: composition `DbpProto` (Điện Biên Phủ, 30 giây, 1920×1080, 30 fps, không lời đọc).
Mục đích: chủ kênh xem chất lượng hình trước khi quyết làm cả tập. Chưa chốt; các thông số dưới đây là bản đầu.

## Phong cách (bản prototype)

Tinh thần phim tài liệu hoạt hình 3D (camera điện ảnh, khoảng 5–6 giây đổi hình, cảnh rộng nối cảnh cận),
nhưng là **3D low-poly của riêng kênh**: mặt phẳng phẳng màu (flat shading), viền mực mảnh như bản in,
sương kem, bóng ngả xanh xám. Không sao chép giao diện, logo, nhân vật hay khung hình của kênh nào.

- **Bảng màu kênh trong chỉnh màu:** vùng sáng ngả kem `#F2E8D5`, vùng tối ngả xanh xám `#3E5C76`,
  bão hòa màu thấp (0,8). Nền sương, bầu trời kem–xanh xám. Màu đồ vật lấy từ nhóm đất, ô liu, kaki.
- **Đỏ `#B3261E` chỉ một thứ mỗi khung:** cảnh 3D không dùng đỏ; trên bản đồ chỉ cứ điểm Béatrice (nơi trận
  mở màn 13/3/1954) là đỏ.
- **Người:** lính chung chung, thân khối hộp, đầu trơn **không mặt**, không phù hiệu, không cờ. Lính Pháp mũ sắt ô liu;
  lính Quân đội Nhân dân Việt Nam mũ lá ngụy trang. Người thật (Võ Nguyên Giáp, de Castries...) không bao giờ
  thành nhân vật 3D: chỉ ảnh tư liệu thật.
- **Không thương tích, không xác chết.** Bạo lực thể hiện qua khói, chớp đầu nòng, rung máy.
- **Chữ:** theo quy ước kênh: tên địa danh lần đầu (Playfair), ngày tháng (Special Elite, không dấu), góc dưới phải
  luôn có "3D reconstruction · not to scale"; bản đồ ghi "Schematic map · positions approximate · terrain procedural".
- **Bản đồ phòng tác chiến (B)** nối liền với 3D: camera bay lên nhìn thẳng xuống lòng chảo, phủ lớp màu đêm,
  rồi cắm ghim lên đúng vị trí 3D (tính bằng phép chiếu của chính camera, nên ghim khớp địa hình).

### Thông số Look (trong `remotion/src/episodes/b01/DbpProto.tsx`)

| | Cảnh rộng thung lũng | Cứ điểm, đường băng | Pháo trên sườn đồi |
|---|---|---|---|
| Đơn vị | 1 = 200 m | 1 = 1 m | 1 = 1 m |
| Sương (màu, gần–xa) | `#DCD5C4`, 25–260 | `#DAD3C2`, 120–1500 | `#DAD3C2`, 250–3200 |
| Mặt trời | `#FFE0B5`, 2,8, thấp phía đông nam | `#FFE0B5`, 2,7 | `#FFE0B5`, 2,8 |
| Ánh sáng bán cầu (trời / đất) | `#E8E2D0` / `#4A5E70`, 1,15 | như trái, 1,1 | như trái, 1,1 |
| Phơi sáng | 1,05 | 1,0 | 1,0 |
| Độ sâu trường ảnh (focus / aperture) | 30 / 0,08 | 70 / 0,18 (cảnh dù: 55 / 0,3) | 13 / 0,3 |
| Viền mực (độ đậm / mờ dần từ–đến) | 0,4 / 10–70 | 0,55 / 30–260 | 0,6 / 25–200 |
| Vignette, bão hòa | 0,45, 0,8 | 0,5, 0,8 | 0,5, 0,8 |

Camera: mỗi cảnh trượt từ `from` sang `to` (ease in-out), lắc nhẹ; cảnh pháo có rung máy khi bắn.
Chuyển cảnh: hòa trộn 15 khung (0,5 giây).

## Cách làm

- **Engine:** `remotion/src/components/battle3d/`
  - `Stage.tsx`: một cảnh = một Stage (three.js trong Remotion). Pipeline 4 bước: dựng cảnh → vẽ pháp tuyến →
    viền mực → độ sâu trường ảnh + chỉnh màu + hạt phim. Chuyển thể từ skill tham khảo *animated-shorts*
    (ghi nguồn trong đầu file); đã đổi chỉnh màu sang bảng màu kênh, thêm near/far và mờ viền theo khoảng cách
    cho địa hình hàng km, thêm rung máy, thêm `camPose()` để vẽ chữ 2D khớp vị trí 3D.
  - `terrain.tsx`: lưới địa hình low-poly tô màu từng mặt, cây instanced, sương trôi; lòng chảo Điện Biên Phủ
    dựng **thủ tục** (`valleyH`), vị trí các cứ điểm gần đúng (`DBP`).
  - `kit.tsx`: bao cát, lều, hầm, thùng, dây thép gai, lính chung chung, máy bay vận tải dáng C-47 (không phù hiệu),
    dù tiếp tế, pháo 105 ly, khói, chớp đầu nòng, bụi cây ngụy trang.
  - `tex.ts`: nhiễu, bầu trời, tấm thép đục lỗ đường băng: đều vẽ bằng code.
- **Tập:** `remotion/src/episodes/b01/` (`sets.tsx` các bối cảnh, `DbpProto.tsx` 5 cảnh). Thư mục tài liệu:
  `episodes/b01-dien-bien-phu/` (hiện mới có `assets.csv`).
- **Kiểm ảnh tĩnh trước khi render** (bắt buộc, đã bắt được 6 lỗi ở prototype: sương phủ trắng, cây khổng lồ,
  màu đồi bị ngoại suy thành đỏ, nhiễu kém tạo dải ngang, bụi cây che nòng pháo, khói che hết khung):
  ```bash
  cd remotion && npx remotion bundle src/index.ts --out-dir=out/bundle
  npx remotion still out/bundle DbpProto out/stills/s4.png --frame=560 --gl=angle
  ```
  Xem riêng một cảnh: thêm `--props='{"only":"guns"}'` (valley, airstrip, drop, guns, map).
- **Render:**
  ```bash
  cd remotion && npx remotion render out/bundle DbpProto out/dbp-proto.mp4 --gl=angle --concurrency=4 --crf=18
  ```

## Giới hạn hiện tại

- **Địa hình là thủ tục, không phải số liệu thật.** Hình lòng chảo (bầu dục khoảng 16 km bắc–nam, đồi bao quanh,
  độ cao phóng đại) và vị trí cứ điểm chỉ gần đúng. Muốn đúng phải dùng DEM thật (xem câu hỏi 1).
- Hình người rất đơn giản (khối hộp, không khớp xương): đứng, ngồi, ngẩng đầu, giơ tay. Đi, chạy, nạp đạn cần
  thêm một lớp hoạt hình đơn giản.
- Chưa có âm thanh (tiếng pháo, động cơ máy bay, gió) và chưa có lời đọc.
- Render nhanh: prototype 900 khung 1080p mất **54 giây** trên máy này (`--concurrency=4`). Bối cảnh nặng hơn
  (nhiều lính, nhiều khói) sẽ chậm hơn, nhưng vẫn tính bằng phút chứ không phải giờ.
- Engine dùng WebGL trong Chrome headless (`--gl=angle`); máy khác cần kiểm lại.

## Ước tính thời gian một tập 10–12 phút

Giả sử 3D chiếm khoảng một nửa thời lượng (phần còn lại là ảnh tư liệu, bản đồ, tài liệu gốc như các tập khác),
tức khoảng 60–70 cảnh 3D, phần lớn dùng lại 4–6 bối cảnh.

| Việc | Thời gian |
|---|---|
| Dựng bối cảnh mới (mỗi bối cảnh: đồi pháo, chiến hào, sở chỉ huy...) | 0,5–1 ngày làm việc với Claude, gồm kiểm ảnh tĩnh |
| Đặt camera, kiểm ảnh tĩnh cho mỗi cảnh trong bối cảnh có sẵn | 10–20 phút/cảnh |
| Render 6 phút 3D (10.800 khung) | khoảng 10–30 phút máy (prototype: 54 giây cho 900 khung) |
| Cộng phần 3D cho một tập | khoảng 4–6 ngày làm việc (phần lớn là dựng bối cảnh và đặt camera), cộng nghiên cứu, kịch bản, giọng như mọi tập |

## Câu hỏi còn mở (chủ kênh quyết)

1. **Dữ liệu độ cao thật** cho khu Điện Biên Phủ: tải một ô Copernicus DEM GLO-30 (ô N21E103, khoảng 25–40 MB,
   giấy phép Copernicus cho phép dùng thương mại, phải ghi nguồn) hoặc SRTM 1 arc-second (public domain, cần
   tài khoản NASA Earthdata). Chưa tải gì. Có tải không, và chọn nguồn nào?
2. **Giấy phép code của skill tham khảo** *animated-shorts*: engine ở đây chuyển thể từ đó. Cần biết điều kiện của
   tác giả trước khi đăng video. Nếu không rõ, viết lại phần pipeline từ đầu (khoảng nửa ngày).
3. **Độ trung thực của hình** (máy bay, pháo, lều, mũ): mức "dáng chung" như prototype đã đủ chưa, hay muốn
   chi tiết hơn (tốn thời gian dựng hơn)?
4. **Tỷ lệ 3D trong một tập**: một nửa như ước tính trên, hay ít hơn (chỉ cảnh mở màn và các trận chính)?
5. **Màu sắc**: giữ tông kem sương như prototype, hay đậm và tương phản hơn cho các cảnh ban đêm, mưa,
   pháo kích (tháng 3–5/1954 có mưa và đánh đêm)?
6. Nhãn **"altered or synthetic content"** khi upload: hoạt hình low-poly rõ ràng không trông như thật nên theo
   CLAUDE.md có lẽ không cần; xác nhận lại khi upload.

---

## Bản trình diễn đầy đủ `DbpDemo` (1/12/2026, sau khi chủ kênh cho tải tài nguyên mở)

Composition `DbpDemo` (mức high) và `DbpDemoStandard` (mức standard): khoảng 70 giây, 8 cảnh, hòa cảnh 0,5 giây.
Code: `remotion/src/episodes/b01/demo/`. Xem riêng một cảnh: `--props='{"quality":"high","only":"porters"}'`.

| # | Cảnh (`only`) | Nội dung | Kỹ thuật |
|---|---|---|---|
| 1 | `mapA` | Đông Dương 11/1953: địa hình đổ bóng, sông, địa danh, cầu hàng không Pháp (nét đứt), đường tiếp tế Việt Minh (vàng), thẻ ảnh tư liệu, zoom xuống Điện Biên Phủ | SVG + Natural Earth |
| 2 | `porters` | Đoàn dân công đẩy xe đạp thồ trong rừng sương | nhân vật có animation, cây GLB, texture PBR, HDRI |
| 3 | `haul` | Kéo pháo lên dốc bằng dây | như trên |
| 4 | `mapB` | Lòng chảo trên địa hình DEM thật: 8 cụm cứ điểm hiện dần, vòng vây thu hẹp, ô ngày 13/3 → 7–8/5/1954, Béatrice đỏ | SVG + hillshade Copernicus |
| 5 | `valley` | Bản đồ biến thành địa hình 3D thật (cùng khung hình), camera hạ từ trên cao xuống nhìn xiên | DEM Copernicus 30 m |
| 6 | `drop` | Đường băng, lều, xe tải, lính Pháp; máy bay vận tải thả dù; núi thật làm nền | |
| 7 | `trench` | Lính Pháp trong chiến hào bao cát | |
| 8 | `guns` | Hai hầm pháo Việt Minh trên sườn đồi phía đông bắn, khói, rung máy; lòng chảo thật bên dưới | |

### Mức chất lượng (`remotion/src/components/battle3d/quality.ts`)

| | high | standard |
|---|---|---|
| Siêu lấy mẫu nội bộ | 1,5× | 1× |
| Bản đồ bóng đổ | 4096 | 2048 |
| Lưới DEM | 512 (384×512 điểm) | 256 |
| Cây, bụi, cỏ | 100% | 50% |
| Lính, dân công | 100% | 60% |
| AO (tối khe) | 12 mẫu | tắt |
| Độ sâu trường ảnh | 32 mẫu | 16 mẫu |
| Thời gian render đo được (máy này, `--concurrency=4`) | ~0,47 giây/khung (đoạn 3 s) | ~0,17 giây/khung |

Cả hai mức đều dưới mục tiêu 1–2 giây/khung. Thời gian render toàn bộ bản trình diễn ghi ở dưới.

### Tài nguyên tải về (ngoài git, `remotion/public/battle3d/`, 80 MB)

- Mô hình 25 MB, texture 46 MB, HDRI 4 MB, dữ liệu bản đồ 1,1 MB, DEM 3,4 MB. Danh sách và giấy phép: `episodes/b01-dien-bien-phu/assets.csv`.
- **Ghi công bắt buộc trong mô tả video:** 7 mô hình CC BY 3.0 (xe tải, lều quân đội, pháo dã chiến, thùng dầu,
  xe đạp, cây chuối, dù), Copernicus DEM (câu ghi công theo Điều 6(b) giấy phép, kiểm lại nguyên văn trong PDF),
  GeoNames (CC BY 4.0, 4 địa danh), OpenStreetMap (ODbL, toạ độ di tích). Natural Earth, Poly Haven, Quaternius: CC0/public domain.
- Nhân vật: hình nộm không mặt của Quaternius (CC0), tự gắn mũ sắt Pháp / mũ lá ngụy trang / nón lá bằng code.
  Không dùng Mixamo (cần chủ kênh đăng nhập; chưa cần vì đã đủ động tác).

### Giới hạn mới

- **Không có mô hình C-47 mở giấy phép** tải được mà không đăng nhập: máy bay vẫn là mô hình tự dựng.
  Dù mở giấy phép duy nhất là dù cánh chữ nhật hiện đại nên không dùng; dù tròn tự dựng.
- Pháo dã chiến GLB là pháo bánh nan chung chung, không phải lựu pháo 105 ly; cảnh hầm pháo dùng lựu pháo tự dựng.
- Hình nộm có khớp lộ rõ (kiểu ma-nơ-canh): đọc được là "người chung chung", nhưng chưa giống lính thật.
- Bản đồ: vị trí Anne-Marie, Huguette, Claudine, Isabelle và hai đầu đường băng có độ tin thấp (xem `sources.md`);
  vòng vây chỉ minh họa; ô ngày "LATE 1953 – EARLY 1954" là cách diễn đạt, không phải mốc có nguồn.
  Con số "1,150 M" (đường băng) mới có 1 nguồn mức V, kiểm lại trước khi đọc.
- Thẻ ảnh trên bản đồ vẫn là khung chờ: chưa có ảnh tư liệu có giấy phép.

### Tiếng (thêm 1/12/2026)

- **Lời đọc:** `episodes/b01-dien-bien-phu/script.md` (131 từ, chủ kênh đã duyệt), thu bằng `tools/tts.py`
  (Daniel Santorro, 693 credit). Mỗi câu gắn mã dữ kiện trong `sources.md`.
- **Hiệu ứng:** `tools/battle_sfx.py` tự tổng hợp bằng ffmpeg (không cần giấy phép): rừng, gió, động cơ máy bay,
  pháo gần/xa có tiếng vọng, tiếng tích khi ghim hiện, tiếng vút chuyển cảnh, tiếng kẽo kẹt xe thồ.
  Bảng cue nằm trong `remotion/src/episodes/b01/demo/sound.tsx`, gắn theo mốc cảnh.
- **Nhạc nền:** bản tạm tự tổng hợp (`tools/temp_music.py`), hạ khoảng 18 dB dưới lời đọc, lên ở khoảng nghỉ
  và thẻ kết. Thay bằng bài YouTube Audio Library trước khi đăng.
- Độ dài cảnh đã đổi theo lời đọc: bản trình diễn dài khoảng 86 giây, thêm thẻ kết sơn mài "Geneva, 8 May 1954".

### Chuyển động và chi tiết (lượt 2)

- Camera mỗi cảnh trượt xa hơn (dolly theo đoàn xe thồ, cần cẩu lên ở cảnh kéo pháo, đẩy vào ở sân bay, trượt dọc chiến hào),
  ease in-out, rung nhẹ giảm còn 40–50%; hòa cảnh 20 khung với đường cong mềm.
- Lính có súng trường đeo chéo lưng; bao hàng trên xe thồ dùng texture vải bố; khói pháo 40 hạt bo tròn, mờ dần mềm hơn;
  hầm pháo bắn 3 lần.

### Số đo render bản cuối (1/12/2026, máy này, `--concurrency=4`)

| | high | standard |
|---|---|---|
| Thời lượng | 85,7 s (2.570 khung) | 85,7 s |
| Thời gian render | 3 phút 10 giây (~0,074 s/khung) | 1 phút 32 giây (~0,036 s/khung) |
| Dung lượng (h264, crf 18 / 20) | 116 MB | 69 MB |

Âm lượng chuẩn hóa về −14 LUFS bằng ffmpeg `loudnorm` sau khi render (`*-final.mp4`).
Một tập 10–12 phút với khoảng 6 phút 3D sẽ render trong khoảng 15–25 phút ở mức high.

### Chi tiết người và đồ vật (lượt 3)

- **Thân người tô theo xương** (đầu và tay màu da, thân màu áo, chân màu quần, bàn chân màu ủng). Không còn khe hở,
  và đúng với mọi động tác. Các mảnh rời chỉ để làm chi tiết: thắt lưng, túi đạn, bi đông, dây đeo, cổ áo, ủng, cuộn chăn, súng.
- **Trang phục theo từng bên năm 1954** (nguồn ở `sources.md`, phần U):
  - Lính dù Pháp: áo rằn ri lizard (TAP 47) vẽ bằng code, mũ sắt M1 có lưới hoặc mũ tai bèo.
  - Bộ đội: áo vải xanh dài tay, mũ phủ lá, dép cao su, cành lá ngụy trang trên ba lô.
  - Dân công: áo nâu, quần đen, nón lá hoặc khăn.
- **Đồ vật:** xe thồ khung đen chở bao tải vải bố buộc dây; bao cát có texture vải bố; gỗ hầm pháo có vân vỏ cây,
  nóc hầm phủ đất có texture; máy bay vận tải có vỏ kim loại, hàng cửa sổ, vành động cơ, ống xả, cột ăng-ten, bánh đuôi.

### Lượt 4: sửa các hạn chế (1/12/2026)

| Hạn chế cũ | Đã làm |
|---|---|
| Mặt trơn | Khuôn mặt cơ bản, chung chung: mắt (lòng trắng, con ngươi), lông mày, mũi, miệng, tai, tóc; tự khớp theo đầu của mô hình |
| Khớp kiểu ma-nơ-canh | Phủ ống tay áo, ống quần, thân áo liền, cùng màu hoặc cùng hoa văn rằn ri với thân |
| Rằn ri nhạt | Hoa văn lizard đậm hơn (nền kaki xanh, nét nâu và xanh thẫm) |
| Máy bay tự dựng thô | Dựng lại C-47: thân tròn thuôn (lathe), mũi tròn, kính buồng lái, 7 cửa sổ mỗi bên, cánh vát đầu có góc nâng, chụp động cơ, chóp cánh quạt, đuôi đứng bo tròn, nóc ô liu, bụng xám |
| Thẻ ảnh là khung chờ | Ảnh thật public domain: USS Saipan ngoài khơi Tourane, 18/4/1954 (NHHC NH 84043), hiện ở mốc tháng 4 trên bản đồ vây hãm |
| Sân bay trống | Thêm khoảng 60 đồ vật (thùng, phuy, bao cát) và 8 lính đi lại, sửa chữa, nói chuyện |

Composition `TroopLineup` (chỉ để kiểm): xếp 4 nhân vật cạnh nhau; `--props='{"close":true}'` cận mặt, `{"plane":true}` máy bay.

**Còn lại, cần chủ kênh hoặc nguồn mới:**
- Vị trí Anne-Marie, Huguette, Claudine, Isabelle và hai đầu đường băng vẫn độ tin thấp. Muốn chắc phải đặt khớp tờ bản đồ
  AMS L7014 (Mỹ, 1965–67) lên toạ độ thật, hoặc lấy sơ đồ trong sách Fall, Windrow (cần mượn sách).
- Nguồn trang phục mới là bài tổng quan và chú thích ảnh; nên đối chiếu thêm với ảnh gốc năm 1954 trước khi làm tập thật.
- Chưa có mô hình C-47 mở giấy phép tải được mà không cần đăng nhập; bản tự dựng đủ đẹp khi máy bay ở xa, chưa đủ cho cận cảnh.

### Lượt 5: kéo pháo bằng dây vai, cảnh chiến đấu (1/12/2026)

- **Kéo pháo:** bộ đội ngả người về phía trước, hai tay nắm dây trước ngực, dây chạy qua vai phải từng người về khẩu pháo
  (dây tính lại theo vị trí người mỗi khung). Hai người phía sau vẫn đẩy bánh pháo. Tư thế dựng bằng `pose: "pull"` trên clip đi bộ.
- **Cảnh xung phong** (`assault`, 7,5 s): chiều 13/3/1954, bộ đội khom người tiến lên dốc, một tổ nằm bắn yểm trợ;
  lính Pháp bắn từ sau bao cát trên đỉnh; đạn vạch hai chiều, 8 quả đạn pháo nổ quanh lô cốt và hàng rào. Tư thế `pose: "aim"`
  (súng trên tay, chớp đầu nòng theo nhịp).
- **Cảnh ném bom** (`air`, 8 s): một máy bay cường kích một động cơ (dáng chung, không phù hiệu) bổ nhào, thả 2 quả bom
  xuống sườn đồi sau hầm pháo; bom rơi, chớp lửa, cầu lửa, đất đá tung, cột khói, rung máy; hầm pháo vẫn bắn.
- **Âm thanh mới** (tự tổng hợp): tiếng súng trường, nổ lớn, bom rít, máy bay bổ nhào.
- Không cảnh thương vong. Hiệu ứng ở `remotion/src/components/battle3d/fx.tsx` (`Blast`, `Tracer`, `Bomb`, `Fighter`).

### Lượt 6: nâng hiệu ứng (1/12/2026)

- **Hậu kỳ mới trong `Stage.tsx`:** bloom hai tầng (1/2 và 1/4 độ phân giải) cho mọi thứ sáng vượt ngưỡng (lửa, chớp, đạn vạch,
  nắng trong sương); tia sáng mặt trời (god rays) lấy từ mặt nạ bầu trời, chỉ bật khi camera nhìn về phía mặt trời.
  Thông số Look mới: `bloom` (0,5), `bloomThreshold` (1,1), `godRays` (0,35).
- **Hạt sprite** (`sprites.tsx`): khói, bụi, lửa là mặt phẳng luôn quay về camera, texture vẽ bằng code từ nhiễu nhiều tầng
  (không cần giấy phép), một lệnh vẽ cho mỗi đám. Lửa cộng sáng (additive), khói trộn thường, tự hoà sương theo khoảng cách.
- **Vụ nổ** (`fx.tsx` `Blast`): chớp sáng, cầu lửa sprite nguội dần, tàn lửa bay, đất đá tung, khói và bụi lan, hố cháy sém
  để lại trên mặt đất. `SmokeColumn`: cột khói cháy dai ở xa. Khói pháo (`SmokeBurst`) cũng chuyển sang sprite.
- **Lớp nổ Blender** (`plate.tsx`): ghép chuỗi PNG có kênh trong suốt, neo điểm chạm đất vào toạ độ 3D đã chiếu lên khung,
  tự co giãn theo khoảng cách.
- **Kiểm tra nhấp nháy** (`tools/flash_check.py`): đếm số lần nháy mỗi giây theo độ sáng trung bình khung (giản lược từ
  WCAG 2.3.1); quá 3 lần/giây là không đạt.
- Plugin cộng đồng đã tra (Motion Reel, agentvfx, parallax-threejs): không cài, vì không cái nào gắn được vào Remotion hay
  làm đẹp nổ, khói, lửa. Chỉ học ý tưởng kiểm tra nhấp nháy và vòng tự soát ảnh tĩnh.

### Lượt 7: tay nắm đúng vật, thân liền khối (1/12/2026)

- Dân công: đi bên trái xe, ngả người đẩy lên dốc; tay trái nắm ngang ghi-đông, tay phải đặt lên bao gạo. Hai tay ghim vào mốc
  trên xe (`gripRef`, `sackRef`) bằng IK hai đốt có trừ lòng bàn tay, cổ tay xoay úp xuống. Bánh xe quay theo quãng đường.
- Thân người thay bằng Quaternius Universal Base Characters (CC0, bản miễn phí, dáng lực lưỡng), cùng 65 xương với hình nộm UAL:
  clip lấy từ file hình nộm, chạy nguyên trên thân mới. Mắt, mũi, môi, tai mô hình sẵn; thêm tóc ngắn. Quần áo tô theo xương,
  phồng 1,2–2,8 cm theo pháp tuyến để thành lớp vải. Bỏ ống áo đắp và vòng cổ áo.
- Lỗi đã gặp và cách kiểm: dân công từng đi giật lùi (so hai ảnh cách nhau vài chục khung); tay từng nắm vào không khí
  (xem cận cảnh `TroopLineup` `{"bike":true}`).
- Thu gọn dáng: `slimBody` kéo các đỉnh lưới về trục xương theo trọng số (ngực/lưng 0,72–0,82, vai 0,72, bắp tay 0,76, cẳng tay 0,86, đùi 0,94), khung xương giữ nguyên nên mọi động tác vẫn khớp.

## Lượt 8 (2/12/2026): góc máy cắt, nội cảnh, đêm/mưa/phòng không, súng đúng thời kỳ, sửa tay (review 3, 4)
- DbpDemo 4966 khung (165,6 s) mức `high`: render 290 s (concurrency 4), bản cuối 254 MB, xem trước 720p 33 MB. Flash check ĐẠT.
- Thứ tự: open, mapA, porters, hands, mapForces, haul, hqVM, mapB, sandTable, valley, assault, night, air, flak, drop, hqFrench,
  trench, rain, guns, end.
