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
