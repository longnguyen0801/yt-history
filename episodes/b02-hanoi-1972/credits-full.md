# b02 (Hà Nội 12/1972): ghi công đầy đủ (lưu để kháng nghị)

Lập 3/12/2026 từ `assets.csv` của 4 worktree (Phần 1 `b02-part1-86b07f`, Phần 2 `battle-3d-prototype-0c7913`,
Phần 3 `b02-part3-4b7a69`, Phần 4 `b02-part4-9c1b90`) **và** đối chiếu với code thật của từng phần
(`remotion/src/episodes/b02/part<N>/`, `remotion/src/components/battle3d/`): chỉ ghi tư liệu mà code của bản dựng có nạp.
Mục A là những thứ phải ghi công trong mô tả video (đã có trong khối CREDITS của `youtube-upload.md`).
Mục B là public domain / CC0 / tự làm: không ghi trong mô tả (quy tắc kênh), chỉ lưu ở đây.

## A. Bắt buộc ghi công (4 mục, đều có trong mô tả)

• Gif-sur-Yvette, southwest of Paris, photographed 2005. Thierry · Wikimedia Commons · CC BY-SA 3.0.
  Licence: https://creativecommons.org/licenses/by-sa/3.0/ Source: https://commons.wikimedia.org/wiki/File:Gif-sur-yvette-place-eglise.jpg
  (Phần 1, cảnh `photo-gif`; chú thích trên màn hình cũng ghi "Thierry, CC BY-SA 3.0". Dùng lại từ tập 01, cùng giấy phép.)
• 3D model "Banana". Poly by Google · CC BY 3.0. Licence: https://creativecommons.org/licenses/by/3.0/ Source: https://poly.pizza/m/d0WJSiuOz6o
  (`banana.glb`, nạp trong `air/sam.tsx`, `air/fields.tsx`, `air/targets.tsx` dùng chung; bằng chứng: `remotion/public/battle3d/models/LICENSE-banana.html`.)
• Map data © OpenStreetMap contributors · ODbL 1.0. https://www.openstreetmap.org/copyright
  (Đường nét sông Hồng, Hồ Tây, các hồ Hà Nội trong `air/hanoi.tsx`; các sông chính miền Bắc trong `map/warroom/vectors.json`,
  truy vấn Overpass 3/12/2026. Chân bản đồ WarRoomMap tự ghi "rivers © OpenStreetMap contributors".)
• Copernicus DEM (GLO-30 và GLO-90). Ghi chú bắt buộc (Art. 6b): "produced using Copernicus WorldDEM-30 and WorldDEM-90
  © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved."
  - GLO-90: `map/warroom/relief_hires.webp` (bản đồ phòng tác chiến, Phần 1–4). Chân bản đồ ghi "relief: Copernicus DEM".
  - GLO-30: `dem/guam_height_512.bin`, `dem/utapao_height_512.bin` (Phần 1, cảnh Andersen, U-Tapao);
    `dem/b02p4/N20E105.tif` → `desoto_hi.json`, `desoto_wide.json` (Phần 4, cảnh ban ngày vùng Miếu Môn).
    Bằng chứng: `remotion/public/battle3d/dem/LICENSE_Copernicus_DEM_GLO-30.txt` (.pdf).

## B. Public domain, CC0, tự làm (không ghi trong mô tả)

### Ảnh tư liệu (tất cả là tác phẩm chính phủ Mỹ, 17 U.S.C. §105)
Phần 1 (`remotion/public/battle3d/b02p1/photos/`):
• Kissinger and Lê Đức Thọ initial the agreement, Paris, 23 January 1973. White House Photo · public domain.
  Source: https://commons.wikimedia.org/wiki/File:Le_duc_Tho_and_Henry_Kissinger_White_House_photo.jpg (credit đối chiếu: https://history.state.gov/conferences/2010-southeast-asia/photos)
• Henry A. Kissinger, Secretary of State 1973–1977 (portrait). U.S. Department of State · public domain.
  Source: https://commons.wikimedia.org/wiki/File:Henry_A._Kissinger,_U.S._Secretary_of_State,_1973-1977.jpg
• Nguyễn Văn Thiệu and Richard Nixon, Midway Island, 8 June 1969. White House Photo Office · public domain.
  Source: https://commons.wikimedia.org/wiki/File%3APresident_Richard_Nixon_and_South_Vietnam%27s_President_Nguyen_Van_Thieu_Making_a_Joint_Statement_at_Midway_Island_-_DPLA_-_1e073ebc27fb9733d305999d7303db5a.jpg
• Nixon and Kissinger on the south lawn of the White House, 10 August 1971. Oliver F. Atkins, White House Photo Office · NARA 194731 · public domain.
  Source: https://commons.wikimedia.org/wiki/File:President_Nixon_walking_with_Kissinger_on_south_lawn_of_the_White_House_-_NARA_-_194731.tif
• Nixon at his desk, Oval Office, 23 June 1972. Oliver F. Atkins · NARA 194439 · public domain.
  Source: https://commons.wikimedia.org/wiki/File%3ACandid_photos_of_Richard_M._Nixon_at_his_desk_in_the_oval_office._The_photos_were_taken_during_the_filming_of_a_film..._-_NARA_-_194439.tif
• B-52D approaching U-Tapao, Thailand, 30 October 1972. USAF 342-AF-109171 · public domain.
  Source: https://commons.wikimedia.org/wiki/File%3AB-52D_approaching_U-Tapao_1972.jpg
• B-52Ds before takeoff, Andersen AFB, Guam, 15 December 1972. USAF · public domain.
  Source: https://commons.wikimedia.org/wiki/File%3AB-52Ds_before_takeoff_Andersen_AFB_Dec_1972.JPEG
• B-52 crews at a mission briefing, Andersen, December 1972. U.S. Air Force (afgsc.af.mil 121204-F-TK782-008) · public domain.
  Source: https://commons.wikimedia.org/wiki/File:OperationLinebacker--II.jpg
• Bombs ready for B-52 loading, Andersen, 1972. DoD / USAF · NARA 6376162 (DF-SN-84-11607) · public domain.
  Source: https://commons.wikimedia.org/wiki/File:DF-SN-84-11607.jpg (lệch ngày giữa Commons và DocsTeach: chú thích không ghi tháng)

Phần 4 (`remotion/public/battle3d/photos/b02p4/`):
• William Rogers signs the agreement, Paris, 27 January 1973. White House Photo Office · NARA 27580141 · public domain.
  Source: https://commons.wikimedia.org/wiki/File:Secretary_of_State_William_Rogers_Signing_the_Vietnam_Peace_Agreements.jpg
• Rogers reads the signature page, 27 January 1973. White House Photo Office · NARA 27580143 · public domain.
  Source: https://commons.wikimedia.org/wiki/File:Secretary_of_State_William_Rogers_Reading_the_Vietnam_Peace_Agreement_Signatures_Page_-_DPLA_-_6661443d5facf03459ddfa008d8370a0.jpg
• U.S. prisoners awaiting release, Gia Lâm airport, Hà Nội, 12 February 1973. U.S. Navy · NARA 428-N-1155656 · public domain.
  Source: https://commons.wikimedia.org/wiki/File:Lt._Cmdr._Everett_Alvarez_Jr._heads_a_line_of_POWs_awaiting_release_at_Gia_Lam_Airport.jpg
• A released prisoner and escort pass a PAVN soldier, Gia Lâm, 14 March 1973. TSgt James L. Baker · NARA 428-N-1155667 · public domain.
  Source: https://commons.wikimedia.org/wiki/File:Released_POW_and_escort_pass_a_PAVN_soldier_at_Gia_Lam_Airport.jpg
• Released prisoners board boats to cross the Thạch Hãn River, February 1973. U.S. Army · NARA 111-CCV-438-CC86513 · public domain.
  Source: https://commons.wikimedia.org/wiki/File:Released_PWs_board_boats_to_cross_the_Thach_Han_River,_17_February_1973.jpg

Phần 2, Phần 3: không có ảnh tư liệu (toàn 3D và bản đồ).

### Bản đồ
• Natural Earth (public domain): relief 1:10m GRAY_HR_SR_OB_DR (`relief_indochina.webp`), 1:50m GRAY_50M_SR_OB + ne_50m_land
  (`relief_wpacific.webp`, `coast_50m.json`, `wpacific_50m.json`), ne_10m_railroads + ne_10m_roads (`vectors.json`). https://www.naturalearthdata.com/

### Mô hình 3D, texture, ánh sáng (CC0 1.0; bằng chứng `LICENSE-*.html|txt` cạnh từng file)
• Quaternius (poly.pizza / itch.io): `tree_broadleaf_a`, `tree_broadleaf_b`, `bamboo`, `bush`, `grass_tuft`, `palm`;
  nhân vật `char_base_male` (Universal Base Characters, Standard) và `char_ual_mannequin` (Universal Animation Library).
• Poly Haven: texture `brown_mud_02` (Rob Tuytel), `bark_brown_02`, `green_metal_rust`, `hessian_230`, `leafy_grass`;
  HDRI `kloofendal_misty_morning_puresky_2k` (Phần 1, 3).

### Tự làm (không cần giấy phép)
• Hiệu ứng âm thanh: tổng hợp bằng `tools/air_sfx.py`, `tools/battle_sfx.py` (`remotion/public/battle3d/audio/`). Cả 4 phần **không có nhạc nền**.
• Hiệu ứng nổ: dựng bằng Blender, `tools/blender/explosion_vfx.py` (`remotion/public/battle3d/vfx/`).
• Thumbnail: khung hình render từ Phần 2 của kênh (`remotion/src/episodes/b02/Thumbnail.tsx`).
• Giọng đọc: ElevenLabs "Daniel Santorro", gói trả phí (quyền thương mại), file từng phần ở `remotion/public/battle3d/voice-b02p*`.

## Không giấy phép mở: KHÔNG có
Không tìm thấy tư liệu nào được code nạp mà thiếu giấy phép mở rõ ràng. Không có ảnh hãng tin, không nhạc, không cảnh AI tạo sinh.

## Việc còn lại (sổ sách, không chặn đăng)
1. `assets.csv` thiếu dòng cho tư liệu đang dùng (giấy phép rõ, có file LICENSE): `char_base_male.glb`, `char_ual_mannequin.glb`,
   texture `bark_brown_02`, `green_metal_rust`, `hessian_230`, `leafy_grass`, HDRI `kloofendal_misty_morning_puresky_2k.hdr`,
   `dem/b02p4/desoto_hi.json`, `desoto_wide.json` (cắt từ N20E105.tif), các DEM `guam/utapao_height.json` (cùng nguồn với `.bin`).
2. Phần 1 `assets.csv`: các ảnh đã dùng vẫn ghi "(ứng viên)"; `bicycle.glb` (CC BY 3.0) ghi dùng ở B02Part1 nhưng code **không nạp**
   (xe đạp trong cảnh là mô hình dựng bằng code, `kit2.tsx`), nên không ghi công. Nếu sau này nạp `bicycle.glb` thì phải thêm vào mô tả.
   Ảnh có trong `assets.csv` nhưng không dùng: `c01_rue_darthe_choisy_2022.jpg` (Chabe01, CC BY-SA 4.0), `p08_nixon_kissinger_15mar1969.jpg`,
   `p08b`, `p08c`, `p01_andersen_150_b52s_1972.jpg`. Nếu bản ghép cuối có thêm `c01`, phải thêm dòng Chabe01 vào mô tả.
3. Phần 4 `assets.csv`: `thachhan-boats.jpg` ghi "chưa dùng" nhưng `script.ts` dòng 42 có cảnh `thachHan` → sửa thành đã dùng.
   `gialam-await.jpg`, `gialam-bus.jpg` có trong csv nhưng không dùng.
4. Đường dẫn bằng chứng trong 3 dòng Phần 1 (`grass_tuft`, `tree_broadleaf_b`, `palm`) viết nhầm `battle3d/battle3d/`.
5. Mô hình CC BY 3.0 khác có trong thư mục nhưng không có trong b02: `truck`, `tent_military`, `oil_drums`, `field_gun`, `parachute`
   (xe tải ở trận địa SA-2 là mô hình dựng bằng code trong `air/sam.tsx`). Nếu bản cuối có dùng, phải thêm ghi công.
