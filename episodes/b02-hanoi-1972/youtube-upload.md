# b02 (Hà Nội 12/1972): bộ thông tin đăng YouTube

**Trạng thái (03/12/2026):** **chưa sẵn sàng đăng.** Phần 2 đã dựng (lời đã thu); Phần 1, 3, 4 chưa làm; chưa ghép bản cuối.
Bộ này soạn trước để khi ghép xong chỉ còn điền giờ chapter, phụ đề và ghi công ảnh tư liệu. Chưa tải gì lên YouTube.

**Tiêu đề + thumbnail khi đăng:** cặp **A**, rồi chạy A/B test 3 cặp A, B, C (mục "A/B test"; lý do chọn ở `packaging.md`).
**Thumbnail:** `remotion/out/b02-thumb-A.png`, `-B.png`, `-C.png` (Remotion `B02ThumbA/B/C`, `remotion/src/episodes/b02/Thumbnail.tsx`;
render lại: `remotion/out/thumb-render.sh`). Toàn bộ là 3D của kênh, không người thật, không ảnh tư liệu nên không cần ghi nguồn riêng.
**Video:** (chưa có) dự kiến `remotion/out/b02-final.mp4`, 18–20 phút, ghép từ 4 phần.
**Nhạc nền:** (chưa chốt) chỉ YouTube Audio Library hoặc nguồn có giấy phép ghi rõ; ghi vào `assets.csv`.
**Phụ đề:** (chưa có) dự kiến `episodes/b02-hanoi-1972/b02-hanoi-1972.en.srt` (English), xem mục "Phụ đề".
**Danh mục:** Education · **Ngôn ngữ video:** English (Vương quốc Anh, như tập 01, 02) · **Dành cho trẻ em:** Không
**Nội dung trả tiền / quảng cáo trong video:** Không

**Nội dung có sự thay đổi / tổng hợp (altered or synthetic content): đề xuất "Không"**, lý do:
- Cảnh 3D dựng bằng Remotion/three.js từ mô hình CC0/CC BY, không phải ảnh, phim AI tạo sinh; nhìn rõ là đồ họa dựng, không thể nhầm với
  phim tư liệu 1972. Mỗi cảnh có nhãn "3D reconstruction · not to scale"; người trong 3D là hình chung chung ("generic figures"),
  không mô phỏng người thật nào (phi công, trắc thủ, tổ bay). YouTube chỉ đòi khai báo khi nội dung **trông như thật** và có thể làm người
  xem tin là cảnh thật, người thật; hoạt hình, hiệu ứng, dựng lại rõ ràng là đồ họa không thuộc diện này.
- Giọng đọc ElevenLabs (giọng thư viện "Daniel Santorro", gói trả phí, có quyền thương mại) là giọng người dẫn, không giả giọng người thật
  nào và không đặt lời vào miệng nhân vật lịch sử. Câu trích của Nixon, Kissinger, Lê Đức Thọ... được đọc như trích dẫn có nguồn trên màn hình.
- Không sửa ảnh, phim tư liệu thật (chỉ lia, zoom, tô tối gradient).
- **Đổi sang "Có"** nếu bản cuối có cảnh AI tạo sinh trông như thật (CLAUDE.md: cảnh AI chỉ cho không khí) hoặc nếu chủ kênh muốn thận trọng
  (nhãn "Altered or synthetic content" chỉ hiện trong phần mô tả, không hại kiếm tiền). Khi điền trên Studio 2/12, tập 02 đã chọn "Không".

**Tag** (19 tag, 315/500 ký tự):
Linebacker II, Christmas bombing, Operation Linebacker II, B-52, Hanoi 1972, Dien Bien Phu in the air, Eleven Days of Christmas, 12 days and nights, Paris peace talks, Paris Peace Accords, Vietnam War, Vietnam history, SA-2, Kissinger, Le Duc Tho, Nixon, air war history, 3D history documentary, history documentary

**Thumbnail + tiêu đề:** chủ kênh duyệt 3 cặp A/B/C nguyên như bản nháp (3/12/2026 16:1x: "ok vậy cũng được"); C giữ "WHO BLINKED?".

## Lịch đăng (chủ kênh chốt 3/12/2026 15:53)

- **Hôm nay 3/12/2026, 20:00 (GMT+7)** = 08:00 ET, 13:00 London. Điều kiện: cả 4 phần qua kiểm tra độc lập và render `high` xong, ghép xong trước 19:00.
- **Dự phòng (chủ kênh chọn):** nếu 19:00 chưa đủ thì dời sang **20:00 ngày 4/12/2026 (GMT+7)**; không đăng bản chưa qua kiểm tra.

## Lịch đăng đề xuất trước đó (thay bằng mục trên)

- **Thứ Bảy 19/12/2026, 00:00 (GMT+7)** = 12:00 trưa thứ Sáu 18/12 giờ ET (17:00 London, 04:00 19/12 Sydney).
  Đúng **ngày 18/12 ở Mỹ, Anh: tròn 54 năm ngày bắt đầu** (đêm 18/12/1972 giờ Hà Nội), lúc người xem tìm "Christmas bombing",
  "Linebacker II". Giữ khung 00:00 GMT+7 như tập 02 (trưa ET cho khán giả Mỹ).
- Hạn chót để kịp: bản ghép cuối + duyệt cổng 3 của chủ kênh **trước 16/12** (YouTube cần thời gian xử lý HD, kiểm tra bản quyền,
  và còn khâu A/B, phụ đề).
- Không kịp thì **thứ Ba 29/12/2026, 00:00 GMT+7** (ngày kết thúc đợt ném bom; tránh tuần Giáng sinh 24–26/12 lượt xem thấp,
  và tránh đăng đúng Giáng sinh với tiêu đề có chữ "Christmas bombing").

## Còn thiếu trước khi đăng (checklist)
1. [ ] **Bản ghép cuối** 4 phần (`b02-final.mp4`), qua `pacing_check.py` (≥ 85% / phút đầu ≥ 90%), `flash_check.py` (cảnh nổ), soát bảng R1–R18,
   checker nội bộ trước khi gửi chủ kênh (R14); chủ kênh duyệt cổng 3.
2. [ ] **Kiểm chứng xong mọi câu** của Phần 1, 3, 4 (fact-checker, balance-reviewer); không còn `[CHƯA KIỂM CHỨNG]` trong bản thu.
3. [ ] **Chapter:** điền giờ thật sau khi ghép (mục "Mô tả"), chạy skill `yt-chapters` để soát quy tắc YouTube (0:00 đầu tiên, ≥ 3 mục, mỗi mục ≥ 10 s).
4. [ ] **Phụ đề .en.srt** (mục "Phụ đề"), mở thử bằng trình xem để soát giờ.
5. [x] **Ghi công (3/12/2026):** khối CREDITS đã viết lại từ `assets.csv` và code của cả 4 phần; danh sách đầy đủ ở `credits-full.md`.
   Còn lại: bổ sung vào `assets.csv` các dòng còn thiếu (xem mục "Việc còn lại" trong `credits-full.md`). Giữ dòng Poly by Google: `banana.glb` nằm trong code trận địa SA-2, ruộng, mục tiêu dùng chung của các phần.
6. [ ] **Chủ kênh xem lại 3 thumbnail** (và quyết C: "WHO BLINKED?" hay "NIGHT ONE"); thay nền bằng cảnh của phần mới nếu đẹp hơn.
7. [ ] **Bình luận:** chủ đề nhạy cảm (ném bom, số tổn thất hai bên lệch nhau, Khâm Thiên, Bạch Mai, VNCH). Kiểm duyệt bình luận "Nghiêm ngặt"
   (đã bật từ tập 01); thêm từ khóa chặn cho tập này (vd. từ miệt thị hai phía, "baby killer", "fake numbers", tên lóng chửi người Việt/Mỹ);
   ngày đầu xem bình luận chờ duyệt vài lần. Không trả lời tranh cãi "ai thắng"; nếu cần, ghim một bình luận nói kênh trình bày cả hai cách đếm, có nguồn.
8. [ ] **Lưu bằng chứng:** bản xuất cuối, `script*.md`, `sources*.md`, `assets.csv`, file giọng đọc từng phần.
9. [ ] Xác minh một lần trên Studio (để dùng A/B test và để link trong mô tả bấm được), nếu kênh chưa làm.

## A/B test (YouTube Studio → "Test & compare" / "Thử nghiệm và so sánh")

Thử **3 cặp tiêu đề + thumbnail** (tối đa của YouTube là 3). Mỗi thumbnail viết cho tiêu đề của nó, không lặp chữ (đã soát bằng
`.claude/skills/yt-package/title.py` và `tools/title_patterns.py`):

| | Tiêu đề | Thumbnail | Chữ thumbnail (đỏ) | Điểm cặp |
|---|---|---|---|---|
| **A** (mặc định) | Vietnam 1972: What Did the Christmas Bombing Change? | remotion/out/b02-thumb-A.png | PEACE AT HAND**?** + B-52 cắt ngang trăng | 100 |
| **B** | Vietnam 1972: The Eleven Days Hanoi Calls Twelve | remotion/out/b02-thumb-B.png | TWO COUNTS + SA-2 rời bệ | 98 |
| **C** | Vietnam 1972: B-52s Over Hanoi, a Deadlock in Paris | remotion/out/b02-thumb-C.png | WHO BLINKED**?** + B-52 / SA-2 hai nửa | 98 |

Cách làm (thao tác tay trên Studio; giao diện có thể đổi, làm theo chữ trên màn hình):
1. Đăng hoặc lên lịch với cặp **A** (tiêu đề A, thumbnail A).
2. Studio → video → **Test & compare** → chọn thử **tiêu đề và thumbnail** (cặp). Nhập cặp B và C.
   Nếu Studio chỉ cho thử thumbnail: thử 3 thumbnail A, B, C với tiêu đề A (cả ba thumbnail vẫn hợp với tiêu đề A).
3. Không sửa video, mô tả trong lúc đang thử.
4. Để YouTube chạy tới khi tự báo kết quả (vài ngày tới khoảng 2 tuần). YouTube chọn theo **thời gian xem**, không phải CTR.
   "Không khác biệt rõ" thì giữ A.
5. Ghi kết quả vào mục "Kết quả A/B" dưới đây và vào `docs/packaging-review-*.md` để dùng cho tập sau
   (so với tập 02: thumbnail không mặt người, chỉ có 3D, có kéo được người xem không).

**Lưu ý nội dung:** cả 3 cặp đều đúng với video, không nói ai thắng, không đưa số tổn thất hay thương vong.

### Kết quả A/B
(chưa chạy)

## Phụ đề (.en.srt)
- Nguồn chữ: lời đọc đã duyệt và đã thu của từng phần (`remotion/src/episodes/b02/part<N>/script.ts`), giữ tên có dấu (Nghiêm Đình Tích, Tam Đảo),
  bỏ phần ghi cách đọc trong ngoặc. Giờ: từ timestamp từng ký tự của ElevenLabs (`voice.ts` mỗi phần) cộng điểm bắt đầu của phần trong bản ghép.
- `tools/subtitles.py` hiện đọc timeline của `tools/narration.py` (tập dạng ảnh); với tập 3D cần thêm bước chuyển `script.ts` + `voice.ts`
  của 4 phần thành timeline cùng định dạng, rồi chạy `python3 tools/subtitles.py b02-hanoi-1972 <timeline>.json` (ghi luôn `chapters.txt`).
- Phụ đề trên màn hình đã có (loa phát thanh, dòng "our translation") giữ trong hình; file SRT chỉ là lời đọc.
- Tối đa 2 dòng x 42 ký tự mỗi cue (như tập 01, 02).

## Mô tả video (bản nháp; 2 dòng đầu là đoạn hiện trên kết quả tìm kiếm và trước "...more")

```
In December 1972 the Paris peace talks broke down, and the United States sent B-52s against Hanoi and Haiphong: Operation Linebacker II to Washington, "Dien Bien Phu in the air" to Hanoi, the Christmas bombing to much of the world's press. The U.S. counts eleven days; Vietnam counts twelve days and nights.
On 8 January 1973 both sides were back at the table. What had the bombing changed? This documentary follows the raids and the negotiations side by side, from American and Vietnamese records, with 3D reconstructions of the air war.

CHAPTERS
0:00 The negotiating table
6:00 Night one: 18 December
12:03 The same flight path
18:33 Back to the table

MAIN SOURCES
• Foreign Relations of the United States 1969–1976, vol. IX: Vietnam, October 1972–January 1973 (U.S. Department of State): history.state.gov
• James R. McCarthy and George B. Allison, "Linebacker II: A View from the Rock" (U.S. Air Force, 1979)
• Nhân Dân, "Hà Nội – Điện Biên Phủ trên không: 12 ngày đêm oanh liệt" (2022), from the records of Vietnam's Air Defence–Air Force Command; veterans' accounts in the Vietnamese press (our translation)
Full source list for every line of narration: available on request.

Both sides' figures are given with their source; where the U.S. and Vietnamese records differ, both are shown and the difference is not resolved. Quotes are shown with their source. Translations from Vietnamese are our own unless noted.

ABOUT THE 3D SCENES
The 3D scenes are reconstructions, not archive footage: figures are generic and represent no real person; routes are approximate and scale is compressed where marked "not to scale".

CREDITS
• Photo: Gif-sur-Yvette, southwest of Paris, photographed 2005 ("Gif-sur-yvette-place-eglise"): Thierry, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/), via https://commons.wikimedia.org/wiki/File:Gif-sur-yvette-place-eglise.jpg
• 3D model "Banana" by Poly by Google, CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), via https://poly.pizza/m/d0WJSiuOz6o
• Map data © OpenStreetMap contributors, available under the Open Database License (ODbL): https://www.openstreetmap.org/copyright
• Terrain and relief maps produced using Copernicus WorldDEM-30 and WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

Archive photos from U.S. government sources (White House, NARA, U.S. Air Force, U.S. Navy, U.S. Army) are in the public domain and are captioned on screen; Natural Earth map data and CC0 3D models, textures and lighting (Quaternius, Poly Haven) are not listed individually. Sound effects are our own. A full image list is kept for every video.

The Weaker Hand: how small nations negotiate with superpowers, and sometimes win.
```

Ghi chú mô tả:
- Câu "The U.S. counts eleven days" [U11, Rock "Eleven Days"] và "twelve days and nights" [V23]; "8 January 1973" họp lại [U12]; Haiphong trong
  mục tiêu [Rock; V2/NDMS]. Không có số tổn thất, thương vong nào trong mô tả.
- Theo quy tắc 1/12/2026: mục nguồn chỉ 2–3 nguồn chính (một của Mỹ chính quyền, một của Không quân Mỹ, một của phía Việt Nam).
  Danh sách đầy đủ nằm ở `sources-us.md`, `sources-vn.md`, `sources-gaps.md`, `sources-routes.md`. Nếu chủ kênh muốn bỏ dòng "available on request" thì bỏ.
- `tools/credits.py` chưa chạy được cho tập này: công cụ đọc lệnh `shot(...)` trong `scenes.tsx` của tập dạng ảnh; tập 3D chưa có danh sách ảnh tư liệu.
  Khi Phần 1, 3, 4 có ảnh tư liệu, cần một danh sách cảnh tương đương (hoặc ghi tay từ `assets.csv`).
- Nếu Phần 1, 4 có nguồn sơ cấp riêng của VNCH, CPCMLT (outline mục 1, 10), cân nhắc thay nguồn thứ 3 bằng nguồn VNCH
  để mô tả thể hiện nhiều phía hơn; tối đa vẫn 3 dòng.
- Độ dài khối (3/12/2026, sau khi viết khối CREDITS): 2.898 ký tự / 5.000. Không có ký tự < > (YouTube không nhận).

## Đã lên lịch (3/12/2026, 18:2x)
- **https://youtu.be/Hh1IkVNBaI4** · kênh The Weaker Hand · công khai lúc **20:00 ngày 3/12/2026 (GMT+7)**. Tệp `remotion/out/b02-final.mp4` (25:17, ghép 4 phần high; Phần 1 01c917c, Phần 2 bd3dc34/c434357, Phần 3 027c7e6, Phần 4 aa70eb9).
- Đã điền: tiêu đề A, thumbnail A, mô tả (chapter 0:00/6:00/12:03/18:33), 19 tag, không dành cho trẻ em, "Sử dụng AI: Không", Giáo dục, Tiếng Anh (Vương quốc Anh).
- **Chưa làm:** A/B test (B, C) trong Studio; phụ đề .en.srt (tạm dùng phụ đề tự động); kiểm duyệt bình luận (Nghiêm ngặt từ tập 01).
- 3/12 ~18:40: chủ kênh đã gửi xác minh; Studio báo "Đang xem xét video xác minh", thường mất 24 giờ. **A/B test (thumbnail B, C) bật sau khi xác minh được duyệt** (Chi tiết video → Hình thu nhỏ → ⋮ → Thử nghiệm A/B; tệp remotion/out/b02-thumb-B.png, -C.png).
