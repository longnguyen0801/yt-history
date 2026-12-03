# Học từ Made Unseen (@MadeUnseenTV): cách dựng cảnh không chiến (2/12/2026)

Mục đích: học **kỹ thuật** cho tập 3D b02 (B-52 đánh Hà Nội tháng 12/1972), không chép giao diện, nhân vật, khung hình của họ.

Cách xem (giống `docs/competitor-study-2026-12-02.md`): YouTube Data API (danh sách 134 video, view, độ dài, mô tả, tag);
storyboard công khai (video dài: 1 ô / 2 s, 320×180; Shorts: 1 ô / 1 s, 101×180) nên mốc thời gian chính xác ±1–2 s;
thumbnail; đo nhịp hình bằng `tools/video_analysis.py` (`pacing`). **Không tải video.** Riêng video Hà Nội 1972 lấy được
phụ đề tự động tiếng Việt (ASR) qua trình phát trong trình duyệt, nên có lời đọc đầy đủ; các Shorts không lấy được phụ đề.
Âm thanh không nghe, nên mọi nhận xét về âm thanh là **suy đoán** từ hình.

## 1. Kênh này là gì (khác với hình dung ban đầu)
- **Kênh Việt Nam**, tạo 12/8/2026, mô tả kênh tiếng Việt, ngôn ngữ âm thanh gốc `vi`. Tiêu đề hiện tiếng Anh với người xem
  Mỹ vì YouTube dịch/lồng tiếng tự động: trang xem có 2 bản âm "Vietnamese original" và "English (US)" (auto-dubbed),
  phụ đề ASR `en` và `vi`. Danh mục: Science & Technology.
- 23,4 nghìn người đăng ký, 23,7 triệu view tổng, 136 video trong ~4 tháng (66 video tháng 10, 65 tháng 11: **hơn 2 video/ngày**).
  Gần như toàn bộ là **Shorts dọc 40–120 s**; chỉ **một** video ngang (2:45). Trung vị ~72 nghìn view/video.
- Tự nhận trong mô tả: "mô phỏng 3D và AI", "hình ảnh 3D AI tái hiện". Nhìn storyboard: ảnh/clip **sinh bằng AI** (người, máy bay
  đổi màu sơn giữa các cảnh, chữ trên màn hình sai chính tả kiểu AI), không phải một engine 3D dựng một lần rồi đặt máy.
- Tháng 10 là kênh "bên trong cỗ máy" (động cơ Boeing, tàu ngầm, MRI), từ cuối tháng 10 chuyển sang lịch sử chiến tranh
  Việt Nam, góc nhìn phía Việt Nam (anh hùng, chiến công), chen vài chủ đề Thế chiến 2.
- **Theo CLAUDE.md, mình không được làm theo phong cách này:** ảnh AI trông như thật về người thật (Phạm Tuân, Nguyễn Văn Cốc
  dựng bằng AI), sản xuất hàng loạt 2 video/ngày theo một khuôn. Mình chỉ học ngôn ngữ máy quay và cách kể.

### Xem nhiều nhất
| Video (tiêu đề gốc) | View | Dài | Ngày |
|---|---|---|---|
| [Vì Sao Phi Công Nguyễn Thành Trung Ném Bom Dinh Độc Lập Năm 1975?](https://www.youtube.com/shorts/2fe4dIGm6Og) | 1,79 tr | 1:50 | 11/11 |
| [Máy Bay Mỹ Phá Nồi Cơm, Không Ngờ Gặp Đúng Pháo Thủ Việt Nam!](https://www.youtube.com/shorts/Ze7u1evelrQ) | 1,04 tr | 0:59 | 23/11 |
| [Vì Sao Mỹ Quyết Đánh Sập Cầu Hàm Rồng Bằng Mọi Giá?](https://www.youtube.com/shorts/35rNEM-RHwo) | 1,01 tr | 1:23 | 2/11 |
| [Đặc Công VN Đánh Sập Trạm Radar Mỹ Trên Đỉnh Pha Thi](https://www.youtube.com/shorts/y5cS1wUyi_o) | 0,98 tr | 1:52 | 13/11 |
| [Bên Trong Tên Lửa Phòng Không Có Gì?](https://www.youtube.com/shorts/kflGy5uoh88) | 0,71 tr | 0:59 | 23/10 |
| [Vì Sao Thuyền Trưởng Nguyễn Phan Vinh Phá Hủy Tàu C235?](https://www.youtube.com/shorts/lNYcmgMy12A) | 0,69 tr | 1:53 | 11/11 |
| [Tàu Sân Bay Mỹ Đẩy Trực Thăng Xuống Biển Để Cứu 7 Người VN](https://www.youtube.com/shorts/poN0kT1logo) | 0,68 tr | 1:19 | 30/11 |
| [Vì Sao Mỹ Mất 6 Máy Bay Khi Tấn Công Tên Lửa Giả Bằng Tre?](https://www.youtube.com/shorts/pg2b2eP6Ghc) | 0,60 tr | 0:55 | 22/11 |

### Mới nhất
| Video | View | Dài | Ngày |
|---|---|---|---|
| Hải Quân VN Cứu 3 Quân Nhân Mỹ Giữa Biển Trường Sa 1988 | 12,7 n | 1:05 | 2/12 |
| Trận Đồng Xoài 1965 | 72 n | 1:29 | 1/12 |
| Siêu Tàu Ngầm I-400 của Nhật | 69 n | 1:16 | 1/12 |
| Vì Sao Mỹ Bí Mật Đưa 2 MiG-17 Đến Area 51? | 91 n | 1:42 | 30/11 |
| Tàu Sân Bay Mỹ Đẩy Trực Thăng Xuống Biển... | 682 n | 1:19 | 30/11 |

### Video về không chiến, đã xem kỹ
| Video | View | Dài | Ghi chú |
|---|---|---|---|
| [Hà Nội 12 Ngày Đêm 1972: Vì Sao B-52 Mỹ Bị Bắn Hạ?](https://www.youtube.com/watch?v=o4Rvteotvb0) (o4Rvteotvb0) | **1.508** | 2:45 | 3/11, video ngang duy nhất, **đúng đề tài b02** |
| [Nguyễn Văn Cốc – Phi Công MiG-21 Bắn Rơi 9 Mục Tiêu](https://www.youtube.com/shorts/cjSe7FWc0O8) | 196 n | 1:36 | MiG-21 vs F-105/F-4 |
| [Tên Lửa Giả Bằng Tre](https://www.youtube.com/shorts/pg2b2eP6Ghc) | 598 n | 0:55 | SA-2, Spring High 1965 |
| [Máy Bay Mỹ Phá Nồi Cơm...](https://www.youtube.com/shorts/Ze7u1evelrQ) | 1,04 tr | 0:59 | pháo thủ phòng không |
| [Cuộc Tấn Công Bất Ngờ Của 2 MiG-17](https://www.youtube.com/shorts/LvNDaejtHEU) | 274 n | 1:34 | MiG-17 đánh tàu Mỹ 1972 |
| [Bên Trong Tên Lửa Phòng Không](https://www.youtube.com/shorts/kflGy5uoh88) | 714 n | 0:59 | giải thích SAM, cắt lớp |

Có liên quan nhưng chưa xem kỹ: Cầu Hàm Rồng (1,01 tr), Cầu Long Biên (76 n), Phi công Mỹ được dân Hà Nội cứu (262 n),
Chặt một cái cây bằng B-52 (396 n), MiG-17 ở Area 51 (91 n).

## 2. Video Hà Nội 1972 (o4Rvteotvb0), từng đoạn
Lời đọc (ASR tiếng Việt, tóm tắt): mở bằng "Đêm 18/12/1972, những chiếc B-52 khổng lồ tiến về Hà Nội" (0:00) → B-52 là gì,
mang bom, gây nhiễu (0:05–0:17) → bối cảnh Paris bế tắc, Nixon quyết định (0:17–0:25) → cất cánh từ Guam, Thái Lan, bay "tốp ba
chiếc" (0:29–0:40) → radar Việt Nam trong nhiễu (0:40–0:56) → SAM-2 phóng (0:56–1:10) → đêm đầu một B-52 rơi (1:10–1:18) →
dân xuống hầm, bom trúng khu dân cư, cứu hộ (1:18–1:50) → nghỉ Giáng sinh, 26/12 (1:50–2:00) → số liệu, Phạm Tuân, xác B-52
Ngọc Hà (2:00–2:20) → số liệu hai bên: "phía Việt Nam 81 máy bay, 34 B-52; phía Mỹ ghi nhận mất 15 B-52" (2:20–2:30) →
Hiệp định Paris (2:30–2:40) → câu hỏi cho khán giả "Theo bạn, điều gì đã làm nên chiến thắng này?" (2:43).

Hình theo mốc (storyboard 2 s/ô):
- **Mở 0:00–0:08:** phố Hà Nội đêm tối, mái nhà → mây đêm → B-52 cận sườn lướt qua khung (0:04–0:06) → góc thấp nhìn lên bụng
  và cánh B-52 trên biển mây (0:08). Không có thẻ tiêu đề, không chữ.
- **Giải thích bằng cắt lớp 0:10–0:16:** khoang bom mở thấy dàn bom (0:10), thân B-52 bổ dọc thấy tủ điện tử gây nhiễu có tia
  điện xanh (0:14), màn radar PPI xanh lá có vệt quét (0:16).
- **Quyết định 0:18–0:22:** bàn họp dài kiểu Nhà Trắng, phòng tướng có cờ Mỹ, chữ nhỏ góc dưới trái "December 1972".
- **Bản đồ 0:24:** **một** khung bản đồ giấy nổi khối (địa hình, vịnh Bắc Bộ) với mô hình máy bay bay qua. Chỉ 2 s.
- **Cất cánh, đội hình 0:26–0:38:** B-52 đêm trên thành phố sáng đèn, cất cánh đêm (0:30), cận càng (0:32), toàn cảnh 3 chiếc
  từ trên xuống (0:34), F-4 hộ tống đốt sau (0:36), cell 3 B-52 trên mây (0:38).
- **Phía mặt đất 0:40–0:52:** ăng-ten radar đêm, góc thấp (0:40) → qua vai người lính trước màn radar xanh (0:42) → cận màn
  nhiễu dải sóng (0:44) → cận mặt, tay vặn núm (0:46–0:50) → sĩ quan cầm điện thoại (0:52). Cả đoạn tông xanh lá monitor.
- **Phóng SAM 0:54–1:08:** bệ phóng góc thấp, đèn pha bãi, tên lửa bổ dọc (0:58), chớp sét chân trời (1:00), cận đuôi lửa
  (1:04), lính chạy qua bao cát (1:06), phóng thấy từ bên cạnh (1:08).
- **Trúng đích 1:10–1:16:** **góc rộng từ trên mây: cell B-52 nhỏ ở trên, vệt tên lửa sáng lao lên từ dưới mây** (1:10) →
  tên lửa đuổi B-52 nhìn ngang (1:12) → nổ ở cánh (1:14) → xác cháy rơi, còn một B-52 khác bay tiếp (1:16).
  Chú thích kiểu tư liệu góc trên trái: "USAF B-52D, SA-2 / December 18, 1972".
- **Người dân 1:18–1:22:** phố có người chạy, ụ pháo cao xạ bao cát vòng tròn.
- **Buồng lái hai phía 1:22–1:36:** buồng lái B-52 tối, đèn đồng hồ (1:22), buồng lái đèn đỏ cảnh báo (1:30) ↔ cabin điều
  khiển tên lửa (1:28) ↔ trăng tròn trên mây (1:24). Phòng tác chiến Mỹ (1:34).
- **Bom rơi 1:40–1:48:** B-52 thả bom nhìn ngang có cột đèn pha (1:40) → nổ giữa phố, người chạy (1:42) → nhà đổ cháy (1:44) →
  **ban ngày** bộ đội, dân dọn gạch (1:46–1:48). Không thấy xác, máu.
- **26/12 và cao điểm 1:52–2:12:** B-52 cất cánh ngày, đội hình hoàng hôn (1:54), buồng lái màn radar (1:56), dàn SAM đêm (1:58),
  **loạt nhiều tên lửa cùng bay lên** (2:00), cận vệt lửa (2:02), nổ cánh B-52 (2:04, *trời xanh ban ngày*: lỗi liên tục),
  qua vai phi công MiG-21 (2:06), MiG-21 lướt dưới bụng B-52 (2:08), tên lửa không đối không rời giá (2:10), B-52 cháy (2:12).
- **Hậu quả 2:14–2:24:** nổ giữa phố đêm, **xác B-52 dưới hồ giữa khu nhà** (2:16, ý chỉ hồ Hữu Tiệp), SAM phóng có cờ đỏ (2:18),
  hai phi công Mỹ trong buồng lái (2:20), trời đêm đầy vệt đạn cao xạ đan chéo (2:22), bãi xác máy bay trên cỏ (2:24).
- **Kết 2:26–2:44:** phòng chỉ huy Việt Nam có bản đồ "NORTH VIETNAM", phòng Mỹ, ký giấy, B-52 đậu đêm, bàn ký Paris
  (chú thích "Diplomitic 2005 PC - January 27, 1973", sai chữ), đoàn xe tên lửa ban ngày, phố Hà Nội, cờ trên Hồ Gươm.

Đo nhịp: 73,5% khoảng 2 s có hình mới (phút đầu 70%), ước **mỗi cảnh 2–3 s**, gần như không cảnh nào quá 4 s.

## 3. Ngôn ngữ máy quay cho máy bay (tổng hợp từ 6 video)
- **Bám đuôi (chase cam) sau máy bay mình, mục tiêu nhỏ ở xa phía trước:** MiG-21 chiếm 1/3 dưới khung, mục tiêu là chấm nhỏ
  ở trên giữa (Cốc 0:00–0:08, 0:42–0:47, 0:48–0:55). Người xem hiểu ngay ai săn ai. Lúc bắn: vệt khói tên lửa nối từ máy bay
  mình tới chấm mục tiêu, rồi quả cầu lửa ở đúng chỗ chấm (0:03–0:08).
- **Góc thấp nhìn lên bụng máy bay** cho thấy kích thước (Hà Nội 0:08, 0:40 ăng-ten; MiG-17 0:16 hai máy bay bay qua đầu).
- **Lướt sát qua khung** (máy bay chiếm 70–100% khung rồi ra khỏi), dùng cho B-52 để nói "khổng lồ" (0:04–0:06, 1:40).
- **Cell nhỏ trên nền mây rộng:** 3 B-52 chiếm < 20% khung, biển mây phía dưới, để nói độ cao (0:38, 1:10).
- **Qua vai người vận hành:** lính radar trước màn PPI (0:42), phi công MiG-21 nhìn qua kính (2:06), Cốc ngồi buồng lái (0:29).
- **Qua thước ngắm (POV xạ thủ):** vòng ngắm cao xạ chiếm giữa khung, máy bay địch lọt vào vòng (Nồi cơm 0:34–0:39), rồi cắt
  ngược sang góc thứ ba thấy máy bay bị trúng (0:41–0:44). Đây là cảnh rõ ràng nhất của cả bộ.
- **Missile-cam / màn đầu tự dẫn:** khung tròn có chữ thập, mục tiêu ở giữa (Tên lửa 0:24); **máy quay gắn trên thân tên lửa**
  nhìn về trước (0:34–0:35); vụ nổ cận đích mảnh văng hình cầu (0:47).
- **Cắt lớp (cutaway) có mũi tên:** tên lửa bổ đôi, mũi tên xanh chỉ hướng cánh lái (Tên lửa 0:15–0:33, 0:37–0:41 động cơ cháy
  trong ống); B-52 bổ dọc khoang bom/khoang gây nhiễu (Hà Nội 0:10–0:14).
- **Không thấy**: slow motion rõ ràng, chế độ HUD giả lập, đồ thị độ cao, đường bay vẽ trên bản đồ.

## 4. Cách làm rõ một lần tên lửa trúng đích
Chuỗi lặp lại ở mọi video, **4 nhịp, mỗi nhịp 1–2 s**:
1. **Phóng** từ mặt đất, góc thấp, lửa đuôi to, khói trắng cuồn (Tre 0:09–0:10; Hà Nội 1:04, 1:08).
2. **Góc rộng nối hai bên trong một khung:** vệt tên lửa và mục tiêu cùng nằm trong hình (Hà Nội 1:10: tên lửa từ dưới mây lên
   cell B-52; Cốc 0:50–0:52 vệt khói thẳng lên chấm máy bay).
3. **Nổ** cận, quả cầu lửa + mảnh văng (Tre 0:12, Hà Nội 1:14, MiG-17 0:06).
4. **Hậu quả** xa: vệt khói đen rơi xoắn, máy bay khác vẫn bay tiếp (Hà Nội 1:16; Cốc 1:10–1:12; Nồi cơm 0:43–0:44).
Chỗ yếu: không bao giờ cho thấy **khoảng cách, độ cao hay thời gian bay** của tên lửa; không phân biệt quả trượt với quả trúng
(trong thực tế đa số SA-2 bắn trượt; họ chỉ chiếu quả trúng).

## 5. Bản đồ, nhãn, thẻ ngày
- **Rất ít bản đồ:** cả video Hà Nội có một khung bản đồ nổi 2 s (0:24). Shorts dùng bản đồ như **đạo cụ trên bàn** trong phòng
  chỉ huy (Tre 0:13–0:14, MiG-17 0:14–0:15, 0:33–0:35), không phải bản đồ đồ họa.
- **Nhãn kiểu tư liệu** chữ trắng nhỏ góc trên trái "USAF B-52D, SA-2 / December 18, 1972" xuất hiện 3–4 lần; **lỗi chữ**
  ("SA-2 2005", "December B-52D", "Diplomitic 2005 PC"): chữ đặt cẩu thả, không ai soát.
- Shorts: **phụ đề chạy theo lời** 2 dòng giữa 1/3 dưới, chữ trắng viền, **từ khóa tô vàng** (karaoke), đổi mỗi 1–2 s. Thay cho
  mọi nhãn khác.
- Không có thẻ chương, không chapter trong mô tả, không đồng hồ giờ, không chú giải bên nào là bên nào.

## 6. Màu, ánh sáng, cảnh đêm
- **Đêm = xanh than + điểm sáng ấm:** nền trời xanh đen, mây xám xanh, ánh trăng (1:24), đèn thành phố vàng li ti dưới mặt đất
  (0:26–0:28), lửa tên lửa và nổ cam vàng là thứ sáng nhất khung. Pháo cao xạ: **đường đạn vạch trắng đan chéo** (2:22).
  Đèn pha rọi trời xuất hiện ở thumbnail và 1:40.
- **Nội cảnh mã màu theo phe:** cabin radar/tên lửa Việt Nam **xanh lá monitor** (0:42–0:52, 1:28), buồng lái B-52 **cam/đỏ**
  đèn cảnh báo (1:22, 1:30), phòng họp Mỹ ấm vàng gỗ (0:18–0:22). Người xem biết đang ở phía nào chỉ nhờ màu.
- **Lỗi liên tục:** cảnh nổ B-52 ban ngày giữa chuỗi đêm (2:04), B-52 lúc xanh rằn ri lúc bạc (0:04 vs 0:12), MiG mang sao đỏ
  kiểu Liên Xô (Cốc 0:35, Hà Nội 2:08), F-4 bay sát cell B-52 (0:36).
- Shorts không chiến ban ngày: trời xanh, mây trắng đặc, núi xanh dưới, độ tương phản cao, rất sạch.

## 7. Lời đọc, cấu trúc, âm thanh
- **Mở bằng ngày + hình ảnh lớn**, không câu hỏi, không nghịch lý ("Đêm 18/12/1972, những chiếc B-52 khổng lồ..."). Shorts thì
  **mở bằng cảnh cao trào** (Cốc: 8 s đầu là cú bắn hạ, rồi mới lùi về đời phi công 0:09).
- **Kể tuyến tính theo thời gian**, mỗi câu một cảnh; tốc độ ~2,2 câu/10 s. Kết bằng **câu hỏi kéo bình luận** (2:43).
- **Câu chuyện người nhỏ thắng lớn** ở tiêu đề: "Phá nồi cơm... gặp đúng pháo thủ", "tên lửa giả bằng tre", "chỉ 8 đặc công".
  Video được nhiều view nhất đều có **một chi tiết đời thường lạ** (nồi cơm, tre, bồn cầu, lon bia).
- Âm thanh: không nghe được. Từ hình đoán có tiếng động cơ, nổ, radio; chưa kiểm chứng.

## 8. Quy mô, độ cao, thương vong, thiệt hại
- Quy mô nói bằng **lời** ("khổng lồ", "hàng chục tấn bom") và cảnh lướt sát, không bằng con số hay vật so sánh trên hình.
  Không có thước độ cao, không so B-52 với vật quen thuộc.
- Thiệt hại dân sự: nổ giữa phố có người chạy, nhà đổ, cứu hộ ban ngày; **không xác, không máu** (1:42–1:48). Không nêu tên
  Khâm Thiên, Bạch Mai, không có số người chết.
- Số máy bay: **có nêu cả hai bên** ở lời đọc và mô tả ("Việt Nam: 81 máy bay, 34 B-52; phía Mỹ ghi nhận 15 B-52"). Đây là điểm
  làm đúng, nhưng không ghi nguồn, không giải thích vì sao lệch.
- **Lỗi dữ kiện nghi ngờ (chưa kiểm chứng trong study này, cần researcher soát nếu mình dùng):** lời đọc đặt trận Phạm Tuân "đêm
  hôm sau" 18/12, trong khi tài liệu Việt Nam thường ghi 27/12/1972; nói "riêng đêm 18/12 tám B-52 bị bắn rơi" sau khi vừa nói
  "đêm đầu một chiếc"; xác B-52 Ngọc Hà gắn với cùng đêm. Thiếu nhất quán, không có nguồn.

## 9. Thumbnail, tiêu đề
- Thumbnail Hà Nội: B-52 "U.S. AIR FORCE" nổ cháy chiếm nửa trên, SA-2 bay lên, lính đội mũ cối cầm ống nhòm tiền cảnh trái,
  đèn pha, **Tháp Rùa sáng đèn** góc phải; chữ "12 NGÀY ĐÊM / HÀ NỘI 1972" vàng + trắng trên **vệt cọ đỏ**. Ảnh AI.
- Tiêu đề: mẫu **"Vì sao X...?"** (khoảng 1/3 kênh), **"Ai/cái gì + con số + kết quả bất ngờ!"**, viết hoa từng chữ, dấu "!".
  Tiêu đề tiếng Anh do YouTube dịch tự động nên lủng củng ("Why Were US B-52s Shot Down?").
- Video dài duy nhất (Hà Nội) **thất bại: 1.508 view, 10 like, 3 bình luận** trong khi Shorts cùng tuần được 100 nghìn đến 1 triệu.
  Có lẽ vì khán giả kênh là Shorts; không kết luận được video ngang 3D-AI kém.

## 10. Họ làm chưa tốt (chỗ mình thắng)
1. **Không có nguồn trên màn hình** và trong mô tả; số liệu hai bên nêu nhưng không giải thích. Mình: dòng nguồn nhỏ, FRUS/hồi ký.
2. **Chỉ một phía có nhân vật:** người Việt có mặt, tên; phi công Mỹ là bóng mũ bay vô danh. Không có tiếng nói phía Mỹ (lý do
   Nixon, tổn thất tổ bay, tù binh) hay Việt Nam Cộng hòa. Mình: tổ bay B-52 có quyết định, sợ hãi, có thư/hồi ký thật.
3. **Góc đàm phán chỉ là 2 câu** (Paris bế tắc → ký). Mình: Linebacker II là **đòn bẩy đàm phán** (bản nháp tháng 10, Thiệu
   phản đối, 18/12 ném bom, 26/12 Hà Nội đồng ý quay lại, 8/1 họp lại): đúng chủ đề kênh.
4. **AI không nhất quán:** máy bay đổi sơn, ngày/đêm lẫn, phù hiệu sai, chữ sai. Mình có engine 3D: một mô hình, một phù hiệu
   đúng, ánh sáng liên tục.
5. **Không cho thấy chiến thuật:** không có đội hình cell 3 chiếc nhìn từ trên, không có hành lang tiếp cận, quay vòng sau thả bom
   (post-target turn), dải nhiễu chaff, khoảng cách tên lửa. Đây là phần khán giả Mỹ thích (Ops Room 2,9 tr view).
6. Không chapter, không bản đồ định vị Hà Nội/Guam/U-Tapao.

## 11. Đối thủ trên đúng đề tài Linebacker II (tìm YouTube 2/12/2026)
| Kênh | Video | View | Dài | Năm |
|---|---|---|---|---|
| The Operations Room | [Operation Linebacker II – The B-52s go to Hanoi, Animated](https://www.youtube.com/watch?v=aShr8VCCAOM) | 2,9 tr | 15:43 | 2020 |
| Dark Skies | [Inside the Most Intense Air Raid in History](https://www.youtube.com/watch?v=y42_pK5xEik) | 1,9 tr | 12:04 | ~2023 |
| Tóm Tắt Nhanh VN | [B52 không kích Hà Nội 12 ngày đêm](https://www.youtube.com/watch?v=qIM5DH6FbGY) | 1,1 tr | 23:43 | ~2023 |
| Tim Vasquez | [B-52 raid on Hanoi with combat livemap 12/26/1972](https://www.youtube.com/watch?v=60ihI7VU2OY) | 247 n | 43:01 | ~2016 |
| Legendary histories | [How 48% of B-52 Were Shot Down...](https://www.youtube.com/watch?v=uIso2LN8NTg) | 62 n | 11:54 | 2026 |
| B.O.M | [The 1972 Christmas Bombing – Full 3D Simulation](https://www.youtube.com/watch?v=M-oejBkJ5d4) | 52 n | 29:29 | 2025 |
| Goha Studio (VN) | [Trận Địa Bị Săn, Sao Vẫn Hạ Được B-52?](https://www.youtube.com/watch?v=9pwumf3r_aM) | 66 n | 16:33 | 11/2026 |
| Ridgeline Documentaries | [The 11 Nights of B-52 Raids That Brought Hanoi Back to the Peace Table](https://www.youtube.com/watch?v=aE4CUtK19Rs) | 9 n | 1:58:06 | 30/11/2026 |
| Made Unseen | Hà Nội 12 Ngày Đêm 1972 | 1,5 n | 2:45 | 3/11/2026 |
Ngoài ra trong cột gợi ý: "Người Chép Sử" (31:50, 5,6 n), "Dòng Máu Sử Việt" (21:08, 655, 1/12). Đề tài **đông**, sát kỷ niệm
18/12; Ridgeline vừa ra góc "đưa Hà Nội trở lại bàn đàm phán", gần góc của mình. Mình cần khác bằng **hai phía kể + tài liệu gốc
trên màn hình + 3D chiến thuật chính xác**, không phải bằng "kể lại 12 ngày đêm". View/năm chưa chuẩn hóa; ngày đăng lấy từ
"x năm trước", sai số ±1 năm.

## Áp dụng cho tập b02 (kỹ thuật làm được trong three.js/Remotion)
1. **Chuỗi trúng đích 4 nhịp** thành một component `MissileEngagement` (phóng → rộng thấy cả hai → nổ → hậu quả), mỗi nhịp 1,5–3 s,
   cắt thẳng (đoạn giao chiến 2–4 s mỗi cảnh, toàn cảnh xác lập 6–8 s); giữ sơn, phù hiệu, ánh sáng nhất quán giữa các góc bằng một `SceneState` dùng chung (điểm họ thua); dùng chung quỹ đạo tên lửa (một `CatmullRomCurve3` từ bệ phóng tới điểm gặp) cho cả 4 góc máy để không lệch.
2. **Thêm nhịp thứ 5 họ không có: quả trượt.** Một tên lửa bay qua cell, tự hủy xa, để đúng thực tế và cân bằng; nhãn nhỏ
   "most SAMs missed" chỉ khi có nguồn.
3. **Chase cam bám đuôi:** máy quay nối cứng vào máy bay mình (offset sau-trên, `lerp` 0,1 mỗi khung để có độ trễ), mục tiêu là
   chấm nhỏ trên 1/3 trên; dùng cho MiG-21 tiếp cận B-52 và F-4 hộ tống.
4. **Cell 3 B-52 nhỏ trên biển mây đêm** để nói độ cao: máy bay < 20% khung, lớp mây instanced phía dưới, đèn thành phố li ti qua
   khe mây (points + bloom). Thêm một nhãn độ cao có nguồn (vd. "~ 34,000 ft") ở 1/3 dưới, chữ nhỏ.
5. **Góc thấp từ trận địa nhìn lên:** máy quay đặt cạnh bệ SA-2, tiền cảnh là bao cát/ăng-ten che 20–30% khung, vệt tên lửa
   đi lên ra khỏi khung, cắt sang góc trên mây thấy vệt chui lên.
6. **Missile-cam / màn hình radar làm cầu nối:** khung tròn PPI (shader `ShaderMaterial` có vệt quét, nhiễu dải do chaff/ECM),
   mục tiêu chìm trong nhiễu rồi lộ ra; dùng thay bản đồ để kể "tìm B-52 trong nhiễu". Ghi "reconstruction" nhỏ.
7. **Qua vai người vận hành** (radar Việt Nam, sĩ quan điện tử EWO trên B-52): mỗi phe một cảnh, cùng độ chi tiết, người chung chung,
   không giống người thật (luật CLAUDE.md); tạo cặp cắt xen 2 phe trong cùng một phút.
8. **Mã màu nội cảnh theo phe nhưng giữ bảng màu kênh:** cabin Việt Nam xanh xám `#3E5C76` + phát sáng màn hình, buồng lái B-52 vàng
   sơn mài ấm `#C9A45C` từ đèn đồng hồ; **đỏ `#B3261E` chỉ dành cho vụ nổ/vệt tên lửa chính** của khung (luật một thứ đỏ).
9. **Đêm có điểm sáng:** trời xanh than, trăng làm đèn chiếu chính (DirectionalLight yếu, xanh), lửa tên lửa là PointLight di chuyển
   theo tên lửa chiếu sáng mây và thân B-52; đạn vạch cao xạ là `Line` phát sáng đan chéo; đèn pha rọi trời bằng cone volumetric giả.
10. **Lướt sát để nói "khổng lồ":** một cảnh B-52 đi qua máy quay đứng yên (FOV 35°, chiếm > 80% khung trong 1,5 s), có motion blur
    (accumulate 3–5 subframe trong Remotion) và rung máy nhẹ theo tiếng động cơ.
11. **Cắt lớp có chú thích** cho B-52 (khoang bom, khoang ECM) và SA-2 (3 tầng): mặt cắt bằng `clippingPlanes`, mũi tên nét mực,
    nhãn Inter nhỏ; ≤ 6 s mỗi lần; số liệu kỹ thuật phải có nguồn.
12. **Bản đồ định vị mà họ bỏ qua:** một cảnh sa bàn/bàn bản đồ 3D (Guam, U-Tapao → hành lang vào Hà Nội, quay vòng sau thả bom),
    vẽ đường bay động; dùng làm cầu nối giữa phòng họp đàm phán và bầu trời.
13. **Thẻ đối chiếu số liệu hai bên** bán trong suốt trên cảnh xác máy bay: "Vietnamese count: 34 B-52 · US count: 15 B-52",
    mỗi dòng có nguồn nhỏ, rồi lời đọc giải thích vì sao lệch. Họ nêu số mà không nguồn: mình làm cho đầy đủ.
14. **Cắt xen bàn đàm phán ↔ bầu trời:** mỗi chương kết bằng một cảnh phòng họp Paris/Nhà Trắng/Hà Nội (cùng component nội cảnh,
    ánh sáng ban ngày) để giữ góc "đòn bẩy đàm phán" của kênh; ngày ghi bằng Special Elite.
15. **Mở bằng một khoảnh khắc, không bằng bối cảnh:** 10 s đầu là cell B-52 trên mây đêm 18/12 thấy vệt sáng đầu tiên từ dưới lên,
    rồi câu hỏi/nghịch lý về đàm phán (theo luật giọng văn), rồi mới lùi về tháng 10/1972.

