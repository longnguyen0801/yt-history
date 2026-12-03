# Tập 01 — Shorts (dọc 9:16, 1080×1920)

Cắt từ video dài "Vietnam 1973: The Man Who Refused the Nobel Peace Prize" (https://youtu.be/AdSRMW8fdNc).
Short 1–6: mỗi Short là một dải đoạn lời đọc **liền nhau** của video dài: không viết câu mới, không thu giọng mới
(audio ghép bằng `tools/narration.py 01-le-duc-tho-nobel --only A-B`, file đã thu sẵn).
Short 7: lời đọc **mới** (kịch bản `episodes/01s-two-records/`), đã qua fact-checker, thu ngày 30/11/2026, **826 credit** ElevenLabs.

- Composition: `Ep01Short1` … `Ep01Short7` trong `remotion/src/Root.tsx` (thư mục Shorts).
  Mã: `remotion/src/episodes/ep01/Shorts.tsx` (composition), `ShortsScenes.tsx` (cảnh dọc), `ShortsKit.tsx` (component dọc).
  Tham số `musicLevel` (mặc định 0,45, bằng mức UNDER của video dài) và `musicOpen` (0,9, ở khung cuối).
- File: `out/shorts/ep01-short-N.mp4` (không đưa lên GitHub).
- Khung cuối 3 giây (Short 4: 3,6 giây): "FULL STORY · The Weaker Hand · Vietnam 1973: The Man Who Refused the Nobel Peace Prize · @WeakerHand".
- Nhạc nền: cùng file `music/temp-ambient.mp3` tự tổng hợp như video dài.
- Khi đăng: trong YouTube Studio, mục **Related video** của mỗi Short chọn video dài (AdSRMW8fdNc), để nút dẫn về video dài hiện dưới Short.
- Ảnh trên màn hình giống video dài. Chú thích ảnh đặt ở mép trên (vùng an toàn), chữ in tránh ~330 px dưới cùng và cột nút bên phải.
  Ảnh bàn đàm phán 23/1/1973 luôn hiện **nguyên khung theo chiều ngang** (nền là bản mờ của chính ảnh đó), zoom tối đa 1,12.
  Ảnh 1949 luôn hiện nguyên khung, chú thích bảo tàng ngay dưới ảnh.

## Lịch đăng đã chốt (30/11/2026)

Chủ kênh chọn chỉ đăng **3 Short hay nhất**, xen với các tập mới (mỗi ngày một video dài lúc 0:00 giờ VN).
Short đăng **19:00 giờ VN = 7:00 sáng ET**, lệch giờ với video dài.

| Giờ VN | Short |
|---|---|
| 19:00 thứ Tư 2/12/2026 | 7 · Paris, 21 August 1968: two records of one day · **đã hẹn giờ** (https://youtube.com/shorts/zJ91d7IW8Ao) |
| 0:00 thứ Năm 4/12/2026 | 1 · The only person to refuse the Nobel Peace Prize, 1973 · **đã hẹn giờ** 3/12 (https://youtube.com/shorts/RfdXAU7QEVs), bản sửa nhịp hình |
| tạm hoãn | 5 · One bombing, two names: Hanoi, December 1972 |

Chưa gắn "Related video": YouTube yêu cầu xác minh tính năng nâng cao của kênh (chủ kênh tự làm). Link video dài đã có trong mô tả.

Short 2, 3, 4, 6 để dành (có thể đăng sau, khi kênh cần lấp ngày trống).

## Lịch đăng gợi ý ban đầu (không dùng)

Mỗi ngày một Short, 12:00 giờ miền Đông Mỹ (EST, UTC−5) = **0:00 hôm sau giờ Việt Nam**.
Short mạnh nhất đi trước, sau đó theo thứ tự thời gian của câu chuyện.
Short 2 và Short 6 có chung câu Kissinger "overturned by force", nên để cách nhau.

| Ngày (ET, 12:00) | Giờ VN | Short | Đoạn | Dài |
|---|---|---|---|---|
| Thứ Tư 2/12/2026 | 0:00 3/12 | 1 · The only person to refuse the Nobel Peace Prize | 79–86 | 58,5 s |
| Thứ Năm 3/12/2026 | 0:00 4/12 | 3 · The hidden house | 24–26 | 55,1 s |
| Thứ Sáu 4/12/2026 | 0:00 5/12 | 4 · 69 changes | 42–45 | 45,7 s |
| Thứ Bảy 5/12/2026 | 0:00 6/12 | 5 · One bombing, two names | 46–48 | 54,0 s |
| Chủ Nhật 6/12/2026 | 0:00 7/12 | 2 · Kissinger asks to return the prize | 94–99 | 58,4 s |
| Thứ Hai 7/12/2026 | 0:00 8/12 | 6 · Two telegrams | 100–106 | 48,7 s |
| Thứ Ba 8/12/2026 | 0:00 9/12 | 7 · Two records of one day (lời mới) | 01s: 1–6, 8 | 59,9 s |

---

## Short 1 · đoạn 79–86 · 58,5 s · `out/shorts/ep01-short-1.mp4`

**Câu đầu (móc):** "In Saigon, a government spokesman welcomed the award to Kissinger, but, according to TIME magazine, mocked the choice of Lê Đức Thọ."
**Câu cuối:** "He is still the only person to have turned down the Nobel Peace Prize."
Chữ 2 giây đầu: "THE 1973 NOBEL PEACE PRIZE · Saigon: yes to Kissinger. Not to Thọ."
Sửa 3/12/2026 trước khi đăng (nhịp hình 80% → 100%, `tools/pacing_check.py` ĐẠT): đoạn 83 nền Viện Nobel Oslo (chụp 2012, có chú thích);
đoạn 84 nửa sau đổi sang ảnh Rogers ký 27/1/1973 (NARA). Trước đó ảnh bàn ký 1973 đứng liền 4 đoạn. Mô tả theo quy tắc gọn (bỏ dòng ảnh PD).

**Tiêu đề:** The only person to refuse the Nobel Peace Prize, 1973
(title.py 94/100; mobile còn "The only person to refuse the Nobel…", chủ đề vẫn rõ)

**Mô tả:**
```
In October 1973, the Nobel Peace Prize went to Henry Kissinger and Lê Đức Thọ. One of them said no.

Full video: https://youtu.be/AdSRMW8fdNc

Reactions as reported by TIME magazine (1973). Thọ's telegram is shown as a reconstruction and summarised, not quoted.

IMAGE CREDITS
• The Norwegian Nobel Institute, Oslo, photographed 2012: Vidariv, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/), via https://commons.wikimedia.org/wiki/File%3ANobellinstituttet_Oslo_2012.jpg

#history #vietnam #nobelprize
```

## Short 2 · đoạn 94–99 · 58,4 s · `out/shorts/ep01-short-2.mp4`

**Câu đầu:** "In March 1975, North Vietnamese forces launched a final offensive."
**Câu cuối:** "The committee refused to take it back."
Có đoạn 97 (cân bằng): "Liberation Day, or Reunification Day" và "Black April", hai nửa màn hình bằng nhau.

**Tiêu đề:** 1975: Kissinger asks to return his Nobel Prize
(title.py 94/100)

**Mô tả:**
```
In 1973 Henry Kissinger accepted the Nobel Peace Prize for the Vietnam ceasefire. In May 1975 he asked to give it back.

Full video: https://youtu.be/AdSRMW8fdNc

Kissinger's words "has been overturned by force": Reuters, quoting the cable in the Nobel Committee's archive.

IMAGE SOURCES
Creative Commons:
• Reunification Palace, Ho Chi Minh City, photographed 2013: Diego Delso, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/), via https://commons.wikimedia.org/wiki/File%3APalacio_de_la_Reunificaci%C3%B3n%2C_Ciudad_Ho_Chi_Minh%2C_Vietnam%2C_2013-08-14%2C_DD_07.JPG
• The Norwegian Nobel Institute, Oslo: Vidariv, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/), via https://commons.wikimedia.org/wiki/File%3ANobellinstituttet_Oslo_2012.jpg
Public domain: U.S. Marine Corps; U.S. Navy (via Wikimedia Commons); U.S. Department of State; Vietnam National Museum of History.
Dates and places of photos are given on screen when they differ from the moment being narrated.

#history #vietnam #kissinger
```

## Short 3 · đoạn 24–26 · 55,1 s · `out/shorts/ep01-short-3.mp4`

**Câu đầu:** "The first meeting between Kissinger and Thọ took place at 11 rue Darthé, in Choisy-le-Roi, a suburb south of Paris, in a house used by the North Vietnamese."
**Câu cuối:** "Only two sides sat in these rooms: the Americans and the North Vietnamese. Saigon and the Provisional Revolutionary Government were not there."
Chữ 2 giây đầu: "PARIS · 21 FEBRUARY 1970 · The secret channel", rồi "Henry Kissinger meets Lê Đức Thọ ("Lay Dook Taw"), Hanoi's negotiator".

**Tiêu đề:** 1970: the hidden house where Vietnam was negotiated
(title.py 94/100. Tránh chữ "secret": title.py coi là từ mơ hồ)

**Mô tả:**
```
Before the Paris Peace Accords, the real bargaining happened in private houses outside Paris. Kissinger's route there ran through a French air base and President Pompidou's own jet.

Full video: https://youtu.be/AdSRMW8fdNc

Kissinger's route: his memoir, White House Years (1979). Date and address of the first meeting: U.S. State Department, Foreign Relations of the United States, vol. XLII.

IMAGE SOURCES
Creative Commons:
• Rue Darthé, Choisy-le-Roi, photographed 2022: Chabe01, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/), via https://commons.wikimedia.org/wiki/File:Rue_Darth%C3%A9_-_Choisy-le-Roi_%28FR94%29_-_2022-04-07_-_1.jpg
• Street sign, rue Darthé, Choisy-le-Roi, photographed 2022: Chabe01, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/), via https://commons.wikimedia.org/wiki/File:Plaque_Rue_Darth%C3%A9_-_Choisy-le-Roi_%28FR94%29_-_2022-04-07_-_1.jpg
Public domain: U.S. National Archives (NARA); U.S. Air Force (via Wikimedia Commons); U.S. Department of State.
Dates and places of photos are given on screen when they differ from the moment being narrated.

#history #vietnam #parispeaceaccords
```

## Short 4 · đoạn 42–45 · 45,7 s · `out/shorts/ep01-short-4.mp4`

**Câu đầu:** "On 20 November, back in Gif-sur-Yvette, Kissinger brought sixty-nine proposed changes."
**Câu cuối:** "In its own messages to Thọ, the Politburo said Washington had reversed itself on points already agreed."
Cân bằng: dòng "Saigon's demands, in the U.S. record" và "American demands, in Hanoi's accounts"; câu Kissinger (16/12) rồi lời Bộ Chính trị (22/11), mỗi câu có nguồn trên màn hình.

**Tiêu đề:** 69 changes: Saigon's demands, or Washington's?
(title.py 98/100. Đã bỏ phương án "69 changes that broke the Vietnam peace deal" vì quy lỗi một phía)

**Mô tả:**
```
November 1972. The Vietnam deal looked almost done. Then came 69 proposed changes, and each side told a different story about whose they were.

Full video: https://youtu.be/AdSRMW8fdNc

Kissinger, 16 December 1972: Department of State Bulletin, 8 January 1973. The Politburo's message to Lê Đức Thọ: Vietnamese record (Major Events, vol. 4), as cited in Foreign Relations of the United States, vol. XLII.

IMAGE SOURCES
Creative Commons:
• Gif-sur-Yvette, southwest of Paris, photographed 2005: Thierry, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/), via https://commons.wikimedia.org/wiki/File:Gif-sur-yvette-place-eglise.jpg
Public domain: U.S. Air Force (via Wikimedia Commons); U.S. Department of State; U.S. National Archives (NARA).
Dates and places of photos are given on screen when they differ from the moment being narrated.

#history #vietnam #kissinger
```

## Short 5 · đoạn 46–48 · 54,0 s · `out/shorts/ep01-short-5.mp4`

**Câu đầu:** "On 18 December, the United States launched massive B-52 raids on the Hanoi and Haiphong area."
**Câu cuối:** "On 8 January 1973, the talks resumed in Gif-sur-Yvette. By 13 January, the text was finished."
Cân bằng: tên và mục đích phía Mỹ ("Linebacker II", "to shock the North Vietnamese back to the negotiations", nguồn Office of the Historian)
và tên, cách nhớ phía Hà Nội ("Điện Biên Phủ in the air", "an air-defence victory"), hai nửa màn hình bằng nhau như video dài.
Kết bằng dữ kiện trung tính (đàm phán nối lại), không để lời của một bên là câu cuối.
Không có thương vong, không xác người; ảnh xác B-52 chụp năm 2012 ở hồ Hữu Tiệp.

**Tiêu đề:** One bombing, two names: Hanoi, December 1972
(title.py 94/100)

**Mô tả:**
```
December 1972: the Americans called it Linebacker II. In Hanoi it is remembered as "Điện Biên Phủ in the air". Two names, two accounts of the same twelve days.

Full video: https://youtu.be/AdSRMW8fdNc

Washington's aim, in the words of the U.S. State Department's Office of the Historian: "to shock the North Vietnamese back to the negotiations."

IMAGE SOURCES
Creative Commons:
• B-52 wreckage, Hữu Tiệp lake, Hanoi, photographed 2012: calflier001, CC BY-SA 2.0 (https://creativecommons.org/licenses/by-sa/2.0/), via https://commons.wikimedia.org/wiki/File%3AB52_WRECKAGE_B52_VICTORY_CENTRE_HUU_TIEP_LAKE_BA_DINH_DISTRICT_HANOI_VIETNAM_FEB_2012_%286817995688%29.jpg
Public domain: U.S. Air Force (via Wikimedia Commons); U.S. Department of State.
Dates and places of photos are given on screen when they differ from the moment being narrated.

#history #vietnam #1972
```

## Short 6 · đoạn 100–106 · 48,7 s · `out/shorts/ep01-short-6.mp4`

**Câu đầu:** "So, two telegrams."
**Câu cuối:** "If you had been on that committee in 1973, knowing it was only a ceasefire, would you have given the prize at all?"
(câu hỏi cuối mời bình luận)

**Tiêu đề:** Two telegrams, one Nobel Prize, 1973 and 1975
(title.py 94/100)

**Mô tả:**
```
1973: Hanoi's negotiator turned down the Nobel Peace Prize, saying peace had not been restored. 1975: Kissinger asked to give his back. Would you have given it at all?

Full video: https://youtu.be/AdSRMW8fdNc

Lê Đức Thọ's 1973 cable is summarised, not quoted. Kissinger's 1975 cable: Reuters, quoting the copy in the Nobel Committee's archive.

IMAGE SOURCES
Creative Commons:
• The Norwegian Nobel Institute, Oslo: Vidariv, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/), via https://commons.wikimedia.org/wiki/File%3ANobellinstituttet_Oslo_2012.jpg
Public domain: U.S. National Archives (NARA); U.S. Marine Corps; U.S. Department of State.
Dates and places of photos are given on screen when they differ from the moment being narrated.

#history #vietnam #nobelprize
```

## Short 7 · lời đọc mới `episodes/01s-two-records`, đoạn 1–6 và 8 · 59,9 s · `out/shorts/ep01-short-7.mp4`

Kịch bản: `episodes/01s-two-records/script.md`; nguồn: `episodes/01s-two-records/sources.md` (và G1 trong `sources.md` tập 01).
Fact-checker: không có câu sai. Đã sửa theo báo cáo: "One day" thay "One meeting" (hai bên có thể không kể cùng một buổi);
"It cites no document" (bài kể theo lời phiên dịch Nguyễn Đình Phương, không dẫn tài liệu); "this exchange"; "One day, two accounts".
Nguyên văn ba câu trong bài Tiền Phong đã đối chiếu lại (đủ câu của Thọ). Không in lời dọa của Harriman thành câu trích (bài kể gián tiếp).
Cách dùng nguồn (chủ kênh đã đồng ý): Short khẳng định "Tiền Phong đã đăng lời kể này", không khẳng định "Harriman đã dọa". Sự việc vẫn `[CHƯA KIỂM CHỨNG]` (đã ghi vào G1).
Điều kiện của chủ kênh: nhãn **"UNVERIFIED ACCOUNT · Tiền Phong, 2013"** hiện ở mọi cảnh có lời kể phía Việt Nam (đoạn 2–5) và ở nửa "Vietnamese account" của khung so sánh cuối.

**Câu đầu:** "One day in Paris, two records. Only one contains a threat."
**Câu cuối:** "One day, two accounts."
Chữ 2 giây đầu: "PARIS · 21 August 1968".
Đã thu 9 đoạn, dùng 7: lời đọc đủ 9 đoạn dài 68,8 s, quá 60 s. Bỏ đoạn 7 ("Nor have we found this exchange in the other
American records we checked."): các văn kiện đã kiểm (FRUS VII số 7, 54, 58) chuyển thành dòng nguồn trên màn hình.
Bỏ đoạn 9 ("The full story of Lê Đức Thọ is in our full video."): khung cuối đã nói điều đó.
Hai file vẫn nằm ở `assets/audio/01s-two-records/` nếu muốn dùng lại.
Vẫn còn 63,6 s nên lời đọc được **tăng tốc 6%** (ffmpeg `atempo=1.06`, giữ cao độ; không thu lại):
`narration-1-6,8-x106.mp3` + `timeline-1-6,8-x106.json` (mốc thời gian chia 1,06). Khung cuối 2,2 s. Tổng 59,9 s.
Ảnh: Harriman (ghi "photo: The Hague, 1965", ảnh Anefo CC0, thay ảnh 1952 nguồn Bettmann ngày 30/11), tòa nhà Majestic cũ (2014). Không có ảnh nào chỉ mặt Xuân Thủy hay Lê Đức Thọ.
Không có ảnh trang báo Tiền Phong (có bản quyền): chỉ chữ trích, kèm nguyên văn tiếng Việt và "our translation".

**Tiêu đề:** Paris, 21 August 1968: two records of one day
(title.py 94/100)

**Mô tả:**
```
August 1968, Paris. A Vietnamese account says the American negotiator threatened more bombing, and was answered. The American cable from that day records a short tea break.

Full video: https://youtu.be/AdSRMW8fdNc

Vietnamese account: Xuân Ba, "Trích đoạn chuyện đánh - đàm Ba Lê (Kỳ cuối)", Tiền Phong, 25 January 2013 (quotations in our translation).
U.S. record: Foreign Relations of the United States, 1964–1968, vol. VI, doc. 334 (Harriman–Vance cable, 21 August 1968). Also checked: vol. VII, docs. 7, 54, 58.

IMAGE SOURCES
Creative Commons:
• The former Hotel Majestic, Avenue Kléber, Paris (photographed 2014): PPR 19, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/), via https://commons.wikimedia.org/wiki/File%3AThe_Peninsula_Paris%2C_23_June_2014.jpg
• W. Averell Harriman, The Hague, 1965: Joost Evers / Anefo, Nationaal Archief, CC0 (https://creativecommons.org/publicdomain/zero/1.0/), via https://commons.wikimedia.org/wiki/File:Minister_Luns_,_Averill_Hariman_(Links)_op_zijn_departement_ontvangen,_Bestanddeelnr_918-1379.jpg
Dates and places of photos are given on screen when they differ from the moment being narrated.

#history #vietnam #parispeacetalks
```

---

## Chỗ chưa chắc (cần chủ kênh quyết)

1. **Câu móc lấy nguyên từ lời đọc nên vài câu đầu còn dựa vào ngữ cảnh**: Short 4 mở bằng "back in Gif-sur-Yvette", Short 6 mở bằng "So, two telegrams."
   Chữ trên màn hình bù phần ngữ cảnh. Nếu muốn câu móc mạnh hơn thì phải thu một câu mới (đã tránh theo yêu cầu).
2. **Short 4 dài 45,7 s**, sát mức tối thiểu 45 s (khung cuối kéo lên 3,6 s). Thêm đoạn 41 (thư Nixon gửi Thiệu) thì thành ~61,5 s, quá 60 s.
3. **Chữ in mới so với video dài** (chỉ thêm tên, chức danh, ngày, không thêm dữ kiện): "Hanoi's negotiator in Paris" cạnh tên Thọ kèm cách đọc "Lay Dook Taw" (Short 1, 2, 3, 6);
   "PARIS · 21 FEBRUARY 1970" ở Short 3 (sources.md dòng 52: FRUS + báo Nghệ An dẫn Lưu Văn Lợi; nhà ở Choisy-le-Roi, ngoại ô Paris);
   "the American name" dưới "Linebacker II"; "Saigon: yes to Kissinger. Not to Thọ." (video dài: "Yes to Kissinger. Not to Thọ.").
4. **Short 2 có ngày 30/4/1975** (chủ đề nhạy cảm theo CLAUDE.md). Giữ cả "Liberation Day / Reunification Day" và "Black April" như video dài, nhưng Short dễ bị chia sẻ rời khỏi ngữ cảnh: bật lọc bình luận trước khi đăng.
5. **Ảnh bàn đàm phán chỉ có bản 500 px**, phóng ra 1080 px nên hơi mờ trên điện thoại (video dài cũng vậy).
6. **Ảnh 1949 có cờ búa liềm.** Luôn kèm chú thích bảo tàng ngay dưới ảnh (đúng quy tắc biểu tượng), nhưng chủ kênh xem lại có muốn dùng ảnh này trong Short 2 (đoạn 95) không.
7. Short 2 và Short 6 lặp câu Kissinger "overturned by force". Lịch trên đã đặt cách nhau. Nếu chỉ muốn 5 Short thì bỏ Short 6.
8. Nhạc nền vẫn là bản tạm tự tổng hợp như video dài. Nếu video dài đổi sang nhạc YouTube Audio Library thì render lại Shorts với cùng nhạc.
9. **Short 7 đọc nhanh hơn 6%** để xuống 59,9 s. Nên nghe lại một lần xem giọng còn điềm tĩnh không; bản tốc độ gốc (63,6 s) dựng lại được bằng `timeline-1-6,8.json`.
10. ~~Ảnh Harriman (o04)~~ Đã xử lý 30/11: nguồn gốc o04 là kho Bettmann (Getty), public domain chỉ theo căn cứ không gia hạn ở Mỹ. Short 7 đổi sang o06 (Anefo 1965, CC0). Video dài vẫn dùng o04 (đã đăng).
