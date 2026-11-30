# Kế hoạch nội dung: các cặp video và tên kênh

Dữ liệu tra ngày 30/11/2026: đọc danh sách video công khai của 16 kênh tham khảo (khoảng 30 video gần nhất
mỗi kênh, bỏ video dưới 7 ngày tuổi) và kết quả tìm kiếm YouTube cho 10 cụm từ. "Gấp 2,6 lần" nghĩa là video
đó có lượt xem gấp 2,6 lần **trung vị của chính kênh đó**, nên so được kênh nhỏ với kênh lớn.
Đây là ảnh chụp tại một thời điểm, không phải dự đoán.

## 1. Cái gì đang chạy ở các kênh tham khảo

| Kiểu video | Ví dụ nổi bật (gấp bao nhiêu lần trung vị kênh) | Bài học cho kênh mình |
|---|---|---|
| **Một khoảnh khắc, một bài nói** | Epic History TV, *Alexander's Speech That Crushed a Mutiny*: 5,9x (4,6 triệu) | Cả video xoay quanh một câu nói hay một buổi họp. Đúng chất kênh đàm phán: một bàn, một câu, một quyết định. |
| **Chuyện ít ai biết, tên gọi lạ** | Feature History, *The Great Toyota War*: 7,9x; Asianometry, *Indonesia's Mega Rice Failure*: 2,7x | Chọn góc hẹp có cái tên gây tò mò thay vì tóm tắt chung chung. |
| **Câu hỏi "Why didn't...?"** | History Matters, *Why didn't Castro try to retake Guantanamo Bay?*: 2,5x; *Why didn't the USA invade North Vietnam?*: 1,6 triệu | Đặt tiêu đề là câu hỏi người xem đã tự thắc mắc. |
| **Nghịch lý** | Historia Civilis, *The Longest Year in Human History*: 3,6x | Mở đầu bằng điều nghe như vô lý. Khớp với quy tắc "15 giây đầu" trong CLAUDE.md. |
| **Thời sự hỏi "vì sao"** | Caspian Report, *Why America keeps losing wars*: 2,6x; Kraut, *Neutrality in Europe after 2022*: 3,7x; PolyMatter, *Russia is Running Out of People*: 3,0x | Chủ đề trung lập giữa các cường quốc đang được quan tâm, đúng với tập H1. |
| **Lịch sử châu Á thời thuộc địa** | Armchair Historian, *Korea Under Japanese Rule*: 1,9x | Khán giả phương Tây có quan tâm tới lịch sử châu Á nếu được kể kỹ. |
| **Bản đầy đủ, ghép nhiều phần** | *Rise of China - All Parts*: 2,7x; *Boer Wars (Full Documentary)*: 1,9x | Sau mỗi series, ghép thành một video dài. Đây là cách tái sử dụng nội dung rẻ nhất. |

## 2. Khoảng trống: nơi kênh mình có thể thắng

| Cụm từ tìm kiếm | Video tiếng Anh tốt nhất | Nhận xét |
|---|---|---|
| le duc tho kissinger | Không có video tiếng Anh nào nổi. Top đầu toàn video **tiếng Việt** (2,6 triệu, 748 nghìn lượt xem) | **Khoảng trống lớn nhất.** Nhu cầu đã được chứng minh, bản tiếng Anh tử tế thì chưa có. |
| paris peace accords 1973 | Tối đa 26 nghìn lượt xem, phần lớn là video ôn thi hoặc tư liệu cũ | Gần như bỏ trống. |
| vietnam bamboo diplomacy | Tối đa 9 nghìn lượt xem (podcast, hãng tin nhà nước) | Chưa ai làm bản giải thích hấp dẫn. |
| why is vietnam friends with america | Rice Degree, *How Vietnam Was Able To Forgive America*: 122 nghìn; Hakim, *Why Does Vietnam Hate The US?*: 88 nghìn | Có nhu cầu thật cho chủ đề quan hệ Việt–Mỹ. |
| battle of bach dang | EZ Sử (bản tiếng Anh) 1,2 triệu; Hồn Thiêng Sử Việt 3,4 triệu; Kings and Generals (Mông Cổ đánh Việt Nam) 850 nghìn | Có nhu cầu nhưng **đã đông**. Cần góc khác: "thắng trận rồi đàm phán". |
| vietnam economy rise | Econ 456 nghìn; The Economist 232 nghìn | Hợp cho tập APEC hoặc Đổi Mới. |
| vietnam war (chung) | Mr. Beat 2,9 triệu; *The Vietnam War Explained In 25 Minutes* 14 triệu | **Quá đông. Tránh** làm tóm tắt chung về chiến tranh Việt Nam. |

**Cảnh báo:** nhiều video tiếng Việt về Lê Đức Thọ dùng tiêu đề kiểu "đè bẹp", "khiến Kissinger bật khóc". Kênh mình
**không** đi theo lối đó: vừa trái nguyên tắc cân bằng, vừa là thứ làm khán giả phương Tây bỏ đi. Một số video tiếng Anh
nổi cũng dùng số liệu giật gân chưa kiểm chứng. Không chép số liệu từ video khác; mọi con số đều phải vào `sources.md`.

## 3. Các cặp video

Mỗi cặp gồm hai video **dẫn qua lại cho nhau** (màn hình kết thúc, thẻ, playlist): một video Việt Nam và một video
thế giới hoặc thời sự cùng chung một câu hỏi. Người xem đến vì chủ đề quen thuộc với họ, rồi được dẫn sang câu chuyện Việt Nam.

| Cặp | Video Việt Nam | Video thế giới / thời sự | Câu hỏi nối hai video | Ưu tiên |
|---|---|---|---|---|
| **C1** | 01 · *The Man Who Refused the Nobel Peace Prize* | *Kissinger's Other Secret Channel* (chuyến đi bí mật sang Trung Quốc năm 1971) | Cùng một người, hai kênh đàm phán bí mật, hai kết quả rất khác nhau | Ra mắt |
| **C2** | 02 · *Madame Bình: The Only Woman at the Table* | *The Women Who Negotiated Peace* (vd. Hiệp định Belfast 1998; cần kiểm chứng) | Những người phụ nữ ở bàn đàm phán thời chiến | Ra mắt |
| **C3** | H1 · *Why Is Vietnam Friends with Both America and Russia?* | *Who Still Sits on the Fence After 2022?* (Ấn Độ, Thổ Nhĩ Kỳ, Việt Nam...) | Nước tầm trung giữ trung lập thế nào khi các cường quốc đối đầu | Ra mắt |
| **C4** | 05 · *Geneva 1954: Won on the Battlefield, Split at the Table* | *Why Is Korea Still Divided but Vietnam Isn't?* | Hai đất nước bị chia đôi, hai kết cục khác nhau | Cao |
| **C5** | 04 · *Fontainebleau 1946: Ho Chi Minh's Last Chance for Peace* | *Versailles 1919: The Petition Nobody Read* (yêu sách của Nguyễn Ái Quốc) | Hai lần Việt Nam gõ cửa phương Tây bằng ngoại giao, đều thất bại | Cao |
| **C6** | *Paris 1973: How Hanoi Won at the Table* | *Doha 2020 vs Paris 1973: Did America Repeat Its Exit?* (thỏa thuận Mỹ–Taliban) | Cách một siêu cường đàm phán để rút quân | Cao (thời sự) |
| **C7** | *Bạch Đằng 1288: Win the War, Then Send the Envoys* | *Why the Mongols Failed in Japan and Vietnam* | Thất bại của đế chế lớn nhất lịch sử và chuyện xảy ra sau chiến thắng | Trung bình |
| **C8** | 06 · *Enemies to Partners: Vietnam and the US, 1995* | *How Japan Became America's Closest Ally* | Từ kẻ thù thành đồng minh: điều gì làm được việc đó | Trung bình |
| **C9** | *From Rationing to Boom: Đổi Mới 1986* | H2 · *Vietnam Hosts APEC 2027* | Từ nền kinh tế bao cấp đến chủ nhà của các nền kinh tế lớn | Đăng sát APEC |
| **C10** | *1979: The War Vietnam Doesn't Talk About* (chiến tranh biên giới) và bình thường hóa với Trung Quốc 1991 | *The Sino-Soviet Split* | Đồng minh cộng sản đánh nhau | Sau (nhạy cảm, cần cân bằng rất kỹ) |

**Shorts cắt từ mỗi cặp**, dạng một câu hỏi và một sự thật:
- "The only man who turned down the Nobel Peace Prize" (C1)
- "She went from a French prison to signing the peace treaty" (C2)
- "Vietnam fought America. Now it's friends with America AND Russia. How?" (C3)
- "Two divided countries. Only one reunited." (C4)

Mọi dữ kiện trong các tiêu đề trên phải được kiểm chứng trong `sources.md` trước khi đăng.

## 4. Thứ tự đăng gợi ý (12 video dài đầu tiên)

| # | Video | Loại |
|---|---|---|
| 1–3 | 01 Nobel · 02 Madame Bình · H1 Mỹ & Nga | Ra mắt cùng lúc |
| 4 | Geneva 1954 | Việt Nam |
| 5 | Korea vs Vietnam | Thế giới (cặp C4) |
| 6 | Doha 2020 vs Paris 1973 | Thời sự (cặp C6) |
| 7 | Fontainebleau 1946 | Việt Nam |
| 8 | Versailles 1919 | Thế giới (cặp C5) |
| 9 | Bạch Đằng 1288 | Việt Nam (phong cách Đông Hồ) |
| 10 | Mongols: Japan vs Vietnam | Thế giới (cặp C7) |
| 11 | Who Still Sits on the Fence After 2022? | Thời sự (cặp C3) |
| 12 | Ghép series The Negotiators thành một video dài | Tái sử dụng |

Nhịp: cứ khoảng 2 video lịch sử thì có 1 video thời sự. Thêm H2 (APEC) khi có lịch hội nghị chính thức.
Mỗi tập **một cấu trúc riêng** (CLAUDE.md): tập này kể theo dòng thời gian, tập kia xoay quanh một câu nói,
tập khác so sánh hai bên.

## 5. Gợi ý tên kênh

Tiêu chí: tiếng Anh, ngắn, dễ nhớ; không bó hẹp vào Việt Nam (vì còn lịch sử thế giới và thời sự);
nói lên góc nhìn "nước nhỏ đàm phán với siêu cường".

| Tên | Ý nghĩa | Handle trên YouTube (kiểm tra 30/11/2026) |
|---|---|---|
| **The Weaker Hand** | Thuật ngữ đàm phán, "cầm bài yếu hơn". Khớp chính xác với câu chủ đề của kênh. | @TheWeakerHand: trống |
| **The Negotiating Table** | Rõ ràng, ai cũng hiểu kênh nói về gì. Hơi chung chung. | @TheNegotiatingTable: trống |
| **The Small Nation Playbook** | Rất đúng chủ đề, nhưng dài và hơi giống kênh kinh doanh. | @TheSmallNationPlaybook: trống |
| **Outplayed** | Ngắn, mạnh, hợp với tiêu đề kiểu "How X outplayed Y". | @Outplayed: trống (@OutplayedHistory đã có người dùng) |
| **The Bamboo Table** | Gợi "ngoại giao cây tre" và bàn đàm phán; có chất Việt Nam. Có thể khó hiểu với người chưa biết. | @TheBambooTable: trống |
| **Underdog Diplomacy** | Dễ hiểu, nhưng chữ "underdog" hơi mang tính đánh giá. | @UnderdogDiplomacy: trống |
| ~~Table of Giants~~, ~~The Back Channel~~, ~~The Long Game~~ | | Đã có người dùng |

**Đã chốt (30/11/2026): The Weaker Hand.** theweakerhand.com và weakerhand.com chưa ai đăng ký (kiểm tra RDAP 30/11/2026); thenegotiatingtable.com và thebambootable.com đã có người đăng ký. Câu giới thiệu kênh: *"How small nations negotiate with superpowers, and sometimes win."*
Tên này dùng được cho cả Việt Nam, lịch sử thế giới và thời sự, và nghe như tên một chương trình tài liệu.

"Trống" nghĩa là trang `youtube.com/@tên` trả về 404 lúc kiểm tra, không đảm bảo vẫn đăng ký được. Trước khi chốt, kiểm tra
lại handle, tên miền và mạng xã hội cùng lúc, và tìm xem tên đã có ai đăng ký nhãn hiệu chưa.

## Nguồn dữ liệu
- Trang video công khai của: Kings and Generals, OverSimplified, The Armchair Historian, Simple History, Epic History TV,
  Historia Civilis, RealLifeLore, Caspian Report, Johnny Harris, Asianometry, History Matters, PolyMatter, TLDR News Global,
  Feature History, BazBattles, Kraut.
- Kết quả tìm kiếm YouTube cho: vietnam bamboo diplomacy, why is vietnam friends with america, le duc tho kissinger,
  paris peace accords 1973, battle of bach dang, vietnam china war 1979, dien bien phu, vietnam history documentary,
  how vietnam beat, vietnam economy rise.
