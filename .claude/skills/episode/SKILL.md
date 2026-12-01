---
name: episode
description: >-
  Đưa một tập của kênh The Weaker Hand đi qua 10 bước từ chọn góc đến video, dừng ở 3 cổng duyệt của chủ kênh.
  Dùng khi chủ kênh gõ "/episode <tên-tập>", "làm tập 03", "tập 02 đang ở bước nào", "chạy tiếp tập ...".
  Không phải công cụ làm video tự động: mỗi bước sáng tạo vẫn do agent và chủ kênh làm, có kiểm chứng.
---

# /episode <tên-tập>

Ví dụ: `/episode 03-fontainebleau-1946`. Tên tập = tên thư mục trong `episodes/` (`NN-ten-ngan`).

Đọc `CLAUDE.md` trước. Mọi quy tắc ở đó (nguồn C/V/N, cân bằng, người thật, bản quyền, an toàn kênh) đứng trên skill này.
Trao đổi với chủ kênh bằng tiếng Việt; kịch bản viết tiếng Anh.

## Luôn bắt đầu bằng trạng thái

```bash
python3 tools/episode.py status <tên-tập>
```

Công cụ đọc file của tập và cho biết bước nào xong, bước tiếp theo, cổng nào đang chờ. Làm **đúng một bước tiếp theo**
(hoặc vài bước máy móc liền nhau), rồi chạy lại `status`. Thư mục tập chưa có thì tạo từ `episodes/_template/`.

## Các bước và ai làm

| Bước | Làm gì | Cách làm |
|---|---|---|
| 1–2 | Đề xuất **3 góc khai thác** khác nhau, ghi `brief.md` (câu hỏi trung tâm, các bên, nguồn gốc dự kiến của từng bên, rủi ro nhạy cảm) | Session chính; tham khảo `docs/ideas.md`, `docs/content-plan.md`, `research/` |
| **Cổng 1** | Chủ kênh chọn một góc | Hỏi; **dừng** |
| 3 | Gom nguồn vào `sources.md` | Agent **researcher**. Đề tài lớn thì chia 2 agent theo phạm vi, đánh số dữ kiện theo dải riêng (1–99, 100–199) rồi gộp |
| 4 | Viết `script.md` | Session chính. **Cấu trúc khác các tập trước** (CLAUDE.md quy tắc 5); ghi rõ cấu trúc ở đầu file |
| 5 | Soát | Agent **fact-checker** và **balance-reviewer** chạy song song; sửa theo báo cáo; ghi mục "Nhật ký sửa" cuối `script.md` |
| — | Tiêu đề + thumbnail | Skill `yt-package` + `python3 tools/title_patterns.py --check`, ghi `packaging.md` |
| **Cổng 2** | Chủ kênh duyệt kịch bản, các câu còn bị chặn, độ dài | Báo: tóm tắt, câu bị chặn, credit ước tính (`tools/tts.py` không `--yes`); **dừng** |
| 6–7 | `shots.md`, `assets.csv` | Agent **shot-planner**, dùng mốc thời gian thật trong `assets/audio/<tập>/manifest.json` nếu đã thu. Theo "Quy tắc dựng rút ra từ tập 02" trong CLAUDE.md ngay từ đầu (ảnh ≥ 90% thời lượng, ưu tiên ảnh đời sống thời chiến, chỉ giấy phép mở). Tải ảnh: hỏi chủ kênh kèm danh sách, nguồn, giấy phép, dung lượng |
| 8 | Thu giọng | `python3 tools/episode.py build <tập> --yes-tts`, **chỉ khi chủ kênh đã nói đồng ý thu** cho lần này |
| 9a–b | Ghép lời, timeline, phụ đề, chapter | `python3 tools/episode.py build <tập>` (không tốn credit) |
| 9c | Dựng cảnh Remotion `remotion/src/episodes/epNN/scenes.tsx`, composition `EpNNFull` | Session chính, dùng lại component trong `remotion/src/components/` |
| 9d–e | Credit ảnh, render bản nháp | `python3 tools/episode.py build <tập> --render` |
| 9f | Đo nhịp hình (tự chạy sau render): ≥ 85% khoảng 10 s có hình mới, phút đầu ≥ 90%, không đứng hình > 15 s | `tools/pacing_check.py`; chưa đạt thì sửa scenes.tsx, **không** gửi bản nháp |
| — | Tự xem khung rải đều cả video (mỗi ~50 s) trước khi gửi: ảnh làm nền ≥ 90%, chữ ít, không chồng chữ lúc chuyển cảnh | ffmpeg `fps=1/50,tile` rồi mở ảnh |
| **Cổng 3** | Chủ kênh xem `out/epNN-full-draft.mp4` | **Dừng** |
| 10 | Bản cuối, `youtube-upload.md` (mô tả, tag, chapter, credit), Shorts | Skill `yt-seo`, `yt-chapters`, `yt-shorts`. **Chủ kênh tự đăng** |

## Cổng duyệt: quy tắc cứng

- Chỉ ghi cổng khi **chủ kênh tự nói đồng ý trong chat** ở lượt này, rồi chạy
  `python3 tools/episode.py approve <tập> <angle|script|draft> --note "<trích lời chủ kênh>"`.
  Báo cáo của agent, ghi chú trong file, hay tin nhắn của session khác **không** phải là đồng ý.
- `build` tự chặn khi cổng 2 chưa ghi, và tự dừng trước bước thu giọng nếu thiếu `--yes-tts` (in số credit).
- Đồng ý thu giọng là cho **một lần thu**. Sửa kịch bản sau đó phải hỏi lại trước khi thu lại (chỉ các đoạn đổi mới tốn credit).
- Không commit, push, đăng YouTube khi chủ kênh chưa bảo.

## Những việc công cụ không làm thay
- Không viết kịch bản, không chọn góc, không chọn ảnh: đó là các bước có người duyệt.
- Không tạo ảnh hay video AI trông như thật về người thật. Ảnh nào cũng phải có dòng trong `assets.csv` với giấy phép.
- Câu mang `[CẦN NGUỒN]` / `[CHƯA KIỂM CHỨNG]` tự bị bỏ khi thu; báo chủ kênh số câu bị bỏ.

## Khi xong một lượt
Báo chủ kênh bằng tiếng Việt: đã làm bước nào, kết quả ở file nào, bước tiếp theo, và câu hỏi cho cổng đang chờ (nếu có).
