# Tập b02 — Shorts (dọc 9:16, 1080×1920)

Cắt từ video dài "Vietnam 1972: What Did the Christmas Bombing Change?" (https://youtu.be/Hh1IkVNBaI4).
Lời đọc lấy nguyên một dải câu **liền nhau** của video dài (Phần 2, câu 19–25 của `script-p2.md`), không viết câu mới, không thu giọng mới:
cùng file giọng `public/battle3d/voice-b02p2/` (ElevenLabs, Daniel Santorro) và cùng bản trộn tiếng (`AirDemoSound`) như video dài.
Tập 3D không dùng `tools/narration.py` (đó là công cụ của tập dạng ảnh); dải câu được lấy bằng cửa sổ khung của composition `B02Part2`.

- Composition `B02Short1` / `B02Short1Standard` (`remotion/src/episodes/b02/shorts/B02Short1.tsx`): render chính composition Phần 2
  (`B02Part2`, prop `vertical`) trong khung 1080×1920, cửa sổ đúng câu 19–25, rồi khung cuối 3 s `ShortEndCard`
  ("FULL STORY · The Weaker Hand · Vietnam 1972: What Did the Christmas Bombing Change? · @WeakerHand").
- **Dựng lại khung dọc, không cắt giữa bản 16:9:** mỗi cảnh 3D render lại ở tỉ lệ dọc. `portraitFov` (`components/battle3d/Stage.tsx`)
  nới góc nhìn dọc (tan × 1,8) khi khung dọc, để giữ ~57% bề ngang của khung 16:9 (không làm mất chủ thể lệch tâm); khung ngang không đổi.
  Cảnh mở đầu (`samSlew`, "The launcher turns. The rail lifts.") có máy quay riêng cho khung dọc: gần và cao hơn bờ ụ, bệ phóng chiếm khung.
- Chữ trên màn hình (trong vùng an toàn Shorts, tránh 330 px dưới và cột nút bên phải): "HANOI · 18 DEC 1972" trên cùng;
  "3D reconstruction · not to scale" 4 s đầu. Thước độ cao và nhãn góc của bản 16:9 tắt ở bản dọc.
- Không bản đồ trong đoạn này. Không thương vong, không máu. Một thứ đỏ mỗi khung (phù hiệu MiG không xuất hiện; lửa tên lửa màu cam vàng).
- Âm thanh: lời đọc + nền gió/động cơ/tên lửa của video dài, cùng mức; dưới khung cuối là nền gió của video dài, nhỏ.

## Short 1 · Phần 2, câu 19–25 · `out/shorts/b02-short-1.mp4`

**Câu đầu (móc):** "The launcher turns. The rail lifts."
**Câu cuối:** "Lower down, anti-aircraft guns fire into the sky below the bombers."

Cảnh: bệ SA-2 xoay, ray nâng (khung dọc riêng) → mũi B-52, đèn đồng hồ mờ, mũ tổ bay → đài dẫn đường Fan Song của trận địa
("At 7:44, according to Hanoi's records…") → quả tên lửa đầu tiên rời ray, góc gần trong trận địa, lửa và bụi (đúng lúc "leaves its rail")
→ tên lửa xuyên tầng mây → tên lửa trên mây, trời tối, đuổi theo ba vệt khói của tốp B-52 → chiếc B-52 nhìn từ phía dưới → nổ phía sau
mục tiêu, B-52 bay tiếp → pháo cao xạ bắn lên phía dưới tốp máy bay → khung cuối "FULL STORY".
Cách cắt câu 21–23 khác video dài (`SHORT1_PLAN` trong `B02Short1.tsx`): trong 45 s, hai cảnh mặt mây cách nhau 10 s đọc như cùng một hình
(nhịp hình 50%); cùng cảnh của video dài, chỉ đổi thứ tự và độ dài, lời đọc không đổi.

Nguồn của các câu (theo `script-p2.md`): [V4] (NDMS, đồ họa báo Nhân Dân 2022 theo hồ sơ Quân chủng PK-KQ: 19:44, Tiểu đoàn 78, Trung đoàn 257),
[G16] (tổ bay 6 người), *Linebacker II: A View from the Rock* (USAF 1979), [S4] (tầng đẩy), [V26] (lực lượng pháo cao xạ).

**Tiêu đề:** Hanoi 1972: the first SAM of the night
(`.claude/skills/yt-package/title.py`: 38 ký tự, 100/100; phương án khác: "B-52s over Hanoi: the first missile", 100/100)

**Mô tả:**
```
18 December 1972, 7:44 p.m. According to Hanoi's records, the first missile of the night leaves its rail. A 3D reconstruction of night one of the December bombing, with the voice from the full video.

Full video: https://youtu.be/Hh1IkVNBaI4

Main sources: Nhân Dân, "Hà Nội – Điện Biên Phủ trên không: 12 ngày đêm" (2022, from the Air Defence–Air Force Command records); James R. McCarthy and George B. Allison, "Linebacker II: A View from the Rock" (USAF, 1979).

CREDITS
• 3D model "Banana" by Poly by Google, CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), via https://poly.pizza/m/d0WJSiuOz6o
CC0 3D models and textures (Quaternius, Poly Haven) are not listed individually. Sound effects are our own.

#history #vietnam #linebacker2
```
Khi đăng: ngôn ngữ video English, không dành cho trẻ em; **bật nhãn "altered or synthetic content"** nếu video dài đã bật (cảnh 3D dựng lại).
"Related video": gắn video dài khi tính năng đã mở (cần xác minh nâng cao); link đã có trong mô tả.

## Đo (điền sau khi render)
- File đăng: `remotion/out/shorts/b02-short-1.mp4` (33,2 MB, 45,6 s, 1080×1920; không đưa lên GitHub). Bản xem thử: `b02-short-1-preview.mp4` (17,6 MB).
- Âm lượng −15,2 LUFS (loudnorm hai lượt, đích −15). Nháy sáng (`flash_check.py`): ĐẠT. Khoảng lặng > 1,5 s: không có.
- Nhịp hình (`tools/pacing_check.py`): 100%, phút đầu 100%, ĐẠT.
- Chưa tải lên YouTube; phiên điều phối lên lịch sau khi chủ kênh duyệt.
