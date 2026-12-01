# Thẻ chỉ huy (CommanderScenes): ảnh, nguồn, câu trích

Soạn 1/12/2026. File này chỉ **đề xuất** dòng cho `assets.csv` và `sources.md`; chưa chép vào hai file đó (agent khác đang giữ).
Code: `remotion/src/components/battle3d/cards/CommanderCard.tsx`, `remotion/src/episodes/b01/demo/CommanderScenes.tsx`
(`COMMANDER_FRAMES` = 299 khung, khoảng 10 giây, 3 thẻ x 3,5 giây, chồng 8 khung).

## Tóm tắt từng người

| Người | Ảnh | Độ chắc giấy phép | Câu trích |
|---|---|---|---|
| Võ Nguyên Giáp | Ricardo Stuckert (PR/Agência Brasil), Hà Nội 10/7/2008, hiện đen trắng, chú thích "Photographed in 2008" | **Khá chắc.** Agência Brasil là hãng tin nhà nước Brazil, cả trang ghi giấy phép CC BY (bản lưu Wayback 14/5/2008: "CC Atribuição 2.5 Brasil"; Commons ghi CC BY 3.0 BR). Trang gốc của ảnh đã chết và Wayback chỉ lưu bản chuyển hướng, nên không xem được trang gốc của riêng ảnh này | Có: hồi ký của chính ông, bản tiếng Anh của NXB Thế Giới 1992, tr. 45 (đã đọc trên archive.org) |
| Henri Navarre | **Không có**: khung bóng người "photo not yet licensed" | | Không (chưa đọc được *Agonie de l'Indochine*) |
| Christian de Castries | **Không có**: khung bóng người "photo not yet licensed" | | Không (không tìm được văn bản do chính ông viết mà đọc được) |

Bố cục ba thẻ giống hệt nhau. **Lưu ý cân bằng:** chỉ thẻ Giáp có ảnh và câu trích. Nếu chủ kênh thấy lệch, xóa `quote` của Giáp trong
`CommanderScenes.tsx` để ba thẻ cùng không có câu trích. Ảnh Giáp chụp năm 2008 (ông 96 tuổi), không phải năm 1954.

## Ảnh đã xét và bị loại

Quy tắc dùng: `docs/archives.md` (ảnh Commons phải truy được tới kho gốc; ảnh hãng tin có bản quyền; ảnh VNDCCH còn bản quyền;
ECPAD phải trả phí; không mua ảnh, không xin phép).

**Võ Nguyên Giáp**
- `Mr. Vo Nguyen Giap.jpg` (1957), `Vo Nguyen Giap 1951.jpg`, `Vo Nguyen Giap2.jpg` (1949), `Vo Nguyen Giap4.jpg` (1954),
  `Vo Nguyen Giap, Philippe Leclerc, Hanoi street, March 1946.jpg`: nguồn là blog hoặc báo Việt Nam (kenh14, baomoi, qdnd), tác giả
  không rõ, ảnh VNDCCH: **loại** (có thể còn bản quyền theo luật Việt Nam).
- `Ho Chi Minh and Vo Nguyen Giap (1945).jpg`: Võ An Ninh (mất 2009): **loại**.
- `Đảng Ủy và cũng là Ban chỉ huy Mặt trận.jpg`: ghi TTXVN: **loại** (TTXVN có bản quyền).
- `Members of the Viet Minh.jpg` (khoảng 1950, trong tài liệu CIA): văn bản CIA là public domain nhưng ảnh bên trong có thể chép từ
  nguồn Việt Minh, không rõ ai chụp: **loại** vì nghi ngờ.
- Ảnh OSS 1945 (`Ho Chi Minh (third from left standing) and the OSS in 1945.jpg`, các ảnh Patti): Commons ghi "US Army", nhưng các nơi
  khác ghi nguồn khác nhau (bộ sưu tập riêng của Defourneaux, "courtesy of David Thomas", bộ sưu tập Patti ở Đại học Central Florida).
  Cũng là ảnh nhóm, Giáp nhỏ và là năm 1945: **loại**.
- `После вручения боевых наград Родины, Ханой, январь 1966.jpg`: CC BY-SA 3.0, có vé VRT 2013011810008781 của Hội cựu chiến binh Nga
  ở Việt Nam. Giấy phép có vẻ ổn nhưng không rõ ai chụp, và mặt Giáp chỉ khoảng 90 px: **không dùng cho thẻ**, có thể giữ làm dự phòng.
- `Vo Nguyen Giap, Vietminh forces, 1944.jpg` (chép từ sách Chesneaux, Berlin 1963): tác giả không rõ: **loại**.

**Henri Navarre**
- `Henri Navarre of Indochina.png`: bìa TIME 28/9/1953 (tranh vẽ bìa); chính Commons ghi nguồn "Unclear"; TIME thường gia hạn bản quyền:
  **loại**.
- Đã tìm trên NARA catalog (từ khóa Navarre, Navarre Indochina): không có ảnh chân dung ông. Ảnh trên Bridgeman là ảnh thương mại.
- Chưa tìm được: Library of Congress (chặn truy cập tự động), ECPAD (trả phí).

**Christian de Castries**
- `Dien Bien Phu001.jpg`: chép từ sách Karnow 1983, tác giả không rõ (có thể là ảnh ECPAD hoặc hãng tin): **loại**.
- `Opération Castor Cogny de Castrie 05781.jpg`: ảnh chụp lại tấm ảnh ECPAD trong triển lãm, người tải lên tự gắn CC0: **loại**.
- Ảnh BnF/Gallica 1934 (Agence Rol, Agence Meurisse: trung úy de Castries thi cưỡi ngựa): ảnh public domain, nhưng **Gallica thu phí khi
  dùng cho mục đích thương mại** ("La réutilisation commerciale de ces contenus est payante"), mà kênh có kiếm tiền; lại là ảnh 20 năm
  trước trận đánh: **loại**.

Hướng tìm tiếp nếu muốn có ảnh cho hai thẻ phía Pháp: Library of Congress (bộ New York World-Telegram & Sun, chỉ ảnh do phóng viên của
báo chụp), NARA RG 111/306 (ảnh Navarre gặp tướng O'Daniel năm 1953), Bundesarchiv (chỉ ảnh đã tặng Commons).

## (a) Dòng đề xuất cho `assets.csv`

```csv
file,description,source_url,creator,license,checked_date,used_in_shot
battle3d/photos/giap_2008_agenciabrasil_stuckert.jpg,"Võ Nguyên Giáp, Hà Nội, 10/7/2008 (ảnh màu gốc, hiện đen trắng, cắt cận mặt). Chú thích trên hình: ""Photographed in 2008"". Trang giấy phép lưu cạnh ảnh: giap_2008_commons_filepage.html, giap_2008_commons_template_agencia_brasil.html, giap_2008_agenciabrasil_homepage_2008_wayback.html",https://commons.wikimedia.org/wiki/File:Vo_Nguyen_Giap_2008.jpg (gốc: http://www.agenciabrasil.gov.br/media/imagens/2008/07/10/10072008g00012.jpg/view; trang gốc đã chết),Ricardo Stuckert / PR / Agência Brasil,"CC BY 2.5 BR (chân trang Agência Brasil tháng 5/2008, bản Wayback); Commons ghi CC BY 3.0 BR. Bắt buộc ghi tác giả: trên hình và trong mô tả video",2026-12-01,CommanderScenes thẻ 1
(chưa có) Henri Navarre,"Khung bóng người ""photo not yet licensed"": chưa có ảnh nào có giấy phép mở truy được tới kho gốc",,,,2026-12-01,CommanderScenes thẻ 2
(chưa có) Christian de Castries,"Khung bóng người ""photo not yet licensed"": chưa có ảnh nào có giấy phép mở truy được tới kho gốc",,,,2026-12-01,CommanderScenes thẻ 3
```

## (b) Dòng đề xuất cho `sources.md`

Ký hiệu giống `sources.md`: SC sơ cấp, TC thứ cấp; bên: VNDCCH, Pháp, Mỹ.

| # | Mức | Dữ kiện trên thẻ | Nguồn 1 | Nguồn 2 | Ghi chú | Trạng thái |
|---|---|---|---|---|---|---|
| K1 | C (ngoại lệ: lời của chính người nói) | Câu trích của Giáp: "That day, I made the most difficult decision I had ever had to make" (14 từ; câu gốc còn tiếp "...in my time as commander-in-chief") | Võ Nguyên Giáp, *Dien Bien Phu: The Most Difficult Decision, and Other Writings*, Hà Nội: The Gioi Publishers, 1992, tr. 45 (SC, VNDCCH, hồi ký; bản tiếng Anh của chính NXB, không ghi người dịch; **đã mở** bản quét: https://archive.org/details/dien-bien-phu-the-most-difficult-decision-and-other-writings) | — | Bối cảnh trong sách: quyết định hoãn trận đánh, đổi từ "đánh nhanh thắng nhanh" sang "đánh chắc tiến chắc", sáng 26/1/1954 (sách ghi "On the morning of January 26, 1954"). Nguồn ghi rõ trên màn hình. Không phải bản dịch của kênh nên không cần "our translation"; nên ghi "publisher's English edition". Nên đối chiếu thêm câu tiếng Việt trong *Điện Biên Phủ – Điểm hẹn lịch sử* nếu đọc lời | Đạt (ngoại lệ C) |
| K2 | V | Giáp: General; Commander-in-chief, Vietnam People's Army | FRUS 1952–1954, tập XIII phần 1, danh sách nhân vật: "Vo Nguyen Giap, Minister of Defense and Vice Premier of the Democratic Republic of Vietnam; Commander in Chief of the People's Army of Vietnam" (Mỹ, **đã mở**) https://history.state.gov/historicaldocuments/frus1952-54v13p1/persons | Britannica, "Vo Nguyen Giap" (TC, **đã mở**): chiến thắng Điện Biên Phủ 7/5/1954 | | Đạt V |
| K3 | V | Navarre: General; Commander-in-chief, French Union forces in Indochina (5/1953 – 6/1954) | FRUS 1952–1954, tập XIII phần 1, danh sách nhân vật: "Navarre, Général Henri, Commander in Chief of French Union Forces in Indochina, May 1953–June 1954" (Mỹ, **đã mở**) | — | Thiếu nguồn phía Pháp: *Agonie de l'Indochine* (1956) chưa đọc được | Đạt V |
| K4 | V | de Castries: "Colonel (later general)"; chỉ huy lực lượng Liên hiệp Pháp tại Điện Biên Phủ | FRUS 1952–1954, tập XIII phần 1, danh sách nhân vật: "De Castries, Colonel Christian (later Général), Commander of French Union forces at Dien Bien Phu" (Mỹ, **đã mở**) | — | FRUS chỉ ghi "later Général", không ghi ngày. Thẻ viết theo đúng FRUS. Muốn ghi "promoted during the siege" thì cần thêm nguồn có ngày phong tướng | Đạt V |
| K5 | — | Cách đọc "Vaw Nwen Zahp" | Theo quy ước của kênh ("Nwen" cho Nguyễn, xem tập 01, 02) | — | Đề xuất; chủ kênh nghe lại | Chờ duyệt |
