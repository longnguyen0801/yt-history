# QA b03 Phần 3, bản r3 (`b03p3-standard-r3.mp4`, 1080p, 251 s), 4/12/2026

Người kiểm: checker nội bộ (R14). Đã đọc: CLAUDE.md (R1–R18, quy tắc từ tập 02, 3D, an toàn kênh), SKILL battle-3d, INBOX rules-sync-b03 (mọi dòng), script.md Phần 3, sources.md N29–N44 / W8–W15 / M3, shots-p3.md, competitor-review-pearl-harbor, madeunseen-study.
Cách kiểm: ảnh mỗi 2 s (bảng tiếp xúc), ảnh full-res ở các điểm nghi vấn, chuỗi 12 khung ở 8 lần cắt vào/ra cảnh 3D, độ sáng trung bình từng khung (160×90, mọi khung) theo từng shot, RMS âm thanh ở đoạn nói và đoạn nghỉ.
Ảnh minh chứng: `/private/tmp/claude-501/s/381599999453/scratchpad/qa/p3r3/` (sheet_*.jpg, full/grp*.jpg, full/blink… `blink.jpg`, runs/).

## BLOCKER
| Thời điểm | Shot | Thấy gì | Quy tắc | Cách sửa |
|---|---|---|---|---|
| 0:52.6–0:54.8 | finalLine | Bản đồ rộng có vẽ quần đảo Hoàng Sa (4 chấm) nhưng **không có nhãn "Hoàng Sa (Vietnam)"** (East Sea có nhãn). | CLAUDE.md "Channel safety": vẽ và ghi nhãn "Hoàng Sa (Vietnam)" trên mọi bản đồ; INBOX 4/12 (East Sea), INBOX 03:30 (Part 3 tự vẽ nhãn khi đảo trong khung) | Thêm nhãn Hoàng Sa (Vietnam) cho camera finalLine (cách mép ≥ 140 px), hoặc cắt khung không chứa đảo |
| 3:26–3:30 | threeHanoi | Ba thẻ "WASHINGTON 27 MAY 1955 / SAIGON 16 JULY 1955 / **HANOI 19 JULY 1955**" đặt trên ảnh **Genève 3/9/1954** (ETH 017792). | CLAUDE.md "Never put a place or date label on a photo taken at another place or time … even with a small caption: if there is no correct photo, use a map" | Đặt ba thẻ trên bản đồ (Washington/Sài Gòn/Hà Nội) hoặc một góc phòng 3D mới; không dùng ảnh Genève |
| 1:08.6–1:12.6 | finalSession | Thẻ lớn "21 JULY · FINAL SESSION" trên ảnh chụp **3/9/1954** (chú thích nhỏ ghi rõ 3/9). Cùng thành phố, khác ngày. | Cùng quy tắc trên ("even with a small caption") | Bỏ ngày khỏi thẻ trên ảnh (chỉ "GENEVA"), đưa "21 JULY · FINAL SESSION" sang cảnh phòng họp 3D hoặc thẻ trên bản đồ |

## FIX
| Thời điểm | Shot | Thấy gì | Quy tắc | Cách sửa |
|---|---|---|---|---|
| 0:11.77–0:12.05 | signedNight | Bản đồ châu Âu **mở từ đen** (độ sáng 16→140 trong 8 khung): chớp đen. | INBOX 19:55 (WarRoomMap `fadeIn`, kiểm khung 0 của mọi bản đồ) | `EuropeLocator` truyền `fadeIn={1}` như LineMap |
| 1:57–2:02; 3:37–3:42 | dongCard; allLines | **Đường nối DEM hình chữ nhật**: một mảng địa hình nét hơn, màu khác, cạnh thẳng (đồng bằng sông Hồng; vùng Điện Biên). | SKILL "Shared war-room map"; R7 (chi tiết, không lỗi) | Sửa vùng patch DEM độ phân giải cao (feather mép / cùng tông) hoặc đổi khung để patch nằm ngoài |
| 0:47–0:52.6 | icc | Sông màu xám phẳng **đọc như đường nhựa**; ba nhãn CANADA / INDIA (chair) / POLAND lơ lửng trên đồng trống, không có hành động. | INBOX 03:30 (e) nước nhìn thấp ra tuyết/nhựa; R18 | Dùng nước Reflector như riverHero; hoặc thay bằng góc phòng/bản đồ có ba nhãn; nếu giữ 3D, thêm chi tiết có nguồn (cầu, đồn) |
| 1:52–1:57 | ic50Quote | Mặt nước bên phải khung **trắng như tuyết**. | INBOX 03:30 (e) | Như trên: Reflector + glint, hoặc đổi góc |
| 2:08–2:13 vs 0:03–0:07 | dongQuote vs datedNight | Cùng một góc: nhìn dọc lối giữa tới cửa đôi, đèn bàn ở giữa, bàn xanh hai bên. | R15 | Đổi góc/ống kính dongQuote (vd. cận bàn đêm, ánh đèn bên, độ sâu trường ảnh) |
| 2:33.6–2:43 | navyCount + algol | **Cùng ảnh USS Algol hai lần liền** (lần đầu tối làm nền thẻ số, lần sau sáng). Ảnh Genève 3/9/1954 cũng dùng hai lần (1:08, 3:26). | R15 | navyCount dùng nền bản đồ (như giapCount: cùng khuôn hai chiều); Genève 3/9 chỉ dùng một lần |
| 2:46 | clock300 | Hai thứ đỏ: chữ "MAY 1955" đỏ + đường giới tuyến đỏ; chữ "DAY" đè lên đường đỏ. | R4; INBOX "đường đang kể là thứ đỏ DUY NHẤT" | Chữ MAY 1955 màu kem/vàng sơn mài, hoặc ẩn đường đỏ trong shot này; dời số khỏi đường |
| 0:17–0:22.6 | buu | Chú giải có dòng đỏ "Provisional military demarcation line" nhưng **khung không có đường đỏ**; vùng "July 1954 (Pentagon Papers map)" chỉ là nét đứt mờ. | SKILL "Side legend": chú giải khớp cái đang thấy | Bỏ dòng đỏ khỏi chú giải shot này; đậm vùng 1954 lên để đọc được |
| 2:47.9–2:50 | riverIn | Hai dòng credit **chồng lên nhau** ở góc dưới phải (credit bản đồ + nhãn "3D reconstruction"); bản đồ mở đầu bị mờ (phóng to ảnh nhỏ). | CLAUDE.md "No overlapping text at transitions"; R3 | Nhãn 3D xuất hiện sau khi mặt nạ tròn chuyển xong; credit bản đồ tắt trước; render bản đồ ở span gốc |
| 3:16.95–3:26.1 | notSign | **9,2 s một góc** nước thấp gần như đứng yên, không hành động. | R10, R18; Pearl Harbor "no shot still > 3 s" | Chia 2 góc (vd. góc nước thấp + góc cầu cao), hoặc cắt sang bản đồ Sài Gòn ở giữa câu |
| 0:01–0:07 | countdown + datedNight | "20 JULY · 24:00" in hai lần trong 5 s (thẻ lịch rồi nhãn dưới "20 JULY 1954 · 24:00"); lời đọc nói đúng câu đó. | CLAUDE.md "Do not print a sentence the narration has just said" | Bỏ nhãn dưới của datedNight (giữ dòng phụ "the time and date written on the agreement" nếu cần, gộp vào thẻ lịch) |
| 3:06–3:12 | dullesQuote | Dấu "…" bỏ mất "**by Communists**": nguyên văn N44 "rigid guarantees by Communists for genuinely free elections". Bỏ chữ làm mất ai phải bảo đảm. | Nguyên tắc 3 (không bóp méo câu trích) | In đủ 7 chữ: "rigid guarantees by Communists for genuinely free elections" |
| 0:22.6–0:28.85 | sigBlocks | Hai khối chữ ký in như nguyên văn ("For the Commander-in-Chief of the People's Army of Viet-Nam" / "… French Union forces in Indo-China") nhưng sources.md N29 chỉ có diễn giải tiếng Việt. Không phát hiện sai, nhưng chưa ghi nguyên văn. | Nguyên tắc 2 (mỗi chữ trên màn hình có nguồn ghi lại) | Chép nguyên văn khối chữ ký FRUS d1035 vào N29 (hoặc Avalon inch001) |

## NOTE
- Độ tối: ngoài 7 shot đã xếp hàng sửa, còn sát ngưỡng: provisional (73,6), usQuote (73,9), washNote (74,0), threeWash (79,6, khung đầu 61). Khung 0 của Phần 3 (0:00) mở từ đen: khi ghép sau Phần 2 sẽ thành một chớp đen; thống nhất với người ghép.
- dmz 0:28.9–0:31: hộp sơ đồ tối và trống ~2 s trước khi đường vẽ ra. giapCount 2:21–2:25: hộp tên có nửa dưới trống 4,4 s (số xuất hiện 145,3 s, lời "seventy" 146,5 s: đúng nhịp, nhưng hộp nên nhỏ lại cho tới khi có số).
- allLines 3:37: vòng đỏ ở Điện Biên Phủ không có nhãn; bản đồ rất mờ. Thêm "Điện Biên Phủ" (Inter), render ở độ phân giải gốc.
- threeWash 3:02: "Advise Diệm to demand rigid guarantees" là diễn giải của kênh, đặt như chữ trong tài liệu. Chấp nhận được trong một thẻ niên biểu (có ngày, nơi, FRUS), nhưng nên in nghiêng nhạt hoặc thêm "(paraphrase)" cho đồng bộ với thẻ HANOI.
- Phiên âm "Vo Nguyen Zap": kiểm lại với quy ước trong `voice-test.md` (Phần 1–2 dùng cách nào thì dùng cùng cách).
- Trang tài liệu: Phần 3 có 2 (page1 5,9 s; art1Page 4,6 s), đều ≤ 6 s. Tổng cả tập ≤ 4: điều phối kiểm cùng Phần 1–2.
- Cân bằng: hai chiều di chuyển cùng khuôn bản đồ + thẻ số (đúng quyết định). Nhưng chiều Nam có thêm hai shot ảnh tàu Mỹ, chiều Bắc không có ảnh nào. Sửa R15 ở trên (navyCount sang bản đồ) cũng làm cân hơn. Phần kết: mỗi bên một thẻ, nhưng hai bên (Trung Quốc, Mỹ) đứng trên bản đồ còn ba bên kia trong phòng: chấp nhận được.
- Câu trích đã khớp sources: Art. 14(d) "shall be permitted and helped to do so" (N33); "not … a political or territorial boundary" (N35, lược hợp lệ); "refrain from the threat or the use of force" (N38); "inconsistent with the will of the nation" (N39, IC/50 d1045); "often think of the people in the South" (N41, ghi Asselin dịch); "We did not sign the Geneva accords" (N42, ghi "draft as sent to the U.S. embassy"); "free general elections all over Viet-Nam" (N43); số > 70,000 (W10b, gán tên Giáp), ≈ 293,000 (W11b, gán tên Hải quân Mỹ); ICC "India (chair)" (N34); Sầm Sơn 25/9/1954, Cà Mau, Quy Nhơn (W9); Hải Phòng–Sài Gòn 8/1954–5/1955 (W12); cầu 1952 (W15); Bồ Hồ Sư "position approximate" (M3).
- Nhãn 3D: có ở mọi shot 3D/phòng trong 3–4 s đầu rồi tắt (đạt). Nhãn bản đồ "Schematic map · positions approximate" có suốt shot (đạt). Không thấy "South China Sea", không có "NORTH/SOUTH VIETNAM", không có sân bay 1972 (đạt). washNote 4:04 có đủ East Sea / Hoàng Sa (Vietnam) / Trường Sa (Vietnam).
- Chuỗi khung 3D (icc, ic50Quote, riverHero, threeSaigon, riverIn): không thấy nhảy hình, cây nổi, camera dưới đất hay z-fighting. Thẻ ở threeSaigon hiện ngay ở lần cắt cứng (không phải lúc hòa hình): chấp nhận được.
- Âm thanh: lời đọc RMS khoảng −19/−21 dBFS; đoạn nghỉ −39 đến −54 dBFS (nền thấp hơn lời ≥ 18 dB, đạt). Có điểm nhấn ở 3:36,5 thấp hơn lời ~6 dB (hợp lý). Lời đọc rõ. Còn phải chuẩn hóa −14 LUFS khi xuất.

## So với Pearl Harbor / MadeUnseen
- **Vật thể hero (A6):** Pearl Harbor có một vật thể chi tiết, camera thấp gần nhìn lên. Ở đây cầu Hiền Lương 1952 chỉ là một nét mảnh ngang khung, nhìn từ xa ngang mặt nước (2:58, 3:42). Nên có 1 góc thấp sát trụ/lan can gỗ (W15: 7 nhịp, trụ bê tông, mặt gỗ, lan can 1,2 m), lấy nét chặt (A3).
- **Tiền cảnh lướt qua (A5) và người (C2):** Phần 3 không có tiền cảnh lướt sát ống kính nào, và không có người suốt 4 phút. MadeUnseen kết bằng phòng hai phía + bàn tay ký giấy. Gợi ý (nếu có nguồn): bàn tay chung chung ký/đóng dấu trong phòng 3D (không mặt), bến tàu xếp hàng không có mặt người rõ.
- **Hành động mỗi shot (C3/R18):** các góc phòng và sông phần lớn chỉ là camera trôi qua cảnh trống. Pearl Harbor không để shot nào đứng > 3 s; notSign 9 s, finalLineClose 9 s, giapCount 8 s là ba chỗ cảm thấy chậm nhất.
- **Ánh sáng (A2):** đối thủ đo độ sáng 85–110 ban ngày; Phần 3 có 7–11 shot dưới 75.

## Kết luận
**Chưa gửi.** Gửi chủ kênh sau khi sửa 3 BLOCKER (nhãn Hoàng Sa ở finalLine; hai thẻ ngày/nơi đặt trên ảnh Genève sai ngày/nơi) và các mục FIX (chủ yếu sửa nhanh: fadeIn, mảng DEM, nước, R15, hai thứ đỏ, chú giải, câu Dulles, chép nguyên văn khối chữ ký). Không phải ghi âm lại câu nào.
