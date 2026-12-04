# Bàn giao b03 Phần 3 · "The line" + Kết (đoạn 57–84, 4:10)

Nhánh `claude/b03-part3-d7d390`. Trạng thái 4/12/2026 19:35: bản standard r4 đã gửi chủ kênh xem (chưa duyệt). Bản `high` chỉ render sau khi chủ kênh duyệt cả ba phần.

## File
- Composition `B03Part3` (Root.tsx), lab `B03P3Lab` (prop `shot`, `dur`).
- `remotion/src/episodes/b03/part3/`: `Part3.tsx` (khung, lời đọc `narration-57-84.mp3` từ khung 0, đồng hồ mỗi cảnh bắt đầu sớm 1 khung để không nháy đen), `cuts.ts` (danh sách cắt, giây theo lời đọc), `shotsP3.tsx` (mọi cảnh + mã nguồn), `maps.tsx`/`lineMap.tsx` (bản đồ đường kẻ, ảnh địa hình GLO-30 vùng Quảng Trị), `river3d.tsx` (sông Bến Hải 3D: DEM thật, mảnh 5 m, gương nước Reflector, 11 góc máy), `bridge.tsx` (cầu Hiền Lương 1952, W15), `roomP3.tsx` (các góc riêng của phòng họp 3D Phần 2), `clocks.tsx`, `cards.tsx`, `sound.tsx`, `day/terrain.tsx` (bản sao DayDem của b02 P4 + biển, PaddyPatch).
- `remotion/src/episodes/b03/lines.ts`: hình học chung cả tập (vĩ tuyến, sông, Bồ Hồ Sư GeoNames, biên giới Lào, vòng hào + vùng 7/1954 của Phần 1).
- Bản sao nguyên văn từ Phần 2: `components/cards/CountdownCard.tsx` (01c0b08), `episodes/b03/part2/europeLocator.tsx`, `part2/sets/genevaRoom.tsx` + `part2/shotsRoom.tsx` (3d5ff3e). Khi ghép: giữ bản của Phần 2.
- Dữ liệu (ngoài git, thư mục chung): `public/battle3d/dem/b03p3/` (benhai_hi, benhai_wide), `public/battle3d/map/b03p3/relief_benhai.webp`, `public/battle3d/photos/b03p3/` (5 ảnh + LICENSES.json). Tạo lại DEM: `remotion/scripts/b03p3_dem_prep.py` (lệnh ở đầu file).
- Tài liệu: `episodes/b03-geneva-1954/shots-p3.md` (kế hoạch), `assets-p3.csv`, `sources.md` (+W15, N29b), `docs/qa-b03-p3-r3.md` (checker).

## Render
- Bản cuối: `remotion/out/b03p3/b03p3-standard-r4-final.mp4` (1080p standard, −14,0 LUFS, đỉnh −1,5 dBFS), xem thử `b03p3-preview-720p-r4.mp4` (26 MB).
- Lệnh: `npx remotion render out/bundle-p3 B03Part3 out/... --gl=angle --concurrency=2 --crf=18 --props='{"quality":"standard","only":""}'` (~8 phút). Mỗi lần chỉ một render toàn phần trên máy.
- Tiếng: `volume=+1.3dB,alimiter=limit=0.74` (loudnorm hai lượt rơi về dynamic).

## Đo trên r4
Nhịp hình 92 %, phút đầu 100 % · flash ĐẠT · không khoảng lặng ≥ 1,5 s · median luma ≥ 60 trừ thẻ số Võ Nguyên Giáp (52, thẻ tối chiếm giữa khung).

## Quyết định của chủ kênh / điều phối đã áp dụng
5 ảnh (I1, I17, ETH 016187, ETH 017792, USS Algol); dựng cầu 1952; giữ ảnh Hải quân Mỹ ở chiều vào Nam; không in câu hỏi cuối; Bồ Hồ Sư theo GeoNames; 2 trang tài liệu (I1 Điều 2 "trois cents (300) jours", Điều 1 "(voir carte N° 1)"); không đổi tông bản đồ để lách đo nhịp; hai chiều tàu cùng cách thể hiện, khác địa lý; ba thẻ ngày ba nền.

## Còn mở
- Phần 3 không có người (không có ảnh mở của các phái đoàn; không dựng lại người thật).
- Vệt ảnh địa hình châu thổ hình chữ nhật của `warRoomMap.tsx` dùng chung ở bản đồ miền Bắc tầm trung (INBOX 4/12 20:30): việc của bản đồ chung.
- N29b: mở lại FRUS d1035 kiểm từng chữ khối chữ ký trước bản `high`.
- Bản `high`: chưa render (chờ duyệt cả ba phần).
