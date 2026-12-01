# Danh sách cảnh — Tập 02: The Only Woman at the Table

- Lập ngày 01/12/2026 theo **bản 2.1** của `script.md` (đã qua fact-checker và balance-reviewer, **đã thu giọng**).
- **Thời điểm lấy từ bản thu thật**: `assets/audio/02-nguyen-thi-binh/manifest.json` (117 đoạn). Cột "Thời điểm" = cộng dồn `duration`
  của các đoạn trước, **chưa tính** khoảng nghỉ của thẻ tựa, thẻ chương, thẻ SIDE COUNT. Cột "Đoạn" = số `n` trong manifest.
  Với đoạn có nhiều cảnh, thời điểm các cảnh sau là ước lượng theo vị trí chữ trong câu (≈); khi dựng, đặt mốc bằng `at("từ")` của `Spoken`.
- Tổng lời đọc: **1.121,9 giây ≈ 18:42**.
- Khoảng nghỉ đề xuất (không lời, nhạc lên): thẻ tựa +4s; 7 thẻ chương (Part 1–6, Ending) +3s mỗi thẻ; 5 thẻ SIDE COUNT +8s mỗi thẻ;
  thẻ riêng câu Tảng sau SIDE COUNT cuối +3s; thẻ kết sơn mài +5s. Cộng ≈ 73s → **video ≈ 19:55**.
- **Chapter YouTube** (đã cộng khoảng nghỉ đề xuất, chỉnh lại sau khi dựng): 0:00 Cold open · 0:41 The granddaughter ·
  3:10 The shape of the table (Jan 1969) · 6:28 A new name (June 1969) · 8:05 Seven points (July 1971) ·
  13:03 Two signature pages (Jan 1973) · 15:37 The answers that came later · 19:16 How many sides.
  Bốn thời điểm của câu hỏi "How many sides?" (bàn họp, tên mới, 7 điểm, trang ký) là bốn chapter giữa; mỗi chapter khép bằng thẻ SIDE COUNT.
- Nhịp hình: không cảnh nào đứng quá ~10 giây; 60 giây đầu đổi hình khoảng 3–5 giây một lần (cảnh 1–17, kể cả thẻ tựa và thẻ chương, nằm trong khoảng 65 giây đầu của video).
- Cách dựng theo CLAUDE.md (chốt 30/11/2026): mọi cảnh tràn màn hình (`PhotoSequence` + `TextOverlay`), chữ chỉ cho tên người lần đầu
  (kèm cách đọc), ngày tháng, con số, câu trích. Chú thích ảnh **chỉ** khi năm/nơi chụp khác điều đang kể, khi là tài liệu gốc làm bằng chứng,
  hoặc để xác định ai là ai; ảnh lặp lại chỉ chú thích lần đầu. Các credit còn lại vào mô tả video qua `tools/credits.py`.
- **Mỗi khung một điểm đỏ** (cột "Mô tả" ghi "Đỏ: …" hoặc "không đỏ"). Thẻ SIDE COUNT **không có đỏ**. Tên có dấu viết bằng Playfair/Inter,
  không bao giờ bằng Special Elite.
- Loại hình: `archive` (ảnh tư liệu thật) · `document` (bản scan/ảnh chụp trang tài liệu thật, hoặc văn bản thật **gõ lại** có ghi nguồn) ·
  `map` (bản đồ phòng tác chiến B) · `timeline` · `text` (thẻ chữ, câu trích báo, thẻ chương, sơ đồ) · `character` · `ai`.
  Tập này **không có** `character` và **không có** `ai`. **Không có tài liệu dựng lại**: mọi trang hồ sơ trên màn hình là trang thật
  (ảnh chụp FRUS, trang ký Hiệp định) hoặc văn bản thật gõ lại có nhãn "Retyped from …".
- Mã tư liệu khớp cột `file` trong `assets.csv`: `a..` đã có nguồn và giấy phép rõ; `t..` câu chữ gõ lại từ nguồn có bản quyền
  (chỉ trích ngắn, không chụp trang); `x..` ảnh/tài liệu có bản quyền, **không dùng**; `o..` giấy phép chưa rõ, **không dùng** cho tới khi rõ.
- **Sửa 01/12/2026: chủ kênh quyết định không mua ảnh nào.** Mọi cảnh chỉ dùng mã `a..`, `t..`, bản đồ, sơ đồ. Không còn cảnh nào phụ thuộc
  mã `x..` hay `o..`. Hai tư liệu có thể xin phép miễn phí (x01 ảnh Jakarta 1965 bộ Hollander, Bảo tàng Phụ nữ VN; x13 bản scan Bulletin GRP
  của CVCE) chỉ ghi trong cột "Ghi chú"; cảnh tương ứng (36, 72, 150) đã có phương án dùng được ngay.
  **Cập nhật 01/12/2026:** chủ kênh không xin phép nguồn nào ("tôi sẽ ko xin phép gì"): x01, x13 không dùng; giữ phương án thay thế.
- Người thật: chỉ ảnh tư liệu thật. Không ảnh/video AI. Không cắt cận một khuôn mặt trong ảnh nhóm khi nguồn không nói ai ngồi đâu (a01, a18).
- Bạo lực: không có hình thương vong ở bất kỳ cảnh nào; 30 giây đầu chỉ có ảnh lễ ký, trang chữ ký và chữ.
- Bản đồ (a27): `WarRoomMap` hiện **chưa có đường bờ biển** (nhãn "schematic"). Các cảnh 113 (Việt Nam / Đông Dương) và 26 (vĩ tuyến 17)
  cần dữ liệu Natural Earth; nếu chưa có thì làm sơ đồ khối, ghi nhãn "schematic".

| # | Đoạn | Thời điểm | Lời đọc (tóm tắt) | Loại hình | Mô tả hình | Component Remotion | Tư liệu | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 0:00.0 | "On 27 January 1973, in Paris…" | archive | Ảnh lễ ký ở khách sạn Majestic (Knudsen), đẩy máy chậm từ toàn cảnh. Máy chữ: "PARIS · 27 JANUARY 1973". Không đỏ | PhotoSequence, TextOverlay (kicker) | a01 | Không chú thích ảnh (khớp lời đọc) |
| 2 | 1 | ≈0:03.8 | "…four foreign ministers signed…" | archive | Ngoại trưởng Rogers ký, cận tay và bút. Không đỏ | PhotoSequence | a03 | |
| 3 | 1 | ≈0:07.5 | "…the Agreement on Ending the War and Restoring Peace in Vietnam." | archive | Rogers xem trang chữ ký. Không in tên hiệp định (lời đọc đã nói). Không đỏ | PhotoSequence | a02 | |
| 4 | 2 | 0:11.4 | "One of them was a woman." | document | Cận chữ ký "Nguyen Thi Binh" trên trang ký VNDCCH–CPCMLT, viền tối dần. Đỏ: gạch mảnh dưới chữ ký | ScanHighlight (mới) | a04 (a06) | |
| 5 | 3 | 0:13.6 | "Two of the governments signing that day did not recognise hers." | document | Trang ký Rogers – Trần Văn Lắm; hai chữ ký sáng lên lần lượt. Không đỏ | ScanHighlight | a05 | |
| 6 | 4 | 0:17.6 | "And hers was demanding that one of them be replaced." | document | Một dòng gõ lại từ đề nghị 7 điểm: "cease backing the bellicose group headed by Nguyen Van Thieu"; nhãn "PRG proposal · 1 July 1971 · trans. Robert K. Brigham and Lê Phương Anh". Tô vàng, không đỏ | DocumentExcerpt | t05 | Nhãn năm 1971 bắt buộc (khác thời điểm cảnh). Lời CPCMLT, không tô đỏ để khỏi thành nhấn mạnh của kênh |
| 7 | 5 | 0:21.7 | "Her name was Nguyễn Thị Bình, 'Nwen Tee Bing'." | archive | Ảnh bà Bình 1971, cắt khung lấy bà (không cắt mặt Ceaușescu vào). Tên "Nguyễn Thị Bình" (Playfair) + "say 'Nwen Tee Bing'" (Inter). Chú thích "Bucharest, 1971 · The National Museum of Romanian History". Không đỏ | PhotoSequence, TextOverlay | a08 | Chú thích bắt buộc (nơi chụp khác; giấy phép yêu cầu ghi chủ sở hữu) |
| 8 | 5 | ≈0:24.6 | "To the Western press, she was Madame Bình." | document | FRUS 1969–76 tập XLII, List of Persons: tô "often referred to as Madame Binh". Đỏ: cụm này | ScanHighlight | a34 | |
| 9 | 6 | 0:27.3 | "For four years in Paris, she had sat at the table." | archive | Tòa nhà Majestic cũ, đại lộ Kléber, lia chậm. Kicker "AVENUE KLÉBER, PARIS". Chú thích "photographed 2014 · PPR 19, CC BY-SA 4.0". Không đỏ | PhotoSequence, TextOverlay | a19 | Ảnh 2014: chú thích năm chụp |
| 10 | 6 | ≈0:31.5 | "The question was never only what she said. It was who she was speaking for." | document | Hai trang ký đặt cạnh nhau, cùng cỡ, không tô (mô-típ mở và kết của tập). Không đỏ | ScanHighlight (side-by-side) | a04, a05 | |
| 11 | — | 0:36.9 (+4s) | (không lời) | text | Thẻ tựa sơn mài đen viền vàng: "THE ONLY WOMAN AT THE TABLE" | ChapterCard | — | Nhạc lên |
| 12 | — | 0:36.9 (+3s) | (không lời) | text | Thẻ chương "I · The Granddaughter" / "1927 – 1965" | ChapterCard | — | |
| 13 | 7 | 0:36.9 | "She was born in 1927, in Sa Đéc, 'Sa Dek', in the Mekong Delta…" | map | Bản đồ B miền Nam, chấm "Sa Đéc" (Inter) + "say 'Sa Dek'", máy chữ "1927". Đỏ: chấm Sa Đéc | WarRoomMap (thêm PLACES.sadec) | a27 | |
| 14 | 7 | ≈0:41.6 | "…in the south of what was then French Indochina." | map | Thu khung ra cả Đông Dương, nhãn "FRENCH INDOCHINA". Không đỏ | WarRoomMap | a27 | |
| 15 | 8 | 0:46.3 | "Her birth name was Châu Sa… she went by Yến Sa." | map | Bản đồ Đông Dương mờ dần; hai tên hiện lần lượt ở góc: "Châu Sa · say 'Chow Sa'" rồi "Yến Sa · say 'Yen Sa'" (Playfair + Inter). Không đỏ | WarRoomMap, TextOverlay | a27 | |
| 16 | 9 | 0:53.1 | "…a senior colleague suggested a new name: Bình." | document | FRUS XLII List of Persons, phóng vào dòng tên "Nguyen Thi Binh"; chữ "Bình" (Playfair) hiện lớn cạnh dòng. Không đỏ | ScanHighlight, TextOverlay | a34 | |
| 17 | 9 | ≈0:58.0 | "'Bình is peace,' she wrote. It would also be easy to say abroad." | text | "BÌNH LÀ HÒA BÌNH" (Playfair), nhãn "our translation: Bình is peace", nguồn "Nguyễn Thị Bình, memoir (2012), quoted in Sài Gòn Giải Phóng, 27 Jan 2023". Đỏ: "HÒA BÌNH" | TextOverlay | t01 | Script: chép lại câu từ sách trước khi dựng |
| 18 | 10 | 1:06.0 | "Her mother's father was Phan Châu Trinh, 'Fan Chow Chin'." | archive | Ảnh đám tang 1926 (a10), khung rộng; tên "Phan Châu Trinh" + "say 'Fan Chow Chin'", nhãn nhỏ "her grandfather". Không đỏ | PhotoSequence, TextOverlay | a10 | Chân dung o01 không dùng (giấy phép chưa rõ) |
| 19 | 10 | ≈1:12.0 | "…best-known campaigners against French rule… died the year before she was born." | archive | Đám tang Phan Châu Trinh, Sài Gòn, 4/4/1926, khung cận khác; keyword "1926". Chú thích "His funeral, Saigon, April 1926 · photo: Khánh Ký". Đỏ: không | PhotoSequence, TextOverlay (keyword) | a10 | Ảnh đám đông, không có hình thi thể |
| 20 | 11 | 1:17.5 | "Her father was a civil servant… Phnom Penh, in Cambodia." | map | Cung Sa Đéc → Phnom Penh, ghim "PHNOM PENH · CAMBODIA". Đỏ: Phnom Penh | WarRoomMap (thêm PLACES.phnompenh) | a27 | |
| 21 | 11 | ≈1:23.5 | "…a French school, the Lycée Sisowath." | archive | Trường Lycée Sisowath, lia chậm. Chú thích "Lycée Sisowath, Phnom Penh · photographed 2026 · Paul2520, CC BY 4.0". Không đỏ | PhotoSequence | a11 | Ảnh 2026: chú thích bắt buộc |
| 22 | 12 | 1:29.6 | "In 1948… she joined the Communist Party." | map | Bản đồ Đông Dương (khung của cảnh 14), keyword "1948". Không đỏ | WarRoomMap, TextOverlay (keyword) | a27 | |
| 23 | 13 | 1:35.8 | "In 1951, she was arrested by the French in Saigon." | map | Cung Phnom Penh → Sài Gòn, máy chữ "1951 · SAIGON". Đỏ: Sài Gòn | WarRoomMap | a27 | |
| 24 | 14 | 1:41.2 | "…held in Saigon jails, including Chí Hòa, 'Chee Hwa', prison." | map | Phóng vào Sài Gòn, ghim "Chí Hòa" (Inter) + "say 'Chee Hwa'"; nhãn nhỏ "according to later accounts". Đỏ: ghim Chí Hòa | WarRoomMap (thêm PLACES.chihoa) | a27 | Không có ảnh nhà tù tự do |
| 25 | 15 | 1:47.2 | "Published accounts disagree on when she was released: in 1953, or in 1954." | timeline | Trục 1951–1955; hai dấu "1953?" và "1954?" cùng cỡ, cùng màu xanh xám. Không đỏ | Timeline | — | Không nghiêng về năm nào |
| 26 | 16 | 1:54.2 | "After the Geneva agreements of 1954… went north, to Hanoi… women's union." | map | Bản đồ B Việt Nam, vạch vĩ tuyến 17 đứt nét, máy chữ "GENEVA · 1954", cung Sài Gòn → Hà Nội. Đỏ: chấm Hà Nội | WarRoomMap | a27 | Cần bờ biển Natural Earth để vạch vĩ tuyến có nghĩa |
| 27 | 17 | 2:03.3 | "In 2025, she told an interviewer…" | map | Hai ghim Hà Nội và Sài Gòn mờ, đường đứt nét giữa hai miền. Không đỏ | WarRoomMap | a27 | |
| 28 | 17 | ≈2:07.5 | "'My husband and I spent nine years apart – he was in the North, I was in the South.'" | text | Thẻ trích trên nền bản đồ mờ; nguồn "VietNamNet, 26 May 2025, English edition". Đỏ: "nine years apart" | TextOverlay (lines, source) | t02 | Đời tư người còn sống: không thêm hình gia đình |
| 29 | 18 | 2:13.9 | "In December 1960, a new movement… the National Liberation Front." | map | Bản đồ B miền Nam; keyword "DECEMBER 1960", tên "National Liberation Front". Không đỏ | WarRoomMap, TextOverlay | a27 | |
| 30 | 18 | ≈2:20.5 | "…South Vietnam's president, Ngô Đình Diệm, 'No Ding Zee-em'." | archive | Ông Diệm ở sân bay Washington, 8/5/1957 (bản cắt NARA). Tên "Ngô Đình Diệm" + "say 'No Ding Zee-em'". Chú thích "Washington, May 1957 · U.S. Air Force photo, NARA". Không đỏ | PhotoSequence, TextOverlay | a26 | Ảnh 1957: chú thích năm |
| 31 | 18 | ≈2:28.0 | "Its programme called for… peace and neutrality… peaceful reunification." | document | Gõ lại 2 dòng: "VIII. Promote a foreign policy of peace and neutrality" / "IX. … prepare for the peaceful reunification of the country"; nhãn "NLF programme, December 1960 · English text: Vassar College, translator not stated". Không đỏ | DocumentExcerpt | t15 | Bản dịch không ghi người dịch: ghi rõ trên màn hình |
| 32 | 19 | 2:38.0 | "Saigon and Washington called it the Viet Cong." | map | Bản đồ miền Nam (khung cảnh 29), ghim Sài Gòn và Washington (khung chèn nhỏ) nối về nhãn "VIET CONG". Không đỏ | WarRoomMap | a27 | |
| 33 | 20 | 2:41.5 | "Washington's view, set out in a 1965 State Department white paper…" | document | Gõ lại tựa: "Aggression from the North · U.S. Department of State · Department of State Bulletin, 22 March 1965". Không đỏ | DocumentExcerpt | a47 | Bản scan DSB chưa tìm được (o08, không dùng) |
| 34 | 20 | ≈2:45.5 | "…'the front was formed at Hanoi's order'." | document | Tô câu "The front was formed at Hanoi's order in 1960". Nhãn "U.S. government view, 1965". Đỏ: cụm trích | DocumentExcerpt | a47 | Lời của phía Mỹ, nhãn rõ |
| 35 | 21 | 2:50.6 | "In July 1965, in Jakarta, Bình led a delegation of southern Vietnamese women…" | map | Ghim "JAKARTA", máy chữ "JULY 1965". Đỏ: Jakarta | WarRoomMap (thêm PLACES.jakarta) | a27 | |
| 36 | 21 | ≈2:56.6 | "…American women from the peace movement Women Strike for Peace." | map | Cung Washington → Jakarta (đoàn Mỹ) gặp ghim Jakarta; tên tổ chức "Women Strike for Peace" (lần đầu). Không đỏ | WarRoomMap, TextOverlay | a27 | Ảnh Jakarta 1965 (x01, bộ Hollander): **xin phép miễn phí, chưa có**; nếu được thì thay cảnh này |
| 37 | — | 3:03.5 (+3s) | (không lời) | text | Thẻ chương "II · The Shape of the Table" / "PARIS · 1968 – 1969" | ChapterCard | — | Chapter YouTube |
| 38 | 22 | 3:03.5 | "At the end of October 1968, President Johnson halted the bombing…" | archive | Tổng thống Johnson đọc tít báo về việc ngừng ném bom, 1/11/1968. Không chú thích (khớp). Không đỏ | PhotoSequence | a12 | |
| 39 | 22 | ≈3:08.5 | "The talks in Paris were to be widened." | map | Bản đồ thế giới B: ghim Washington, Paris, Hà Nội, Sài Gòn. Đỏ: Paris | WarRoomMap | a27 | Bản đồ dùng lại nhiều lần trong tập (kiểu IWM) |
| 40 | 23 | 3:13.1 | "On 4 November 1968, Bình arrived in Paris for the Front." | map | Cung Hà Nội → Paris, máy chữ "4 NOVEMBER 1968". Đỏ: Paris | WarRoomMap | a27 | |
| 41 | 24 | 3:19.1 | "She was the deputy head… The head was Trần Bửu Kiếm…" | map | Phóng vào ghim Paris; thẻ tên "Trần Bửu Kiếm" + "say 'Chun Boo Kee-em'" + "head of the Front's delegation". Không đỏ | WarRoomMap, TextOverlay | a27 | Không có ảnh tự do |
| 42 | 25 | 3:25.2 | "…she told the Vietnam News Agency… she stopped in the Soviet Union…" | map | Cung đứt nét Hà Nội → Moskva → Paris, ghim "MOSCOW". Đỏ: Moskva | WarRoomMap (thêm PLACES.moscow) | a27 | Nguồn không nói chuyến năm nào: không ghi năm |
| 43 | 25 | ≈3:33.0 | "…a fur coat… very expensive. 'Finally I just bought a fur collar…'" | map | Bản đồ cảnh 42 lùi về sau, mờ; câu trích in trên bản đồ; nguồn "Nguyễn Thị Bình to the Vietnam News Agency, 2013 (English edition via VietNamNet)". Không đỏ | WarRoomMap, TextOverlay | a27, t03 | |
| 44 | 26 | 3:43.0 | "In Paris, an overseas Vietnamese girl sewed her several áo dài…" | archive | Phố Paris tháng 3/1969, tháp Eiffel phía sau (Anefo); nhãn từ "áo dài · say 'ow zai'". Chú thích "Paris, March 1969 · Eric Koch / Anefo, Nationaal Archief · CC0". Không đỏ | PhotoSequence, TextOverlay | a50 | Ảnh không khí, không có bà Bình. Không cắt cận người qua đường |
| 45 | 26 | ≈3:50.5 | "When reporters asked where she had her clothes made and her hair cut…" | archive | Đại lộ Kléber (a19, khung khác). Không đỏ | PhotoSequence | a19 | |
| 46 | 27 | 3:58.8 | "She had gone to a French school… her French was reasonable…" | archive | Lycée Sisowath (lặp, không chú thích). Không đỏ | PhotoSequence | a11 | |
| 47 | 27 | ≈4:07.0 | "'If I had been good at both French and English… I could have done better.'" | archive | Lycée Sisowath, khung cận khác; câu trích in trên ảnh, nguồn "Pháp Luật TP.HCM, 13 June 2012 · our translation". Không đỏ | PhotoSequence, TextOverlay | a11, t04 | |
| 48 | 28 | 4:16.9 | "Four delegations were coming: the United States; the Republic of Vietnam…" | map | Bản đồ thế giới B: ghim WASHINGTON rồi SAIGON hiện theo lời, mỗi ghim một nhãn cùng cỡ ("UNITED STATES", "REPUBLIC OF VIETNAM"). Không đỏ | WarRoomMap | a27 | |
| 49 | 28 | ≈4:25.0 | "…the Democratic Republic of Vietnam… Hanoi; and the Front." | map | Thêm ghim HANOI ("DEMOCRATIC REPUBLIC OF VIETNAM") và nhãn "NATIONAL LIBERATION FRONT" ở miền Nam (không ghim địa điểm); bốn cung cùng nét hội về PARIS. Không đỏ | WarRoomMap | a27 | Không dùng cờ |
| 50 | 29 | 4:33.2 | "Then came the table." | text | Máy chữ trên trang hồ sơ: "THE TABLE · NOV 1968 – JAN 1969". Không đỏ | TypewriterLine | — | Theo ON SCREEN của script |
| 51 | 30 | 4:35.2 | "The talks could not begin until the delegations agreed how to sit. It took about two months." | timeline | Thanh 11/1968 → 1/1969, nhãn "≈ 2 MONTHS". Đỏ: thanh | Timeline | — | |
| 52 | 31 | 4:42.2 | "For Washington and Saigon, there were two sides." | text | Sơ đồ bàn nhìn từ trên: bàn tròn chia hai nửa, hai cụm chỗ ngồi. Không đỏ | TableDiagram (mới, variant two-sides) | — | |
| 53 | 31 | ≈4:48.5 | "…'our side, your side'… Hanoi, and whoever Hanoi brought…" | document | FRUS 1964–68 tập VII văn kiện 241 (điện Harriman–Vance, Paris, 30/11/1968): tiêu đề rồi tô cụm "our side, your side". Tô vàng | ScanHighlight | a29 | Chụp đúng dòng có cụm; dải nguồn "U.S. government document, public domain" |
| 54 | 31 | ≈4:56.0 | "American diplomats called the formula 'purposely ambiguous'." | document | Cùng trang, tô "purposely ambiguous". Đỏ: cụm này | ScanHighlight | a29 | |
| 55 | 32 | 5:02.0 | "For Hanoi and the Front, it was a conference of four parties." | text | Sơ đồ bàn chuyển sang bốn chỗ đều nhau. Không đỏ | TableDiagram (four-parties) | — | |
| 56 | 33 | 5:06.7 | "So the furniture became a question of recognition." | text | Hai sơ đồ chồng nhau, nhấp nháy giữa "2" và "4". Không đỏ | TableDiagram (morph) | — | |
| 57 | 34 | 5:10.3 | "…Hanoi wanted an 'unmarked and continuous round table'." | document | FRUS 1964–68 tập VII văn kiện 272 (4/1/1969), tô cụm. Đỏ: cụm trích | ScanHighlight | a30 | |
| 58 | 35 | 5:16.8 | "South Vietnam's president, Nguyễn Văn Thiệu, 'Nwen Van Tyew'…" | archive | Ông Thiệu (ảnh Midway, khung rộng hai người, lia về phía ông Thiệu; ảnh chỉ có hai người nên xác định được). Tên + "say 'Nwen Van Tyew'". Chú thích "Midway Island, June 1969". Không đỏ | PhotoSequence, TextOverlay | a14 | Ảnh chụp sau thời điểm kể: chú thích |
| 59 | 35 | ≈5:24.0 | "…told the American ambassador… according to the ambassador's cable…" | document | FRUS VII văn kiện 277, tiêu đề "Saigon, January 10, 1969"; nhãn "Thiệu's words as reported by U.S. Ambassador Bunker". Không đỏ | ScanHighlight | a31 | Lời VNCH qua điện Mỹ: nhãn bắt buộc |
| 60 | 35 | ≈5:30.5 | "…'the impression that the NLF is accepted as an equal' of his government." | document | Tô câu ở đoạn 13. Đỏ: cụm trích | ScanHighlight | a31 | |
| 61 | 36 | 5:38.4 | "A Soviet diplomat suggested a round table with two small rectangular tables…" | text | Sơ đồ bàn tròn + hai bàn chữ nhật nhỏ đối diện; dòng nguồn nhỏ "FRUS 1964–68, vol. VII, doc. 280". Không đỏ | TableDiagram (soviet) | a32 (dòng nguồn) | |
| 62 | 37 | 5:45.9 | "On 16 January 1969, all four delegations finally agreed…" | document | FRUS 1964–68 tập VII, Lời nói đầu, toàn trang mờ; keyword "16 JANUARY 1969" lên trên. Không đỏ | ScanHighlight, TextOverlay (keyword) | a28 | |
| 63 | 37 | ≈5:50.5 | "…the table, the flags, the name cards, the order of speaking." | document | Cùng trang, phóng vào câu và tô "size of the table, use of flags or nameplates, and speaking order". Tô vàng, không đỏ | ScanHighlight | a28 | |
| 64 | 38 | 5:57.2 | "The Americans planned to keep saying 'your side' and 'the other side'…" | document | FRUS VII văn kiện 277, tô "'your side' or 'the other side'". Đỏ: cụm | ScanHighlight | a31 | |
| 65 | 39 | 6:05.3 | "The first full session met on 25 January 1969." | archive | Đại lộ Kléber (a19, khung thứ ba), keyword "25 JANUARY 1969". Không đỏ | PhotoSequence, TextOverlay (keyword) | a19 | Không có ảnh bàn tròn tự do |
| 66 | — | 6:10.2 (+8s) | (không lời) | text | **SIDE COUNT · JANUARY 1969**: "WASHINGTON: 2 SIDES" / "SAIGON: 2 SIDES" / "HANOI: 4 PARTIES" / "THE FRONT: 4 PARTIES". Bốn dòng cùng cỡ. Không đỏ | SideCountCard (mới) | — | Chữ đúng theo ON SCREEN của script (thẻ 1 dùng "THE FRONT", CPCMLT chưa ra đời). Nhạc lên |
| 67 | — | 6:10.2 (+3s) | (không lời) | text | Thẻ chương "III · A New Name" / "JUNE 1969" | ChapterCard | — | Chapter YouTube |
| 68 | 40 | 6:10.2 | "In June 1969, at a congress in the South, the Front and its allies created a government…" | map | Bản đồ B miền Nam, máy chữ "JUNE 1969"; không ghim địa điểm đại hội (chưa có nguồn). Không đỏ | WarRoomMap | a27 | Không có ảnh Đại hội tự do |
| 69 | 40 | ≈6:17.0 | "…the Provisional Revolutionary Government of the Republic of South Vietnam, the PRG." | map | Cùng bản đồ; tên đầy đủ (Playfair) hiện trên miền Nam rồi thu lại thành "PRG". Đỏ: "PRG" | WarRoomMap, TextOverlay | a27 | |
| 70 | 41 | 6:24.8 | "Bình became its foreign minister, and head of its delegation in Paris." | document | FRUS 1969–76 tập VI, List of Persons: tô "Nguyen Thi Binh, Head of the Provisional Revolutionary Government's Delegation…". Không đỏ | ScanHighlight | a33 | |
| 71 | 42 | 6:30.0 | "In Hanoi, the North Vietnamese government issued a formal statement hailing its creation." | map | Ghim Hà Nội, máy chữ "12 JUNE 1969"; dòng nguồn "DRV statement, 12 June 1969 (Government of Vietnam portal)". Đỏ: Hà Nội | WarRoomMap | a27, t13 | |
| 72 | 43 | 6:36.6 | "…the PRG would describe itself as 'the authentic representative'…" | text | "« le représentant authentique de la population sud vietnamienne »" (Playfair), nhãn "our translation: the authentic representative of the South Vietnamese population", nhãn năm "1973", nguồn "Bulletin d'information du GRP, no. 4–5, 27 Jan 1973". Đỏ: "représentant authentique" | TextOverlay | t06 | Gõ lại, dùng được ngay. Bản scan CVCE (x13): **xin phép miễn phí, chưa có**; nếu được thì đặt trang scan làm nền |
| 73 | 44 | 6:45.8 | "Western reporters put the question to her more bluntly." | archive | Phố Paris 3/1969 (a50), khung khác (đã chú thích ở cảnh 44). Không đỏ | PhotoSequence | a50 | |
| 74 | 44 | ≈6:53.5 | "…she belonged to 'the patriotic party'." | archive | Cùng ảnh, đẩy máy chậm; câu trích "the patriotic party" in trên ảnh, nguồn "Nguyễn Thị Bình to the Vietnam News Agency (English edition), 2013". Không đỏ | PhotoSequence, TextOverlay | a50, t03 | Không bình luận (theo script) |
| 75 | 45 | 7:01.7 | "Washington's answer came from the President. On 19 June, Richard Nixon told reporters…" | archive | Nixon họp báo ở East Room. Chú thích "Nixon's first televised press conference, 27 January 1969 · White House photo" (khác ngày). Không đỏ | PhotoSequence | a13 | |
| 76 | 45 | ≈7:07.5 | "…'simply a new name for the same activity that was there previously, the NLF'." | document | Gõ lại câu từ bản ghi họp báo; nguồn "The President's News Conference, 19 June 1969 · Public Papers of the Presidents". Đỏ: "simply a new name" | DocumentExcerpt | a45 | Không chụp giao diện trang UCSB |
| 77 | 46 | 7:16.2 | "'There is no new blood in it,' he said. 'It has no capital.'" | document | Hai câu tiếp hiện dưới, tô vàng. Không đỏ | DocumentExcerpt | a45 | |
| 78 | 47 | 7:20.9 | "Saigon did not recognise it." | map | Ghim Sài Gòn, máy chữ "DID NOT RECOGNISE". Không đỏ | WarRoomMap | a27 | |
| 79 | 48 | 7:23.1 | "Even the Front's name was a problem. When Nixon and Thiệu met on Midway Island…" | archive | Nixon và Thiệu ra tuyên bố chung, Midway 8/6/1969, toàn khung. Không chú thích (khớp). Không đỏ | PhotoSequence | a14 | |
| 80 | 48 | ≈7:30.0 | "…their joint statement twice put 'National Liberation Front' in quotation marks." | document | Gõ lại câu từ tuyên bố chung; vòng khoanh mảnh quanh **hai** dấu ngoặc kép; nguồn "Joint Statement, Midway Island, 8 June 1969 · Public Papers of the Presidents". Đỏ: vòng khoanh | DocumentExcerpt (thêm kiểu khoanh) | a46 | |
| 81 | — | 7:36.5 (+8s) | (không lời) | text | **SIDE COUNT · JUNE 1969**: "WASHINGTON: 'SIMPLY A NEW NAME'" / "SAIGON: \"NLF\" IN QUOTATION MARKS" / "HANOI: A GOVERNMENT" / "THE PRG: 'THE AUTHENTIC REPRESENTATIVE'". Không đỏ | SideCountCard | — | Dòng PRG thêm ghi chú nhỏ "PRG statement, 1973" (câu trích là năm 1973) |
| 82 | — | 7:36.5 (+3s) | (không lời) | text | Thẻ chương "IV · Seven Points" / "PARIS · 1970 – 1971" | ChapterCard | — | Chapter YouTube |
| 83 | 49 | 7:36.5 | "The public sessions went on, at the conference centre on the Avenue Kléber." | archive | Đại lộ Kléber (a19, khung rộng). Kicker "AVENUE KLÉBER". Không đỏ | PhotoSequence, TextOverlay | a19 | Lần dùng thứ 4, khung khác |
| 84 | 50 | 7:41.8 | "…she went home only once, to see her father, who was ill." | map | Bản đồ thế giới: một cung đứt nét Paris → Việt Nam (không ghim thành phố, nguồn không ghi nơi), máy chữ "ONCE". Đỏ: cung | WarRoomMap | a27 | Nguồn không ghi năm: không ghi năm |
| 85 | 50 | ≈7:50.0 | "He told her: 'My illness is just a minor thing. What you are doing over there is more important!'…" | map | Bản đồ cảnh 84 mờ; câu trích in trên bản đồ, nguồn "Nguyễn Thị Bình to the Vietnam News Agency (English edition), 2013". Không đỏ | WarRoomMap, TextOverlay | a27, t03 | |
| 86 | 51 | 7:59.9 | "In September 1970, Bình put forward eight points." | document | FRUS VII văn kiện 41, toàn trang mờ; keyword "8 POINTS", kicker "17 SEPTEMBER 1970". Không đỏ | ScanHighlight, TextOverlay (keyword) | a35 | |
| 87 | 51 | ≈8:06.0 | "If the United States promised to withdraw its forces by 30 June 1971…" | document | FRUS 1969–76 tập VII văn kiện 41 (ghi chú biên tập): tô "Eight-Point Clarification of the Ten-Point Overall Solution". Đỏ: không (để dành cảnh 89) | ScanHighlight | a35 | |
| 88 | 52 | 8:14.8 | "Privately, Kissinger told Nixon the plan was 'still not in acceptable form'." | archive | Nixon và Kissinger bên cửa sổ Phòng Bầu dục. Chú thích "February 1971 · White House photo" (khác ngày). Không đỏ | PhotoSequence | a16 | |
| 89 | 52 | ≈8:20.5 | "…a 'small sign'… 'The fact that they presented a proposal is good.'" | document | FRUS VII văn kiện 41, tô câu; dải nguồn "Kissinger–Nixon telephone conversations, 17 Sept 1970 (FRUS 1969–76, vol. VII, doc. 41)". Đỏ: "is good" | ScanHighlight | a35 | Dòng nguồn bắt buộc (ngoại lệ C) |
| 90 | 53 | 8:28.7 | "But the bargaining that would shape the agreement was happening somewhere else." | archive | Phố Darthé, Choisy-le-Roi, lia chậm, không chú thích ở nhịp này. Không đỏ | PhotoSequence | a20 | |
| 91 | 54 | 8:32.9 | "From 1970, Henry Kissinger, Nixon's National Security Adviser…" | archive | Chân dung Kissinger; tên "Henry Kissinger · National Security Adviser". Chú thích "official portrait, 1973–77". Không đỏ | PhotoSequence, TextOverlay | a15 | |
| 92 | 54 | ≈8:39.5 | "…Hanoi's senior negotiator in secret… Lê Đức Thọ, 'Lay Dook Taw'." | archive | Kissinger và Lê Đức Thọ ký tắt, 23/1/1973, giữ nguyên khung (không cắt cận một mặt). Tên "Lê Đức Thọ · say 'Lay Dook Taw'". Chú thích "Paris, 23 January 1973 · White House Photo". Không đỏ | PhotoSequence, TextOverlay | a18 | Như tập 01: nguồn không nói ai ngồi đâu |
| 93 | 54 | ≈8:45.5 | "Bình's government was not in those rooms." | archive | Phố Darthé, khung khác; chú thích "Rue Darthé, Choisy-le-Roi · photographed 2022 · Chabe01, CC BY-SA 4.0". Không đỏ | PhotoSequence | a20 | |
| 94 | 55 | 8:48.9 | "On 26 June 1971, in one of those secret meetings, Hanoi gave Kissinger a nine-point plan." | archive | Phố Darthé (a20, khung thứ ba, tối hơn); keyword "9 POINTS", kicker "26 JUNE 1971 · IN SECRET". Không đỏ | PhotoSequence, TextOverlay (keyword) | a20 | Nguồn không nói cuộc gặp 26/6 ở phố này: không chú thích địa điểm |
| 95 | 56 | 8:57.6 | "Five days later, on 1 July, at the 119th plenary session… seven points in public." | document | FRUS VII văn kiện 226, chú thích 2: tô "Madame Binh introduced the Seven Point peace proposal, July 1, at the 119th plenary session"; keyword "7 POINTS", kicker "IN PUBLIC". Đỏ: "7 POINTS" | ScanHighlight, TextOverlay (keyword) | a36 | |
| 96 | 57 | 9:07.3 | "If the United States set a date in 1971 to withdraw all its forces…" | document | Văn bản 7 điểm gõ lại: "These two operations will begin on the same date and will end on the same date"; credit "Liberation Press Agency, trans. Robert K. Brigham and Lê Phương Anh". Không đỏ | DocumentExcerpt | t05 | |
| 97 | 57 | ≈9:13.5 | "…the release of prisoners would begin and end on the same dates as the withdrawal." | timeline | Hai thanh song song "WITHDRAWAL" / "PRISONER RELEASE", cùng điểm đầu, cùng điểm cuối, năm "1971". Không đỏ | Timeline | — | |
| 98 | 58 | 9:18.9 | "Washington should stop backing… 'the bellicose group headed by Nguyen Van Thieu'." | document | Dòng 7 điểm tiếp theo, tô vàng. Không đỏ | DocumentExcerpt | t05 | Lời CPCMLT về VNCH: trình bày trung tính |
| 99 | 59 | 9:26.3 | "And Saigon should have 'a broad three-segment government of national concord'." | document | Dòng 7 điểm, dưới là ba khối bằng nhau vẽ mảnh. Không đỏ | DocumentExcerpt | t05 | |
| 100 | 60 | 9:32.4 | "Washington read it in two ways at once." | archive | Nixon và Kissinger đi dạo bãi cỏ phía nam Nhà Trắng. Chú thích "August 1971". Không đỏ | PhotoSequence | a17 | |
| 101 | 61 | 9:35.1 | "That day, Richard Smyser, a National Security Council staffer, wrote to Kissinger…" | document | FRUS VII văn kiện 226, tiêu đề "Mme. Binh's 'Seven Points'"; thẻ tên "Richard Smyser · National Security Council staff". Không đỏ | ScanHighlight, TextOverlay | a36 | Không có ảnh Smyser |
| 102 | 61 | ≈9:42.5 | "…'obviously intended largely for public impact in this country and in South Vietnam'." | document | Tô cụm. Đỏ: cụm trích | ScanHighlight | a36 | |
| 103 | 62 | 9:50.7 | "But he also wrote that it moved 'some way toward our position'… 'considered positive'." | document | Cùng trang, đỏ chuyển sang "can thus be considered positive"; cụm trước về vàng | ScanHighlight | a36 | Hai câu cân bằng (theo balance-reviewer) |
| 104 | 63 | 9:58.8 | "Nixon, Kissinger and Kissinger's deputy, Alexander Haig, agreed not to reject it in public, for now." | document | Chú thích 7 của văn kiện 226, tô "should not reject it publicly at this time"; tên "Alexander Haig" (Inter, nhỏ). Không đỏ | ScanHighlight | a36 | |
| 105 | 64 | 10:07.2 | "Three days later, in Saigon, Kissinger met Thiệu." | archive | Dinh Độc Lập cũ, máy chữ "4 JULY 1971". Chú thích "Independence Palace, Saigon (today Reunification Hall) · photographed 2013 · Diego Delso, CC BY-SA 3.0". Không đỏ | PhotoSequence, TextOverlay | a25 | |
| 106 | 64 | ≈10:13.0 | "According to the American record, Thiệu said… 'aimed at the U.S. public rather than the Vietnamese'." | document | FRUS VII văn kiện 231, tô câu; nhãn "U.S. record of the meeting". Đỏ: câu trích | ScanHighlight | a37 | |
| 107 | 65 | 10:21.1 | "Then, on 12 July, Kissinger and Thọ met in secret again." | document | FRUS XLII văn kiện 10, tiêu đề "Paris, July 12, 1971". Không đỏ | ScanHighlight | a38 | |
| 108 | 66 | 10:26.4 | "…Bình's seven points 'cover most of the substance of the nine points'…" | document | Tô cụm. Đỏ | ScanHighlight | a38 | |
| 109 | 66 | ≈10:34.5 | "…choose between 'propaganda and serious negotiations'." | document | Đỏ chuyển sang "propaganda and serious negotiations" | ScanHighlight | a38 | |
| 110 | 67 | 10:42.1 | "Thọ answered: 'Madame Binh has put forward her seven points and we fully support her.'" | document | Tô câu của Thọ; dải "U.S. transcript". Đỏ: "we fully support her" | ScanHighlight | a38 | |
| 111 | 68 | 10:48.1 | "In the same meeting, Xuân Thủy, 'Swun Twee', Hanoi's chief delegate…" | document | Trang văn kiện 10, phóng vào danh sách người dự (tên Xuan Thuy); thẻ tên "Xuân Thủy · say 'Swun Twee' · head of the DRV delegation". Không đỏ | ScanHighlight, TextOverlay | a38 | Không có ảnh tự do |
| 112 | 68 | ≈10:53.0 | "…said there was 'a great deal of difference' between the two plans…" | document | Tô "a great deal of difference". Đỏ | ScanHighlight | a38 | |
| 113 | 68 | ≈10:58.0 | "…her seven points dealt with Vietnam, Hanoi's nine with all of Indochina." | map | Khung "VIETNAM · 7 POINTS" rồi mở rộng thành "INDOCHINA · 9 POINTS" (Việt Nam, Lào, Campuchia). Không đỏ | WarRoomMap | a27 | Cần đường biên Natural Earth |
| 114 | 69 | 11:02.3 | "In his report to Nixon, Kissinger wrote… 'in effect, dismissed Mme. Binh's seven points'…" | document | FRUS VII văn kiện 233 (14/7/1971), tô cụm. Đỏ | ScanHighlight | a39 | |
| 115 | 69 | ≈11:09.0 | "…and wanted to negotiate on their own nine." | document | Lia xuống câu kế, tô vàng. Không đỏ | ScanHighlight | a39 | |
| 116 | 70 | 11:15.1 | "Two weeks later… Xuân Thủy said Kissinger had agreed to two of the seven points." | document | FRUS XLII văn kiện 11, tiêu đề "Paris, July 26, 1971"; dải "FRUS 1969–76, vol. XLII, doc. 11, 26 July 1971". Không đỏ | ScanHighlight | a40 | Dòng nguồn theo ON SCREEN |
| 117 | 70 | ≈11:22.0 | "Kissinger cut in: 'You mean you accept your own points.'" | document | Tô câu. Đỏ | ScanHighlight | a40 | |
| 118 | 70 | ≈11:27.5 | "Then: 'We said they could be considered.'" | document | Đỏ chuyển sang câu này | ScanHighlight | a40 | |
| 119 | 71 | 11:31.3 | "Vietnamese accounts, written decades later, describe how the two delegations divided the work." | map | Bản đồ thế giới: ghim Hà Nội sáng, cung mảnh tới Paris; kicker "VIETNAMESE ACCOUNTS · 2005 – 2019". Không đỏ | WarRoomMap, TextOverlay | a27 | |
| 120 | 72 | 11:37.6 | "Hà Đăng, 'Ha Dang', a Hanoi journalist who served in the Front's delegation…" | map | Cùng bản đồ, cung Hà Nội → Paris sáng lên; thẻ tên "Hà Đăng · say 'Ha Dang' · Nhân Dân journalist, Front delegation, 1968–69". Không đỏ | WarRoomMap, TextOverlay | a27, t09 | Không có ảnh tự do |
| 121 | 72 | ≈11:45.0 | "…in the public sessions most of the proposals came from the Front… with Hanoi's support." | text | Sơ đồ hai tầng: tầng trên "PUBLIC SESSIONS" (bàn 4 chỗ), mũi tên "proposals" từ chỗ "FRONT / PRG", nhãn "Hanoi: support". Không đỏ | TableDiagram (channels) | t09 | |
| 122 | 72 | ≈11:53.5 | "In the private talks with the Americans, Hanoi made the key proposals." | text | Tầng dưới "PRIVATE TALKS" (bàn 2 chỗ), mũi tên từ "HANOI". Không đỏ | TableDiagram (channels) | t09 | |
| 123 | 72 | ≈12:00.0 | "The aim, he wrote, was to raise the standing and the independence of the Front…" | text | Cả hai tầng; dòng nguồn "Hà Đăng, Nhân Dân, 26 April 2005 · our translation". Không đỏ | TableDiagram (channels) | t09 | |
| 124 | 73 | 12:06.6 | "Hà Đăng, and later Bình herself, used a phrase…" | text | "TUY HAI MÀ MỘT, TUY MỘT MÀ HAI" (Playfair, lớn). Không đỏ | TextOverlay | t09, t10 | |
| 125 | 73 | ≈12:11.0 | "'two, yet one; one, yet two'." | text | Thêm nhãn "our translation: two, yet one; one, yet two". Không đỏ | TextOverlay | t09, t10 | |
| 126 | 74 | 12:16.5 | "Bình later wrote that the seven points won strong support everywhere, including in the United States." | archive | Ảnh a08 mờ dần, dòng nguồn "Nguyễn Thị Bình, Đại Đoàn Kết, 23 August 2015". Không in lại câu. Không đỏ | PhotoSequence, TextOverlay (source) | a08, t10 | |
| 127 | — | 12:23.5 (+8s) | (không lời) | text | **SIDE COUNT · JULY 1971**: "WASHINGTON, IN PRIVATE: 'YOU ACCEPT YOUR OWN POINTS'" / "SAIGON: 'AIMED AT THE U.S. PUBLIC'" / "HANOI, IN PRIVATE: 'WE FULLY SUPPORT HER'" / "THE PRG, IN PUBLIC: ITS OWN PROPOSAL". Không đỏ | SideCountCard | — | |
| 128 | — | 12:23.5 (+3s) | (không lời) | text | Thẻ chương "V · Two Signature Pages" / "OCTOBER 1972 – JANUARY 1973" | ChapterCard | — | Chapter YouTube |
| 129 | 75 | 12:23.5 | "In October 1972, in the secret channel, Hanoi and Washington agreed on a draft." | timeline | Trục 1972, dấu "OCT 1972 · DRAFT". Không đỏ | Timeline | — | |
| 130 | 76 | 12:31.2 | "Saigon would not accept it… According to American cables, Thiệu objected…" | document | FRUS IX văn kiện 42, tiêu đề "Saigon, October 22, 1972"; nhãn "Thiệu's view, as reported by U.S. Ambassador Bunker". Không đỏ | ScanHighlight | a41 | |
| 131 | 76 | ≈12:37.0 | "…it let North Vietnamese troops stay in the South." | map | Bản đồ B miền Nam, nhãn "North Vietnamese troops remain in the South". Đỏ: nhãn này | WarRoomMap | a27 | Không vẽ vùng kiểm soát (số liệu tranh cãi) |
| 132 | 77 | 12:42.5 | "In December, the United States bombed the Hanoi and Haiphong area." | archive | B-52D chờ cất cánh ở Andersen (Guam), 15/12/1972. Không chú thích (khớp). Không đỏ | PhotoSequence | a21 | Không hình thương vong |
| 133 | 78 | 12:47.1 | "In Paris, Bình later told the Vietnam News Agency, no one… could sleep." | archive | Bảo tàng Chiến thắng B-52, Hà Nội. Chú thích "B-52 Victory Museum, Hanoi · photographed 2025 · kitmasterbloke, CC BY 2.0". Không đỏ | PhotoSequence | a22 | |
| 134 | 78 | ≈12:53.5 | "'We were extremely worried about Hanoi,' she recalled…" | text | Thẻ trích; nguồn "VNA, Feb 2013; Tuổi Trẻ, 18 Jan 2013; our translation". Không đỏ | TextOverlay | t08 | |
| 135 | 79 | 13:01.5 | "The talks resumed in January." | map | Ghim Paris, máy chữ "JANUARY 1973". Không đỏ | WarRoomMap | a27 | |
| 136 | 80 | 13:04.0 | "In an interview published in early December 1972, Bình spoke to TIME magazine." | map | Bản đồ cảnh 135 phóng vào vùng Paris; thẻ nguồn gõ lại "TIME · 4 December 1972 · 'The Talks: A Viet Cong View'". Không chụp trang. Không đỏ | WarRoomMap, TextOverlay | a27, t07 | |
| 137 | 81 | 13:10.4 | "As TIME reported her words: 'We do not want to impose a Communist regime on South Viet Nam.'" | text | Thẻ trích, dòng nguồn "as reported by TIME". Không đỏ | TextOverlay | t07 | |
| 138 | 82 | 13:16.8 | "…'there exist two administrations, two armies and other political forces.'" | text | Câu trích thứ hai hiện dưới. Đỏ: "two administrations" | TextOverlay | t07 | |
| 139 | 83 | 13:26.8 | "In Saigon, two administrations was exactly the problem." | map | Ghim Sài Gòn. Không đỏ | WarRoomMap | a27 | |
| 140 | 84 | 13:31.1 | "That same month, according to a record in American files, Thiệu told his senior officials…" | document | FRUS IX văn kiện 153, tiêu đề; nhãn "record in U.S. files". Không đỏ | ScanHighlight | a42 | FRUS không nói ai ghi biên bản (sources.md dữ kiện 122) |
| 141 | 84 | ≈13:39.5 | "'In no country in the world,' he said, 'are there two coexisting governments.'" | document | Tô câu. Đỏ | ScanHighlight | a42 | |
| 142 | 85 | 13:48.4 | "Saigon demanded that the PRG not be named in the text of the agreement." | document | FRUS IX văn kiện 131, tô "No mention of the PRG in the text of the agreement". Đỏ | ScanHighlight | a43 | |
| 143 | 86 | 13:53.2 | "The answer was paperwork." | archive | Ảnh một bản Hiệp định trưng bày ở bảo tàng, cận trang giấy. Chú thích "a copy of the agreement on display, National Air and Space Museum · photographed 2017 · Sanjay Acharya, CC BY-SA 4.0". Không đỏ | PhotoSequence | a49 | |
| 144 | 87 | 13:55.5 | "In the version signed on the morning of 27 January 1973, the articles never name the PRG." | document | FRUS IX văn kiện 340, tô "appear nowhere in the text". Đỏ | ScanHighlight | a44 | |
| 145 | 87 | ≈14:02.0 | "The United States and the Republic of Vietnam signed on one page." | document | Trang ký Rogers – Trần Văn Lắm, toàn trang. Không đỏ | ScanHighlight | a05 | |
| 146 | 87 | ≈14:08.0 | "The Democratic Republic of Vietnam and the PRG signed on another." | document | Trang Nguyễn Duy Trinh – Nguyễn Thị Bình trượt vào bên phải; hai trang cạnh nhau, cùng cỡ, không tô (theo ON SCREEN). Không đỏ | ScanHighlight (side-by-side) | a04, a05 | |
| 147 | 88 | 14:13.4 | "Bình was the only woman among the four who signed that morning." | archive | Ảnh lễ ký Knudsen, toàn khung, không cắt cận ai. Chú thích "27 January 1973, Hotel Majestic · Robert L. Knudsen, White House". Không đỏ | PhotoSequence | a01 | Không có ảnh tự do chụp bà Bình đang ký |
| 148 | 89 | 14:17.8 | "In the afternoon, Washington and Hanoi alone signed a second copy." | document | Hồ sơ điều ước NARA (bản tiếng Anh hai bên), trang đầu. Không đỏ | ScanHighlight | a07 | Chỉ dùng sau khi mở catalog xác nhận đây là bản hai bên |
| 149 | 89 | ≈14:24.0 | "Its opening named all four governments: Saigon's and Bình's only as 'concurring'. Saigon did not sign it." | document | Lời mở đầu bản hai bên gõ lại từ Department of State Bulletin, tô vàng "with the concurrence of" hai lần, cùng cường độ. Nguồn "Department of State Bulletin, 12 Feb 1973". Không đỏ | DocumentExcerpt | a48 | Không chiếu bản PDF của CVCE |
| 150 | 90 | 14:31.4 | "Two days earlier, she had said the agreement rested on an American commitment to recognise 'the reality'…" | text | Câu tiếng Pháp (Playfair), nhãn "our translation from the French", nguồn "Bulletin d'information du GRP, no. 4–5". Không đỏ | TextOverlay (quote) | t06 | Bản scan CVCE (x13): xin phép miễn phí, chưa có |
| 151 | 90 | ≈14:38.5 | "…'two administrations, two armies, two zones of control and three political forces'." | text | Bốn dòng lớn xếp chồng: "two administrations / two armies / two zones of control / three political forces". Đỏ: "two administrations" | BigFact | t06 | |
| 152 | — | 14:45.7 (+8s) | (không lời) | text | **SIDE COUNT · JANUARY 1973**: "WASHINGTON & SAIGON: ONE PAGE" / "SAIGON: 'PRG' NOWHERE IN THE ARTICLES" / "HANOI & THE PRG: ANOTHER PAGE" / "THE PRG: 'TWO ADMINISTRATIONS'". Không đỏ | SideCountCard | — | |
| 153 | — | 14:45.7 (+3s) | (không lời) | text | Thẻ chương "VI · The Answers That Came Later" / "1973 – 2019" | ChapterCard | — | Chapter YouTube |
| 154 | 91 | 14:45.7 | "The ceasefire did not hold. Each side accused the other of breaking it." | archive | Cờ bốn nước ICCS (Canada, Hungary, Indonesia, Ba Lan) ở Tân Sơn Nhất, 24/3/1973. Không chú thích. Không đỏ | PhotoSequence | a23 | Không chọn bên |
| 155 | 92 | 14:51.3 | "On 30 April 1975, North Vietnamese and southern revolutionary forces entered Saigon…" | map | Ghim Sài Gòn, máy chữ "30 APRIL 1975". Đỏ: Sài Gòn | WarRoomMap | a27 | |
| 156 | 92 | ≈14:57.0 | "…and the Republic of Vietnam surrendered." | archive | Lính thủy đánh bộ Mỹ trên tàu USS Hancock khi di tản, 29/4/1975. Chú thích "29 April 1975 · U.S. Marine Corps". Không đỏ | PhotoSequence | a24 | |
| 157 | 93 | 15:02.5 | "In 1976, North and South were formally joined as one state…" | timeline | Thanh "PRG · 1969 – 1976" chạy tới 1976 rồi dừng. Không đỏ | Timeline | — | |
| 158 | 93 | ≈15:08.5 | "…the Socialist Republic of Vietnam. The PRG came to an end." | map | Bản đồ B Việt Nam, vạch vĩ tuyến 17 mờ đi; keyword "1976" + dòng "Socialist Republic of Vietnam". Không đỏ | WarRoomMap, TextOverlay (keyword) | a27 | |
| 159 | 94 | 15:13.3 | "The Front was merged into the Vietnam Fatherland Front in early 1977." | timeline | Thêm dấu "1977 · Vietnam Fatherland Front". Không đỏ | Timeline | — | |
| 160 | 95 | 15:19.2 | "Bình became Minister of Education, from 1976 to 1987." | archive | Bà Bình với Tổng thống Ấn Độ và Hội LHPN Việt Nam, Hà Nội, 26/11/2008, cắt khung lấy nhóm; dòng "MINISTER OF EDUCATION · 1976 – 1987". Chú thích "Hanoi, November 2008 · President's Secretariat, Government of India (GODL-India)". Không đỏ | PhotoSequence, TextOverlay | a09, t13 | Chú thích bắt buộc (năm khác + giấy phép yêu cầu ghi nguồn). Xác định bà Bình đứng đâu theo mô tả Commons trước khi cắt |
| 161 | 95 | ≈15:25.0 | "From 1992 to 2002, she was Vice President of Vietnam." | archive | Cùng ảnh, lia chậm; dòng "VICE PRESIDENT · 1992 – 2002". Không đỏ | PhotoSequence, TextOverlay | a09, t13 | |
| 162 | 96 | 15:30.4 | "So who had she been speaking for?" | document | Cận chữ ký của bà (lặp cảnh 4). Đỏ: gạch dưới chữ ký | ScanHighlight | a04 | |
| 163 | 97 | 15:32.9 | "The fullest answers came later, from people who had been inside." | text | Bốn nhãn nguồn mờ trên nền giấy tối: "NYRB 1982 · Nhân Dân 2005 · Đại Đoàn Kết 2015 · Lý luận chính trị 2019". Không đỏ | TextOverlay | — | |
| 164 | 98 | 15:37.5 | "In 1982, Trương Như Tảng, 'Chuong Nyoo Tang', who had been justice minister in the PRG…" | text | Thẻ tên "Trương Như Tảng · say 'Chuong Nyoo Tang' · Minister of Justice, PRG"; nguồn "The New York Review of Books, 21 October 1982". Không đỏ | TextOverlay | t12 | Không có ảnh tự do (o04 không dùng) |
| 165 | 98 | ≈15:44.5 | "By then he had left Vietnam by boat." | map | Đường đứt nét từ bờ biển miền Nam ra biển, máy chữ "1979". Không đỏ | WarRoomMap | a27 | Năm 1979 theo sources.md dữ kiện 141 |
| 166 | 99 | 15:51.0 | "He wrote: 'In June 1969, in response to a request by the Communist Party…'" | text | Thẻ trích dòng 1; nhãn "Trương Như Tảng, 1982". Đỏ: "in response to a request by the Communist Party" | TextOverlay | t12 | Script: chép lại nguyên câu từ NYRB trước khi dựng |
| 167 | 99 | ≈15:59.0 | "'…which was preparing to participate in the Paris peace conference, we formed the Provisional Revolutionary Government.'" | text | Dòng 2–3 hiện tiếp, đỏ giữ ở dòng 1 | TextOverlay | t12 | |
| 168 | 100 | 16:06.3 | "He wrote: 'Only a few of the PRG cabinet members were communists.' He named Madame Bình…" | text | Thẻ trích mới. Không đỏ | TextOverlay | t12 | |
| 169 | 101 | 16:16.0 | "He wrote that most of the Front's leaders wanted a separate course for the South…" | text | Nhãn diễn giải (không ngoặc kép) "most Front leaders wanted a separate course for the South · his account". Không đỏ | TextOverlay | t12 | |
| 170 | 101 | ≈16:22.0 | "…'the Hanoi leadership knew all this and orchestrated their position toward us accordingly.'" | text | Thẻ trích trên bản đồ B mờ (ghim Hà Nội). Không đỏ | TextOverlay, WarRoomMap | t12, a27 | Ý kiến của Tảng, không phải kết luận của kênh |
| 171 | 102 | 16:28.3 | "Of the victory parade in Saigon in May 1975, he wrote…" | archive | Hội trường Thống Nhất (lặp a25, không chú thích lại; ảnh 2013 đã chú thích ở cảnh 105). Không đỏ | PhotoSequence | a25 | |
| 172 | 102 | ≈16:33.5 | "'Victory Day celebrated no victory for the NLF, or for the South.'" | text | Thẻ trích. Không đỏ | TextOverlay | t12 | |
| 173 | 103 | 16:39.3 | "Vietnam's official historians tell the story very differently. But on one point, they say the same thing." | map | Bản đồ B Việt Nam, ghim Hà Nội; kicker "VIETNAM'S OFFICIAL HISTORIANS". Không đỏ | WarRoomMap, TextOverlay | a27 | |
| 174 | 104 | 16:47.4 | "In 2019, a historian at the Institute of Party History in Hanoi wrote…" | map | Cùng bản đồ, phóng vào Hà Nội; thẻ nguồn "Trịnh Thị Hồng Hạnh · Institute of Party History · Lý luận chính trị, no. 6/2019". Không đỏ | WarRoomMap, TextOverlay | a27, t11 | |
| 175 | 104 | ≈16:54.5 | "…in January 1969 the Politburo sent instructions to… COSVN…" | map | Cung Hà Nội → miền Nam, nhãn "JANUARY 1969 · POLITBURO → COSVN" và chú giải nhỏ "Central Office for South Vietnam". Không đỏ | WarRoomMap | a27 | |
| 176 | 104 | ≈17:03.0 | "…this office 'pushed ahead with forming' the Provisional Revolutionary Government." | text | Thẻ trích "pushed ahead with forming", nhãn "our translation". Đỏ: cụm trích | TextOverlay | t11 | |
| 177 | 105 | 17:11.6 | "Hà Đăng wrote that both delegations in Paris were led 'from one centre'…" | text | Sơ đồ: hai bàn (VNDCCH, MTDTGP/CPCMLT) nối về một điểm "ONE CENTRE · Politburo and Party Secretariat"; nguồn "Hà Đăng, Nhân Dân, 2005 · our translation". Đỏ: điểm trung tâm | TableDiagram (one-centre) | t09 | |
| 178 | 106 | 17:20.3 | "And in 2015, Bình wrote that founding the Front, and later her government…" | archive | Ảnh a08, khung cận (không chú thích lại), dòng nguồn "Nguyễn Thị Bình, Đại Đoàn Kết, 23 August 2015". Không đỏ | PhotoSequence, TextOverlay | a08, t10 | |
| 179 | 106 | ≈17:26.0 | "…had been 'a strategic initiative of the Party'." | text | Thẻ trích, nhãn "our translation". Đỏ: "a strategic initiative of the Party" | TextOverlay | t10 | |
| 180 | 107 | 17:31.1 | "Where they differ is what it meant." | text | Khung chia đôi trống, hai nhãn "TRƯƠNG NHƯ TẢNG, 1982" / "HANOI'S HISTORIANS" (Inter, có dấu). Không đỏ | TwoAccounts | — | Hai nửa cùng cỡ |
| 181 | 108 | 17:33.4 | "For Tảng, it meant southerners who were not communists… were steered from Hanoi." | text | Nửa trái sáng: "steered from Hanoi · his view"; nền ảnh a25 mờ. Không đỏ | TwoAccounts | t12, a25 | TwoAccounts cần cho nền bản đồ/giấy (xem báo cáo) |
| 182 | 109 | 17:42.3 | "For Hanoi's historians, it was a strategy… 'Two, yet one.'" | text | Nửa phải sáng: "TUY HAI MÀ MỘT · two, yet one"; nền bản đồ Hà Nội mờ. Không đỏ | TwoAccounts | t09, a27 | |
| 183 | 110 | 17:51.6 | "Washington's answer had been the same since 1965…" | document | Dòng Sách Trắng gõ lại (lặp cảnh 34), nhãn "1965". Không đỏ | DocumentExcerpt | a47 | |
| 184 | 111 | 17:59.9 | "Saigon's had been that a country cannot have two governments." | document | Dòng văn kiện 153 (lặp cảnh 141), tô vàng. Không đỏ | ScanHighlight | a42 | |
| 185 | 112 | 18:03.7 | "And at the time, the PRG's own answer was that it spoke for the people of the South." | text | Câu tiếng Pháp của cảnh 72 trở lại. Không đỏ | TextOverlay | t06 | |
| 186 | — | 18:10.8 (+8s) | (không lời) | text | **SIDE COUNT · LATER**: "WASHINGTON: 'FORMED AT HANOI'S ORDER'" / "SAIGON: 'NO COUNTRY ... TWO COEXISTING GOVERNMENTS'" / "HANOI: 'TWO, YET ONE'" / "THE PRG: 'THE AUTHENTIC REPRESENTATIVE'". Không đỏ | SideCountCard | — | |
| 187 | — | 18:10.8 (+3s) | (không lời) | text | Thẻ riêng sau SIDE COUNT, **không** phải dòng thứ năm: một câu của Tảng (đề xuất "Only a few of the PRG cabinet members were communists."), nhãn "Trương Như Tảng, former PRG justice minister, 1982" bằng Playfair/Inter. Không đỏ | SideCountCard (addendum) | t12 | Chủ kênh chọn câu |
| 188 | — | 18:10.8 (+3s) | (không lời) | text | Thẻ chương "How Many Sides" | ChapterCard | — | Chapter YouTube |
| 189 | 113 | 18:10.8 | "In August 2025, at the age of ninety-eight… a Hero of Labour…" | archive | Keyword "98" trên ảnh a09 mờ, kicker "AUGUST 2025 · HERO OF LABOUR". Không đỏ | PhotoSequence, TextOverlay (keyword) | a09, t14 | Không có ảnh tự do của lễ trao 2025 |
| 190 | 114 | 18:20.8 | "In Paris, who had the right to sit at the table, and as what, was argued over…" | text | Sơ đồ bàn chuyển qua lại giữa "2 sides" và "4 parties". Không đỏ | TableDiagram | — | |
| 191 | 115 | 18:28.7 | "Her government's answer was: the people of the South." | archive | Ảnh a08, đẩy máy rất chậm, không chữ. Không đỏ | PhotoSequence | a08 | |
| 192 | 116 | 18:33.0 | "The four signatures are still there. On two pages." | document | Hai trang ký cạnh nhau, cùng cỡ, không tô (lặp cảnh 10). Không đỏ | ScanHighlight (side-by-side) | a04, a05 | |
| 193 | 117 | 18:36.9 | "If you had been at that table in 1969, how many sides would you have counted?" | text | Bàn tròn trống nhìn từ trên, bốn ghế, không nhãn; mờ dần sang thẻ kết. Không đỏ | TableDiagram | — | Câu hẹn tập sau để trống (script) |
| 194 | — | 18:41.9 (+5s) | (không lời) | text | Thẻ kết sơn mài "THE WEAKER HAND" | ChapterCard | — | Kết ≈ 19:55 khi cộng khoảng nghỉ |

## Tỉ lệ loại hình (194 cảnh)

| Loại | Số cảnh | Tỉ lệ |
|---|---|---|
| archive | 42 | 22% |
| document | 57 (36 ảnh chụp trang FRUS / trang ký / hồ sơ NARA, 21 văn bản thật gõ lại có nguồn; 0 tài liệu dựng lại) | 29% |
| map | 40 | 21% |
| timeline | 6 | 3% |
| text (9 thẻ tựa/chương/kết, 5 thẻ SIDE COUNT + 1 thẻ Tảng, 10 sơ đồ bàn, 24 thẻ trích/thẻ tên trên nền tối) | 49 | 25% |
| character | 0 | 0% |
| ai | 0 | 0% |

Sửa 01/12/2026: 24 cảnh trước là thẻ chữ trên nền tối nay đặt chữ lên bản đồ (16), trang tài liệu thật (5) hoặc ảnh (3); tỉ lệ `text` từ 38% xuống 25%.

## Lặp ảnh (chủ kênh không mua ảnh)
- Ảnh bà Bình có giấy phép rõ vẫn chỉ có hai tấm: 1971 (a08) dùng 4 lần (7, 126, 178, 191); 2008 (a09) dùng ở 160–161 (một cú lia liền) và 189.
  Đã tìm thêm 01/12/2026 (Commons, kremlin.ru, Thư viện Clinton, cổng chính phủ nước ngoài, Bundesarchiv/DDB, Anefo): **không thấy ảnh bà nào có giấy phép mở**.
- Ảnh không khí Paris mới: phố Paris có tháp Eiffel, 3/1969 (a50, Anefo, CC0) dùng 3 lần (44, 73, 74).
- Đại lộ Kléber (a19): 4 lần (9, 45, 65, 83), mỗi lần khung khác. Phố Darthé (a20): 3 lần (90, 93, 94).
- Trang ký (a04, a05): mô-típ cố ý (mở, Part 5, kết).

## Component
- Dùng lại: `PhotoSequence`, `TextOverlay` (cả chế độ `keyword`), `ChapterCard`, `DocumentExcerpt`, `WarRoomMap`, `Timeline`, `TwoAccounts`,
  `BigFact`, `TypewriterLine`, `Spoken`.
- **Mới:**
  1. `SideCountCard` (`components/cards/`; chế độ `roster` không còn cần, cảnh 48–49 đã chuyển sang bản đồ): trang hồ sơ giải mật trên giấy kem; đầu trang máy chữ "SIDE COUNT · <DATE>" và số hồ sơ;
     **bốn dòng cùng cỡ, cùng màu mực**, thứ tự cố định WASHINGTON / SAIGON / HANOI / THE PRG (thẻ 1: THE FRONT); cột nhãn bên trái độ rộng cố định,
     câu trả lời bên phải gõ dần từng dòng (~1,2 giây/dòng); vạch kẻ mảnh; tùy chọn dòng nguồn nhỏ (Inter) dưới mỗi dòng.
     **Không có màu đỏ** (dấu đóng dùng mực/xanh xám). Toàn bộ chữ Special Elite phải là ASCII (dùng `hasNonAscii` để báo lỗi).
     Chế độ `addendum` (cảnh 187: một câu trích riêng, Playfair/Inter, tách khỏi bốn dòng).
  2. `TableDiagram` (`components/diagrams/`): sơ đồ bàn họp nhìn từ trên, nét mực trên nền tối; biến thể `two-sides`, `four-parties`,
     `soviet` (bàn tròn + hai bàn chữ nhật đối diện), `channels` (hai tầng: bàn công khai 4 chỗ / phòng kín 2 chỗ),
     `one-centre` (hai bàn nối về một điểm), `empty`; chuyển hình mượt giữa các biến thể; bảng tên cùng cỡ; tối đa một phần tử đỏ.
  3. `ScanHighlight` (`components/documents/`): ảnh chụp trang tài liệu thật để nguyên khổ (`contain`, viền tối hai bên như IWM),
     ô tô theo tọa độ chuẩn hóa hiện theo mốc lời đọc (vàng; tối đa một ô đỏ), lia/zoom chậm tới dòng đang đọc, dải nguồn
     (tập, văn kiện, trang, URL + "U.S. government document, public domain"); chế độ hai trang cạnh nhau cùng cỡ.
- **Mở rộng nhỏ:** `WarRoomMap` thêm PLACES (Sa Đéc, Phnom Penh, Chí Hòa, Jakarta, Moskva) và đường bờ biển/biên giới Natural Earth;
  `DocumentExcerpt` thêm nhiều ô tô và kiểu khoanh tròn (cảnh 80); `TwoAccounts` cho phép nền giấy/bản đồ thay vì ảnh.
