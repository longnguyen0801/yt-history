# Bàn giao b03 Phần 3 · "The line" + Kết (đoạn 57–84, 4:10)

Nhánh `claude/b03-part3-d7d390`. **Chủ kênh duyệt Phần 3 ở bản standard r4 (4/12/2026, qua điều phối: "Phần 3 ok, làm tiếp đi").** Bản `high` chờ duyệt Phần 1–2 và lệnh xếp hàng render của điều phối.

## File
- Composition `B03Part3` (Root.tsx), lab `B03P3Lab` (prop `shot`, `dur`).
- `remotion/src/episodes/b03/part3/`: `Part3.tsx` (khung, lời đọc `narration-57-84.mp3` từ khung 0, đồng hồ mỗi cảnh bắt đầu sớm 1 khung để không nháy đen), `cuts.ts` (danh sách cắt, giây theo lời đọc), `shotsP3.tsx` (mọi cảnh + mã nguồn), `maps.tsx`/`lineMap.tsx` (bản đồ đường kẻ, ảnh địa hình GLO-30 vùng Quảng Trị), `river3d.tsx` (sông Bến Hải 3D: DEM thật, mảnh 5 m, gương nước Reflector, 11 góc máy), `bridge.tsx` (cầu Hiền Lương 1952, W15), `roomP3.tsx` (các góc riêng của phòng họp 3D Phần 2), `clocks.tsx`, `cards.tsx`, `sound.tsx`, `day/terrain.tsx` (bản sao DayDem của b02 P4 + biển, PaddyPatch).
- `remotion/src/episodes/b03/lines.ts`: hình học chung cả tập (vĩ tuyến, sông, Bồ Hồ Sư GeoNames, biên giới Lào, vòng hào + vùng 7/1954 của Phần 1).
- Bản sao nguyên văn từ Phần 2: `components/cards/CountdownCard.tsx` (01c0b08), `episodes/b03/part2/europeLocator.tsx`, `part2/sets/genevaRoom.tsx` + `part2/shotsRoom.tsx` (3d5ff3e). Khi ghép: giữ bản của Phần 2.
- Dữ liệu (ngoài git, thư mục chung): `public/battle3d/dem/b03p3/` (benhai_hi, benhai_wide), `public/battle3d/map/b03p3/relief_benhai.webp`, `public/battle3d/photos/b03p3/` (5 ảnh + LICENSES.json). Tạo lại DEM: `remotion/scripts/b03p3_dem_prep.py` (lệnh ở đầu file).
- Tài liệu: `episodes/b03-geneva-1954/shots-p3.md` (kế hoạch), `assets-p3.csv`, `sources.md` (+W15, N29b), `docs/qa-b03-p3-r3.md` (checker).

## Render
- **Bản `high` cuối: `remotion/out/b03p3/b03p3-high-final.mp4`** (4/12/2026 23:19, 265 MB, render 16 phút, concurrency 2; −14,0 LUFS, đỉnh −2,5 dBFS; flash ĐẠT; không có khung đen lẻ). Gồm cảnh người (lên tàu hai chiều, dân bên sông Bến Hải), đại biểu Phần 2 ac8c8ae, thẻ Giáp luma 62, N29b đã đối chiếu.
- Tiếng bản high: `volume=1.3dB,aresample=192000,alimiter=limit=0.74:level=false,aresample=48000`.
- Bản cuối: `remotion/out/b03p3/b03p3-standard-r4-final.mp4` (1080p standard, −14,0 LUFS, đỉnh −1,5 dBFS), xem thử `b03p3-preview-720p-r4.mp4` (26 MB).
- Lệnh: `npx remotion render out/bundle-p3 B03Part3 out/... --gl=angle --concurrency=2 --crf=18 --props='{"quality":"standard","only":""}'` (~8 phút). Mỗi lần chỉ một render toàn phần trên máy.
- Tiếng: `volume=+1.3dB,alimiter=limit=0.74` (loudnorm hai lượt rơi về dynamic).

## Đo trên r4
Nhịp hình 92 %, phút đầu 100 % · flash ĐẠT · không khoảng lặng ≥ 1,5 s · median luma ≥ 60 trừ thẻ số Võ Nguyên Giáp (52, thẻ tối chiếm giữa khung).

## Quyết định của chủ kênh / điều phối đã áp dụng
5 ảnh đã tải (I1, I17, ETH 016187, ETH 017792, USS Algol; 017792 cuối cùng không dùng vì thẻ ngày không được đặt trên ảnh khác ngày); dựng cầu 1952; giữ ảnh Hải quân Mỹ ở chiều vào Nam; không in câu hỏi cuối; Bồ Hồ Sư theo GeoNames; 2 trang tài liệu (I1 Điều 2 "trois cents (300) jours", Điều 1 "(voir carte N° 1)"); không đổi tông bản đồ để lách đo nhịp; hai chiều tàu cùng cách thể hiện, khác địa lý; ba thẻ ngày ba nền.

## Còn mở
- Không chạy thử 300 khung high trước (lệnh gấp của điều phối 23:03); render high chạy trọn không lỗi bộ nhớ.
- Vệt ảnh địa hình châu thổ hình chữ nhật của `warRoomMap.tsx` dùng chung ở bản đồ miền Bắc tầm trung (INBOX 4/12 20:30): việc của bản đồ chung.

## Việc cho lượt `high`
- Thẻ số Võ Nguyên Giáp (`giapCount`, ~2:25): median luma 52 (< 60). Làm thẻ trong hơn / nền bản đồ sáng hơn, giữ cùng khuôn với thẻ Hải quân Mỹ (cân bằng).
- Kiểm N29b (khối chữ ký) với FRUS d1035.
- Render: `npx remotion render out/bundle-p3 B03Part3 out/b03p3/b03p3-high.mp4 --gl=angle --concurrency=2 --crf=18 --props='{"quality":"high","only":""}'`, chạy 300 khung của cảnh 3D nặng nhất trước để chắc không OOM ở mức high; tiếng: volume + alimiter như trên, đo lại ebur128; flash_check; pacing_check.

## Dòng assets cần gộp vào `episodes/b03-geneva-1954/assets.csv` (từ `assets-p3.csv`)
- Dùng: I1 `accord_geneve_1954_p1_courneuve.jpg` (Baronnet, CC BY-SA 4.0), I17 `benhai_river_hien_luong_2007.jpg` (Rolf Müller, CC BY-SA 3.0), `eth_genf_cornavin_prieure_1954-05-02_016187.jpg` (Friedli/ETH, CC BY-SA 4.0), `usn_algol_rfs_l9011_1954-12.jpg` (U.S. Navy, PD). Ảnh ETH 017792 đã tải nhưng **không dùng** ở r4 (gỡ khỏi credits).
- Dữ liệu: Copernicus GLO-30 (N16/N17 E106/E107; thông báo Điều 6b trong mô tả video), OSM (sông Bến Hải, biên giới Việt–Lào; "© OpenStreetMap contributors" có ở chân bản đồ), GeoNames 1587599 (CC BY 4.0, ghi trong credits), Natural Earth (PD).
- Mô hình 3D: cây `tree_broadleaf_a.glb` (CC0, đã có dòng ở b01); phòng họp của Phần 2 (tự dựng bằng code).
- Ghi công CC BY/BY-SA trong mô tả: chạy `tools/credits.py`.

## Danh sách cảnh r4 (cuts.ts)
| # | id | giây | loại |
|---|---|---|---|
| 1 | `countdown` | 0.00–2.95 | thẻ đếm ngày (P2) |
| 2 | `datedNight` | 2.95–7.50 | 3D phòng họp (P2 set, góc riêng) |
| 3 | `datedNight2` | 7.50–11.75 | 3D phòng họp (P2 set, góc riêng) |
| 4 | `signedNight` | 11.75–16.85 | bản đồ châu Âu (P2) |
| 5 | `buu` | 16.85–22.60 | bản đồ / thẻ |
| 6 | `sigBlocks` | 22.60–28.85 | ảnh lưu trữ ETH 016187 + thẻ chữ ký |
| 7 | `dmz` | 28.85–37.60 | bản đồ / thẻ |
| 8 | `page1` | 37.60–43.50 | trang tài liệu I1 |
| 9 | `civilians` | 43.50–47.05 | 3D nhìn thẳng xuống cầu + mũi tên sơ đồ |
| 10 | `icc` | 47.05–52.60 | 3D sông/cầu |
| 11 | `finalLine` | 52.60–54.80 | bản đồ / thẻ |
| 12 | `art1Page` | 54.80–59.40 | trang tài liệu I1 |
| 13 | `finalLineClose` | 59.40–68.60 | bản đồ / thẻ |
| 14 | `finalSession` | 68.60–72.60 | 3D phòng họp (P2 set, góc riêng) |
| 15 | `provisional` | 72.60–80.10 | bản đồ / thẻ |
| 16 | `july1956` | 80.10–84.95 | bản đồ / thẻ |
| 17 | `nine` | 84.95–90.05 | 3D phòng họp (P2 set, góc riêng) |
| 18 | `usCard` | 90.05–95.40 | 3D phòng họp (P2 set, góc riêng) |
| 19 | `usQuote` | 95.40–101.25 | bản đồ / thẻ |
| 20 | `sovCard` | 101.25–106.45 | bản đồ / thẻ |
| 21 | `ic50` | 106.45–111.90 | 3D phòng họp (P2 set, góc riêng) |
| 22 | `ic50Quote` | 111.90–117.25 | 3D sông/cầu |
| 23 | `dongCard` | 117.25–122.60 | bản đồ / thẻ |
| 24 | `south` | 122.60–128.35 | 3D sông/cầu |
| 25 | `dongQuote` | 128.35–133.35 | 3D phòng họp (P2 set, góc riêng) |
| 26 | `northShips` | 133.35–140.90 | bản đồ / thẻ |
| 27 | `giapCount` | 140.90–149.30 | bản đồ Sầm Sơn + thẻ số |
| 28 | `southShips` | 149.30–153.60 | bản đồ / thẻ |
| 29 | `navyCount` | 153.60–158.50 | bản đồ Sài Gòn + thẻ số |
| 30 | `algol` | 158.50–163.15 | ảnh lưu trữ |
| 31 | `clock300` | 163.15–167.85 | bản đồ / thẻ |
| 32 | `riverIn` | 167.85–175.25 | 3D sông/cầu |
| 33 | `bridgePhoto` | 175.25–178.25 | ảnh lưu trữ |
| 34 | `riverHero` | 178.25–182.00 | 3D sông/cầu |
| 35 | `threeWash` | 182.00–186.95 | 3D phòng họp (sáng) + thẻ |
| 36 | `dullesQuote` | 186.95–192.00 | 3D sông/cầu |
| 37 | `threeSaigon` | 192.00–196.95 | 3D sông/cầu + thẻ |
| 38 | `notSign` | 196.95–201.50 | 3D sông/cầu |
| 39 | `notSign2` | 201.50–206.10 | 3D sông/cầu |
| 40 | `threeHanoi` | 206.10–210.40 | bản đồ Hà Nội + thẻ |
| 41 | `dongElections` | 210.40–214.15 | 3D sông/cầu |
| 42 | `neverHeld` | 214.15–217.20 | bản đồ / thẻ |
| 43 | `allLines` | 217.20–222.80 | bản đồ / thẻ |
| 44 | `riverDusk` | 222.80–225.85 | 3D sông/cầu |
| 45 | `mfaVn` | 225.85–231.00 | 3D phòng họp (P2 set, góc riêng) |
| 46 | `france` | 231.00–235.95 | 3D phòng họp (P2 set, góc riêng) |
| 47 | `china` | 235.95–239.25 | bản đồ / thẻ |
| 48 | `saigonNever` | 239.25–241.85 | 3D phòng họp (P2 set, góc riêng) |
| 49 | `washNote` | 241.85–245.10 | bản đồ / thẻ |
| 50 | `riverOnly` | 245.10–251.03 | bản đồ / thẻ |
