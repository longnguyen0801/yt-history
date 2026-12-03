# b03 · Điện Biên Phủ → Genève 1954: dàn ý (bản 3, 4/12/2026)

Bản 2 sửa theo `sources.md` (gộp từ 2 agent researcher, 4/12/2026: N1–N44 hội nghị; W1–W14 chiến sự; M1–M5 tọa độ; I.. ảnh).
Mã G, T, R = `episodes/b01-dien-bien-phu/sources.md`. Chủ kênh duyệt bản 1 ngày 4/12/2026 ("Duyệt, gom nguồn"). Bản 3 sửa theo fact-checker và balance-reviewer (xem "Nhật ký sửa" cuối file)
và đề xuất của chủ kênh: mở đầu bằng một cảnh chiến đấu ngắn.

Chủ kênh chọn chủ đề 3/12/2026 ("ok làm dàn ý đi"), yêu cầu **10–15 phút**, ngắn hơn b02 (25:17).

Tên làm việc (tiếng Anh, chưa chốt): **"From the Valley to the Table: Điện Biên Phủ and Geneva 1954"**.
Không dùng tên có "Vietnam Won" hay "Split at the Table" (ngầm kết luận; Quốc gia Việt Nam cũng là người Việt ở hội nghị).
Câu hỏi dạng "why" cho tiêu đề, soát bằng `yt-package` khi có kịch bản.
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
Tháng 5/1954, Việt Minh thắng trận lớn nhất của cuộc chiến. Mười tuần sau, ở Genève, họ ký một văn bản đặt đường phân giới
quân sự ở một nơi họ chưa từng đề nghị, để lại cho họ miền Bắc, "for now" (Tuyên bố cuối cùng gọi đường này là tạm thời, không phải
biên giới [N35]). **Vì sao bên thắng trận lớn nhất lại ký cho một đường kẻ mà họ không đề nghị?** Không nói "chưa tới một nửa đất nước"
(không có nguồn; tính theo dân số có thể hơn nửa).
Kênh không trả lời thay; trình bày lý lẽ và văn bản của từng bên.

## Cấu trúc riêng: "đường kẻ trên bản đồ"
Mỗi chương kết thúc bằng **một đường kẻ trên cùng một tấm bản đồ Việt Nam** (kiểu phòng tác chiến, `WarRoomMap`):
đường hào quanh lòng chảo → mặt trận các phía đang đề nghị khi bước vào hội nghị → vĩ tuyến 13 (đề nghị của VNDCCH) và vĩ tuyến 18 (đề nghị
của Pháp) → vĩ tuyến 16 → đường gần vĩ tuyến 17 → đường ranh giới trên mặt đất (sông Bến Hải). Đường đang được kể là **thứ đỏ duy nhất** trên khung.
Cấu trúc này khác b02 (hai đồng hồ) và tập 01, 02 (dòng thời gian ảnh tư liệu).
Bản đồ có biển: ghi **"East Sea"**, **"Hoàng Sa (Vietnam)"**, **"Trường Sa (Vietnam)"** (CLAUDE.md, 3/12/2026).

## Các bên và nguồn gốc đã có (CLAUDE.md quy tắc 4)
| Bên | Nguồn sơ cấp đã mở | Còn thiếu |
|---|---|---|
| VNDCCH (Phạm Văn Đồng) | Đề nghị 8 điểm 10/5 (FRUS, N10); văn kiện Đảng 1954 và sử nội bộ Bộ Ngoại giao **qua Asselin 2011** (N21, N26, N27); thư Phạm Văn Đồng 21/7/1954 (N41), 19/7/1955 (N43) | Bản gốc tiếng Việt; Sách Trắng 1979 bản tiếng Việt; trang *Hồ Chí Minh Toàn tập* cho thư 8/5 (N7/W5) |
| Pháp | Đề nghị Bidault 8/5 (N9); bản gốc tiếng Pháp hiệp định (ảnh I1); FRUS về nội các họp 7/5 (W3) | Diễn văn Mendès France 17/6 trong *Journal officiel* (N17); lời Laniel 7/5 (W4, chỉ có TIME) |
| Quốc gia Việt Nam | Đề nghị 12/5 (N11); văn bản phản đối 21/7 (N39, IC/50); điện Trần Văn Đỗ (N40, 1 nguồn) | Nguyên văn đầy đủ tuyên bố 21/7 |
| Mỹ | FRUS 1952–54 XIII, XVI: Dulles rời 3/5 (N6), "united action" (N24), tuyên bố đơn phương 21/7 (N38), điện 27/5/1955 (N44) | — |
| Trung Quốc | Tài liệu giải mật **chỉ thấy dẫn** (Wilson Center không truy cập được) (N18–N20) | Mở Wilson Center; đối chiếu Qiang Zhai |
| Liên Xô, Anh | Chỉ có học giả (Gaiduk, Cable) (N22, N23) | Nguồn sơ cấp |
| Chiến trường 1954 | b01 (G, T, R); Castor (W1); trận 24/6 đường 19, nguồn hai phía (W7) | — |

## Rủi ro nhạy cảm (báo trước để soát kỹ)
1. **Vai trò của Trung Quốc ở Genève** (N20, N25–N28). Ba khung cùng cỡ, **ghi nhãn đúng loại nguồn và năm**:
   "Hanoi, 1979, written during a border war" (Sách Trắng) / "Beijing's foreign ministry, today" / "1954 Vietnamese party records, as read by
   historian Pierre Asselin (2011)". Diễn giải câu "phản bội", **không đọc nguyên văn, không in chữ "betrayal"** (câu đang có là dịch ngược
   từ bản tiếng Thụy Điển). Nói thêm: ngay các nguồn Việt Nam cũng kể khác nhau (N26), và học giả phương Tây chia hai phe (N28).
   Không đọc chữ "complicit" của Asselin. Không chiếu cờ hai nước, không có hình nào về năm 1979. Không mở rộng sang 1979.
2. **Số người di cư vào Nam và tập kết ra Bắc** (W10, W11): các nguồn lệch nhau, chưa đạt mức C. **Không đọc con số**; nói "hundreds of thousands"
   (vào Nam), "tens of thousands of fighters and their families" (ra Bắc), có gán nguồn nếu cần.
3. **Không đọc số thương vong** (Điện Biên Phủ, trận 24/6).
4. **Câu trích chưa đủ nguồn không lên màn hình:** Laniel 7/5 (chỉ TIME), thư Hồ Chí Minh 8/5 (chưa có trang *Toàn tập*), diễn văn Mendès France
   (chưa có *Journal officiel*): chỉ diễn giải, gán tên.
5. **Ảnh người thật:** không có ảnh trưởng đoàn nào chụp ở chính Genève có giấy phép mở. Molotov và Chu Ân Lai chỉ có ảnh Berlin 1954 (Bundesarchiv):
   dùng kèm chú thích nơi, năm chụp. Navarre, de Castries, Mendès France, Phạm Văn Đồng: chưa có ảnh mở → không có hình mặt, dùng bản đồ, văn bản, 3D không khí.
   Hai chiều di cư/tập kết: **cùng thời lượng, trên cùng một bản đồ**; ảnh Hải quân Mỹ chỉ xen ngắn. Tìm thêm ảnh mở cho chiều ra Bắc
   (tàu Ba Lan Kiliński; ảnh của Ủy ban Quốc tế ở Library and Archives Canada).
6. Không ảnh xác chết, không cảnh trúng đạn; 3D chỉ lính chung chung, nổ ở góc xa (cả cảnh mở đầu).
7. **Tên gọi:** lần đầu "the Viet Minh, as the French called them; officially the People's Army of Vietnam"; "the State of Vietnam (Bảo Đại's
   government)"; "French Union forces, including Vietnamese, Legion and African units"; tháng 7/1955: "Diệm's government, still the State of Vietnam"
   (chưa có Việt Nam Cộng hòa). Diễn giải của kênh (vd. "Mỹ giữ khoảng cách") chỉ đọc, gán là diễn giải, không in lên màn hình.
8. **Anh, Liên Xô có tiếng nói tối thiểu:** Eden, Molotov là hai đồng chủ tịch (N2); nguồn sơ cấp phía Anh để tìm: Cmd. 9186, Cmd. 9239.

---

## PHẦN 1 · Lòng chảo (0:00–4:20)

### 0. Mở đầu (0:00–0:40) · một khoảnh khắc chiến đấu, rồi nghịch lý (chủ kênh đề xuất 4/12/2026)
- **0:00–0:08, 3D hành động** (dùng lại bản dựng thử): chiều 13/3/1954, pháo khai hỏa vào Him Lam: chớp đầu nòng, rung máy, khói, đạn rơi xa
  trên đồi [T1]; cắt nhanh sang máy bay thả dù tiếp tế qua đạn phòng không (sau 28/3 [T4, T12]). Mỗi cảnh 2–3 giây, mỗi cảnh một hành động có nguồn
  (R18). Không người chết, không người bị thương, nổ ở góc xa (30 giây đầu). Lời đọc vào ngay: "13 March 1954, five past five in the afternoon:
  the guns open fire on Điện Biên Phủ" [T1: 17:05].
- **0:08–0:15, câu hỏi:** ngày 7/5, thung lũng im tiếng súng, sở chỉ huy Pháp bị chiếm [T10]. **Chiều hôm sau, 16:35 giờ Genève**, phiên đầu tiên về
  Đông Dương khai mạc [N2]. Câu móc: bên vừa thắng trận lớn nhất sắp ký cho một đường kẻ họ chưa từng đề nghị.
- **0:15–0:40:** phiên 8/5 không bàn chia đất: các đoàn cãi nhau xem **ai được ngồi vào bàn** (Phạm Văn Đồng đòi mời Pathet Lào, Khmer Issarak) [N3].
  Cắt sang ảnh trên không Palais des Nations, Genève, 2/5/1954 (ETH, CC BY-SA 4.0).
- Đường kẻ 1: **vòng hào quanh lòng chảo**.

### 1. Vì sao lại là thung lũng này (0:40–1:50)
- 20/11/1953, Opération Castor: lính dù Pháp nhảy xuống [W1]; sân bay [G7]; tiếp tế bằng đường không từ Hà Nội, Hải Phòng [R4, R5].
- **Hai lời giải thích của phía Pháp** (một chỗ lệch hay): sử Pháp nói để giữ chân Việt Minh, che Lào [W2a]; điện Mỹ cùng tuần ghi Navarre nói
  để giữ Lai Châu và mở rộng du kích [W2b]. Gán tên từng nguồn.
- Phía Việt Minh: đường vào chỉ là đường ngựa gần 100 km, mở rộng cho xe [R2], tuyến vận tải [R1]; dân công, xe đạp thồ, kéo pháo [N].
- **Hình:** bản dựng thử: bản đồ Đông Dương bay xuống địa hình thật, dân công, kéo pháo. Bản đồ đọc hướng (Hà Nội → tây bắc khoảng 300 km theo đường chim bay, "our calculation" [R5];
  tuyến Lạng Sơn → Tuyên Quang → Yên Bái → đèo Lũng Lô → Tuần Giáo [R1]).

### 2. 56 ngày, nén lại (1:50–3:40)
- Hai bên: Việt Minh và "French Union forces, including Vietnamese, Legion and African units" (nguồn thành phần `[CẦN THÊM NGUỒN]`).
- 13/3 [T1]; Độc Lập [T2]; Bản Kéo [T3]; máy bay hạ cánh lần cuối 28/3, sau đó chỉ thả dù [T4, T12]; các đồi phía đông [T5]; hào cắt sân bay [T13];
  1/5 [T8]; khối bộc phá A1 6/5 [T9]; 7/5 [T10].
- Bản đồ vây hãm (đã có) xen 3 cảnh 3D ngắn, mỗi cảnh một hành động có nguồn (R18), **góc khác cảnh mở đầu** (R15): xung phong lên đồi phía đông, đào hào cắt sân bay, đồi A1. Ngày tháng chữ lớn.
- **Một câu song song:** hội nghị đã khai mạc ở Genève từ 26/4, phần đầu bàn về Triều Tiên [N1].

### 3. Hai thủ đô nghe tin (3:40–4:20)
- **Paris, 7/5:** nội các họp khẩn; 18:00 đại sứ Mỹ Dillon gửi thư Eisenhower tới điện Élysée, thư được chuyển ngay cho Tổng thống Coty [W3] (không nói Dillon trao tận tay). Lời Laniel ở Quốc hội chỉ dùng "according to TIME" [W4].
- **Phía VNDCCH, 8/5:** Hồ Chí Minh gửi thư khen bộ đội, dân công [N7, W5]: kể sự việc; câu trích chỉ khi có trang *Toàn tập*.
- Đường kẻ 2: **"Indochina, July 1954 (approximate)"**, vùng mỗi bên kiểm soát theo bản đồ Pentagon Papers [W6] (chưa có bản tháng 5; ghi rõ tháng).
  Đây là "lá bài" mang vào phòng họp.

## PHẦN 2 · Bàn đàm phán (4:20–9:10)

### 4. Chín đoàn, một phòng (4:20–5:10)
- Chín bên [N4], trưởng đoàn [N5]. Quốc gia Việt Nam và VNDCCH cùng ngồi một hội nghị.
- **Đoàn Mỹ, kể bằng dữ kiện:** Dulles rời Genève ngày 3/5, trước khi phần Đông Dương mở; đoàn Mỹ do Thứ trưởng Bedell Smith dẫn, rồi từ 20/6 đến 17/7
  do một đại sứ, U. Alexis Johnson [N6]. (Không nói "không trở lại" khi chưa có nguồn; không nói Dulles ở Genève ngày 13/7.) "Giữ khoảng cách" là diễn giải: chỉ đọc, gán là diễn giải.
- **Hai đồng chủ tịch:** Eden (Anh) và Molotov (Liên Xô) chủ tọa luân phiên các phiên toàn thể [N2]. Thêm một câu của Eden nếu tìm được Cmd. 9186/9239.
- **Hình:** ảnh Palais des Nations; ảnh Molotov, Chu Ân Lai (Berlin 1954, chú thích nơi và năm); sơ đồ bàn họp (`TableDiagram`, nhãn trung tính).

### 5. Ba đề nghị, chưa ai vẽ đường (5:10–6:10)
- Pháp, 8/5 (Bidault): chỉ điều khoản quân sự, tập trung quân vào các "vùng" [N9]. VNDCCH, 10/5: đề nghị 8 điểm (độc lập, rút quân nước ngoài,
  tổng tuyển cử) [N10]. Quốc gia Việt Nam, 12/5: một nước Việt Nam, không chia cắt [N11].
- Kết chương: tấm bản đồ **vẫn trống**, chưa bên nào vẽ đường (đúng theo nguồn: vĩ tuyến chưa xuất hiện).

### 6. Hạn chót của một thủ tướng (6:10–7:10)
- 12/6 chính phủ Laniel đổ [N15]. Phía Quốc gia Việt Nam: Ngô Đình Diệm được Bảo Đại cử làm thủ tướng, Trần Văn Đỗ nhận trưởng đoàn (giữa tháng 6) [N5] `[CẦN THÊM NGUỒN cho ngày]`. 17/6 Mendès France đọc diễn văn nhậm chức, Quốc hội tín nhiệm [N16]; ông hứa từ chức nếu không có ngừng bắn
  "on reasonable terms" trước **20/7** [N17]: **chỉ diễn giải, gán tên**, chưa in câu trích (chờ *Journal officiel*).
- 23/6, Bern: Chu Ân Lai gặp Mendès France [N18].
- Đường kẻ 3, hai nét: cuối tháng 6, **vĩ tuyến 13** (VNDCCH) và **vĩ tuyến 18** (Pháp) [N12]. Bản đồ đọc: 13° chạm biển ngay nam Tuy Hòa [M2];
  18° chạm biển giữa Kỳ Anh và Đèo Ngang, khoảng 80 km nam Vinh [M1]; hai đường cách nhau khoảng 555 km [M4].
  Thời điểm đưa ra vĩ tuyến 13 có tranh cãi (FRUS: trước 30/6; Sách Trắng và Asselin: 10/7): nói "by the end of June, according to American records".
- **Thẻ lịch đếm ngày** tới 20/7 (Special Elite, chỉ ngày tháng).

### 7. Những người không ngồi ở bàn chính (7:10–9:10) · đoạn cân bằng khó nhất
- **Liễu Châu, 3–5/7:** Chu Ân Lai gặp Hồ Chí Minh và lãnh đạo VNDCCH [N19]; nét trung gian **vĩ tuyến 16** hiện trên bản đồ [N13];
  10/7 [N21]; Hội nghị Trung ương 6, 15–17/7: Hồ Chí Minh nói Mỹ đang thành kẻ thù chính, trực tiếp, **"as quoted by historian Pierre Asselin"** [N27]
  (câu trích mức C, 1 nguồn thứ cấp: chỉ đọc kèm gán tên, hoặc mở *Văn kiện Đảng toàn tập* t.15 trước khi in). N13, N19, N21, N27 chưa được kiểm độc lập.
- **Ba cách kể** (mục rủi ro 1) [N20, N25, N26, N28]: ba khung cùng cỡ, nhãn ghi loại nguồn và năm. Lý do của Moskva (Gaiduk, N22): **bỏ** cho tới khi
  N22 đủ mức; London chưa có nguồn: không nói.
- **Washington:** "united action" (Dulles 29/3) và các điều kiện 4/4 để can thiệp, không thành [N24] (không dùng tên "Operation Vulture").
- **Song song, chiến sự vẫn diễn ra: phục kích đoàn cơ động GM 100 trên đường 19, 24/6/1954** [W7]. Phía Việt Nam gọi là **trận Đắk Pơ** (Nhân Dân: khoảng 13:00,
  Trung đoàn 96, cầu Đắk Pơ). **Không gọi "trận đèo Mang Yang"** (chưa có nguồn cho tên này). Hai phía ghi trung đoàn và giờ khác nhau: không nói, hoặc nói cả hai.
  Không số thương vong.
  3D: đoàn xe GM 100 trên đường đèo, phục kích ở góc xa; quân phục và xe 1954 của từng bên phải có nguồn trước khi dựng (R2).

## PHẦN 3 · Đường kẻ (9:10–12:40)

### 8. Đêm 20/7 (9:10–10:20)
- Hiệp định đình chỉ chiến sự ở Việt Nam do **Tạ Quang Bửu** (QĐND Việt Nam) và **tướng Delteil** (Liên hiệp Pháp) ký [N29] (FRUS in "Deltiel";
  cách viết "Henri Delteil" cần một nguồn đã mở trước khi in tên đầy đủ). Văn bản ghi
  **24:00 ngày 20/7**, ký thật trong **đêm 20 rạng 21/7** [N30]. **Bỏ giai thoại dừng đồng hồ** (1 nguồn, không dẫn gốc).
- Nội dung: đường phân giới quân sự tạm thời, khu phi quân sự **tối đa 5 km mỗi bên** [N31, W13]; chuyển quân **300 ngày** [N32, W8]; dân được chọn
  nơi ở [N33]; Ủy ban Quốc tế Canada, Ấn Độ, Ba Lan [N34].
- **Chi tiết đắt:** **văn bản** hiệp định không ghi số vĩ tuyến (Điều 1 dẫn tới "Map No. 1" không in kèm, nên nói "the text does not mention",
  không nói "the agreement never mentions"); đường đi theo sông Bến Hải rồi theo vĩ tuyến làng Bồ Hồ Sư sang Lào [W13, N31].
- **Hình:** ảnh trang 1 bản gốc tiếng Pháp, thấy rõ "trois cents (300) jours" (I1, Marc Baronnet, CC BY-SA 4.0), ≤ 6 giây, cắt bỏ tấm bản đồ ở góc.
- Đường kẻ 4: đường phân giới vẽ dần giữa hai nét 13 và 18; lời đọc: "close to the 17th parallel, along the Bến Hải river".

### 9. Tuyên bố không ai ký (10:20–11:10)
- Phiên cuối chiều 21/7 [N37]. **Tuyên bố cuối cùng không có chữ ký của bên nào**, chỉ liệt kê tên 9 bên [N36]; đường phân giới "is provisional" [N35].
- Mỗi bên một câu từ văn bản của chính họ: Mỹ không tham gia tuyên bố, chỉ ra tuyên bố riêng [N38]; Quốc gia Việt Nam phản đối: câu "inconsistent with the will of the nation"
  lấy từ **bản dự thảo đoàn này nộp ngày 20/7** (IC/50, không được đưa vào văn kiện), lời đọc nói "in a draft text it submitted on July 20" [N39]; phía VNDCCH: thư Phạm Văn Đồng 21/7 (1 nguồn, nói rõ nguồn) [N41].

### 10. Đường kẻ trên mặt đất (11:10–12:10)
- Điều 14(d): dân ở vùng bên này được sang sống ở vùng bên kia [N33], **cho cả hai chiều**. Tàu chở quân tập kết ra Bắc từ 26/8/1954 [W9]; chiều vào Nam:
  "what the US Navy called Operation Passage to Freedom" [W12], ảnh I12–I16 xen ngắn; hạn 300 ngày kết thúc tháng 5/1955 [W8].
  **Không đọc con số** (mục rủi ro 2). Hai chiều cùng thời lượng trên một bản đồ mũi tên hai chiều.
- Cầu Hiền Lương trên sông Bến Hải [W14, M3] (ảnh chụp về sau, chú thích năm). Sông lệch khỏi vĩ tuyến 17 tới khoảng 11 km về phía nam [M3, "our calculation"].
- Tổng tuyển cử 1956 không diễn ra: một câu mỗi bên, có nguồn: chính quyền Diệm, khi đó vẫn là Quốc gia Việt Nam, 16/7/1955 ("We did not sign the Geneva accords") [N42]; Phạm Văn Đồng 19/7/1955 [N43];
  Mỹ, điện Dulles 27/5/1955 [N44]. Không phân xử.
- Đường kẻ cuối: máy quay hạ từ bản đồ xuống mặt sông Bến Hải (3D địa hình như mở đầu).

### 11. Kết (12:10–12:40)
- Quay lại câu hỏi mở đầu: mỗi bên một câu, có nguồn: VNDCCH (N26, N27, gán tên), Pháp (diễn giải N17), Quốc gia Việt Nam (N39), Mỹ (N38), Trung Quốc (N20, gán tên).
- Câu hỏi cho người xem, không đặt họ vào ghế một bên: **"Was the line a defeat, a compromise, or a pause, and for whom?"**
- Nối sang cặp video C4: phần Triều Tiên của cùng hội nghị kết thúc ngày 15/6 mà không có thỏa thuận [N1 + `[CẦN THÊM NGUỒN]`: tuyên bố 16 nước 15/6/1954, FRUS XVI, hoặc Britannica].

## Ước lượng thời lượng
| Phần | Thời lượng | Từ (≈140 từ/phút) |
|---|---|---|
| P1 Lòng chảo | 4:20 | ~600 |
| P2 Bàn đàm phán | 4:50 | ~680 |
| P3 Đường kẻ | 3:30 | ~490 |
| **Tổng** | **12:40** | **~1.770** |

Nếu nguồn phần 7 mỏng, rút chương 7 còn 1 phút, tổng khoảng 12 phút. Không vượt 15 phút.

## Việc tiếp theo (theo `/episode`)
1. **Chủ kênh duyệt dàn ý bản 3** (đoạn mở đầu chiến đấu, câu hỏi trung tâm mới, cách trình bày chương 7).
2. Bổ sung nguồn trước khi viết các câu liên quan: `[CẦN THÊM NGUỒN]` (thành phần quân Liên hiệp Pháp; ngày Diệm, Trần Văn Đỗ; Triều Tiên 15/6);
   mở *Văn kiện Đảng toàn tập* t.15 (N27), *Journal officiel* 7/5 và 17/6/1954, Wilson Center; kiểm độc lập N13, N19, N21; ảnh mở chiều tập kết ra Bắc;
   quân phục, xe GM 100 và Việt Minh 1954 cho cảnh 3D.
3. Viết `script.md` theo 3 phần, cách đọc tên Việt lần đầu (Phạm Văn Đồng, Tạ Quang Bửu, Bến Hải, Đắk Pơ, Hiền Lương); `yt-package`; cổng 2.

## Nhật ký sửa
- **Bản 3 (4/12/2026)**, theo fact-checker: sửa đoàn Mỹ (Bedell Smith, rồi U. Alexis Johnson 20/6–17/7; bỏ "không trở lại"); bỏ "chưa tới một nửa
  đất nước"; R5 ghi "our calculation"; bỏ Gaiduk (N22); Triều Tiên cần thêm nguồn; câu Hồ Chí Minh TƯ6 gán "as quoted by Asselin"; bỏ tên "trận đèo
  Mang Yang"; thêm "on reasonable terms"; bỏ N8 ở chương 3, sửa cách nói thư Eisenhower; IC/50 là dự thảo 20/7; "Deltiel"/"Delteil"; "the text does
  not mention"; 11 km là số tự tính.
  Theo balance-reviewer: ba khung chương 7 ghi nhãn loại nguồn và năm, không in "betrayal"; câu hỏi trung tâm và tên tập trung lập hơn; thêm Quốc gia
  Việt Nam (lính Việt trong quân Liên hiệp Pháp, Diệm, Trần Văn Đỗ), Eden và Molotov; hai chiều di cư cùng thời lượng, gán tên "Passage to Freedom";
  tên gọi các bên; câu kết mới.
  Theo chủ kênh: mở đầu bằng 8 giây chiến đấu (pháo khai hỏa 13/3, thả dù).
