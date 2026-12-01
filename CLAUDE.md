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

## Loạt trận đánh 3D (chốt 1/12/2026, rút từ prototype Điện Biên Phủ; chi tiết ở `docs/battle-3d-style.md`)
Quy trình đầy đủ ở skill `.claude/skills/battle-3d/SKILL.md`. **Mỗi thay đổi về cách dựng phải ghi ngay vào skill đó** (và vào đây nếu là quy tắc chung).
Chủ kênh muốn hình **chi tiết, đẹp, chuyển động mượt**; mức "low-poly đơn giản" là chưa đạt. Engine: `remotion/src/components/battle3d/`.
- **Người:** chỉ người chung chung (hình nộm CC0 Quaternius trong `troops.tsx`), **có khuôn mặt cơ bản** (mắt, lông mày, mũi,
  miệng, tai, tóc), không giống người thật nào. Người thật chỉ dùng ảnh tư liệu. Thân tô màu theo xương và phủ ống tay áo,
  ống quần liền để che khớp ma-nơ-canh; không để lộ khe da.
- **Trang phục, vũ khí, xe cộ phải đúng từng bên và đúng thời kỳ**, có nguồn trong `sources.md` (phần trang phục) trước khi vẽ.
  Chi tiết chưa có nguồn thì không vẽ. Vd. 1954: lính dù Pháp áo rằn ri lizard, mũ M1 hoặc mũ tai bèo; bộ đội áo vải dài tay,
  mũ phủ lá, dép cao su; dân công áo nâu, nón lá; xe đạp thồ khung đen.
- **Động tác phải đúng việc người ta làm thật:** kéo pháo là quàng dây qua vai, ngả người về trước, tay nắm dây trước ngực
  (không đẩy bằng tay); đẩy xe thồ là đẩy; bắn là ôm súng ngắm. Không có clip sẵn thì dựng tư thế bằng `pose` trong `troops.tsx`
  (`aimBone`, `armsTo`), không dùng clip sai việc cho đủ chỗ.
- **Chuyển động phải thật, không trượt:** nhịp clip đi bộ khớp tốc độ di chuyển (không để chân trượt); bánh xe quay theo
  quãng đường; xe nghiêng theo dốc; người và vật họ cầm đi chung một nhóm cứng (không tính vị trí riêng rẽ). Kiểm hướng đi bằng
  **hai ảnh tĩnh cách nhau vài chục khung**: người phải bước về phía mặt mình nhìn, không đi giật lùi. Tay phải chạm đúng chỗ cầm
  (ghi-đông, dây, báng súng) bằng IK (`ikArm`), không vòng tay ra sau lưng.
- **Cảnh chiến đấu** (bắn súng, đạn vạch, pháo nổ, bom rơi, máy bay bổ nhào) dùng `fx.tsx`: lửa, khói, đất đá; không ai bị trúng đạn,
  không thương tích. Kiểm điểm nổ, đường bay nằm **trong khung hình** và lô cốt, mục tiêu không bị đỉnh dốc che.
- **Hiệu ứng:** khói, bụi, lửa dùng hạt sprite mềm (`sprites.tsx`), không dùng khối cầu nhiều mặt. Lửa, chớp, đạn vạch phải
  sáng vượt ngưỡng để bloom làm chúng phát sáng. Vụ nổ lớn ở cảnh chính dùng lớp Blender (Mantaflow, `tools/blender/`) ghép bằng
  `Plate`. Mọi bản render có chớp nổ phải qua `python3 tools/flash_check.py <video>` (an toàn nhấp nháy) trước khi gửi.
- **Địa hình:** dùng DEM thật (Copernicus, SRTM), không dựng địa hình tưởng tượng cho trận có thật.
- **Tài nguyên tải về** (mô hình, texture, HDRI, animation, dữ liệu bản đồ): chỉ CC0, public domain, CC BY; không đăng nhập,
  không tạo tài khoản; mỗi file một dòng `assets.csv`; để trong `remotion/public/battle3d/` (ngoài git).
- **Lời đọc:** kịch bản ngắn trong `script.md` của tập, mỗi câu có mã nguồn; **chủ kênh duyệt trước khi thu** (tốn credit).
  Âm lượng bản xuất chuẩn hóa về −14 LUFS (`ffmpeg loudnorm`). Hiệu ứng âm thanh tự tổng hợp (`tools/battle_sfx.py`).
- **Kiểm ảnh tĩnh trước khi render, ở đầu, giữa, cuối mỗi cảnh và một ảnh cận người** (composition `TroopLineup`). Lỗi đã gặp,
  phải kiểm mỗi lần:
  - camera chui dưới đất: đặt độ cao camera = độ cao địa hình tại vị trí camera + khoảng cách mong muốn;
  - cây, bụi, cỏ che sát ống kính: loại cây cối khỏi vùng camera đi qua (cả điểm đầu và điểm cuối);
  - màu nội suy vượt quá 1 sinh màu lạ: luôn kẹp hệ số `lerp` trong [0, 1];
  - hàm băm nhiễu kém tạo dải ngang: dùng hàm băm trộn hai trục (`tex.ts`);
  - hàm truyền vào bộ dựng hình học (`modElev`, `cleared`...) phải bọc `useMemo`/`useCallback`, nếu không lưới bị dựng lại mỗi khung;
  - sương và khói quá dày che hết khung: lớp sương ≤ 0,15; kiểm khung ngay sau khi pháo bắn;
  - AO ở khoảng cách hàng km gây nhiễu tối: tắt AO (`ao: 0`) cho cảnh nhìn từ rất cao;
  - mảnh phủ dưới DEM (để lấp hai bên khung) phải nằm **thấp hơn** đáy thung lũng;
  - xem riêng một cảnh (`only`) có lớp mờ đen mở màn ở vài khung đầu, đừng nhầm là lỗi.
- Luôn có nhãn "3D reconstruction · generic figures · not to scale" trên cảnh 3D, "Schematic map · positions approximate" trên bản đồ.
- Render cả hai mức `high` và `standard`, ghi thời gian, dung lượng vào `docs/battle-3d-style.md`; gửi chủ kênh bản xem trước 720p.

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
