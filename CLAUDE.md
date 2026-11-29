# Quy ước kênh — đọc trước khi làm bất cứ việc gì

## Kênh này là gì
- Kênh YouTube lịch sử, **video bằng tiếng Anh**, khán giả mục tiêu: Mỹ, Anh, Úc, Canada.
- Chủ đề: lịch sử Việt Nam và thế giới, kể qua các cuộc đàm phán.
- Góc nhìn xuyên suốt: "How a small nation out-negotiated superpowers".
- Chủ kênh nói tiếng Việt: trao đổi với chủ kênh bằng tiếng Việt, kịch bản viết bằng tiếng Anh.

## Nguyên tắc nội dung
1. **Cân bằng.** Mỗi tập trình bày quan điểm của các bên liên quan (Việt Nam Dân chủ Cộng hòa,
   Chính phủ Cách mạng Lâm thời, Mỹ, Việt Nam Cộng hòa). Không viết giọng tuyên truyền.
2. **Mọi dữ kiện phải có nguồn.** Ngày tháng, con số, câu trích đều ghi vào `sources.md` của tập,
   mỗi dữ kiện ít nhất 2 nguồn độc lập. Chưa kiểm chứng thì đánh dấu `[CHƯA KIỂM CHỨNG]`,
   không được đưa vào bản thu âm.
3. **Không bịa câu trích.** Chỉ dùng lời nói có nguồn gốc rõ ràng. Nếu là diễn giải thì viết rõ là diễn giải.
4. **Ưu tiên tài liệu gốc của chính các bên được nhắc tới.** Nghiên cứu từ nhiều nguồn, và với mỗi bên chính
   trong tập, cố tìm ít nhất một nguồn sơ cấp **của chính nước hoặc phe đó**: biên bản, điện tín, văn kiện, hồi ký
   người trong cuộc, ảnh và phim tư liệu từ kho lưu trữ của họ (danh sách kho ở `docs/archives.md`).
   Ví dụ: Paris 1973 dùng FRUS (Mỹ) cùng hồi ký, văn kiện phía Việt Nam; Bạch Đằng 1288 đối chiếu
   *Đại Việt sử ký toàn thư* với *Nguyên sử* (phía nhà Nguyên).
   - Ghi rõ mỗi nguồn là **sơ cấp hay thứ cấp** và **của bên nào** trong `sources.md`.
   - Khi các bên kể khác nhau, trình bày cả hai và nói rõ ai kể gì. Chỗ lệch nhau thường là nội dung hay nhất của tập.
   - Bản dịch phải ghi người dịch; tự dịch thì ghi "our translation" trên màn hình.
   - Nhiều bài báo chép lại cùng một nguồn chỉ tính là **một** nguồn.
   - Đưa bản scan tài liệu gốc lên màn hình (trang biên bản, điện tín, trang sử) kèm chú thích nguồn. Đây là thứ làm
     video có chiều sâu và đáng tin. Giấy phép từng tài liệu phải ghi vào `assets.csv`.
5. **Mỗi tập một cấu trúc riêng.** Không lặp một khuôn kịch bản cho mọi tập
   (YouTube cắt kiếm tiền với nội dung làm theo template).

## Nguyên tắc hình ảnh
- Phong cách kênh (đã chốt 30/11/2026): **"Hồ sơ lưu trữ"**, một bảng màu chung, chất liệu đổi theo thời kỳ.
  Bảng màu, font và component dùng chung nằm ở `remotion/src/components/brand/`; khung mẫu ở `remotion/src/style-tests/`.
  - **Thời hiện đại (từ khoảng 1900):** nền giấy kem, ảnh tư liệu đen trắng (A); trang hồ sơ giải mật, vạch che chữ
    cho các đoạn đàm phán kín (D), luôn ghi rõ "reconstruction, not a real document" nếu không phải tài liệu thật.
  - **Thời trung đại, cổ đại:** nhân vật rối cắt giấy 2D kiểu tranh Đông Hồ (nét mực dày, màu phẳng), ghi rõ
    "an illustration, not a likeness". Nhân vật vẽ một lần, tách lớp, cử động bằng Remotion; không vẽ lại từng cảnh bằng AI.
  - **Thẻ mở chương, logo:** sơn mài (đen, viền vàng) (F). **Bản đồ chiến sự:** kiểu phòng tác chiến (B).
  - Màu: kem `#F2E8D5`, mực `#1E1B18`, đỏ `#B3261E`, xanh xám `#3E5C76`, vàng sơn mài `#C9A45C`.
    **Đỏ chỉ dùng cho MỘT thứ quan trọng nhất trên mỗi khung hình.**
  - Font: Playfair Display (tiêu đề), Inter (chú thích), Special Elite (ngày tháng kiểu máy đánh chữ).
    Special Elite không có dấu tiếng Việt: tên có dấu luôn viết bằng Playfair hoặc Inter.
- Người thật (Lê Đức Thọ, Kissinger, Nguyễn Thị Bình...): chỉ dùng ảnh tư liệu thật hoặc
  tranh minh họa rõ ràng là tranh. **Không tạo ảnh/video AI trông như thật về người thật.**
- Cảnh AI chỉ dùng cho không khí (phòng họp, đường phố, thời tiết), không dựng lại sự kiện như phim tư liệu.
- Mỗi ảnh dùng trong video phải có một dòng trong `assets.csv` (nguồn + giấy phép).

## Nguyên tắc kỹ thuật
- Không commit file nặng (video, audio, ảnh gốc) — xem `.gitignore`.
- Không ghi API key vào bất kỳ file nào trong repo. Key nằm trong `.env`.
- Component Remotion dùng chung đặt ở `remotion/src/components/`, mỗi tập một composition riêng.

## Giọng văn kịch bản (tiếng Anh)
- Câu ngắn, viết để đọc thành tiếng. Mở đầu bằng một câu hỏi hoặc một nghịch lý trong 15 giây đầu.
- Giải thích tên riêng Việt Nam ngay lần đầu xuất hiện, kèm cách đọc gần đúng nếu cần.
- Tránh các từ đánh giá ("heroic", "evil"); để sự kiện tự nói.
