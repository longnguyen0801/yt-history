// Builder C registry: shot id → component (React.FC<{ dur: number }>, dur in frames at 30 fps; clock starts at 0 on the
// shot's first frame). Only builder C edits this file. Ids match episodes/b03-geneva-1954/shots-p1.md.
import type React from "react";
export const SHOTS_C: Record<string, { C: React.FC<{ dur: number }>; recon?: boolean }> = {};
