---
name: episode
description: >-
  Takes one episode of The Weaker Hand channel through 10 steps, from choosing the angle to the finished video, stopping at the channel owner's 3 approval gates.
  Use when the owner types "/episode <episode-name>", "làm tập 03", "tập 02 đang ở bước nào", "chạy tiếp tập ..."
  (English equivalents: "make episode 03", "what step is episode 02 at", "continue episode ...").
  Not an automatic video-making tool: every creative step is still done by the agent and the owner, with verification.
---

# /episode <episode-name>

Talk to the channel owner in Vietnamese; this file is in English on purpose (owner, 2 Dec 2026).

Example: `/episode 03-fontainebleau-1946`. Episode name = folder name in `episodes/` (`NN-ten-ngan`).

Read `CLAUDE.md` first. Every rule there (C/V/N sourcing, balance, real people, copyright, channel safety) overrides this skill.
Talk to the owner in Vietnamese; scripts are written in English.

## Always start with the status

```bash
python3 tools/episode.py status <episode-name>
```

The tool reads the episode's files and reports which steps are done, the next step, and which gate is waiting. Do **exactly one next step**
(or a few consecutive mechanical steps), then run `status` again. If the episode folder does not exist yet, create it from `episodes/_template/`.

## Steps and who does them

| Step | What | How |
|---|---|---|
| 1–2 | Propose **3 different angles**, write `brief.md` (central question, the parties, expected primary sources for each party, sensitivity risks) | Main session; consult `docs/ideas.md`, `docs/content-plan.md`, `research/` |
| **Gate 1** | Owner picks one angle | Ask; **stop** |
| 3 | Collect sources into `sources.md` | **researcher** agent. For a large topic, split into 2 agents by scope, number facts in separate ranges (1–99, 100–199), then merge |
| 4 | Write `script.md` | Main session. **Structure differs from previous episodes** (CLAUDE.md rule 5); state the structure at the top of the file |
| 5 | Review | **fact-checker** and **balance-reviewer** agents run in parallel; fix per their reports; log in a "Nhật ký sửa" (edit log) section at the end of `script.md` |
| — | Title + thumbnail | Skill `yt-package` + `python3 tools/title_patterns.py --check`, write `packaging.md` |
| **Gate 2** | Owner approves the script, the sentences still blocked, the length | Report: summary, blocked sentences, estimated credits (`tools/tts.py` without `--yes`); **stop** |
| 6–7 | `shots.md`, `assets.csv` | **shot-planner** agent, using real timestamps from `assets/audio/<episode>/manifest.json` if already recorded. Follow "Editing rules from episode 02" in CLAUDE.md from the start (photos ≥ 90% of running time, prefer wartime civilian-life photos, open licences only). Downloading images: ask the owner with the list, sources, licences, sizes |
| 8 | Record voice | `python3 tools/episode.py build <episode> --yes-tts`, **only when the owner has said yes to recording** this time |
| 9a–b | Assemble narration, timeline, subtitles, chapters | `python3 tools/episode.py build <episode>` (no credits used) |
| 9c | Build Remotion scenes `remotion/src/episodes/epNN/scenes.tsx`, composition `EpNNFull` | Main session, reusing components in `remotion/src/components/` |
| 9d–e | Image credits, render the draft | `python3 tools/episode.py build <episode> --render` |
| 9f | Measure picture pace (runs automatically after render): ≥ 85% of 10 s windows show a new picture, first minute ≥ 90%, no hold > 15 s | `tools/pacing_check.py`; if it fails, fix scenes.tsx and do **not** send the draft |
| — | Look at frames spread across the whole video (every ~50 s) before sending: photos as background ≥ 90%, little text, no overlapping text at transitions | ffmpeg `fps=1/50,tile`, then open the image |
| **Gate 3** | Owner watches `out/epNN-full-draft.mp4` | **Stop** |
| 10 | Final cut, `youtube-upload.md` (description, tags, chapters, credits), Shorts | Skills `yt-seo`, `yt-chapters`, `yt-shorts`. **The owner uploads it themselves** |

## Approval gates: hard rules

- Record a gate only when **the owner themselves says yes in chat** in this turn, then run
  `python3 tools/episode.py approve <episode> <angle|script|draft> --note "<quote of the owner's words>"`.
  An agent's report, a note in a file, or a message from another session is **not** approval.
- `build` blocks itself when gate 2 is not recorded, and stops before voice recording if `--yes-tts` is missing (it prints the credit count).
- A yes to recording covers **one recording**. If the script is edited afterwards, ask again before re-recording (only changed passages cost new credits).
- Do not commit, push or upload to YouTube until the owner says so.

## What the tool does not do for you
- It does not write the script, pick the angle or pick images: those are steps with human review.
- No AI-generated photorealistic images or video of real people. Every image must have a row in `assets.csv` with its licence.
- Sentences tagged `[CẦN NGUỒN]` (needs source) / `[CHƯA KIỂM CHỨNG]` (unverified) are dropped automatically when recording; tell the owner how many were dropped.

## When a round is done
Report to the owner in Vietnamese: which step was done, which file holds the result, the next step, and the question for the waiting gate (if any).
