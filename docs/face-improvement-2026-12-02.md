# Cải thiện khuôn mặt nhân vật 3D (2/12/2026)

Chủ kênh nhận xét: mắt mũi trông không đẹp. Nguyên nhân chính khi soi bản cũ:
- Nhãn cầu của thân người Quaternius bị tô **một màu nâu đen phẳng** (texture gốc đã bị bỏ khi gộp .glb), nên mắt đọc như hốc đen hoặc mắt nhắm.
- Lông mày là các tấm thẻ dày, đen tuyền, như miếng dán.
- Da mặt một màu phẳng, không có môi, lỗ mũi, mí mắt.
- Tóc là một nửa quả cầu như mũ bơi.

## Các hướng đã xét
| Hướng | Đẹp | Giấy phép | Công sức | Chi phí render | Hợp với khung xương 65 xương, IK |
|---|---|---|---|---|---|
| (a) Vẽ mặt bằng code (canvas + shader) trên UV có sẵn của mô hình | Tốt, kiểu minh họa, đồng bộ | Không tải gì | Vừa | Gần như 0 | Giữ nguyên hoàn toàn |
| (b) Mô hình đầu/nhân vật CC0 khác (Quaternius, Kenney, Poly Pizza) | Phần lớn low-poly hoạt hình, mặt đơn giản hơn bản hiện tại | CC0 | Lớn (ghép đầu, khớp xương) | Thấp | Phải nối lại, rủi ro |
| (c) MakeHuman/MPFB (xuất ra CC0) | Mặt chân thực hơn, dễ thành "người thật", lệch phong cách | CC0 | Lớn (Blender, đổi xương) | Trung bình | Phải ánh xạ lại xương |
| (d) Mẹo đổ bóng (ánh sáng bù cho da, viền sáng, mắt bóng) | Hỗ trợ cho (a) | Không tải gì | Nhỏ | Gần như 0 | Không ảnh hưởng |

Có sẵn trên máy (gói CC0 Quaternius đã tải ngày 1/12, trong thư mục tạm, chưa đưa vào repo): texture gốc gồm mắt (`T_Eye_Brown.png`) và da (`T_Superhero_Male_Light/Dark`). Mặt da gốc là kiểu người to béo, râu lởm chởm, mũi đỏ, không hợp. Vì vậy **không cần tải gì mới**.

## Khuyến nghị: (a) + (d), đã làm thử
File mới `remotion/src/components/battle3d/faces.tsx`, hàm `upgradeFace(o, { seed })`:
- **Mắt:** texture vẽ bằng code: lòng trắng ngà, mống mắt nâu có sợi, đồng tử, chấm sáng nhỏ, bóng mí trên phủ phần trên nhãn cầu; bề mặt bóng ướt.
- **Mí mắt:** viền mi trên đậm, mi dưới nhạt, nếp mí, tính theo khoảng cách 3D tới nhãn cầu nên luôn nằm đúng mép mí.
- **Lông mày:** vẽ lên da theo đúng cung của lông mày gốc (khớp bằng bình phương tối thiểu), đầu trong dày, đuôi mảnh, nét sợi; ẩn tấm thẻ lông mày cũ.
- **Da mặt:** môi trên đậm, môi dưới nhạt, khe môi, khóe miệng, lỗ mũi, rãnh mũi má, má ấm, quầng dưới mắt; một số người có bóng râu mới cạo (theo `seed`).
- **Tóc:** tóc húi cua vẽ trên da đầu (đường chân tóc trán, thái dương, trên tai, gáy), mép thưa dần; bỏ nửa quả cầu tóc cũ. Đội mũ thì không ảnh hưởng.
- **Đổ bóng:** ánh sáng bù ấm trong vùng tối của mặt (tỉ lệ theo ánh sáng môi trường, cảnh tối vẫn tối) và viền sáng nhẹ.
- Vẫn là khuôn mặt chung chung của mô hình gốc, không giống ai; chỉ đổi màu và đổ bóng.

## Ảnh so sánh (trước/sau)
- `remotion/out/stills/face-fr-warm.png`: lính Pháp, đèn ấm trong hầm: hàng trên chính diện, hàng dưới 3/4; cột trái là mặt cũ, cột phải là mặt mới.
- `remotion/out/stills/face-close-vm-day.png`, `face-close-fr-warm.png`: cận mặt mới (bộ đội, ánh sáng ban ngày; lính Pháp, đèn ấm).
- Mặt cũ trong cảnh thật: `remotion/out/stills/fr86.png`, `vm75.png`.
Composition `FaceLab`, prop `variant`: `fr-warm`, `fr-day`, `vm-warm`, `vm-day`, thêm `close-` ở đầu để xem cận, thêm `-hat` để đội mũ.

## Muốn dùng trong troops.tsx cần làm gì
1. `import { upgradeFace } from "./faces";`
2. Trong `attach` của `Trooper`, ngay sau `dress(o, side, seed, !!BASE_BODY, dressOpts);` thêm
   `if (BASE_BODY) upgradeFace(o, { seed });`
3. Có thể bỏ lời gọi tạo nửa quả cầu tóc (`face(..., hairOnly)`); `upgradeFace` đã tự ẩn nó.
4. Kiểm lại ảnh cận (`TroopLineup`, các cảnh trong hầm) và cảnh xa (đường chân tóc, lông mày tự mờ đi khi nhỏ để không nhấp nháy).
5. Ghi quy tắc vào `.claude/skills/battle-3d/SKILL.md` và `docs/battle-3d-style.md`.

Không có file tải về mới nên không cần thêm dòng `assets.csv`.

## Còn hạn chế
- Hình khối mặt vẫn là mặt điêu khắc kiểu "siêu anh hùng" (gò mày nặng). Muốn mềm hơn phải sửa hình học vùng mặt, chưa làm.
- Mắt không đảo theo hướng nhìn (nhãn cầu gắn vào xương đầu).
