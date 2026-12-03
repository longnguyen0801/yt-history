# b03 · Điện Biên Phủ → Genève 1954: dàn ý (bản 1, 4/12/2026)

Chủ kênh chọn chủ đề 3/12/2026 ("ok làm dàn ý đi"), yêu cầu **10–15 phút**, ngắn hơn b02 (25:17).

Tên làm việc (tiếng Anh, chưa chốt): **"Won in the Valley, Split at the Table: Điện Biên Phủ and Geneva 1954"**.
Phương án khác: "Why Did Vietnam Win Điện Biên Phủ and Still Get Split in Two?" (câu hỏi "why", hợp lượt tìm).
Chạy `yt-package` khi có kịch bản.

- **Dạng:** phim tài liệu 3D + bản đồ + ảnh tư liệu, tiếng Anh, **12–13 phút**, khoảng **1.750–1.850 từ** lời đọc liên tục
  (giọng không ngắt; bản đồ chuyển động luôn đọc hướng đi).
- **Tỉ lệ hình dự kiến:** 3D khoảng 40% (dùng lại phần lớn bản dựng thử Điện Biên Phủ), bản đồ khoảng 25%, ảnh tư liệu thật khoảng 35%.
  Khác b02: ít 3D hơn, nhiều bàn đàm phán và bản đồ hơn.
- **Chia 3 phần, mỗi phần khoảng 4–4,5 phút** (mỗi phần một composition, render, duyệt riêng rồi ghép, như b02).

## Quy tắc chủ kênh đã chốt, áp dụng cho tập này (bắt buộc)
- **Bảng lỗi R1–R18** trong `CLAUDE.md` của worktree này (mục "Mistakes that came back") là cổng cứng. Mọi brief gửi agent dựng 3D,
  đạo diễn, checker phải nêu bảng này + nhật ký lỗi và mục "Air war scenes" trong `.claude/skills/battle-3d/SKILL.md`; agent xác nhận
  từng cổng trong báo cáo. Riêng tập này để ý: R1 tay cầm đúng chỗ (kéo pháo, đẩy xe thồ, lái xe GM 100), **R2 quân phục và trang bị
  1954 của từng bên phải có nguồn** (Liên hiệp Pháp, Việt Minh; đoàn GM 100 ở Tây Nguyên khác lính dù ở Điện Biên Phủ), R3 khung đủ sáng,
  R15 không lặp cảnh, **R18 mỗi cảnh là một hành động có nguồn gắn với câu đọc** (không cảnh "chỉ có xe chạy").
- **Lời đọc liên tục**, chia phần (ở đây 3 phần, mỗi phần khoảng 4–4,5 phút), mỗi phần một composition, sửa từng phần rồi ghép;
  **bản đồ chuyển động luôn đọc hướng đi**, hướng có nguồn hoặc ghi "approximate".
- **Bản đồ:** "East Sea", "Hoàng Sa (Vietnam)", "Trường Sa (Vietnam)"; dùng `warRoomMap.tsx` (f204b0b); soát nhãn trước khi gửi bản nháp.
- **Chất lượng 3D:** người có mặt mũi, không như ma-nơ-canh; máy quay mượt; địa hình thật; âm thanh 4 lớp.
- **Render:** vòng duyệt = bản standard 1080p + bản thu nhỏ 720p để gửi; bản `high` chỉ một lần mỗi phần sau khi chủ kênh duyệt hết các phần.
- **Tự soát trước khi gửi:** checker agent + so với đối thủ (MadeUnseen, Yarnhub, `docs/competitor-*.md`), sửa, rồi mới gửi chủ kênh (R14).
- **Nếu các phần làm song song ở nhiều worktree:** một bản CLAUDE.md + SKILL chuẩn ở worktree điều phối, các phiên khác đọc theo đường dẫn
  tuyệt đối, ghi bài học vào INBOX `rules-sync.md`, báo lỗi chéo cho nhau.
- **Mỗi thay đổi hay bài học mới** ghi vào `.claude/skills/battle-3d/SKILL.md` (và CLAUDE.md nếu là quy tắc chung) ngay trong lượt đó.
- Chỉ ảnh có giấy phép mở, không mua, không xin phép; ảnh hãng tin loại kể cả khi Commons ghi PD.

## Câu hỏi trung tâm
Tháng 5/1954, Việt Minh thắng trận lớn nhất của cuộc chiến. Mười tuần sau, ở Genève, họ ký một văn bản cho họ chưa tới
một nửa đất nước. **Vì sao bên thắng trên chiến trường lại chấp nhận ít hơn trên bàn đàm phán?**
Kênh không trả lời thay; trình bày lý lẽ và văn bản của từng bên.

## Cấu trúc riêng: "đường kẻ trên bản đồ"
Mỗi chương kết thúc bằng **một đường kẻ trên cùng một tấm bản đồ Việt Nam** (kiểu phòng tác chiến, `WarRoomMap`):
đường hào quanh lòng chảo → mặt trận các phía đang đề nghị khi bước vào hội nghị → vĩ tuyến 13 (đề nghị của VNDCCH) và vĩ tuyến 18 (đề nghị
của Pháp) → vĩ tuyến 17 → đường ranh giới trên mặt đất (sông Bến Hải). Đường đang được kể là **thứ đỏ duy nhất** trên khung.
Cấu trúc này khác b02 (hai đồng hồ) và tập 01, 02 (dòng thời gian ảnh tư liệu).
Bản đồ có biển: ghi **"East Sea"**, **"Hoàng Sa (Vietnam)"**, **"Trường Sa (Vietnam)"** (CLAUDE.md, 3/12/2026).

## Các bên và nguồn gốc cần có (CLAUDE.md quy tắc 4)
| Bên | Nguồn sơ cấp dự kiến | Ghi chú |
|---|---|---|
| VNDCCH (Phạm Văn Đồng) | Văn kiện, tuyên bố của đoàn VNDCCH tại hội nghị; hồi ký người trong đoàn; *Lịch sử Bộ Ngoại giao*/sử chính thức | `[CẦN TÌM]` bản có thể đọc được |
| Pháp (Bidault, rồi Mendès France) | Diễn văn nhậm chức của Mendès France ở Quốc hội (hạn 20/7); *Documents diplomatiques français* 1954 | Gallica/Assemblée nationale |
| Quốc gia Việt Nam (Bảo Đại; đoàn Trần Văn Đỗ) | Tuyên bố phản đối ngày 21/7 của đoàn Quốc gia Việt Nam (có trong văn kiện hội nghị) | |
| Mỹ (Dulles, rồi Bedell Smith) | **FRUS 1952–1954, tập XVI (Genève)**; tuyên bố đơn phương của Mỹ 21/7 | public domain |
| Trung Quốc (Chu Ân Lai) | Tài liệu Bộ Ngoại giao Trung Quốc giải mật (bản dịch của Wilson Center / CWIHP) | ghi người dịch |
| Liên Xô (Molotov), Anh (Eden) | Biên bản các phiên họp; hồi ký Eden *Full Circle* (nếu đọc được) | Anh, Liên Xô đồng chủ tịch |
| Pháp ở chiến trường; Việt Minh ở chiến trường | Đã có trong `episodes/b01-dien-bien-phu/sources.md` (mã G, T, R) | dùng lại |

## Rủi ro nhạy cảm (báo trước để soát kỹ)
1. **Vai trò của Trung Quốc ở Genève.** Năm 1979, giữa chiến tranh biên giới, Việt Nam công bố Sách Trắng cáo buộc Trung Quốc ép Việt Nam
   ở Genève. Đây là chủ đề nhạy cảm theo CLAUDE.md. Cách làm: nêu **ai nói, năm nào, trong hoàn cảnh nào**; đặt cạnh tài liệu Trung Quốc
   giải mật về lý do của chính họ; không kết luận "phản bội". Không mở rộng sang 1979.
2. **Số người di cư Bắc–Nam 1954–55**: số liệu khác nhau giữa các nguồn: mức C, cần 2 nguồn, hoặc nói khoảng và gán tên nguồn.
3. **Số thương vong Điện Biên Phủ**: tập này **không đọc** (không cần cho câu hỏi; tránh tranh cãi số liệu).
4. Người thật chỉ bằng ảnh tư liệu có giấy phép mở. Navarre, de Castries chưa có ảnh: dùng bản đồ hoặc không có hình, không dựng 3D mặt.
5. Không ảnh xác chết, không cảnh trúng đạn; 3D chỉ lính chung chung, nổ ở góc xa.

---

## PHẦN 1 · Lòng chảo (0:00–4:20)

### 0. Mở đầu (0:00–0:40) · nghịch lý
- **Hình:** 3D, chiều 7/5/1954: lòng chảo yên tiếng súng, khói bốc lên, máy quay rút lên cao thành bản đồ (không dựng cảnh đầu hàng
  hay cờ trắng vì chưa có nguồn hình ảnh cụ thể). Cắt sang ảnh tư liệu phòng họp Genève (`[CẦN TÌM]` ảnh có giấy phép mở).
- **Ý:** Ngày 7/5 sở chỉ huy Pháp ở Điện Biên Phủ bị chiếm [T10]. Sáng hôm sau, ở Genève, các đoàn ngồi vào bàn để bàn về Đông Dương
  `[CẦN TÌM: ngày 8/5, nguồn V]`. Bên vừa thắng sẽ ra về với một nửa đất nước. Câu hỏi trung tâm.
- Đường kẻ đầu tiên: **vòng hào quanh lòng chảo**.

### 1. Vì sao lại là thung lũng này (0:40–1:50)
- Tháng 11/1953, lính dù Liên hiệp Pháp nhảy xuống Điện Biên Phủ [N]; sân bay [G7], tiếp tế bằng đường không từ Hà Nội, Hải Phòng [R4, R5].
- Lý do của phía Pháp (gán tên: Navarre, theo nguồn Pháp `[CẦN TÌM]`); phía Việt Minh: đường vào chỉ là đường ngựa gần 100 km, được mở rộng
  cho xe [R2], tuyến vận tải [R1]; dân công, xe đạp thồ, kéo pháo [N].
- **Hình:** dùng lại bản dựng thử: bản đồ Đông Dương bay xuống địa hình thật, đoàn dân công, kéo pháo. **Bản đồ đọc hướng** (Hà Nội → tây
  bắc khoảng 300 km [R5]; tuyến vận tải từ Lạng Sơn qua Tuyên Quang, Yên Bái, đèo Lũng Lô, Tuần Giáo [R1]).

### 2. 56 ngày, nén lại (1:50–3:40)
- 13/3 pháo mở màn, Him Lam [T1]; Độc Lập [T2]; Bản Kéo [T3]; máy bay hạ cánh cuối cùng 28/3, sau đó chỉ thả dù [T4, T12];
  các đồi phía đông [T5]; hào cắt ngang sân bay [T13]; đợt cuối 1/5 [T8], khối bộc phá đồi A1 6/5 [T9], 7/5 [T10].
- Kể nhanh bằng bản đồ vây hãm (đã có) xen 3 cảnh 3D ngắn: pháo khai hỏa, xung phong, thả dù. **Mỗi mốc ngày hiện chữ lớn**, không đọc số
  thương vong.
- **Song song (một câu):** cùng lúc đó Hội nghị Genève đã mở từ 26/4, phần đầu bàn về Triều Tiên `[CẦN TÌM, V]`.

### 3. Hai thủ đô nghe tin (3:40–4:20)
- Paris: tin Điện Biên Phủ thất thủ (phản ứng của chính phủ Laniel, gán tên `[CẦN TÌM]`); Hà Nội/Việt Bắc: lệnh, thư khen `[CẦN TÌM]`.
- Đường kẻ thứ hai: **bản đồ mặt trận toàn Đông Dương tháng 5/1954** (vùng mỗi bên kiểm soát, ghi "approximate", nguồn `[CẦN TÌM]`).
  Đây là "lá bài" mỗi bên mang vào phòng họp.

## PHẦN 2 · Bàn đàm phán (4:20–9:10)

### 4. Chín đoàn, một phòng (4:20–5:20)
- Ai ngồi bàn: VNDCCH, Pháp, Quốc gia Việt Nam, Lào, Campuchia, Anh, Liên Xô (hai đồng chủ tịch), Trung Quốc, Mỹ [N, chi tiết V `[CẦN TÌM]`].
- Chi tiết gây tò mò, mỗi chi tiết phải có nguồn: Quốc gia Việt Nam và VNDCCH cùng ngồi một hội nghị; Mỹ dự nhưng giữ khoảng cách
  (Dulles rời Genève, cấp phó ở lại) `[CẦN TÌM, FRUS XVI]`.
- **Hình:** ảnh tư liệu Genève (có giấy phép mở); sơ đồ bàn họp (component `TableDiagram` của tập 02, nhãn trung tính).

### 5. Đề nghị đầu tiên của mỗi bên (5:20–6:30)
- VNDCCH: lập trường mở đầu (Phạm Văn Đồng) `[CẦN TÌM văn kiện]`. Pháp: ngừng bắn trước, chính trị sau `[CẦN TÌM]`.
  Quốc gia Việt Nam: một nước Việt Nam, không chia `[CẦN TÌM]`.
- Đường kẻ thứ ba, hai nét: **vĩ tuyến 13** (đề nghị của VNDCCH) và **vĩ tuyến 18** (đề nghị của Pháp) `[CẦN TÌM: nguồn và thời điểm của
  từng đề nghị, mức V/C]`. Bản đồ đọc hướng: hai đường cách nhau bao nhiêu km, cắt qua đâu (Quảng Ngãi? Vinh?) `[tự tính từ tọa độ]`.

### 6. Hạn chót của một thủ tướng (6:30–7:40)
- Tháng 6/1954, chính phủ Laniel đổ; Pierre Mendès France nhậm chức, tự đặt hạn: hòa bình trước **20/7**, nếu không sẽ từ chức
  `[CẦN TÌM: diễn văn ở Quốc hội, mức C cho câu trích]`.
- **Hình:** thẻ lịch đếm ngày (chữ máy đánh chữ, Special Elite, chỉ ngày tháng); ảnh tư liệu Mendès France nếu có giấy phép mở.

### 7. Những người không ngồi ở bàn chính (7:40–9:10) · đoạn cân bằng khó nhất
- Chu Ân Lai gặp Mendès France (Bern, tháng 6) và gặp lãnh đạo VNDCCH (Liễu Châu, đầu tháng 7) `[CẦN TÌM: ngày, nguồn Trung Quốc giải mật
  + nguồn Pháp/Việt]`. Lý do của Bắc Kinh theo chính tài liệu của họ (tránh để Mỹ can thiệp, như ở Triều Tiên) `[CẦN TÌM]`.
- Lý do của Moskva, London `[CẦN TÌM]`. Washington: cân nhắc can thiệp trong lúc vây hãm, không làm `[CẦN TÌM, FRUS]`.
- Cách Việt Nam kể sau này, có gán tên và năm (gồm Sách Trắng 1979, nói rõ hoàn cảnh ra đời) `[CẦN TÌM]`. **Trình bày cả hai, nói rõ ai kể gì.**
- **Song song, chiến sự vẫn diễn ra:** một cảnh 3D đoàn xe trên đèo ở Tây Nguyên (trận đèo Mang Yang, cuối tháng 6/1954, đoàn cơ động
  GM 100) `[CẦN TÌM: ngày, nguồn hai phía; chỉ dựng đoàn xe và phục kích ở góc xa]`. Câu nối: mỗi bên dùng chiến trường làm sức ép trên bàn.

## PHẦN 3 · Đường kẻ (9:10–12:40)

### 8. Đêm 20/7 (9:10–10:20)
- Hiệp định đình chỉ chiến sự ở Việt Nam ký giữa đại diện quân sự hai bên (phía Pháp và phía Quân đội Nhân dân Việt Nam, Tạ Quang Bửu)
  `[CẦN TÌM: tên người ký phía Pháp, giờ ký, nguồn V]`. Giai thoại "đồng hồ được dừng lại để kịp hạn chót": **chỉ dùng nếu có 2 nguồn độc lập**,
  nếu không thì bỏ.
- Nội dung chính: ngừng bắn; **vĩ tuyến 17**, khu phi quân sự; tập kết quân 300 ngày; dân được chọn nơi ở; tổng tuyển cử tháng 7/1956;
  Ủy ban Quốc tế (Ấn Độ, Ba Lan, Canada) `[CẦN TÌM: văn bản hiệp định và Tuyên bố cuối cùng]`.
- Đường kẻ thứ tư: **vĩ tuyến 17** vẽ dần giữa hai nét 13 và 18 (bản đồ đọc: chạy theo sông Bến Hải, từ biển vào biên giới Lào).
- **Hình:** trang văn bản hiệp định (scan có giấy phép, tối đa 6 giây), bản đồ.

### 9. Tuyên bố không ai ký (10:20–11:10)
- Tuyên bố cuối cùng ngày 21/7 **không có chữ ký của bên nào** `[CẦN TÌM, V]`.
- Quốc gia Việt Nam phản đối việc chia đôi (đoàn Trần Văn Đỗ) `[CẦN TÌM: văn bản]`; Mỹ ra tuyên bố riêng, không ký `[FRUS XVI]`.
  Mỗi bên một câu trích ngắn từ chính văn bản của họ (mức C, ngoại lệ văn bản gốc, nói rõ nguồn trên màn hình).

### 10. Đường kẻ trên mặt đất (11:10–12:10)
- Tập kết, di cư hai chiều: ảnh tư liệu Hải quân Mỹ (Hải Phòng 1954, public domain, đã có trong tập 02: b01, b02, b03); người tập kết ra Bắc
  `[CẦN TÌM ảnh có giấy phép mở]`. **Không đọc con số** nếu chưa đủ 2 nguồn.
- Cầu Hiền Lương, sông Bến Hải (ảnh chụp về sau, có chú thích năm chụp) `[CẦN TÌM]`. Tổng tuyển cử 1956 không diễn ra `[V]` (một câu,
  nêu lý lẽ của các bên, không phân xử).
- Đường kẻ cuối: **đường ranh giới thật trên sông Bến Hải**, máy quay hạ từ bản đồ xuống mặt nước (3D địa hình như mở đầu).

### 11. Kết (12:10–12:40)
- Quay lại câu hỏi mở đầu, không chọn đáp án: các bên giải thích kết quả Genève khác nhau thế nào (một câu cho mỗi bên, có nguồn).
- Câu hỏi cho người xem (kiểu tập 02): "If you had won the battle, would you have signed?" (dạng hỏi, không gợi ý trả lời).
- Nối sang tập sau/cặp video: Triều Tiên cũng bị chia tại hội nghị này nhưng không có hiệp định (cặp C4, `docs/content-plan.md`).

---

## Ước lượng thời lượng
| Phần | Thời lượng | Từ (≈140 từ/phút) |
|---|---|---|
| P1 Lòng chảo | 4:20 | ~600 |
| P2 Bàn đàm phán | 4:50 | ~680 |
| P3 Đường kẻ | 3:30 | ~490 |
| **Tổng** | **12:40** | **~1.770** |

Nếu nguồn phần 7 mỏng, rút chương 7 còn 1 phút, tổng khoảng 12 phút. Không vượt 15 phút.

## Việc tiếp theo (theo `/episode`)
1. **Chủ kênh duyệt dàn ý này** (độ dài, cấu trúc "đường kẻ", cách xử lý chuyện Trung Quốc).
2. Agent **researcher** gom nguồn cho các mục `[CẦN TÌM]`, chia 2 agent: (a) hội nghị Genève (FRUS XVI, tài liệu Pháp, Trung Quốc, văn kiện
   hội nghị); (b) chiến sự tháng 5–7/1954, ảnh tư liệu có giấy phép mở (phòng họp Genève, Mendès France, tập kết, Hiền Lương).
3. fact-checker + balance-reviewer soát dàn ý bản 2 trước khi viết kịch bản (như b02).
4. Viết `script.md`, rồi cổng 2.
