# Bàn giao b03 Phần 2 · "The table" (4/12/2026)

Nhánh `claude/b03-part2-d0f27b`. Lời đọc đoạn 24–56 (5:28), đã thu, không sửa.

## Composition
- `B03Part2Standard` / `B03Part2` (Root.tsx), code `remotion/src/episodes/b03/part2/`:
  `Part2.tsx` (bảng cảnh SHOTS theo giây, bố cục v2), `segs.ts` (sinh từ timeline bằng `makeSegs.mjs`; `char_start` là giờ TUYỆT ĐỐI),
  `cards.tsx` (ảnh, thẻ trên nền mờ, sơ đồ 9 ghế, 3 đề nghị, 3 cách kể, ForAgainst, NameStack, DateCard, DocPage, QuoteCard),
  `lineMap.tsx` (bản đồ vĩ tuyến 13/16/18 trên WarRoomMap), `europeLocator.tsx` (Paris/Bern, chỉ viền Pháp và Thụy Sĩ),
  `sound.tsx` (nhạc YAL singularity −18 dB dưới giọng, nền, tiếng máy chữ, tiếng Đường 19), `slots3d.tsx`.
- 3D: `sets/genevaRoom.tsx` + `shotsRoom.tsx` (phòng họp chung chung, 10 góc RoomA…RoomI), `coast/` + `shotsCoast.tsx`
  (DEM Copernicus, vĩ tuyến 18/13/16), `r19/` + `shotsR19.tsx` (phục kích Đường 19, 5 góc). Lab: `B03P2Lab`, `B03RoomLab`, `B03CoastLab`, `B03R19Lab`.
- Dùng chung với Phần 3: `remotion/src/components/cards/CountdownCard.tsx` (prop `moveAt`, `plateBlur`).

## Tài sản (ngoài git, kho chung `remotion/public/battle3d/`)
- `photos/b03p2/`: 20 ảnh (ETH-Bibliothek CC BY-SA 4.0; Bundesarchiv CC BY-SA 3.0 de; Van de Poll CC0), chủ kênh duyệt tải 4/12. Dòng nguồn: `episodes/b03-geneva-1954/assets-p2.csv`.
- `dem/b03p2/`: cắt DEM Copernicus GLO-30 (r19_hi, r19_wide, deongang_hi, tuyhoa_hi, p16_hi). `map/europe_50m.json` (Natural Earth, PD).

## Render
- **r4 = bản chủ kênh DUYỆT (4/12/2026, "ok duyệt phần 2")**: `remotion/out/b03p2-final-r4.mp4` (1080p standard, đã chuẩn âm lượng; S10 khung 1503, S14 và S16 ghép đè sau sửa), `b03p2-r4-720p.mp4` (27 MB). Mới trong r4: đại biểu chung chung trong phòng họp (`sets/delegates.tsx`, `opts.delegates`), cờ 9 phái đoàn năm 1954 trên sơ đồ ghế (`flags1954.tsx`), tờ bản đồ trên bàn có Hoàng Sa/Trường Sa/East Sea.
- r3 (trước đó): `remotion/out/b03p2-standard-r3.mp4` (1080p standard), `b03p2-final-r3.mp4` (âm lượng: volume +4,1 dB + alimiter; loudnorm 2 lượt rơi vào "dynamic"), `b03p2-r3-720p.mp4`.
- Thời gian ~7,5 phút ở concurrency 2.

## Kiểm
- Nhịp hình (r2): 94%, phút đầu 100%; flash_check ĐẠT; −13,9 LUFS; không khoảng lặng; không khung đen (trừ khung cuối).
- QA nội bộ: `docs/qa-b03-p2-r1.md`, `docs/qa-b03-p2-r2.md`. Soát cân bằng chữ trên hình: đoạn Trung Quốc đạt.

## Điểm yếu đã biết (báo chủ kênh)
- Đường 19 (S32–S36) dưới chuẩn phần trận đánh 3D: cánh đồng trống, xe nhỏ trong góc xa, súng máy hình khối, cây thành cụm tròn; không có cận cảnh xe.
- 54% thời lượng là thẻ/sơ đồ làm chủ thể (29% thẻ lớn).
- Thẻ tên Dulles, Bedell Smith đặt trên ảnh không người. "East Sea" sát mép phải ở S18.

## Việc còn lại
- Render `high` (B03Part2) cho bản ghép; nhớ ghép đè lại các khung đã sửa nếu khung đầu cảnh 3D bị đen (quét 16×9).
- QA r3: `docs/qa-b03-p2-r3.md` (đạt). Ghi chú: S06 có 7 lá cờ màu đỏ dịu (phá luật 1 màu đỏ theo yêu cầu chủ kênh); hàng sau S12 có vài người giống nhau.
