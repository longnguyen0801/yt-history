# Tập 02: phương án tiêu đề và chữ thumbnail (30/11/2026, chưa chốt)

Soát bằng `.claude/skills/yt-package/title.py` (độ dài, trùng chữ với thumbnail) và `tools/title_patterns.py --check` (so với
mẫu đối thủ). Theo bài học tập 01: mở đầu bằng "Vietnam" + năm. Thumbnail không lặp chữ tiêu đề, tối đa 3 từ, xoay quanh câu hỏi
"bà đại diện cho ai" (gợi ý từ phân tích 5 video tham khảo, xem ghi chú phiên dev ngày 30/11/2026).

| # | Tiêu đề | Ký tự | title.py | Chữ thumbnail | Ghi chú |
|---|---|---|---|---|---|
| **A (đề xuất)** | Vietnam 1973: The Only Woman at the Paris Peace Table | 53 | 98/100 | **2 SIDES OR 4?** | Khớp tên tập, hứa đúng nội dung. Thumbnail là câu hỏi xương sống của tập (thẻ SIDE COUNT). title_patterns đếm "2 SIDES OR 4?" là 4 từ; cân nhắc "2 OR 4?" nếu cần gọn |
| B | Vietnam 1973: Who Was Madame Binh Really Speaking For? | 54 | 100/100 | **THE ONLY WOMAN** | Câu hỏi mở trong tiêu đề. Nhưng người xem Mỹ/Anh chưa biết "Madame Binh" là ai, nên tiêu đề dựa nhiều vào thumbnail và ảnh |
| C | Vietnam 1973: Four Signatures, Two Pages, One Woman | 51 | 98/100 | **NOT RECOGNIZED** | Ba con số, đúng chi tiết hai trang chữ ký. Hơi khó hiểu nếu chưa xem video |

Cả ba đều qua mốc 60 ký tự (desktop); trên mobile (~40 ký tự) chỉ còn "Vietnam 1973: The Only Woman at the…", vẫn giữ được chủ thể.
title_patterns: cả ba đều có năm (nhóm nổi dùng nhiều hơn 1,45 lần); không có chữ VIẾT HOA nhấn hay dạng "Explained" (cố ý: đây là
một câu chuyện, không phải video tổng quan, giống quyết định ở tập 01).

Đã loại:
- "Vietnam 1969: The Woman Washington Said Didn't Exist": nói quá. Nixon gọi CPCMLT là "a new name", không nói nó không tồn tại.
- "Paris 1969: The Woman Who Made Them Argue Over a Table": sai nhân quả. Tranh cãi về cái bàn là về tư cách của đoàn MTDTGP, mà lúc đó bà mới là phó đoàn.

Thumbnail: cần một **ảnh tư liệu thật có giấy phép** của bà Bình ở Paris (không dùng ảnh AI; CLAUDE.md). Ảnh hãng tin (AP, AFP, TTXVN)
mặc định có bản quyền; tìm ở NARA (ảnh lễ ký 27/1/1973) hoặc xin phép. Bài học tập 01: thiếu khuôn mặt lớn là điểm yếu nhất của thumbnail.
