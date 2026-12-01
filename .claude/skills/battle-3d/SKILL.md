---
name: battle-3d
description: >-
  Dựng cảnh trận đánh 3D cho kênh The Weaker Hand (Remotion + three.js): địa hình DEM thật, nhân vật chung chung có
  khuôn mặt và quân phục đúng từng bên, tư thế bằng IK, khói lửa nổ, bản đồ động, lời đọc và âm thanh, kiểm ảnh tĩnh,
  render high/standard. Dùng khi chủ kênh nói "làm cảnh 3D", "trận ... 3D", "thêm cảnh chiến đấu", "sửa nhân vật/hiệu ứng",
  "render bản trình diễn", hoặc khi sửa bất cứ file nào trong remotion/src/components/battle3d/ hay remotion/src/episodes/b*/.
---

# Loạt trận đánh 3D

Đọc `CLAUDE.md` trước (mục "Loạt trận đánh 3D" và các quy tắc nguồn, người thật, bản quyền). Chi tiết kỹ thuật và số đo
ở `docs/battle-3d-style.md`. Prototype mẫu: Điện Biên Phủ, `remotion/src/episodes/b01/demo/` (composition `DbpDemo`,
`DbpDemoStandard`, kiểm tra nhân vật `TroopLineup`).

**Quy tắc của skill này:** sau MỖI thay đổi về cách dựng (một lỗi mới, một kỹ thuật mới, một yêu cầu mới của chủ kênh),
cập nhật ngay skill này (và `CLAUDE.md` nếu là quy tắc chung) trong cùng lượt làm việc. Đừng để bài học chỉ nằm trong hội thoại.

## Yêu cầu chất lượng của chủ kênh (tích lũy)
- Hình **chi tiết, đẹp, chuyển động mượt**; low-poly đơn giản là chưa đạt. Phong cách tham khảo: phim tài liệu 3D kiểu Yarnhub,
  nhưng không chép giao diện, nhân vật, khung hình của ai.
- Người: **có khuôn mặt cơ bản** (mắt, lông mày, mũi, miệng, tai, tóc), không giống người thật nào; thân **liền mạch**, không lộ
  khớp ma-nơ-canh, không "ống áo đắp vào"; tay chân chuyển động tự nhiên, không cứng.
- **Động tác đúng việc thật**: kéo pháo = dây quàng vai, ngả người, tay nắm dây trước ngực; đẩy xe đạp thồ lên dốc = đi bên trái
  xe, ngả người về trước, **một tay nắm ngang quanh tay lái, một tay đặt lên bao gạo**; bắn = ôm súng ngắm, giật báng.
- **Trang phục, vũ khí, xe cộ đúng từng bên và thời kỳ**, có nguồn (ghi vào `sources.md` phần U) trước khi vẽ.
- Có cảnh chiến đấu: bắn súng, đạn vạch, pháo nổ, máy bay bổ nhào thả bom. Không thương vong, không thương tích.
- Có lời đọc, hiệu ứng âm thanh, nhạc nền. Lời đọc chủ kênh duyệt trước khi thu (tốn credit).
- Có cảnh bản đồ động (kiểu phòng tác chiến): mũi tên, cứ điểm hiện dần, vòng vây, ô ngày tháng, thẻ ảnh tư liệu thật.
- Gửi chủ kênh bản xem trước 720p sau mỗi lần render (`SendUserFile`, status proactive, display render).

## Các phần của engine (`remotion/src/components/battle3d/`)
| File | Dùng cho |
|---|---|
| `Stage.tsx` | Một cảnh = một Stage. Pipeline: cảnh → pháp tuyến → viền mực + AO → bloom 2 tầng + tia sáng mặt trời → DOF + chỉnh màu + hạt. Camera trượt `from→to` (`CamKeys`), `camPose()` để chiếu điểm 3D ra 2D. |
| `quality.ts` | Mức `high` / `standard` (siêu lấy mẫu, bóng, lưới DEM, mật độ cây/người, AO, DOF). |
| `assets.tsx` | `Model` (GLB, clip animation theo khung, `animFile` lấy clip từ file khác cùng bộ xương, `attach`, `pose`), `PbrMat`, vật liệu trộn texture địa hình. |
| `dem.tsx` | Địa hình DEM thật (`useDem`, `DemTerrain` có `modElev` để san phẳng phần cảnh gần thay thế), `InstancedGlb`. |
| `ground.tsx` | Mặt đất cảnh gần có texture trộn (`SplatGround`). |
| `troops.tsx` | Nhân vật: thân liền khối `BASE_BODY` (Quaternius Universal Base Characters, CC0, cùng 65 xương với hình nộm UAL nên mọi clip chạy nguyên; clip lấy từ `MANNEQUIN` qua `animFile`), quần áo tô theo xương và **phồng theo pháp tuyến** (`inflate`) để đọc như vải, giữ mắt/lông mày mô hình sẵn, thêm tóc ngắn; `Trooper` (side french/pavn/porter), `dress` (tô màu theo xương, rằn ri, mặt, đồ đeo), tư thế `pose` ("pull", "aim", "bike"), IK hai đốt `ikArm` có trừ lòng bàn tay, `reach` = ghim tay vào vật thật (ref), xoay cổ tay úp xuống khi cầm thanh ngang. |
| `kit.tsx`, `kit2.tsx` | Đồ vật: bao cát, lều, hầm, pháo, C-47, dù, khói pháo; xe đạp thồ `HaulBike` (bánh quay theo quãng đường, có mốc `gripRef`, `sackRef`), dây `RopePath`. |
| `fx.tsx` | `Blast` (chớp, cầu lửa, tàn lửa, đất đá, khói bụi, hố cháy sém), `Tracer`, `Bomb`, `Fighter`, `SmokeColumn`. |
| `sprites.tsx` | Hạt sprite mềm cho khói/bụi/lửa (texture vẽ bằng code). |
| `plate.tsx` | Ghép lớp nổ Blender (PNG trong suốt) neo vào điểm 3D đã chiếu. |
| `map/` | Bản đồ động: `mapKit.tsx`, `PhotoCard.tsx` (ảnh tư liệu thật có giấy phép), `dbpGeo.ts`. |

Âm thanh: `tools/battle_sfx.py` (tự tổng hợp, nhiều lớp: tiếng nổ đanh + ùng trầm tụt giọng + gầm + vang thung lũng bằng `afir`
với đáp ứng xung tự tạo + tiếng vọng đồi; bom thêm đất đá rơi; mỗi phát súng đổi `rate` 0,85–1,15 để không lặp y hệt;
chủ kênh chê tiếng đơn giản là "chưa hay"), `tools/temp_music.py` (nhạc tạm), bảng cue trong `episodes/b01/demo/sound.tsx`.
Lời đọc: `episodes/<tập>/script.md` → `python3 tools/tts.py episodes/<tập>` (xem trước, rồi `--yes` khi chủ kênh duyệt).
Lớp nổ Blender: `tools/blender/explosion_vfx.py --preset bomb|shell --out <dir> --cache <dir> --render` (Mantaflow + EEVEE,
nền trong suốt, bom ~24 phút, đạn pháo ~8 phút), `measure_plates.py` ghi `README.json`, `contact_sheet.sh` để xem.
Ghép bằng `<Plate plate={PLATES.bomb|shell} at={điểm nổ} startFrame cam dur scale/>` đặt NGAY SAU `<Stage>` của cảnh;
khi dùng plate, `Blast` truyền `plate` để bỏ khói/lửa sprite (giữ chớp, đất đá, hố sém). Cache Blender rất nặng (2,8 GB):
để trong scratchpad, xóa khi xong. Mantaflow ghi `waveletNoiseTile.bin` vào thư mục đang chạy: chạy trong thư mục cache.

## Quy trình một cảnh mới
1. Nguồn trước: vị trí, ngày tháng, trang phục, vũ khí của từng bên có trong `sources.md` (đúng mức C/V/N).
2. Dựng bối cảnh (DEM thật làm nền nếu là trận có thật), đặt camera **tính độ cao từ địa hình**, loại cây cối khỏi đường camera.
3. Nhân vật: dùng `Trooper`; động tác không có clip sẵn thì dựng bằng `pose` + IK; tay cầm vật thật thì dùng `reach` với mốc trên vật.
   Người và vật họ mang đi chung một nhóm cứng; nhịp clip đi bộ khớp tốc độ di chuyển; bánh xe quay theo quãng đường.
4. Hiệu ứng: sprite cho khói/lửa; chớp, lửa, đạn vạch sáng vượt ngưỡng để bloom; vụ nổ lớn ở cảnh chính dùng lớp Blender.
5. Kiểm ảnh tĩnh (bắt buộc, xem dưới), sửa, rồi render.
6. Ghi tài nguyên mới vào `episodes/<tập>/assets.csv`, cập nhật `docs/battle-3d-style.md` và **skill này**.

## Kiểm ảnh tĩnh trước khi render (lỗi đã gặp, kiểm mỗi lần)
- **Nhịp bước = tốc độ đi.** Clip đi tại chỗ có tốc độ riêng (đo bằng `node out/gait.mjs <glb> <clip...>`: Walk_Loop 0,923 m/s,
  Push_Loop 0,252, Crouch_Fwd_Loop 0,712). Luôn dùng `gaitTime(clip, quãng_đường)` cho người đang di chuyển; không bao giờ cho
  người "đi bộ tại chỗ" khi đứng yên (dùng Idle). Sai nhịp làm chân trượt, chủ kênh thấy là "giật". Kiểm bằng dãy 12 khung liên tiếp:
  `npx remotion render out/bundle DbpDemo out/seq --sequence --frames=180-191 --image-format=jpeg --props='{"only":"porters",...}'`.
- Độ nghiêng xe theo dốc lấy trung bình trên ~3 m, không theo từng mấp mô (rung).
- **Ngả người = gập lưng (spine_01..03) trong `pose`, KHÔNG nghiêng cả nhóm người quanh bàn chân** (làm bàn chân trước cắm xuyên
  đất, chủ kênh thấy "giả"). Chân mỗi người đặt theo độ cao mặt đất tại chỗ người đó đứng, không lấy độ cao của xe/vật đi cạnh.
- Tay nắm thanh ngang: điểm cổ tay đặt hơi thấp hơn mốc (−4,5 cm), người đứng sát xe (0,5 m bên cạnh, ngang ghi-đông) để tay với tới.
- Thân người: không dùng hình nộm khúc rời và không đắp ống áo che khớp (nhìn như dán vào). Dùng `BASE_BODY` liền khối.
  Bản miễn phí chỉ có dáng lực lưỡng: `slimBody` (bảng `SLIM` trong `troops.tsx`) thu gọn ngực, lưng, vai, tay về dáng người
  bình thường ngay trên lưới gốc (khung xương giữ nguyên); quần áo phồng ra (`inflate`) để không lộ cơ như sơn lên da.
  Chủ kênh muốn dáng **người bình thường**, không lực lưỡng.
```bash
cd remotion && out/dst.sh high p1:150:porters h1:120:haul      # tên:khung:cảnh, ra out/stills/sheet.png
npx remotion still out/bundle TroopLineup out/stills/x.png --frame=10 --gl=angle --props='{"close":true}'   # cận mặt
#   {"poses":true} tư thế, {"bike":true} người + xe đạp thồ, {"plane":true} máy bay
```
- Đầu, giữa, cuối mỗi cảnh + một ảnh cận người.
- **Hướng đi:** so hai ảnh cách nhau vài chục khung; người phải bước về phía mặt mình nhìn (đã từng bị đi giật lùi).
- **Tay cầm:** xem cận cảnh, tay phải chạm đúng vật (ghi-đông, bao, dây, báng súng), không nắm vào không khí, không vòng ra sau lưng.
- Camera không chui dưới đất; không có lá cây, thân tre che sát ống kính (cả điểm đầu và cuối đường camera).
- Màu nội suy kẹp trong [0,1] (từng sinh màu đỏ lạ); hàm băm nhiễu trộn hai trục (từng tạo dải ngang).
- Hàm truyền vào bộ dựng hình học bọc `useMemo`/`useCallback` (nếu không lưới dựng lại mỗi khung, rất chậm).
- Sương ≤ 0,15; kiểm khung ngay sau khi pháo bắn và sau khi bom nổ (khói không được che hết khung).
- Điểm nổ, đường bay máy bay nằm trong khung; mục tiêu không bị đỉnh dốc che.
- Cảnh nhìn từ rất cao: tắt AO (`ao: 0`); mảnh phủ dưới DEM phải thấp hơn đáy thung lũng.
- Xem riêng một cảnh (`only`) có lớp mờ đen mở màn vài khung đầu: không phải lỗi.

## Bài học từ review 1/12/2026 (`docs/3d-prototype-review-2026-12-01.md` ở checkout chính)
- Mở đầu bằng một khoảnh khắc mạnh 3–5 giây (pháo khai hỏa có chớp, rung, khói), bản đồ vào sau.
- Cảnh có người chạy: máy thấp, chếch ngang 3/4 để thấy mũ và mặt nghiêng; không quay thẳng sau lưng (lính trông "mất đầu").
- Chuyển giữa hai cảnh 3D có người: CẮT (`cut: true` trong `DEMO_SHOTS`), không hòa cảnh (người thành trong suốt).
- Lòng chảo nhìn rộng: có ruộng (hash số nguyên, không nhân số thực tràn), sông Nậm Rốm, đường băng, ghim cứ điểm khớp bản đồ
  (`valleyFeatures.tsx`); ribbon trên DEM phải `side={DoubleSide}` và nâng ~14 m (DEM là mặt tán cây).
- Sân bay: sương mỏng (fogDensity ≤ 0,0002) để thấy núi DEM làm nền; máy bay bay gần, thấp.
- Chiến hào: đào thật (sàn −1,3 m, vách ván có cọc, ván lót sàn, bao cát hai mép); camera ngồi trong hào (mắt dưới mặt đất).
- Kéo pháo: lựu pháo 105 ly bánh lốp (procedural `Howitzer`), không dùng pháo bánh nan; chiều cao người đa dạng.
- Thêm cận cảnh không mặt ~5–6 s (tay trên ghi-đông, bao gạo) để đổi nhịp.
- Bản đồ (`map/symbols.tsx`, `MapScenes.tsx`): tràn khung 16:9; ký hiệu đơn vị kiểu NATO (X bộ binh, chấm pháo binh) màu kênh,
  chỉ ghi tên đơn vị có nguồn; mũi tên tự vẽ, đỏ chỉ mũi tên/cứ điểm đang kể (có `console.warn` nếu >1 thứ đỏ); ô ngày chạy
  theo từng mốc có nguồn; chuyển sang 3D bằng mặt nạ tròn mềm. `MapForces`: chỉ số liệu đạt mức C (≈15.000 / hơn 50.000);
  pháo, thương vong, tù binh chưa đạt C thì không đưa.
- Thẻ chỉ huy (`cards/CommanderCard.tsx`): ảnh thật có giấy phép mở, cùng bố cục cho mọi bên; bên nào chưa có ảnh thì khung
  "photo not yet licensed". Câu trích chỉ đưa khi các bên đều có (cân bằng); câu của Giáp đang giữ trong `commanders-notes.md`.

## Render và gửi
```bash
cd remotion && npx remotion bundle src/index.ts --out-dir=out/bundle --log=error
npx remotion render out/bundle DbpDemo out/dbp-demo-high.mp4 --gl=angle --concurrency=4 --crf=18 --props='{"quality":"high","only":""}'
ffmpeg -i out/dbp-demo-high.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 256k out/dbp-demo-high-final.mp4
python3 ../tools/flash_check.py out/dbp-demo-high-final.mp4        # an toàn nhấp nháy: phải ĐẠT
ffmpeg -i out/dbp-demo-high-final.mp4 -vf "minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1" -c:v libx264 -crf 17 -c:a copy out/dbp-demo-high-60fps.mp4   # bản giao 60 khung/giây cho mượt (chủ kênh thấy 30 khung còn giật)
ffmpeg -i out/dbp-demo-high-60fps.mp4 -vf scale=1280:720 -c:v libx264 -crf 24 -c:a aac -b:a 160k out/dbp-demo-preview-720p.mp4
```
Chạy render ở nền (lâu hơn 2 phút). Nếu chủ kênh đổi yêu cầu giữa chừng, dừng bản render cũ rồi sửa.
Ghi thời gian render và dung lượng vào `docs/battle-3d-style.md`.

## Tài nguyên
- Chỉ CC0, public domain, CC BY (ghi tác giả). Không đăng nhập, không tạo tài khoản. Mỗi file một dòng `assets.csv`.
- File nặng để trong `remotion/public/battle3d/` (ngoài git). Không commit video, ảnh gốc, âm thanh.
- Plugin/skill bên ngoài đã xem và **không** dùng: Motion Reel, agentvfx, parallax-threejs, blender-skills (lý do trong
  `docs/battle-3d-style.md`). Chỉ học ý tưởng (kiểm nhấp nháy, vòng tự soát ảnh tĩnh).

## Nhật ký thay đổi của skill
- 1/12/2026: tạo skill từ prototype Điện Biên Phủ (engine, DEM, bản đồ động, nhân vật có mặt và quân phục theo bên, IK, kéo pháo
  dây vai, xung phong, ném bom, sprite khói lửa, bloom, Blender plate, kiểm nhấp nháy). Sửa: dân công đi bên trái xe, ngả người,
  tay trái nắm ngang ghi-đông, tay phải trên bao gạo (ghim tay bằng mốc trên xe); bỏ ống áo đắp, chuyển sang thân liền khối
  (Quaternius Universal Base Characters, cùng bộ xương với bộ chuyển động); quần áo phồng theo pháp tuyến; bỏ mặt vẽ thêm,
  dùng mặt mô hình sẵn và thêm tóc. Thu gọn dáng lực lưỡng về người bình thường (`slimBody`). Sửa giật: nhịp bước theo tốc độ đo
  (`GAIT`, `gaitTime`); làm lại tiếng súng, bom nhiều lớp có vang (chủ kênh: "đã tốt hơn"). Ngả người bằng gập lưng thay vì nghiêng
  cả người (hết chân xuyên đất); xuất 60 khung/giây bằng nội suy chuyển động.
