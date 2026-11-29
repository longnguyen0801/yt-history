# Remotion

Dự án Remotion đã được cài (bản 4.0.547, khung trống).

```bash
cd ~/shopify/yt-history/remotion
npm run dev          # mở Remotion Studio để xem trước
npx remotion render  # xuất video
```

- Component dùng chung (bản đồ, timeline, khung tên nhân vật…) đặt ở `src/components/`.
- Mỗi tập một composition riêng, đăng ký trong `src/Root.tsx`.
- Skill chính thức của Remotion cho Claude Code nằm ở `../.claude/skills/` (cài bằng
  `npx skills add remotion-dev/skills`, danh sách phiên bản trong `../skills-lock.json`).
  Mở Claude Code ở thư mục gốc repo để nó đọc được cả `CLAUDE.md` lẫn các skill này.

Remotion miễn phí cho cá nhân và nhóm tối đa 3 người, kể cả dùng thương mại.
