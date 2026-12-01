# Tập 02: bộ thông tin đăng YouTube

**Trạng thái (01/12/2026):** chủ kênh đã duyệt bản nháp (cổng 3). Sẵn sàng đăng sau khi chủ kênh xem lại thumbnail (mục "Còn thiếu").

**Tiêu đề + thumbnail khi đăng:** cặp A, rồi chạy A/B test 3 cặp A, B, C (mục "A/B test" bên dưới).
**Thumbnail:** out/ep02-thumb-A.png, out/ep02-thumb-B.png, out/ep02-thumb-C.png (Remotion: `Ep02ThumbA/B/C`,
`remotion/src/episodes/ep02/Thumbnail.tsx`). Khuôn mặt: ảnh bà Bình, Bucharest 1971 (a08, bắt buộc ghi nguồn
"The National Museum of Romanian History", đã có trong mô tả); C thêm chữ ký của bà trên Hiệp định (a06, public domain).
Không ghi nơi, năm trên thumbnail vì ảnh chụp năm 1971 ở Bucharest.
**Video:** out/ep02-final.mp4 (20:23, xuất 01/12/2026 với nhạc thật; nhịp hình 93%, phút đầu 100%)
**Nhạc nền:** YouTube Audio Library, không cần ghi công: "Pulsar", "Red Shift", "Singularity" (The Grey Room / Density & Time); xem assets.csv, music.json
**Phụ đề:** episodes/02-nguyen-thi-binh/02-nguyen-thi-binh.en.srt (English)
**Danh mục:** Education · **Ngôn ngữ video:** English · **Dành cho trẻ em:** Không
**Nội dung có sự thay đổi / tổng hợp (altered or synthetic content):** Không (không có cảnh AI; giọng đọc tổng hợp có giấy phép thương mại, không mô phỏng người thật)
**Tag:** Nguyen Thi Binh, Madame Binh, Paris Peace Accords, Paris peace talks, Provisional Revolutionary Government, Viet Cong, National Liberation Front, Vietnam War, Vietnam history, Kissinger, Le Duc Tho, diplomacy history

## Còn thiếu trước khi đăng
1. ~~Nhạc nền thật~~: xong 01/12/2026 (3 bài YouTube Audio Library, không cần ghi công).
2. **Thumbnail:** đã làm 3 bản (A, B, C); chủ kênh xem lại trước khi tải lên.
3. **Chủ đề nhạy cảm:** tập có VNCH và tranh cãi về bản chất CPCMLT. Bật kiểm duyệt bình luận (đã bật Nghiêm ngặt từ tập 01), xem lại danh sách từ khóa chặn.

## A/B test (YouTube Studio → "Test & compare" / "Thử nghiệm và so sánh")

Thử **3 cặp tiêu đề + thumbnail** (tối đa của YouTube là 3 phương án). Mỗi thumbnail viết cho đúng tiêu đề của nó, không lặp chữ
với tiêu đề (đã soát bằng `.claude/skills/yt-package/title.py` và `tools/title_patterns.py`):

| | Tiêu đề | Thumbnail | Chữ thumbnail (đỏ) | Điểm tiêu đề |
|---|---|---|---|---|
| **A** (mặc định) | Vietnam 1973: The Only Woman at the Paris Peace Table | out/ep02-thumb-A.png | 2 SIDES OR **4?** + bàn tròn bốn ghế | 98 |
| **B** | Vietnam 1973: Who Was Madame Binh Really Speaking For? | out/ep02-thumb-B.png | THE **ONLY** WOMAN | 100 |
| **C** | Vietnam 1973: Four Signatures, Two Pages, One Woman | out/ep02-thumb-C.png | **NOT** RECOGNIZED + chữ ký 1973 | 98 |

Cách làm (thao tác tay trên Studio; giao diện có thể đổi, làm theo chữ trên màn hình):
1. Đăng hoặc lên lịch với cặp **A** (tiêu đề A, thumbnail A).
2. Studio → video → **Test & compare** → chọn thử **tiêu đề và thumbnail** (cặp). Nhập cặp B và C.
   Nếu Studio của kênh chỉ có thử thumbnail: thử 3 thumbnail A, B, C với tiêu đề A (thumbnail B, C vẫn hợp với tiêu đề A).
3. Không sửa video, mô tả trong lúc đang thử, để kết quả không bị lẫn.
4. Để YouTube chạy tới khi tự báo kết quả (thường vài ngày tới khoảng 2 tuần). YouTube chọn theo **thời gian xem**, không phải CTR.
   Kết quả "không khác biệt rõ" thì giữ A.
5. Ghi kết quả (phương án thắng, tỉ lệ, ngày) vào mục "Kết quả A/B" và vào `docs/packaging-review-*.md` để dùng cho tập sau.

**Lưu ý nội dung:** cả 3 cặp đều đúng với video (không nói quá). Mô tả không phụ thuộc phương án nào thắng.

### Kết quả A/B
(chưa chạy)

## Mô tả video (2 dòng đầu là phần hiện trên kết quả tìm kiếm và trước "...more"; dán nguyên khối, 4390 ký tự / 5000)

```
Nguyễn Thị Bình (Madame Binh) was the only woman among the four foreign ministers who signed the 1973 Paris Peace Accords on Vietnam. She signed for the Provisional Revolutionary Government, formed by the National Liberation Front (the Viet Cong) and its allies.
This documentary follows her four years at the Paris peace talks and the question each side answered differently: who was she speaking for? Told through U.S. records, her own words, and accounts from Washington, Saigon and Hanoi.

CHAPTERS
0:00 The Only Woman at the Table
0:45 The granddaughter
3:18 The shape of the table
6:40 A new name
8:19 Seven points
13:22 Two signature pages
15:59 The answers that came later
19:44 How many sides

MAIN SOURCES
• Foreign Relations of the United States 1964–1968 vol. VII and 1969–1976 vols. VI, VII, IX, XLII (U.S. Department of State): history.state.gov
• Statements and recollections of Nguyễn Thị Bình: Bulletin d'information du GRP (January 1973, our translation from the French); her memoir "Gia đình, bạn bè và đất nước" (2012) and interviews, as quoted on screen
• Trương Như Tảng (Truong Nhu Tang), "The Myth of a Liberation", The New York Review of Books, 21 October 1982

Quotes are shown with their source. Translations from Vietnamese and French are our own unless noted.

IMAGE CREDITS

• Avenue Kléber, Paris · photographed 2014: PPR 19, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/), via https://commons.wikimedia.org/wiki/File%3AThe_Peninsula_Paris%2C_23_June_2014.jpg
• Lycée Sisowath, Phnom Penh · photographed 2026: Paul2520, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), via https://commons.wikimedia.org/wiki/File:Lycée_Sisowath_secondary_school_(Phnom_Penh).jpg
• A shelter in a village, South Vietnam, 1966: USMC History Division (John T. Dyer Collection), CC BY 2.0 (https://creativecommons.org/licenses/by/2.0/), via https://commons.wikimedia.org/wiki/File:Bomb_Shelter,_Montagnard_Village,_1966_(49716194741).jpg
• Lộc Ninh, 13 March 1973: a Front member hands clothes to a released prisoner; the Front's flag behind: SSGT Richard S. Hiwa, U.S. Army, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/), via https://commons.wikimedia.org/wiki/File:Female_VC_gives_uniform_to_newly_returned_PW,_Loc_Ninh,_13_March_1973.jpg
• Rue Darthé, Choisy-le-Roi · photographed 2022: Chabe01, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/), via https://commons.wikimedia.org/wiki/File:Rue_Darth%C3%A9_-_Choisy-le-Roi_%28FR94%29_-_2022-04-07_-_1.jpg
• A copy of the agreement on display, National Air and Space Museum · photographed 2017: Sanjay Acharya, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/), via https://commons.wikimedia.org/wiki/File:Vietnam_Peace_Treaty_1973.jpg
• Independence Palace, Saigon (today Reunification Hall) · photographed 2013: Diego Delso, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/), via https://commons.wikimedia.org/wiki/File%3APalacio_de_la_Reunificaci%C3%B3n%2C_Ciudad_Ho_Chi_Minh%2C_Vietnam%2C_2013-08-14%2C_DD_07.JPG
• Hanoi, January 1966: after a medal ceremony, with Soviet officials: Union of Soviet veterans in Vietnam (N. N. Kolesnik), CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/), via https://commons.wikimedia.org/wiki/File:После_вручения_боевых_наград_Родины,_Ханой,_январь_1966.jpg
• Nguyễn Thị Bình, Bucharest, 1971: The National Museum of Romanian History, via https://commons.wikimedia.org/wiki/File:Nguyễn_Thị_Bình_&_Nicolae_Ceaușescu_meeting_(1971).jpg
• A factory in Hanoi, 1971: The National Museum of Romanian History, via https://commons.wikimedia.org/wiki/File:Ceaușescu_at_a_factory_in_Hanoi_(1971).jpg
• Haiphong harbour, 1971: The National Museum of Romanian History, via https://commons.wikimedia.org/wiki/File:Plecarea-din-portul-Haiphong_(1971).jpg
• Hanoi, November 2008: President's Secretariat, Government of India, via https://commons.wikimedia.org/wiki/File:The_President,_Smt._Pratibha_Devisingh_Patil,_with_the_members_of_Vietnam_Women%27s_Union_at_Hanoi,_Vietnam_on_November_26,_2008.jpg

Public-domain images (U.S. National Archives, U.S. Army, U.S. Navy, U.S. Marine Corps, White House) are not listed individually. Dates and places of photos are given on screen when they differ from the moment being narrated.

The Weaker Hand: how small nations negotiate with superpowers, and sometimes win.
```

## Đã lên lịch (01/12/2026, bản sửa)

- **Video đang lên lịch: https://youtu.be/JDxbqjSwcbo** (tệp `out/ep02-final-v2.mp4`) · công khai lúc **00:00 ngày 2/12/2026 (GMT+7)**
  = 12:00 ET 1/12 (chủ kênh chọn "0:00 đêm nay")
- Bản trước https://youtu.be/9lRYBieWmqY (`out/ep02-final.mp4`) đã chuyển **Riêng tư** lúc 22:15 (chủ kênh duyệt): fact-checker soát chữ
  trên màn hình thấy 4 nhãn ngày/nơi đặt trên ảnh chụp lúc khác, nơi khác (vd. "98 · Hero of Labour 2025" trên ảnh 2008). Chưa xóa.
- Đã điền (chép bằng "Dùng lại thông tin" từ bản trước, rồi kiểm lại): tiêu đề A, mô tả, 12 tag, ngôn ngữ Tiếng Anh (Vương quốc Anh),
  danh mục Giáo dục; thumbnail A; không dành cho trẻ em; không có nội dung trả tiền; "Sử dụng AI: Không" (không có người thật
  nói/làm điều họ không làm, không sửa cảnh quay thật, không cảnh dựng trông như thật, không nhạc AI; giọng đọc tổng hợp không mô
  phỏng người thật); phụ đề tiếng Anh (SRT)
- Kiểm tra bản quyền: bản trước "không phát hiện vấn đề"; bản sửa đang chờ YouTube xử lý (cùng nội dung hình ảnh, nhạc)
- **Chưa làm (cần chủ kênh):** A/B test (Studio đòi "xác minh một lần" để dùng tính năng nâng cao). Đường link trong mô tả
  chưa bấm được cho tới khi xác minh, nhưng vẫn hiện dạng chữ (đủ cho ghi công CC)
