# Quy ước kênh — đọc trước khi làm bất cứ việc gì

## Kênh này là gì
- **Tên kênh: The Weaker Hand** (chốt 30/11/2026). Kênh đã tạo 30/11/2026 trên Gmail riêng của kênh (không ghi địa chỉ vào repo công khai), handle **@WeakerHand** (@TheWeakerHand đã có người dùng), youtube.com/@WeakerHand. Tên miền dự kiến: theweakerhand.com.
  Câu giới thiệu: *"How small nations negotiate with superpowers, and sometimes win."*
  Viết đúng hoa thường "The Weaker Hand"; không dịch tên kênh sang tiếng Việt trong video.
- Kênh YouTube lịch sử, **video bằng tiếng Anh**, khán giả mục tiêu: Mỹ, Anh, Úc, Canada.
- Chủ đề: lịch sử Việt Nam và thế giới, kể qua các cuộc đàm phán.
- Góc nhìn xuyên suốt: "How a small nation out-negotiated superpowers".
- Chủ kênh nói tiếng Việt: trao đổi với chủ kênh bằng tiếng Việt, kịch bản viết bằng tiếng Anh.

## Nguyên tắc nội dung
1. **Cân bằng.** Mỗi tập trình bày quan điểm của các bên liên quan (Việt Nam Dân chủ Cộng hòa,
   Chính phủ Cách mạng Lâm thời, Mỹ, Việt Nam Cộng hòa). Không viết giọng tuyên truyền.
2. **Mọi dữ kiện phải có nguồn, mức độ tùy loại câu** (sửa 30/11/2026). Ghi vào `sources.md` của tập, kèm mức:
   - **Chặt (C):** câu trích trực tiếp; con số thương vong hoặc số liệu đang tranh cãi; câu buộc tội hoặc nói xấu một bên;
     chuyện về người còn sống. Cần **2 nguồn độc lập**. Ngoại lệ duy nhất: câu trích lấy từ chính văn bản gốc của người nói
     (biên bản FRUS, tuyên bố do chính họ công bố) được dùng với 1 nguồn, nếu nói rõ nguồn trong lời đọc hoặc trên màn hình.
     Số thương vong **không** có ngoại lệ.
   - **Vừa (V):** dữ kiện cơ bản không ai tranh cãi: ngày tháng, chức vụ, ai gặp ai, ở đâu. **1 nguồn đáng tin** là đủ
     (FRUS và văn kiện chính phủ, nobelprize.org, Britannica, Universalis, báo chính thống, sách nghiên cứu).
   - **Nhẹ (N):** bối cảnh chung mà sách nào cũng viết (vd. Nixon thăm Bắc Kinh 1972, trận Điện Biên Phủ 1954). Không cần
     ghi từng câu; chỉ cần có trong mục "Tài liệu đọc thêm" của tập.
   - Câu mức C chỉ có 1 nguồn (ngoài ngoại lệ trên) **vẫn đọc được nếu nói rõ nguồn** trong lời ("according to TIME magazine"),
     trừ số thương vong và câu buộc tội.
   - Câu không đạt mức của nó thì đánh dấu `[CHƯA KIỂM CHỨNG]` và không đưa vào bản thu âm.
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
- **Cách dựng (chốt 30/11/2026, sau khi so với các kênh đang làm tốt, xem `docs/style-review-2026-11-30.md`):**
  - Mọi cảnh là **ảnh hoặc phim tràn toàn màn hình**, chuyển cảnh hòa trộn; không đặt ảnh trong khung trên nền giấy
    kiểu slide. Component: `PhotoSequence` + `TextOverlay` (`remotion/src/components/`).
  - **Ít chữ:** chỉ in chữ cho tên người lần đầu (kèm cách đọc nếu là tên Việt), ngày tháng, con số, câu trích.
    Không in lại câu mà lời đọc vừa nói. Ngày hoặc con số quan trọng: một chữ lớn giữa màn hình.
  - **Chú thích ảnh trên hình chỉ khi cần:** năm hoặc nơi chụp khác điều đang kể; tài liệu gốc đưa ra làm bằng chứng;
    cần xác định ai là ai. Ảnh lặp lại chỉ chú thích lần đầu. Các ảnh còn lại ghi nguồn trong phần mô tả video:
    chạy `tools/credits.py` (ảnh CC BY/BY-SA ghi riêng tác giả và giấy phép; ảnh public domain **không** ghi trong mô tả,
    chỉ ghi trong `credits-full.md` để kháng nghị).
  - **Mô tả video gọn (chốt 1/12/2026, từ tập 02):** câu mở và chapter ở trên; mục nguồn chỉ 2–3 nguồn chính,
    danh sách đầy đủ nằm trong `sources.md` của tập. Ghi công ảnh CC luôn giữ (giấy phép bắt buộc).
  - **Nhạc nền** nằm dưới lời đọc khoảng 18 dB, chỉ to lên ở khoảng nghỉ dài (chuyển phần, thẻ chương).
- **Quy tắc dựng rút ra từ tập 02 (chốt 1/12/2026, sau 4 vòng sửa và so với 8 video đối thủ).** Áp dụng từ lúc lập `shots.md`,
  không đợi chủ kênh xem bản nháp mới sửa:
  - **Nhịp hình:** ≥ 85% số khoảng 10 giây có hình mới, phút đầu ≥ 90%, không đoạn nào đứng một hình quá 10–15 giây
    (đối thủ đo được 80–97%, phút đầu phần lớn 100%). Đo bằng `python3 tools/pacing_check.py out/<bản>.mp4 --timeline ...`;
    `tools/episode.py build --render` tự đo và chặn nếu chưa đạt. Chưa đạt thì **không** gửi bản nháp cho chủ kênh.
  - **Ảnh làm nền ≥ 90% thời lượng.** Không thẻ chữ hay trang tài liệu kín màn hình kiểu slide. Thẻ chương, thẻ đối chiếu
    (vd. SIDE COUNT) đặt bán trong suốt lên ảnh. Trang tài liệu thật (scan, FRUS gõ lại) tối đa 4 lần mỗi tập, mỗi lần ≤ 6 giây.
    Bản đồ chỉ ở chỗ cần định vị.
  - **Chữ trên ảnh ít và nhỏ:** câu trích chỉ in cụm quan trọng (≤ 8 từ) ở 1/3 dưới, kèm dòng nguồn nhỏ; câu đầy đủ để lời đọc
    nói. Tối đa khoảng 6 câu trích in đầy đủ mỗi tập. Làm tối ảnh tối đa khoảng 25%, chỉ bằng dải gradient ở vùng có chữ.
  - **Không in diễn giải của kênh thành chữ to** (vd. "steered from Hanoi"): chữ trên màn hình chỉ là lời có nguồn, tên, ngày, số.
  - **Chữ không chồng nhau khi chuyển cảnh:** lớp chữ hiện sau khi hai ảnh hòa trộn xong và tắt trước khi cảnh kết thúc.
  - **Không đặt nhãn địa danh hay ngày lên ảnh chụp ở nơi, lúc khác** (vd. "JAKARTA 1965" trên ảnh Amsterdam 1967), kể cả khi
    có chú thích nhỏ: không có ảnh đúng thì dùng bản đồ.
  - **Ưu tiên ảnh thời chiến và đời sống người dân** (chợ, phố, nông dân, trẻ em, người tản cư, hầm trú ẩn) của cả hai miền,
    hơn ảnh chính khách. Không xác chết, không thương tích nặng; ảnh trẻ em, người dân lúc khó khăn chỉ chọn ảnh giữ phẩm giá.
  - **Chỉ dùng tư liệu đã có giấy phép mở** (public domain, CC0, CC BY/BY-SA, giấy phép chính phủ mở): chủ kênh không mua ảnh
    và không xin phép (quyết định 1/12/2026). Ảnh hãng tin bị loại kể cả khi Commons gắn nhãn PD.
  - **Tải ảnh từ Wikimedia Commons chậm:** chờ khoảng 10 giây mỗi ảnh, gặp lỗi 429 thì chờ 60 giây rồi thử lại.
  - **Hiệu ứng lia/zoom theo độ dài từng cảnh:** episode mới truyền `frames` vào `SegmentTiming`, xem `useSceneFrames()` trong
    `remotion/src/components/scene/SpokenTiming.tsx`. Thẻ cuối phần cần khoảng nghỉ: ghi `episodes/<tập>/pauses.json`.

## An toàn kênh (kiếm tiền, bản quyền, report)
Kênh lịch sử chiến tranh dễ bị giới hạn quảng cáo, khiếu nại bản quyền và report hàng loạt. Mỗi tập phải tuân thủ:
- **Không làm nội dung hàng loạt.** Không dùng công cụ "làm video tự động"; mỗi tập một cấu trúc, một góc nhìn do chủ kênh
  định hướng. YouTube tắt kiếm tiền **cả kênh** khi coi nội dung là không nguyên bản.
- **Bản quyền:** chỉ dùng tư liệu đã có dòng trong `assets.csv` với giấy phép rõ ràng. Ưu tiên tài liệu public domain
  (NARA, FRUS, CIA Reading Room). Phim thời sự và ảnh của hãng tin (AP, Getty, British Pathé, TTXVN...) mặc định có bản quyền.
  Nhạc nền chỉ lấy từ YouTube Audio Library hoặc nguồn có giấy phép ghi rõ. 3 lần cảnh cáo bản quyền là mất kênh.
- **Hình ảnh bạo lực:** không đưa xác chết, thương tích lên thumbnail hoặc vào 30 giây đầu. Nếu thật sự cần thì làm mờ,
  có lời dẫn mang tính giáo dục.
- **Biểu tượng, tài liệu tuyên truyền** (cờ, khẩu hiệu, áp phích, phim tuyên truyền của bất kỳ bên nào) luôn đi kèm lời dẫn
  và chú thích bối cảnh, không chiếu trơn.
- **Nhãn AI:** bật nhãn "altered or synthetic content" khi upload nếu video có cảnh AI trông như thật.
- **Tên biển và quần đảo trên mọi bản đồ, thẻ, mô tả, phụ đề (chủ kênh chốt 3/12/2026, áp dụng mọi tập):** ghi **"East Sea"** (Biển Đông), **không bao giờ** ghi "South China Sea"; vẽ và ghi **"Hoàng Sa (Vietnam)"**, **"Trường Sa (Vietnam)"**. Đây là quyết định của chủ kênh, đứng trên dòng "không trình bày yêu sách lãnh thổ… như sự thật của một bên" ở mục An toàn kênh (chỉ riêng về tên gọi và hai quần đảo này). Component bản đồ dùng chung `warRoomMap.tsx` đã làm sẵn; soát nhãn này trước khi gửi bản nháp.
- **Chủ đề nhạy cảm** (chiến tranh biên giới 1979, Biển Đông, Việt Nam Cộng hòa, quan hệ với Nga sau 2022): dễ bị nhiều phía
  report và tấn công bình luận. Chỉ làm khi kênh đã ổn định, fact-checker và balance-reviewer soát kỹ, không trình bày
  yêu sách lãnh thổ đang tranh chấp như sự thật của một bên.
- **Lưu bằng chứng:** giữ bản xuất cuối, `script.md`, `sources.md`, `assets.csv` của từng video để kháng nghị khi bị khiếu nại.
- **Bình luận:** bật lọc bình luận và danh sách từ khóa chặn trước khi đăng video đầu tiên.
- Chính sách YouTube đổi thường xuyên: đọc lại chính sách kiếm tiền và nguyên tắc cộng đồng trước khi nộp đơn YPP
  và mỗi vài tháng một lần.

## Nguyên tắc kỹ thuật
- Không commit file nặng (video, audio, ảnh gốc) — xem `.gitignore`.
- Không ghi API key vào bất kỳ file nào trong repo. Key nằm trong `.env`.
- Component Remotion dùng chung đặt ở `remotion/src/components/`, mỗi tập một composition riêng.

## Giọng đọc (chốt 30/11/2026)
- **ElevenLabs, giọng "Daniel Santorro"**, Voice ID `IaLlv9y79vTKyEF4AyAV` (https://elevenlabs.io/voices/IaLlv9y79vTKyEF4AyAV).
  Giọng nam Anh-Anh, trầm, danh mục Narrative Story, ít người dùng (khoảng 368 lúc chọn). Dùng cố định cho mọi tập.
- Gói ElevenLabs phải là gói trả phí (Starter trở lên) để có quyền thương mại. File tạo bằng gói miễn phí **không** được dùng trong video.
- Thiết lập khởi điểm: model chất lượng cao nhất của gói (không dùng bản Flash để thu thật), Stability khoảng 50–60%,
  Style thấp (0–15%). Mục tiêu: điềm tĩnh, nhịp đều kiểu phim tài liệu; không kịch tính, không giọng trailer.
  Chốt thông số cụ thể sau lần thu thật đầu tiên rồi ghi lại vào đây.
- Tên riêng tiếng Việt: đưa vào từ điển phát âm của ElevenLabs, hoặc viết lại theo cách đọc trong văn bản gửi đi đọc
  (vd. "Le Duc Tho" / "Lay Dook Taw"), xem `episodes/01-le-duc-tho-nobel/voice-test.md`.
- Rủi ro: giọng trong thư viện cộng đồng có thể bị chủ giọng gỡ hoặc đổi điều kiện. Lưu lại file thu của từng tập; nếu giọng
  bị gỡ, chọn giọng thay thế gần nhất và ghi rõ từ tập nào đổi giọng.
- Không nhân bản giọng người thật nào khác.

## Giọng văn kịch bản (tiếng Anh)
- Câu ngắn, viết để đọc thành tiếng. Mở đầu bằng một câu hỏi hoặc một nghịch lý trong 15 giây đầu.
- Giải thích tên riêng Việt Nam ngay lần đầu xuất hiện, kèm cách đọc gần đúng nếu cần.
- Tránh các từ đánh giá ("heroic", "evil"); để sự kiện tự nói.
