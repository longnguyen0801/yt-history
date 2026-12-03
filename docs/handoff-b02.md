# Bàn giao: tập b02 "Hà Nội 12/1972" (cập nhật 3/12/2026, ~00:10 — điểm dừng để đổi tài khoản Claude)

## CẬP NHẬT 3/12 trưa (dừng chuẩn bị fallback)
- Mục lục chung mới: `~/Library/Application Support/Claude/side-session-notes/local_f0263e24-59e3-4482-8c6e-b75f82d1ea51/RESUME-b02.md`.
- Phiên điều phối đã sửa các file dùng chung (commit `97cfe43`..`9ddae26`, `f36b488`): buồng lái B-52, bộ đồ tổ bay Mỹ, ánh sáng mặt dưới vành mũ,
  bóng đèn trong nhà, chum nước mái, `dur` riêng cho bản đồ/lab (lỗi Phần 1: durationInFrames trong Sequence = độ dài cả video). **Chưa gửi cho các phần.**
- Phần 2 cần render lại (cảnh giải thích SAM-2 bị chậm do lỗi `dur`), rồi kiểm tra độc lập, rồi gửi lại chủ kênh.
- Kiểu bản đồ chung `WarRoomMap` (commit `4178e31`), trang phục dân thường (`bf1f35b`), danh mục hành động R18 (`action-details.md`), quy tắc R18.

## TIẾP TỤC TỪ ĐÂY (phiên mới, tài khoản mới)
- **Mục lục chung của cả 4 phần:** `~/Library/Application Support/Claude/side-session-notes/local_f0263e24-59e3-4482-8c6e-b75f82d1ea51/RESUME-b02.md`
  (mỗi phần: worktree, nhánh, commit, file bàn giao riêng, việc tiếp theo, việc chờ chủ kênh).
- **Phần 2 (worktree này, nhánh `claude/battle-3d-prototype-0c7913`):** đã sửa đủ 18 mục QA + 2 lỗi chặn; bản gửi chủ kênh 2/12 23:47
  `remotion/out/b02-part2-720p-small.mp4` (nhịp hình 91%, −14,6 LUFS, flash đạt, luma 77, không im lặng). Chủ kênh: "mọi thứ khá ổn"; cảnh 5:56 đã thêm góc thấp.
  Chưa làm: cho agent kiểm tra độc lập soát lại bản 23:47; chờ chủ kênh review. Lệnh render: `remotion/out/p2-render.sh` (bundle trước vào `build`).
- **Quy tắc đồng bộ:** bản gốc duy nhất của `CLAUDE.md` + skill `battle-3d` là ở worktree này; các phần khác đọc theo đường dẫn tuyệt đối và ghi bài học
  vào INBOX `rules-sync.md` (cùng thư mục ghi chú). Phiên điều phối gộp INBOX vào skill (đã gộp đến A34).
- Không push, không merge vào main. Ba nhánh Phần 1/3/4 chưa merge vào nhánh này: chỉ merge khi chủ kênh bảo.


## CẬP NHẬT 2/12 khuya (phiên tiếp theo): đã làm mục 1–3 của "việc ngay tiếp theo"
- Nhịp hình đo trước bằng ảnh tĩnh (`remotion/scripts/pacing-stills.mjs`, xem skill "Pacing gate"): 66% → **89%**, phút đầu 100%.
- `★uyno-morning` đã dựng (`LabSky` "uyno-morning", `Craters` trong `air/fields.tsx`): sáng u ám, chuỗi hố bom đọng nước, không người, không khói.
- `★gci-officer` bỏ, thay `migClimb`. Câu 15 kết bằng radar Fan Song (`fanSong`), câu 16 sơ đồ 7,4 s rồi tên lửa trên ray (`railNose`).
- Câu 21: một lần phóng, hai góc (`launch-near` rồi `samLaunch` khớp đồng hồ); bỏ `trailUp` (ba vệt tên lửa lúc lời đọc nói "quả đầu tiên").
- Hai cảnh chen chiếu lại y hệt (`climbC` = `deckPunch`, `climbWideC` = `climbWide`) thay bằng `slewLong` và `loneB52` (mới).
- Chủ thể nhỏ: `cellBelow` và `climbWide` siết lại; `splitY` thay bằng `break`. `moonCross` giữ (B-52 ≈ 23% khi qua trăng).
- Agent kiểm tra độc lập (22:30): báo cáo `side-session-notes/.../qa-b02-p2-late.md` (2 BLOCKER, 16 FIX). Đã sửa: B1 (`roll-chase` MiG bắn F-4
  ở câu 6 → `escortsA`), B2 (điểm cháy + khói ở ruộng Phù Lỗ → bỏ), âm thanh (tên cảnh demo không khớp → 1,4 s im lặng, mất tiếng khoang bom),
  nhãn Uy Nỗ. **CHƯA sửa (FIX còn lại):** chấm radar thành một đốm (câu 11), buồng lái B-52 như lồng cháy (2:49, 4:51), vệt khói `launch-near` thành chuỗi hạt,
  `samLaunch` tên lửa gần nằm ngang rồi trời trống, nổ `miss` đĩa phẳng, `reverse` vành mũ buồng lái che 40%, `headOn` không thấy đối thủ, đạn vạch
  như gạch (4:10), `gunner-reverse` vệt thành chùm đèn + đỏ, chủ thể tối/nhỏ (slewRail, slewLong, slewTop, migDive, hitApproach, impact-wide),
  mặt đất phẳng kẻ ô (Hòa Lạc, impact-wide, Uy Nỗ, Phù Lỗ), quy tắc 6 (mới 1 cảnh mặt đất sau thả bom), giữ hình 11,8 s ở 5:47, chữ thẻ cuối khó đọc,
  nhãn "not to scale" thiếu ở vài cảnh đuổi bám.

## CẬP NHẬT (21:50): mọi agent đã dừng theo yêu cầu chủ kênh, đã commit
- Bản Phần 2 mới nhất: `remotion/out/b02-part2-720p.mp4` (bản "dựng lại theo thực đơn cảnh", 6:02): **81 cảnh / 74 kiểu, lặp 9%** (đạt ≤ 20%),
  kiểu cảnh mới mỗi phút 12/14/13/14/12/9 (đạt ≥ 8), luma 73,5, −14,7 LUFS, flash đạt. Sổ ghi cảnh: `remotion/src/episodes/b02/part2/SHOTLOG.md`.
- **Chưa đạt (việc ngay tiếp theo):**
  1. Nhịp hình 66%, phút đầu 83% (cần 85/90): đoạn sơ đồ hai chùm sóng 1:50–2:10 dài 11,2 s → tách ≤ 4–5 s, chèn cảnh 3D giữa sơ đồ
     (chùm sóng trên tốp B-52 nhìn từ dưới; tên lửa trên ray lúc đường lệnh hiện ra); tách cảnh dù (8,4 s) và đoạn nối dài của `phulo-fields`.
  2. Chủ thể < 8% bề ngang: `cellBelow`, `moonCross`, tách đôi chữ Y → siết ống kính hoặc bỏ.
  3. Hai cảnh giữ chỗ: `★gci-officer` (dòng 27) → **bỏ**, thay MiG-21 leo ra khỏi tầng mây dưới trăng (câu GCI chưa thu, không có nguồn về
     phòng chỉ huy); `★uyno-morning` (dòng 36) → dựng: hố bom đầy nước thành chuỗi trên ruộng lúc sáng sớm u ám, lũy tre làng, khói mỏng,
     không người (agent đang làm dở: `air/fields.tsx` có thể có phần hố bom chưa xong, `LabSky` shot "uyno-morning" chưa kiểm).
  4. Soát từng khung: mọi phát bắn đều thấy mục tiêu (quy tắc 4 trong skill).
  5. Sau khi đạt: agent kiểm tra độc lập soát R1–R17 + so đối thủ, rồi gửi chủ kênh bản 720p.
- Các agent cũ (dựng B-52, MiG/F-4, SAM, bầu trời, ghép phim) đã dừng; phiên mới tự giao việc lại, nhớ đưa bảng R1–R17 và skill vào mỗi lời giao.

Đọc file này trước khi làm tiếp ở phiên mới. Làm việc trong worktree `.claude/worktrees/battle-3d-prototype-0c7913`
(nhánh `claude/battle-3d-prototype-0c7913`), **không** phải `main`: `CLAUDE.md`, skill `battle-3d` và toàn bộ code 3D chỉ có ở nhánh này.

## Đọc gì trước
1. `CLAUDE.md` (worktree), mục "3D battle series", **bảng "Mistakes that came back" R1–R17** (cổng bắt buộc trước khi gửi chủ kênh).
2. `.claude/skills/battle-3d/SKILL.md`: mục "Air war scenes", "Checkable variety rules", nhật ký lỗi (cả A1–A7).
3. `episodes/b02-hanoi-1972/outline.md` (dàn ý bản 2, chia 4 phần, 18–20 phút).
4. `episodes/b02-hanoi-1972/script-p2.md` (lời đọc Phần 2 bản 3, **chủ kênh đã duyệt**, đã thu âm).
5. `docs/competitor-variety-b02-p2.md` (thực đơn cảnh, cách dựng lại 3:37–4:51), `docs/airdemo-qa-3.md`.

## Quyết định của chủ kênh (đã ghi vào CLAUDE.md, skill, bộ nhớ)
- Tập 3D dài 18–20 phút, làm thành 4 phần khoảng 5 phút, duyệt từng phần rồi ghép.
- Lời đọc không ngắt; bản đồ chuyển động luôn đọc hướng đi (có nguồn hoặc ghi "approximate").
- Máy bay luôn có vệt gió; tên lửa trượt phải đúng diễn biến thật; không lặp cảnh/góc (R15); không chiến phải đối đầu, súng bắn phải thấy mục tiêu
  (R16); thả bom thì cắt xuống mặt đất (R17).
- Sau khi gửi bản dựng, nếu chủ kênh chưa xem sau khoảng 5 phút: cho agent kiểm tra + so đối thủ, sửa, rồi mới gửi bản cuối.
- Không mua ảnh, không xin phép; chỉ tư liệu giấy phép mở.

## Đang ở đâu
| Việc | Trạng thái |
|---|---|
| Nguồn | `sources-vn.md`, `sources-us.md`, `sources-gaps.md`, `sources-routes.md`, `visual-spec.md` (chưa tick "Đã kiểm") |
| Dàn ý | bản 2 + bảng chia phần; đã qua fact-checker và balance-reviewer (`factcheck-outline-1.md`, `balance-outline-1.md`) |
| Lời đọc Phần 2 | bản 3 đã duyệt; thu ElevenLabs xong: `assets/audio/b02-p2/` (42 đoạn, ~339 s). Kịch bản gửi máy đọc: `episodes/b02-hanoi-1972/b02-p2/script.md` |
| Câu chưa thu (chờ nguồn) | dòng 14 (sơ tán 250.000 người), 20 câu 2 (màn hình sĩ quan tác chiến điện tử), 27 câu 2 (dẫn đường mặt đất), 28 (F-4 radar). Có nguồn thì sửa nhãn trong `b02-p2/script.md`, chạy `python3 tools/tts.py episodes/b02-hanoi-1972/b02-p2 --yes` (chỉ đọc đoạn mới) |
| Phần 2 (composition `B02Part2`) | `remotion/src/episodes/b02/part2/`; bản render mới nhất `remotion/out/b02-part2-720p.mp4` (21:25). **Đang dựng lại** theo thực đơn cảnh: bản 21:05 có 52% cảnh lặp (91 cảnh / 44 kiểu); nhịp hình 66%. Sổ ghi cảnh: `part2/SHOTLOG.md` (`makeShotlog.ts`) |
| Cảnh mới đã có (lab `AirLab`) | `pursuit`, `reverse`, `gunner-target`, `gunner-reverse` (fighters); `airfield-impact`, `impact-wide` (sky/targets.tsx); 4 cảnh giải thích SA-2; `eb66-jam`, `weasel`, `chaff-corridor`; `phulo-fields`; `miss-real` |
| Chưa đạt | `yard-impact` (mặt đất kẻ ô, nổ nhỏ: đang sửa, dùng Blender plate); buồng lái B-52 trong (tay áo, mũ: **không dùng**, dùng cảnh ngoài mũi `nose-night`); tay kíp radar mới đặt lên tay quay, quân phục 1972 chưa có nguồn (để tối, quay sau lưng); nhà mái Hà Nội còn vuông |
| Demo không chiến | `AirDemo` bản 3 (`remotion/out/airdemo-v3-1080.mp4`) chỉ dùng nội bộ |

## Việc tiếp theo
1. Dựng lại Phần 2 theo `docs/competitor-variety-b02-p2.md` §3–§4 và 7 quy tắc trong skill: lặp ≤ 20%, ≥ 8 kiểu cảnh mới/phút, cảnh chèn không dùng lại
   component, phát bắn nào cũng thấy mục tiêu, không hai máy bay khác phe bay song song > 1 s, ≥ 2 cảnh mặt đất mỗi lần thả bom, luma ≥ 60, chủ thể ≥ 8%.
2. Render 720p (`B02Part2Standard`), đo: `python3 tools/pacing_check.py <file>` (chạy từ checkout `main`, công cụ chỉ có ở đó),
   `python3 tools/flash_check.py <file>`, luma trung vị bằng ffmpeg, âm lượng từng cảnh (nền thấp hơn tiếng chính ≥ 8 dB).
3. Agent kiểm tra độc lập soát theo R1–R17 + so đối thủ, sửa, rồi mới gửi chủ kênh (720p, `SendUserFile`).
4. Sau Phần 2: Phần 1 (bàn đàm phán + cất cánh ban ngày; giờ cất cánh Guam 14:51 đêm 1 [sources-routes]), Phần 3 (đêm 3, đêm 26/12 bốn hướng,
   bức điện Hà Nội kể đúng giờ), Phần 4 (trận Desoto 3 ngày 27/12 có nguồn hai phía [sources-routes DF], hai cách đếm, Paris, CPCMLT, kết).

## Lệnh hay dùng
```bash
cd remotion && npx remotion bundle src/index.ts out/bundle-p2
npx remotion render out/bundle-p2 B02Part2Standard out/b02-part2-std.mp4 --gl=angle --concurrency=4
npx remotion still out/bundle-p2 AirLab out/stills/x.png --frame=60 --gl=angle --props='{"part":"sky","shot":"yard-impact"}'
npx tsc --noEmit
```
