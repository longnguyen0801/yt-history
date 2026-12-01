# Tập 02: bộ thông tin đăng YouTube

**Trạng thái (01/12/2026):** chủ kênh đã duyệt bản nháp (cổng 3). **Chưa đăng được** cho tới khi xong 3 việc ở mục "Còn thiếu".

**Tiêu đề khi đăng:** A, và chạy A/B test với B, C (mục "A/B test tiêu đề" bên dưới).
**Chữ thumbnail (một bản, dùng chung cho cả 3 tiêu đề):** 2 SIDES OR 4?

**Thumbnail:** chưa làm (cần ảnh thật có giấy phép của bà Bình: hiện chỉ có a08 Bucharest 1971, a09 Hà Nội 2008)
**Video:** out/ep02-final.mp4 (chưa xuất; bản nháp đã duyệt: out/ep02-full-draft.mp4, 20:23)
**Phụ đề:** episodes/02-nguyen-thi-binh/02-nguyen-thi-binh.en.srt (English)
**Danh mục:** Education · **Ngôn ngữ video:** English · **Dành cho trẻ em:** Không
**Nội dung có sự thay đổi / tổng hợp (altered or synthetic content):** Không (không có cảnh AI; giọng đọc tổng hợp có giấy phép thương mại, không mô phỏng người thật)
**Tag:** Nguyen Thi Binh, Madame Binh, Paris Peace Accords, Paris peace talks, Provisional Revolutionary Government, Viet Cong, National Liberation Front, Vietnam War, Vietnam history, Kissinger, Le Duc Tho, diplomacy history

## Còn thiếu trước khi đăng
1. **Nhạc nền thật:** video đang dùng nhạc tạm tự tổng hợp (`remotion/public/music/temp-ambient-20min.mp3`). Chủ kênh chọn một bài
   trong YouTube Audio Library (tải về, ghi tên bài vào assets.csv), rồi đổi `MUSIC` trong `remotion/src/episodes/ep02/Ep02.tsx` và xuất bản cuối.
2. **Làm thumbnail** chữ "2 SIDES OR 4?" (dùng chung cho A/B test tiêu đề) với ảnh thật có giấy phép của bà Bình.
3. **Chủ đề nhạy cảm:** tập có VNCH và tranh cãi về bản chất CPCMLT. Bật kiểm duyệt bình luận (đã bật Nghiêm ngặt từ tập 01), xem lại danh sách từ khóa chặn.

## A/B test tiêu đề (YouTube Studio → "Test & compare" / "Thử nghiệm và so sánh")

Thử **chỉ tiêu đề**, giữ **một thumbnail** ("2 SIDES OR 4?"), để biết chắc khác biệt đến từ tiêu đề. Đủ 3 phương án, đã soát
bằng `.claude/skills/yt-package/title.py` (cả 3 không lặp chữ với thumbnail) và `tools/title_patterns.py`:

| | Tiêu đề | Ký tự | Điểm | Thử điều gì |
|---|---|---|---|---|
| **A** (mặc định) | Vietnam 1973: The Only Woman at the Paris Peace Table | 53 | 98 | Tên tập; "người phụ nữ duy nhất" là điểm tò mò chính |
| **B** | Vietnam 1973: Who Was Madame Binh Really Speaking For? | 54 | 100 | Câu hỏi mở, đúng câu hỏi trung tâm của tập; nhưng người xem nước ngoài chưa biết "Madame Binh" |
| **C** | Vietnam 1973: Four Signatures, Two Pages, One Woman | 51 | 98 | Ba con số cụ thể, đúng chi tiết hai trang chữ ký |

Cách làm (thao tác tay trên Studio; giao diện có thể đổi, làm theo chữ trên màn hình):
1. Đăng hoặc lên lịch với tiêu đề **A**.
2. Studio → video → mục tiêu đề hoặc thumbnail → **Test & compare** → chọn thử **tiêu đề** (nếu Studio của kênh chưa có thử tiêu đề,
   chỉ có thử thumbnail, thì để A và ghi lại vào đây; thử thumbnail sau khi có bản thứ hai).
3. Nhập B và C. Không sửa video, thumbnail hay mô tả trong lúc đang thử, để kết quả không bị lẫn.
4. Để YouTube chạy tới khi tự báo kết quả (thường tới khoảng 2 tuần). YouTube chọn theo **thời gian xem**, không phải CTR,
   nên tiêu đề hút click nhưng làm người xem bỏ sớm sẽ không thắng. Kết quả "không khác biệt rõ" thì giữ A.
5. Ghi kết quả (phương án thắng, tỉ lệ, ngày) vào mục "Kết quả A/B" dưới đây và vào `docs/packaging-review-*.md` để dùng cho tập sau.

**Lưu ý nội dung:** cả 3 tiêu đề đều đúng với video (không nói quá). Mô tả, thumbnail không phụ thuộc tiêu đề nào thắng.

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
