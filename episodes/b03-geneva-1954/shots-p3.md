# b03 · Phần 3 "The line" + Ending · danh sách cảnh (shot-planner, 4/12/2026)

Lời đọc ĐÃ THU (narration-57-84, `timeline-57-84.json`, đoạn n=57..84, 0,00–250,23 s, 30 fps). Không đổi câu nào.
Giờ cắt lấy từ `char_start` của timeline; các mốc ghi "≈" là ước theo vị trí ký tự (±0,3 s), lúc dựng đặt cắt bằng `char_start` thật
của từ được nêu trong cột "Lời đọc" (từ in **đậm** = từ neo cắt).

Đã đọc trước khi lập: CLAUDE.md (Editing rules ep02, 3D battle series, bảng R1–R18, Channel safety), SKILL battle-3d (error log, Continuous
narration, Shared war-room map, Every shot has an action, Lessons from Parts 1/3/4), INBOX `rules-sync-b03.md` (mọi dòng), script/outline/sources b03.

## Tổng quan

| Chỉ số | Kế hoạch |
|---|---|
| Số cảnh | **47** (P3-01…P3-49, P3-12/13 gộp vào `ShotFinalLine` P3-11; trung bình 5,3 s; dài nhất P3-11 16,0 s = bản đồ có sẵn, máy luôn chạy; các cảnh khác ≤ 9,15 s) |
| Tỷ lệ cửa sổ 10 s có hình mới (ước trên giấy) | **≈ 91–100 %**: mọi cặp (t, t+10) rơi vào hai cảnh khác nhau; 6 khoảng có rủi ro "cùng tông" cộng lại ≈ 22 s / 240 s (liệt kê ở "Rủi ro nhịp"), nếu tất cả trượt vẫn ≈ 91 %. Đoạn 0–60 s của phần: ≈ 92–100 %. Phải đo lại trên bản render bằng `pacing-diff.py` (bài học Part 4: đo trên giấy 87 % → thật 82 %) |
| Trang tài liệu thật | **1** (P3-08, I1, 5,9 s). Phương án thay: bản đồ phụ lục UNTS (VÀNG) ở P3-12 → 2 |
| Thời lượng màn hình theo chiều di chuyển | **Ra Bắc 13,25 s** (P3-26 phần sau 136,10–140,90 + P3-27) · **Vào Nam 13,85 s** (P3-28 → P3-30). Lời đọc: 13,05 s / 13,61 s. Cả hai chiều: một cảnh bản đồ máy quay đi theo tàu + một thẻ số có gán nguồn; chiều Nam thêm 4,65 s ảnh Hải quân Mỹ (chiều Bắc **không có** ảnh giấy phép mở, xem câu hỏi 1) |
| Cảnh 3D | 5 cảnh: 2 góc mới của bàn họp Phần 2 (dùng lại bộ dựng, đêm) + 3 máy quay trên **một** cảnh sông Bến Hải mới (cảnh hạ từ bản đồ + 2 góc) |

**Tỷ lệ theo thời gian chạy (250,23 s):**

| Loại hình | Giây | % |
|---|---|---|
| `archive` ảnh nền (kể cả ảnh có thẻ chữ trên) | 56,80 | 22,7 % |
| `document` trang thật (I1) | 5,90 | 2,4 % |
| `map` bản đồ phòng tác chiến + thẻ bản đồ (map card) | 107,48 | 42,9 % |
| `ai`/3D (dựng 3D, không AI) | 21,30 | 8,5 % |
| `text` thẻ giấy/sơn mài không có ảnh nền | 58,75 | 23,5 % |

**Ảnh làm nền không đạt ≥ 90 %** (chỉ 22,7 %). Lý do: tập 3D theo dạng "đường kẻ trên bản đồ" (bản đồ là xương sống), và ảnh mở cho
Genève 20–21/7, 1955, chiều ra Bắc, ICC gần như không có (xem `assets-p3.csv`). 25 % thẻ chữ không ảnh nền là để xen tông (bài học P1/P4)
nhưng trái quy tắc "No full-screen text cards": xem câu hỏi 2.

## Bảng cảnh

Cột: id · giây (bắt đầu–kết thúc, trong phần) · đoạn n · lời đọc dưới cảnh (từ neo **đậm**) · hình (khung, chuyển động máy) · chữ trên màn hình
(nguyên văn, mã nguồn) · mã nguồn · thứ đỏ · dựng/có sẵn · cổng R + nhật ký cảnh (hình mới / góc mới của X).

| id | giây | n | Lời đọc | Hình | Chữ trên màn hình | Nguồn | Đỏ | Dựng / có sẵn | Cổng R · nhật ký |
|---|---|---|---|---|---|---|---|---|---|
| P3-01 | 0,00–2,95 | 57 | "The **deadline** was the twentieth of July." | Thẻ đếm ngày của Phần 2 chạy nốt: "19 JULY" lật sang "20 JULY · 24:00" (Special Elite), đẩy vào 4 % | `20 JULY · 24:00` | N17, N30 | không | Có sẵn: `CountdownCard` (`part3/clocks.tsx`) | R15: trạng thái mới của thẻ P2, không chạy tiếp clip cũ (bài học P1 "never continue a 2D clip") · kiểm tông thật của thẻ P2 bằng một still (bài học P4) |
| P3-02 | 2,95–7,50 | 58 | "The **agreement** on the cessation of hostilities in Vietnam is dated…" | 3D: bàn họp Phần 2, **đêm**, góc thấp ngang mặt bàn, một đèn bàn ấm, ghế trống, máy trượt ngang chậm. Không người | Nhãn "3D reconstruction · not the real room" 3–4 s đầu | N30 | không | Có sẵn bộ dựng P2, máy quay + ánh sáng mới | R15 góc + ánh sáng mới của bàn họp P2 · R3 luma đêm ~75–90 · R9 không vẽ đồng hồ (giai thoại đã bỏ) |
| P3-03 | 7,50–11,75 | 58 | "…**twenty-four hundred hours** on the twentieth of July." | 3D cận: hai tập văn bản cạnh nhau dưới đèn, một cây bút; máy hạ dần xuống mép giấy. Chữ trên giấy không đọc được (không bịa chữ) | không | N30 ("in French and in Viet-Namese, both texts being equally authentic") | không | Dựng góc mới trong bộ P2 | R18: chi tiết có nguồn = hai bản văn Pháp, Việt · R9 trang giấy trơn · tông sáng hơn P3-02 (đèn) để khác ảnh |
| P3-04 | 11,75–16,85 | 58 | "It was **actually signed** during that night, into the twenty-first." | Thẻ bản đồ kiểu Phần 2 (định vị Genève), chữ máy chữ | `GENEVA · NIGHT OF 20–21 JULY` | N30 | không | Có sẵn (map card P2), thành phố mới | Không ghi giờ ký (N30: giờ cụ thể chưa kiểm chứng) |
| P3-05 | 16,85–22,60 | 59 | "It was signed by **Ta Kwang Bew**, vice-minister of defence…" | Bản đồ Việt Nam, vùng tháng 7/1954 (đường kẻ 2, W6) mờ; chú giải góc trên trái, ô "People's Army of Vietnam" sáng lên ở 17,9 s; máy đẩy chậm vào miền Bắc | NameCard ở 17,9 s: `Tạ Quang Bửu (Ta Kwang Bew)` / `Vice-Minister of National Defence, Democratic Republic of Viet-Nam` | N29, W6 | không | WarRoomMap + SideLegend + NameCard (có sẵn) | Lần đầu xuất hiện tên → có cách đọc · không ảnh mặt (không có ảnh mở) · `airfields={false}`, ẩn "NORTH/SOUTH VIETNAM" (INBOX) |
| P3-06 | 22,60–28,85 | 59 | "…and for the **French Union forces**, by a French general." | Ảnh ETH 016187 (Genève từ trên không, 2/5/1954) đẩy chậm; thẻ kem bán trong suốt hai cột cùng cỡ = khối chữ ký của văn bản; cột phải sáng ở "French Union" (≈25,6 s) | Trái: `For the Commander-in-Chief of the People's Army of Viet-Nam` · Phải: `For the Commander-in-Chief of the French Union forces in Indo-China` · dòng nguồn `Agreement, 20 July 1954 · FRUS 1952–54, vol. XVI, doc. 1035` · chú thích ảnh `Geneva, 2 May 1954 · W. Friedli / ETH-Bibliothek, CC BY-SA 4.0` | N29 (chữ đã đối chiếu FRUS d1035 4/12) | không | TextOverlay/PhotoSequence (có sẵn) | **Không in tên tướng Pháp** · chữ là nguyên văn khối chữ ký (đã mở d1035), không bịa dòng nào (bài học P1) · hình mới |
| P3-07 | 28,85–37,60 | 60 | "It set a provisional **military demarcation line**, with a demilitarised zone of up to **five kilometres** on each side." | Bản đồ miền Trung (15,5–18,5°B), chưa vẽ đường; một sơ đồ sơn mài lớn (≥ 40 % khung) nổi ở giữa: một nét vàng mảnh vẽ ra ở "demarcation line" (≈31,2 s), hai dải mờ hai bên nở ra ở "five kilometres" (≈35,4 s) | `Provisional military demarcation line` · `≤ 5 km` · `≤ 5 km` · `Schematic · not to scale` · `Agreement, Art. 1` | N31, W13 | không | **Dựng** `DmzDiagram` (SVG nhỏ) trên WarRoomMap | Sơ đồ không định vị (đường thật vẽ ở P3-11) · R11 nhãn "not to scale" |
| P3-08 | 37,60–43,50 | 61 | "Each side's forces would move to its own zone within **three hundred days**." | **Tài liệu thật** I1: trang 1 bản gốc tiếng Pháp, cắt bỏ tấm bản đồ góc trên phải; đẩy từ Điều 1 xuống Điều 2; vệt đánh dấu chạy qua cụm chữ đúng lúc "three hundred days" (≈41,3 s) | Vệt đánh dấu trên `trois cents (300) jours` · chú thích `Original French text, French Foreign Ministry archives, La Courneuve · photo Marc Baronnet, CC BY-SA 4.0` | N32, W8, I1 | **vệt đánh dấu** | ScanHighlight (có sẵn) | **5,9 s ≤ 6 s**; 1/4 trang tài liệu của tập · ảnh màu: khử bão hòa phần đỏ khác (dấu xi, nhãn) để vệt là thứ đỏ duy nhất (R4) |
| P3-09 | 43,50–47,05 | 62 | "**Civilians** could choose to move to the other zone." | Ảnh ETH 016190 (Vườn bách thảo Genève, 2/5/1954) tối ≤ 25 % bằng gradient dưới; thẻ sơn mài 1/3 dưới | `"shall be permitted and helped to do so"` · `Agreement, Art. 14(d)` | N33 | không | TextOverlay (có sẵn) | Không đọc/in số người · câu trích ngắn 1 · hình mới |
| P3-10 | 47,05–52,75 | 63 | "An international commission of **Canada, India and Poland** would watch over it." | **Ưu tiên:** ảnh ICC của Thư viện & Lưu trữ Canada (Canadian delegation, Vietnam 1954–55) nếu bản ghi LAC ghi "Copyright: Expired". **Dự phòng:** ảnh ETH 016188 (Cornavin, 2/5/1954) với ba thẻ tên quốc gia hiện lần lượt theo lời đọc | `CANADA` · `INDIA (chair)` · `POLAND` · `Agreement, Art. 29, 34` | N34 | không | TextOverlay (có sẵn) | Ảnh LAC VÀNG (không mở được trang, 403) · nếu dự phòng: "INDIA (chair)" có nguồn N34 |
| P3-11 | 52,60–68,60 | 64 | "The line was **close to the seventeenth parallel**. But **the text itself** does not give a parallel. It **follows a river inland**, then runs **due west** from a village, **Bo Ho Soo**, to the border with **Laos**." | **Có sẵn: `ShotFinalLine`** (`part3/maps.tsx`): rộng (13°/18° vàng, 17°N mảnh) → đường đỏ hiện gần 17° (rel. 1,6–2,8 s) → máy sà vào Quảng Trị (6,2–8,4 s) → nét đỏ chạy từ cửa Tùng ngược dòng về tây (7,0–11,6) → rẽ thẳng tây từ Bồ Hồ Sư tới Lào (12,0–14,0). Thêm: `QuoteLower` 56,1–59,4 s (tuyệt đối) | `"the parallel of Bo Ho Su"` · `Agreement, Annex I(a) · FRUS 1952–54, vol. XVI, doc. 1035` (QuoteLower, xuất hiện sau khi máy rời khung rộng) · nhãn có sẵn trong shot | N31, W13, M3, GeoNames 1587599 | **đường giới tuyến** | Có sẵn (không lập lại) | Bản đồ đọc hướng ✓ · 16,0 s một cảnh nhưng máy luôn chạy (SKILL: khối bản đồ ≤ 25 s, không đứng > 6 s) · **Lệch toạ độ Bồ Hồ Sư:** `lines.ts` đặt làng ở đầu nguồn Rào Thanh trên OSM (106,7115°Đ 16,9189°B); GeoNames 1587599 "Bô Hô Sứ" ở **106,817°Đ 16,900°B** (nằm trên dòng Rào Thanh, cách điểm OSM ~11 km về phía đông) → đề nghị dời `BO_HO_SU` về điểm GeoNames, cắt nét sông ở đó và kẻ thẳng tây theo 16,90°B; tính lại giao điểm biên giới Lào. Phương án B cho câu trích: bản đồ phụ lục UNTS (VÀNG) |
| P3-14 | 68,60–72,60 | 65 | "**The next afternoon**, the conference met one last time." | Ảnh I3 (Palais des Nations + Vườn bách thảo, 2/5/1954), khung khác I2 (Phần 1); đẩy chậm vào Palais | `21 JULY · FINAL SESSION` (Special Elite) · chú thích `Palais des Nations, 2 May 1954 · W. Friedli / ETH-Bibliothek, CC BY-SA 4.0` | N37 | không | PhotoSequence (có sẵn) | R15: I3, **không** dùng lại I2 · chú thích ngày ảnh vì khác ngày sự kiện |
| P3-15 | 72,60–80,10 | 66 | "Its Final Declaration said the line was **provisional**, and should not be seen as a political or territorial boundary." | Bản đồ Việt Nam đầy đủ, đường đỏ; máy trôi chậm từ biển vào đất liền dọc đường kẻ; thẻ trích 1/3 dưới hiện ≈76,0 s | `"not … a political or territorial boundary"` · `Final Declaration, para. 6, 21 July 1954` | N35 | **đường giới tuyến** | WarRoomMap + TextOverlay | Câu trích ngắn 3 · chữ xuất hiện sau khi chuyển cảnh xong |
| P3-16 | 80,10–84,95 | 66 | "It set **elections for July 1956**." | Thẻ kem một chữ lớn giữa khung | `JULY 1956` · dòng nhỏ `general elections · Final Declaration, para. 7` | N35 | không | BigFact (có sẵn) | Ngày lớn duy nhất của tổng tuyển cử (P3-34 không in lại) |
| P3-17 | 84,95–90,05 | 67 | "And **no one signed** it. It simply listed the nine participants." | Ảnh ETH 016192 (Genève, 2/5/1954) tối 25 %; thẻ sơn mài liệt kê 9 bên theo đúng thứ tự đầu đề Tuyên bố, hiện từng dòng | `Cambodia · Democratic Republic of Viet-Nam · France · Laos · People's Republic of China · State of Viet-Nam · USSR · United Kingdom · United States` · `Final Declaration, heading` | N36, N4 | không | TextOverlay | Không vẽ dòng chữ ký trống (không nguồn hình dạng) · hình mới |
| P3-18 | 90,05–95,40 | 68 | "**The United States** said it was not prepared to join the declaration…" | Ảnh ETH 016189 (ga Cornavin, phía UNO, 2/5/1954), lia phải chậm; thẻ nhỏ góc dưới trái | `UNITED STATES · 21 JULY 1954` · chú thích ảnh `Geneva, 2 May 1954` | N38 | không | TextOverlay | Thẻ nguồn 1/3 (cùng cỡ với P3-20, P3-23) |
| P3-19 | 95,40–101,25 | 68 | "…but would **refrain from the threat or use of force**…" | Thẻ kem (giấy) câu trích | `"refrain from the threat or the use of force"` · `U.S. declaration, 21 July 1954 · FRUS 1952–54, vol. XVI, doc. 1030` | N38 | không | TextOverlay | Câu trích 4 (≤ 8 từ) · mở lại d1030 chép đúng chữ trước khi in (N38) |
| P3-20 | 101,25–106,45 | 69 | "**The State of Vietnam** had asked for an armistice without partition." | Bản đồ Việt Nam, đường đỏ; chú giải sáng ô "State of Vietnam"; máy lia từ Hà Nội xuống Sài Gòn | Thẻ nguồn 2/3: `STATE OF VIETNAM` | N39, N11 | **đường giới tuyến** | WarRoomMap + TextOverlay | **Không in** "armistice without partition" (là tóm tắt của Mỹ, N39) |
| P3-21 | 106,45–111,90 | 69 | "In a **draft text** it submitted on the twentieth of July…" | Ảnh ETH 016191 (Vườn bách thảo, 2/5/1954) với thẻ mã văn bản | `IC/50 · 20 JULY 1954 · draft declaration` | N39 | không | TextOverlay | Hình mới · cách ETH 016189 ≥ 11 s (tránh hai ảnh Genève trùng mẫu 10 s) |
| P3-22 | 111,90–117,25 | 69 | "…it called the ceasefire arrangements **"inconsistent with the will of the nation"**." | Thẻ sơn mài (tối) câu trích | `"inconsistent with the will of the nation"` · `State of Viet-Nam, IC/50 · FRUS 1952–54, vol. XVI, doc. 1045` | N39 | không | TextOverlay | Câu trích 5, văn bản gốc của chính bên nói (ngoại lệ C) |
| P3-23 | 117,25–122,60 | 70 | "On the twenty-first, **Phạm Văn Đồng** wrote to Hồ Chí Minh…" | Bản đồ miền Bắc, máy lùi ra; thẻ nguồn 3/3 | `PHẠM VĂN ĐỒNG TO HỒ CHÍ MINH · 21 JULY 1954` | N41 | **đường giới tuyến** (mép dưới khung) | WarRoomMap + TextOverlay | Tên đã giới thiệu ở Phần 2: không in cách đọc · tên có dấu: Playfair/Inter, không Special Elite |
| P3-24 | 122,60–128,35 | 70 | "…they often thought of **the people in the South**, who would now face many more difficulties." | **Ưu tiên:** ảnh Rufus Phillips VA066731 "Trip to Long My", 1954 (VÀNG, chưa xem) nếu là cảnh dân miền Nam giữ phẩm giá. **Dự phòng:** bản đồ lia dọc bờ biển xuống phía nam đường kẻ | Nếu ảnh: `Long Mỹ, South Vietnam, 1954 · Rufus Phillips` | N41 | ảnh: không / bản đồ: đường | PhotoSequence | Ảnh dân thường được ưu tiên (ep02) · không dùng nếu thấy người tuyên truyền hay bị nạn |
| P3-25 | 128,35–133,35 | 70 | "That is from a letter **quoted by Asselin**, in his translation." | Thẻ kem câu trích | `"often think of the people in the South"` · `Letter, 21 July 1954 · quoted and translated by Pierre Asselin (2011)` | N41 | không | TextOverlay | Câu trích 6, ghi rõ bản dịch của người khác · lời đọc nói đúng điều này |
| P3-26 | 133,35–140,90 | 71–72 | "**Then people began to move.** From late August, **Soviet and Polish ships** carried southern fighters **north**." | Bản đồ Việt Nam cả nước (8,5–20,5°B), máy **đi lên phía bắc** theo tàu: 133,5 s hiện các cảng (Cà Mau, Hàm Tân, Quy Nhơn, Sầm Sơn, Hải Phòng, Sài Gòn); 136,8→140,6 s ba tuyến biển (ngoài khơi, không chạm nhãn quần đảo) chạy lên Sầm Sơn, đến nơi ở "north" (139,9 s) | `Soviet ships Arkhangelsk, Stavropol · Polish ship Kiliński` (137,5 s) · `Sầm Sơn · first landing 25 SEP 1954` (140,0 s) · ngày `FROM AUG 1954` · chú giải `Northbound by sea (regroupment)` | W9, W8 | **đường giới tuyến** | WarRoomMap routes (có sẵn) | Hướng có nguồn (cảng đi/đến, W9); đường biển "approximate" · R15: không phải khung cũ · cân bằng: cùng nét, cùng độ dày với chiều Nam, khác tông (vàng / kem) |
| P3-27 | 140,90–149,30 | 72 | "A report by **Vo Nguyen Zap** in March 1955 said **more than seventy thousand troops** had arrived." | Thẻ số (kem) cùng khuôn với P3-29: tên + nguồn hiện 141,3 s, số đếm lên ở ≈145,3 s | `Võ Nguyên Giáp (Vo Nguyen Zap)` · `report, March 1955` · `> 70,000 troops` | W10b | không | BigFact (có sẵn), khuôn chung "count card" | Tên lần đầu → cách đọc · số chỉ kèm gán nguồn (W10b) |
| P3-28 | 149,30–153,60 | 73 | "**Going the other way**, the US Navy says its ships carried…" | Bản đồ, máy **đi xuống phía nam** theo tàu: tuyến Hải Phòng → Sài Gòn chạy từ "the other way" (149,4 s) | `US Navy · Haiphong → Saigon` · chú giải `Southbound by sea` · ngày `AUG 1954 – MAY 1955` | W12 | **đường giới tuyến** | WarRoomMap routes | Máy chạy ngược chiều P3-26 → khung khác (tránh trùng mẫu 10 s) mà vẫn cân thời lượng |
| P3-29 | 153,60–158,50 | 73 | "…about **two hundred and ninety-three thousand refugees** from the North to the South…" | Thẻ số (kem), cùng khuôn P3-27 | `≈ 293,000 refugees` · `US Navy figure` | W11b | không | BigFact | Số chỉ kèm gán nguồn (W11b); không đọc tổng số vào Nam |
| P3-30 | 158,50–163,15 | 73 | "…in what it called **Operation Passage to Freedom**." | Ảnh Hải quân Mỹ: tàu đổ bộ Pháp RFS L9011 cập mạn USS Algol chuyển người di cư (12/1954), lia chậm dọc hai mạn tàu | `Operation Passage to Freedom` (160,4 s) · chú thích `U.S. Navy, 1954` | W12 | không | PhotoSequence | Hình mới (không trùng ảnh ep02) · ảnh tuyên truyền của Hải quân: không chép chú thích gốc |
| P3-31 | 163,15–167,85 | 74 | "The three hundred days **ran out in May 1955**." | Thẻ sơn mài đồng hồ 300 ngày: `DAY 1 · 22 JUL 1954` đếm nhanh tới `DAY 300` rồi `MAY 1955` | `DAY 1 · 22 JUL 1954` → `DAY 300 · MAY 1955` | W8 (Điều 2, Điều 47) | không | Có sẵn: `Clock300` (`part3/clocks.tsx`) | Không in "18 May" (tự tính) · chữ máy chữ không dấu |
| P3-32 | 167,85–175,25 | 75 | "**On the ground**, the line ran along the **Ben High** river, a little south of the **seventeenth parallel**." | Bản đồ Quảng Trị (sông đỏ, vạch 17°N mảnh) → mặt nạ tròn mềm (≈168,5–169,5 s) → **3D**: DEM thật, máy hạ xuống mặt sông ở khúc ≈16,95°B 106,97°Đ (nơi sông nằm nam vĩ tuyến 17 vài km, không phải cầu Hiền Lương ở 17,00°B); 173,0 s một dải mảnh màu kem trải trên đồi phía bắc = 17°N | NameCard ≈170,6 s: `Bến Hải river (Ben High)` · `17°N` · nhãn 3D 3–4 s đầu phần 3D: `3D reconstruction · terrain: Copernicus DEM · not to scale` | W13, M3 | bản đồ: sông; 3D: **không** | **Có sẵn: `RiverDescent` v=0** (từ trên thẳng xuống → sát mặt nước ~1,5 km hạ lưu Hiền Lương, nhìn ngược dòng); chuyển bản đồ→3D bằng mặt nạ tròn mềm. Thêm: vạch 17°N mảnh trên đồi phía bắc (nếu chưa có); lau sậy bờ lướt qua sát ống kính lúc chạm mặt nước (A5) | R7 địa hình chi tiết · R3 sáng đủ (trưa trời mây) · R8 chạy 12 khung + xem thử · R11 nhãn · R9 không làng/cầu năm 1954 (không nguồn) · cây xanh tháng 7, không lá cam |
| P3-33 | 175,25–178,25 | 76 | "The **Hee-en Loo-ung** bridge crossed it." | Ảnh I17 (Rolf Müller 2007), đẩy vào cầu | Nhãn hai dòng (B1): `HIỀN LƯƠNG BRIDGE (Hee-en Loo-ung)` / `photographed 2007 · Rolf Müller, CC BY-SA 3.0` | W14 | không | Có sẵn: `PhotoKB` | Ảnh màu: chuyển đen trắng/khử đỏ (cờ, sơn cầu) → R4 · cờ trên cột cờ bờ Bắc: cắt khỏi khung (không chiếu cờ trơ trọi) |
| P3-34 | 178,25–182,00 | 77 | "The elections were set for **July 1956**." | **HERO của Phần 3.** 3D máy thấp sát mặt nước (ống kính ~0,6 m trên nước), nhìn **lên và dọc** khúc sông, phản chiếu dài trên mặt nước, nắng chiều xiên (nhãn reconstruction); giọt nước trên ống kính chỉ ở cảnh này (A4). **Nếu W15 được duyệt:** cầu Hiền Lương dạng 1952 (7 nhịp, dài 178 m, trụ bê tông cốt thép, dầm thép, mặt ván gỗ thông, rộng 4 m, lan can 1,2 m) ở trung cảnh, máy nhìn ngược lên gầm cầu; màu sơn 1954–55 không có nguồn → bê tông xám, thép sẫm, gỗ mộc, không cờ, không người. **Nếu không duyệt:** chỉ sông (biến thể `RiverDescent v=1` có sẵn: thấp dọc mặt nước từ cửa Tùng ngược dòng) | không (ngày đã in ở P3-16) · nhãn `3D reconstruction · terrain: Copernicus DEM (present day) · not to scale` 3 s | N35, W15 (cầu) | không | v=1 có sẵn; cầu 1952 = **dựng mới** (chờ duyệt W15) | R10/R15 góc + ánh sáng khác P3-32 · A2 YAVG 85–110 · A3 DOF chỉ ở cận · A6 hero thấp nhìn lên · R9 chi tiết không nguồn (màu, đèn, chòi gác) không vẽ |
| P3-35 | 182,00–186,95 | 78 | "**In May 1955**, Washington advised Diệm…" | Thẻ bản đồ 1/3 (cùng cỡ ba thẻ), định vị Washington | `WASHINGTON · 27 MAY 1955` | N44 | không | Map card (có sẵn P2) | Thẻ theo thứ tự ngày |
| P3-36 | 186,95–192,00 | 78 | "…to demand **rigid guarantees** that the elections would be genuinely free." | Bản đồ Việt Nam, đường đỏ, máy trôi về Sài Gòn; câu trích 1/3 dưới | `"rigid guarantees … genuinely free elections"` · `Dulles to the U.S. embassy in Saigon, 27 May 1955 · FRUS 1955–57, vol. I, doc. 195` | N44 | **đường giới tuyến** | WarRoomMap + TextOverlay | Câu trích 7 (5 từ + "…") |
| P3-37 | 192,00–196,95 | 79 | "**In July**, Zee-em's government, still the State of Vietnam, said…" | Thẻ bản đồ 2/3, định vị Sài Gòn | `SAIGON · 16 JULY 1955` | N42 | không | Map card | Tên Diệm đã giới thiệu ở Phần 2 |
| P3-38 | 196,95–206,10 | 79 | "**"We did not sign the Geneva accords,"** and that elections made sense only if they were genuinely free." | Thẻ sơn mài (tối) câu trích, nền giấy sơn mài có vân; câu trích hiện 197,3 s, rời 205,6 s | `"We did not sign the Geneva accords"` · `State of Vietnam, 16 July 1955 · draft as sent to the U.S. embassy, FRUS 1955–57, vol. I, doc. 230` | N42 | không | TextOverlay | Câu trích 8 · 9,15 s (dài nhất phần): nếu đo nhịp trượt, tách 201,8 s sang một góc bản đồ Sài Gòn |
| P3-39 | 206,10–210,40 | 80 | "**Three days later**, Phạm Văn Đồng wrote to Saigon…" | Thẻ bản đồ 3/3, định vị Hà Nội | `HANOI · 19 JULY 1955` | N43 | không | Map card | — |
| P3-40 | 210,40–214,15 | 80 | "…proposing talks on **free general elections** across the country." | Ba thẻ cùng cỡ đứng cạnh nhau theo thứ tự ngày trên bản đồ Việt Nam rộng (đường đỏ); câu trích dưới thẻ Hà Nội | ba thẻ P3-35/37/39 · `"free general elections all over Viet-Nam"` · `Phạm Văn Đồng, 19 July 1955 · FRUS 1955–57, vol. I, doc. 233, n. 3` | N43 | **đường giới tuyến** | Có sẵn: `ThreeDates` (P3-35/37/39/40 dùng chung khuôn) + `QuoteLower` | Câu trích 9 · bản đồ rộng có East Sea / Hoàng Sa (Vietnam) / Trường Sa (Vietnam) |
| P3-41 | 214,15–217,20 | 81 | "The elections were **never held**." | Ảnh "Looking across the Ben Hai River into North Vietnam", 3/1968 (Sciacchitano), đẩy rất chậm | chú thích `Bến Hải river, March 1968 · Sciacchitano, CC BY-SA 3.0` | [N], W13 | không | PhotoSequence | Không in chữ nào khác · ảnh màu → kiểm đỏ (R4) |
| P3-42 | 217,20–222,80 | 82 | "The battle lasted **fifty-six days**. The talks took **ten weeks**." | Bản đồ: mở ở Điện Biên Phủ, vòng hào (đường kẻ 1) đỏ + `56 DAYS`; ở "ten weeks" (≈220,1 s) kéo ra cả nước, **mọi đường kẻ của tập hiện cùng lúc** (vòng hào, mép vùng 7/1954, 13°, 18°, 16°, đường gần 17°, sông), vòng hào chuyển vàng, đường cuối thành thứ đỏ | `56 DAYS` → `10 WEEKS` | T1, T10, N1, N37 | vòng hào → đường cuối (chỉ một lúc một thứ) | WarRoomMap | R4: đổi đỏ khi chuyển, không có khung nào hai thứ đỏ · nhãn biển |
| P3-43 | 222,80–225,85 | 83 | "**Each side read the result its own way.**" | 3D máy 3: sông lúc hoàng hôn, nhìn xuôi dòng về phía biển, rộng, tĩnh | không | — | không | Góc mới trên cảnh sông | R15 góc 3 · R3 luma ≥ 60 |
| P3-44 | 225,85–231,00 | 83 | "**A Vietnamese foreign ministry history** says both sides compromised." | Thẻ kem (giấy) tên nguồn, không câu trích | `A Vietnamese foreign ministry history` · `internal history, 1976 (reprinted 2002) · as read by Pierre Asselin (2011)` | N26 | không | TextOverlay | **Không in** "We and France both compromised" (1 nguồn qua bản dịch) |
| P3-45 | 231,00–235,95 | 83 | "**France** had its ceasefire, dated on the night of its deadline." | Ảnh ETH 017792 (Genève từ trên không, 3/9/1954), lia chậm; thẻ nhỏ | `FRANCE` · chú thích `Geneva, 3 September 1954` | N17, N30 | không | PhotoSequence + TextOverlay | Hình mới (loạt tháng 9, khác loạt tháng 5) |
| P3-46 | 235,95–239,25 | 83 | "**China** says it coordinated with its allies." | Bản đồ phía bắc (biên giới Việt–Trung, có Liễu Châu mờ), không cờ, máy lia lên phía bắc | `CHINA'S FOREIGN MINISTRY, TODAY` | N20b | không (đường ngoài khung) | WarRoomMap + TextOverlay | Không cờ, không hình 1979 (Rủi ro 1) · góc mới so với thẻ Liễu Châu P2 |
| P3-47 | 239,25–241,85 | 83 | "**Saigon** said it had never signed." | Thẻ kem (giấy) | `STATE OF VIETNAM · 16 JULY 1955` | N42 | không | TextOverlay | — |
| P3-48 | 241,85–245,10 | 83 | "**Washington** took note, and did not join." | Bản đồ kéo ra rộng về phía đông (preset `w-pacific`), đường đỏ nhỏ dần | `UNITED STATES · 21 JULY 1954` | N38 | **đường giới tuyến** | WarRoomMap | Nhãn biển + quần đảo trong khung rộng |
| P3-49 | 245,10–250,23 | 84 | "So was the line a defeat, a compromise, or a pause? **And for whom?**" | Bản đồ Việt Nam: mọi đường kẻ mờ dần, chỉ còn **sông Bến Hải** đỏ; máy đẩy chậm vào khúc sông; 249,6 s mờ dần ra đen (hoặc nối thẻ cuối) | chỉ nhãn nhỏ `Bến Hải` · **không in câu hỏi** | — | **sông** | WarRoomMap | Lý do không in câu hỏi: (1) không in câu người đọc vừa nói; (2) ba chữ "defeat · compromise · pause" in lớn sẽ thành khung diễn giải của kênh. Chữ trên màn hình chỉ là tên/ngày/số/trích có nguồn |

## Bổ sung theo điều phối 4/12 (chủ kênh: "áp dụng các cái mới") — đã gộp vào bảng
1. Đã đọc lại INBOX (checklist (1)–(7), Pearl Harbor A–D, A1 không letterbox) và SKILL "Lessons from the Pearl Harbor reference video".
   **16:9 toàn khung**, bản đồ đầy 16:9, không letterbox.
2. **Hero object Phần 3 = sông Bến Hải + cầu Hiền Lương** → P3-34 (máy thấp sát nước, nhìn lên/dọc, phản chiếu dài; giọt nước ống kính chỉ ở đây).
   **Nguồn dạng cầu 1952 (mã đề xuất W15, mức V):** Nhân Dân, "Vĩ tuyến 17 có… Hiền Lương" (Sơn Bách, Thành Đạt, 25/4/2022, đã mở):
   "Tháng 5/1952, Hiền Lương tiếp tục được xây mới với 7 nhịp, dài 178m, trụ bằng bê-tông cốt thép, dầm thép, mặt lát bằng gỗ thông, rộng 4m.
   Hai bên cầu có thành chắn cao 1,2m. Trọng tải tối đa lúc này đã lên tới 18 tấn"; cầu này tồn tại 15 năm (tới khi bị ném bom 1967); bản 1950 do
   người Pháp xây (dẫn Nguyễn Tuân). Nguồn 2: Sở Du lịch Quảng Bình trên Google Arts & Culture (đã mở): "In 1952, the bridge was renewed with
   reinforced concrete, 178 meters long, divided into 7 spans, with a load of 18 tons." **Thiếu:** ai xây bản 1952 (không nguồn nào nói rõ), màu
   sơn 1954–55 (cuộc "chiến màu sơn" chỉ từ cuối 1956). Bản phục chế 2001 "nguyên bản theo thiết kế của chiếc cầu cũ" (7 nhịp, 182,97 m) = cầu
   trong ảnh I17 → dùng ảnh làm tham chiếu hình dáng. Đề xuất: vẽ được ở mức V cho hình dáng; người xây ghi "chưa rõ"; chờ điều phối/chủ kênh chốt.
3. Chuyển bản đồ→3D mặt nạ tròn mềm (P3-32, có sẵn) · ánh sáng đa dạng: P3-02/03 đêm đèn bàn, P3-32 trưa trời mây, P3-34 nắng chiều xiên,
   P3-43 hoàng hôn · đo YAVG từng cảnh (ngày 85–110, đêm 75–90) · nhãn dưới hai dòng (dòng chữ hoa + dòng nhỏ ngày) chỉ cho nơi/ngày/số (B1):
   áp vào P3-05, P3-26, P3-32, P3-33, P3-41 · thẻ tiêu đề 2–2,5 s (B3): chữ "21 JULY · FINAL SESSION" (P3-14) và "GENEVA · NIGHT OF 20–21 JULY"
   (P3-04) chỉ đứng 2,5 s trong cảnh.
   **A5 (vật cận lướt qua ống kính mỗi 20–30 s):** có ở P3-02 (lưng ghế trong bàn họp), P3-32 (lau sậy), P3-34, P3-43 (cỏ bờ). **Khoảng 11–167 s
   không có cảnh 3D** nên không đạt A5 ở đó; đề xuất lớp tiền cảnh trên ảnh/bản đồ là mép giấy can mờ lướt qua (trang trí, không mang thông tin)
   — chờ chủ kênh.
   **C2 (sau ≤ 2 cảnh rộng là người):** người chỉ có qua ảnh mở: P3-10 (ICC, nếu LAC duyệt), P3-24 (Phillips, VÀNG), P3-30 (Hải quân Mỹ). Đoạn
   Genève (P3-14 → P3-23) gồm ảnh trên không + bản đồ + thẻ, **không có người** (không ảnh mở nào của phái đoàn): không đạt C2, chỉ thay được bằng
   ghế trống bàn họp 3D (P3-02/03 đã dùng).
   **Cảnh di chuyển có hành động (R18):** P3-26/P3-28 vẽ **ký hiệu tàu rời cảng → chạy → cập bến** (chiều Bắc: rời Cà Mau/Hàm Tân/Quy Nhơn,
   cập Sầm Sơn 25/9/1954, W9; chiều Nam: rời Hải Phòng, tới Sài Gòn, W12), không chỉ vẽ mũi tên; P3-30 ảnh chuyển người giữa hai tàu (hành động
   có thật). Không dựng 3D người lên tàu: kiểu tàu chưa có nguồn, và chiều Bắc không có ảnh để kiểm trang phục 1954–55 (R2).
4. Mọi bản đồ: không dùng nhãn có sẵn "NORTH/SOUTH VIETNAM"; giữ "East Sea", "Hoàng Sa (Vietnam)", "Trường Sa (Vietnam)" khi trong khung; `airfields={false}`.
5. I3 dành cho Phần 3 (P3-14); Phần 1 dùng I2 và không dùng trang tài liệu → I1 ở P3-08 là trang tài liệu duy nhất đã biết của tập.
6. Dùng các thành phần đã dựng, không lập lại: `ShotFinalLine` (P3-11), `RiverDescent` v=0 (P3-32), v=1 (P3-34 nếu không vẽ cầu), `CountdownCard` (P3-01),
   `Clock300` (P3-31), `ThreeDates` (P3-35/37/39/40), `QuoteLower` (mọi câu trích 1/3 dưới), `PhotoKB` (mọi ảnh).

## Rủi ro nhịp (cặp mẫu cách 10 s có thể cùng tông) và cách kiểm
1. P3-05 (bản đồ cả nước) ↔ P3-07 (bản đồ miền Trung + sơ đồ sơn mài): t ≈ 18,9–22,6 s. Sơ đồ phải chiếm ≥ 40 % khung.
2. P3-11 (Đông Dương rộng) ↔ P3-13 (Quảng Trị cận): t ≈ 52,8–56,0 s. Khác tỷ lệ 10 lần, có lẽ qua.
3. P3-13 ↔ P3-15 (Việt Nam rộng + thẻ trích): t ≈ 62,6–68,6 s.
4. P3-32 (3D hạ cao) ↔ P3-34 (3D sát nước, nắng chiều): t ≈ 168,3–172,0 s. Khác ánh sáng bắt buộc.
5. P3-44 ↔ P3-47 (hai thẻ kem): t ≈ 229,3–231,0 s. Nếu trượt: P3-47 đặt lên ảnh I19 (cầu từ bờ Nam, c. 2010).
6. P3-46 ↔ P3-49 (hai bản đồ tối): t ≈ 236,0–239,3 s. Nếu trượt: P3-49 kết bằng mặt nạ tròn về 3D sông (máy 4).
Trước render: chụp still mọi thẻ 2D đúng giây mẫu để biết tông thật (bài học P4: CountCard không con = gần đen), chạy `pacing-diff.py`.

## Cần dựng (cho phiên chính)
**Cập nhật 4/12:** mục 1, 2, 4 đã có trong worktree (`lines.ts`, `ShotFinalLine`, `RiverDescent`, `Clock300`). Còn lại: (a) dời `BO_HO_SU` về
điểm GeoNames và tính lại giao điểm biên giới Lào; (b) `DmzDiagram`; (c) hai góc đêm bàn họp; (d) cầu Hiền Lương 1952 cho cảnh hero nếu W15 được duyệt;
(e) ký hiệu tàu rời/cập bến trên bản đồ hai chiều. Ghi chú gốc bên dưới giữ để đối chiếu.
1. **Dữ liệu bản đồ Quảng Trị** cho `WarRoomMap`: thêm vào `warroom_map_prep.py` một mảnh DEM Copernicus GLO-90/30 (106,3–107,3°Đ × 16,6–17,3°B),
   đường sông Bến Hải (OSM rel. 19264701) + Rào Thanh (way 479122016, 48853491) vẽ thành nét `highlight` đỏ; điểm Bồ Hồ Sư (GeoNames 1587599,
   16,900°B 106,817°Đ, "approx."); điểm giao 16,90°B với biên giới Lào tính từ lớp biên giới NE (chưa tính; dự kiến ≈106,4–106,6°Đ).
   Đối chiếu dáng đường với bản đồ CIA 1:75.000 năm 1966 (LOC 75690898, PD) trước khi chốt; chỉ tham khảo, không chiếu.
2. **Cảnh 3D sông Bến Hải** (1 bộ, 3 máy quay): DEM GLO-30, mặt nước theo đa giác OSM, ruộng/bờ tre/cây xanh tháng 7 (lá xanh, không lá cam),
   chuyển bản đồ→3D bằng mặt nạ tròn mềm (mẫu Phần 1). Không cầu, không làng, không người, không cờ (R9). Nhãn 3D 3–4 s.
3. **`DmzDiagram`**: sơ đồ SVG một nét + hai dải "≤ 5 km", nền sơn mài, nhãn "Schematic · not to scale".
4. **`DayClock`**: biến thể thẻ đếm ngày P2: DAY 1 → DAY 300 → MAY 1955.
5. Hai góc đêm mới của bộ bàn họp 3D Phần 2 (đèn bàn, hai tập văn bản trơn).
Còn lại dùng có sẵn: `WarRoomMap` (routes, highlight, legend, date), `SideLegend`, `NameCard`, `TextOverlay`, `BigFact`, `ScanHighlight`,
`PhotoSequence`, map card và CountdownCard của Phần 2. Mọi bản đồ: `airfields={false}`, ẩn "NORTH/SOUTH VIETNAM" (INBOX 4/12).
**Không đề xuất 3D tàu:** kiểu tàu chiều Bắc chưa có nguồn mức V (Kiliński = tàu Victory cũ "Mexico Victory" chỉ thấy qua Wikipedia;
"Arkhangelsk", "Stavropol" chưa rõ kiểu).

## Câu hỏi cho chủ kênh
1. **Chiều ra Bắc không có ảnh giấy phép mở** (NAC, LAC trả 403; ảnh NAC phần lớn của CAF/PAP là hãng tin; ảnh Kiliński và Lạch Hới trên Commons
   bị loại vì gắn "own work 2017"). Giữ ảnh Hải quân Mỹ 4,65 s ở chiều Nam (thời lượng hai chiều vẫn bằng nhau: 13,25 s / 13,85 s) hay bỏ để
   đối xứng tuyệt đối?
2. Phần 3 có 25 % thời lượng là thẻ chữ không ảnh nền (để xen tông theo bài học P1/P4) và ảnh nền chỉ 22,7 %, trái quy tắc ep02 (≥ 90 %, không thẻ
   chữ toàn màn hình). Chấp nhận cho tập 3D "đường kẻ trên bản đồ", hay đặt thẻ bán trong suốt lên bản đồ mờ (rủi ro nhịp tăng)?
3. Dùng 7 ảnh trên không Genève của cùng loạt ETH (Friedli, 2/5 và 3/9/1954): có thấy "na ná nhau" (R10) không? Phương án giảm: P3-10 dùng ảnh ICC
   của LAC nếu chủ kênh mở được bản ghi LAC trên trình duyệt (e010782774, ghi "Copyright: Expired" mới dùng).
4. P3-12: thẻ chữ phụ lục hay chiếu **bản đồ phụ lục thật** trong UN Treaty Series (Commons ghi PD-US-no notice-UN, chỉ chắc PD ở Mỹ; chưa xem có
   ghi "Mer de Chine/South China Sea" không)?
5. Ảnh Rufus Phillips (Texas Tech, Commons ghi PD vì là nhân viên CIA) cho P3-24: chấp nhận căn cứ PD này không? Chưa xem nội dung ảnh.
6. Câu hỏi cuối: đề xuất **không in** lên màn hình (lý do ở P3-49). Đồng ý?
7. Tổng số câu trích ngắn ≤ 8 từ trong Phần 3 là 9 (không có câu trích in đầy đủ). Có muốn bỏ bớt (vd. P3-09, P3-36) cho ít chữ hơn?

## Ảnh cần tải (chờ chủ kênh duyệt; chưa tải gì)
ETH là TIFF 85–100 MB: tải bản JPEG thu nhỏ 3840 px qua đường thumb của Commons, giữ trang giấy phép. Chờ ~10 s mỗi ảnh, lỗi 429 chờ 60 s.

| # | File (đề xuất) | URL | Tác giả | Giấy phép | Cỡ | Cảnh | Màu |
|---|---|---|---|---|---|---|---|
| 1 | eth_genf_cornavin_prieure_1954-05-02_016187.jpg | https://commons.wikimedia.org/wiki/File:ETH-BIB-Genf_=_Genève,_Cornavin,_Le_Prieuré-LBS_H1-016187.tif | Werner Friedli | CC BY-SA 4.0 | 6351×4455, 85,1 MB | P3-06 | XANH |
| 2 | eth_genf_jardin_botanique_1954-05-02_016190.jpg | https://commons.wikimedia.org/wiki/File:ETH-BIB-Genf_=_Genève,_Jardin_botanique-LBS_H1-016190.tif | Werner Friedli | CC BY-SA 4.0 | 6750×4637, 94,1 MB | P3-09 | XANH |
| 3 | eth_genf_cornavin_1954-05-02_016188.jpg | https://commons.wikimedia.org/wiki/File:ETH-BIB-Genf_=_Genève,_Cornavin-LBS_H1-016188.tif | Werner Friedli | CC BY-SA 4.0 | 6380×4453, 85,4 MB | P3-10 (dự phòng) | XANH |
| 4 | I3 eth_palais_jardin_botanique_1954-05-02_016180.jpg (đã có trong sources) | https://commons.wikimedia.org/wiki/File:ETH-BIB-Genf_=_Genève,_Jardin_botanique,_Palais_des_Nations-LBS_H1-016180.tif | Werner Friedli | CC BY-SA 4.0 | 6340×4457, 85,0 MB | P3-14 | XANH |
| 5 | eth_genf_jardin_botanique_1954-05-02_016192.jpg | https://commons.wikimedia.org/wiki/File:ETH-BIB-Genf_=_Genève,_Jardin_botanique-LBS_H1-016192.tif | Werner Friedli | CC BY-SA 4.0 | 6733×4645, 94,0 MB | P3-17 | XANH |
| 6 | eth_genf_gare_cornavin_uno_1954-05-02_016189.jpg | https://commons.wikimedia.org/wiki/File:ETH-BIB-Genf_=_Genève,_Gare_de_Cornavin,_UNO-LBS_H1-016189.tif | Werner Friedli | CC BY-SA 4.0 | 6345×4449, 84,9 MB | P3-18 | XANH |
| 7 | eth_genf_jardin_botanique_1954-05-02_016191.jpg | https://commons.wikimedia.org/wiki/File:ETH-BIB-Genf_=_Genève,_Jardin_botanique-LBS_H1-016191.tif | Werner Friedli | CC BY-SA 4.0 | 6737×4659, 94,3 MB | P3-21 | XANH |
| 8 | eth_genf_1954-09-03_017792.jpg | https://commons.wikimedia.org/wiki/File:ETH-BIB-Genf-_Genève-LBS_H1-017792.tif | Werner Friedli | CC BY-SA 4.0 | 6840×4830, 99,2 MB | P3-45 | XANH |
| 9 | I1 accord_geneve_1954_p1_courneuve.jpg (đã có) | https://commons.wikimedia.org/wiki/File:Accord_de_Genève_1954_Viêt_Nam.jpg | Marc Baronnet | CC BY-SA 4.0 | (xem trang) | P3-08 | XANH |
| 10 | usn_algol_rfs_l9011_1954-12.jpg | https://commons.wikimedia.org/wiki/File:USS_Algol_(AKA-54)_and_RFS_L9011.jpg | U.S. Navy (All Hands, 12/1954) | public domain (ảnh Hải quân Mỹ) | 2139×1285, 1,30 MB | P3-30 | XANH |
| 11 | I17 benhai_river_hien_luong_2007.jpg (đã có) | https://commons.wikimedia.org/wiki/File:Benhairiver1.jpg | Rolf Müller | CC BY-SA 3.0 | 1600×1003, 213 KB | P3-33 | XANH |
| 12 | dmz_ben_hai_1968-03_sciacchitano.jpg | https://commons.wikimedia.org/wiki/File:DMZ_and_North_Viet_Nam_March,_1968.jpg | Sciacchitano (người tải lên = tác giả) | CC BY-SA 3.0 | 1544×993, 306 KB | P3-41 | VÀNG |
| 13 | phillips_va066731_long_my_1954.jpg | https://commons.wikimedia.org/wiki/File:VA066731_Phillips,_Trip_to_Long_My.jpg | Rufus Phillips | public domain (Commons) | 1459×1036, 155 KB | P3-24 (ưu tiên) | VÀNG |
| 14 | LAC ICC (chưa có file) | bản ghi LAC e010782774 (Department of National Defence fonds) | DND Canada | chưa rõ, cần kiểm tra | — | P3-10 (ưu tiên) | VÀNG |
Dữ liệu (không phải ảnh): Copernicus DEM GLO-30/90 Quảng Trị; OSM sông Bến Hải; GeoNames 1587599 (xem `assets-p3.csv`).
