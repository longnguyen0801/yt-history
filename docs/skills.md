# Skill đã cài cho Claude Code

Tất cả nằm trong `.claude/skills/` của repo (cài theo dự án, không cài toàn máy).

## Remotion (chính chủ)
- Nguồn: `remotion-dev/skills`, cài bằng `npx skills add remotion-dev/skills`, phiên bản khóa trong `skills-lock.json`.

## YouTube (cộng đồng, MIT)
- Nguồn: github.com/Jakeschincariol/youtube-agent-skill, **khóa ở commit `a2feb21`**. Đã đọc toàn bộ code:
  chỉ dùng thư viện chuẩn Python, không gọi mạng, không đăng lên YouTube.
- Đã cài: `yt-package` (tiêu đề + thumbnail), `yt-chapters`, `yt-seo`, `yt-shorts`, `yt-retention`.
- `yt-edit/` chỉ chứa `deadair.py` (không có SKILL.md) vì `yt-chapters` và `yt-retention` cần file này.
- **Cố ý không cài:**
  - `yt-script`: chấm điểm hook thưởng chữ "you" và từ gây căng thẳng, áp một khuôn kịch bản cố định
    → trái với CLAUDE.md (giọng trung lập, mỗi tập một cấu trúc). Vì vậy `yt-shorts` sẽ không có `hookscore.py`.
  - `yt-edit` (skill), `yt-comment`, `yt-plan`, `yt-viral`, `yt-audit`: chưa cần hoặc dành cho video tự quay.
- Các skill này đọc `~/.claude/youtube/voice.md` nếu có. Với kênh dùng giọng AI, file đó nên mô tả giọng văn kịch bản
  (lấy từ mục "Giọng văn kịch bản" trong CLAUDE.md), không phải giọng nói trên camera.
- Khi cập nhật: đọc lại diff trước khi chép bản mới.
