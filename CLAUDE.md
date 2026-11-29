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
4. **Mỗi tập một cấu trúc riêng.** Không lặp một khuôn kịch bản cho mọi tập
   (YouTube cắt kiếm tiền với nội dung làm theo template).

## Nguyên tắc hình ảnh
- Một phong cách thống nhất cho cả kênh: [CHƯA CHỐT — điền sau khi chọn style].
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
