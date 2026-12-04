---
name: wf-repurpose
description: Turn one long talking-head recording into several portrait Shorts/Reels - find the best self-contained moments, let the creator pick, then produce each through the reel workflow and finish with a publishing pack. Use for /wf-repurpose, /wf repurpose or menu choice 7.
metadata:
  kind: workflow
---

# Repurpose a long recording into Shorts

For every question and approval, follow `docs/WORKFLOW_REVIEW.md` (native choice buttons, interactive HTML reviews). The studio root is the project working directory, where `AGENTS.md` lives. This workflow only chooses the clips; each clip is produced by the existing reel workflow with all of its approval gates.

## 1. Ask once

Ask together and wait:

1. **Source recording:** a folder name or path (a bare name resolves inside `inputs/`).
2. **How many Shorts:** default 3, maximum 8.
3. **Clean-up first?** Remove dead air, fillers and retakes before picking (default yes).
4. **Publishing pack at the end?** (default yes)

## 2. Transcript and clean-up

Create a fresh reel project for the source and run the studio's `analyze` helper to cache the transcript with word timings (see `../wf-reel-plan/references/planning.md`). Reuse a cached transcript; never invent dialogue.

If clean-up was chosen, follow `../yt-edit/SKILL.md` to build the edit decision list. Show the proposed cuts as a list of timecodes with the words removed and apply only the cuts the creator keeps.

## 3. Pick the moments

Follow `../yt-shorts/SKILL.md` on the (cleaned) transcript. It scores hooks with `../yt-script/hookscore.py`. Present the candidates as one choice list: in/out timecodes, length, opening line, hook score and why it stands alone. The creator picks; offer to adjust in/out points before continuing.

## 4. Produce each Short

For each picked moment, in order:

1. Trim the clip losslessly where possible with `../ffmpeg-skill/SKILL.md` into the project's footage folder.
2. Continue with `../wf-reel-plan/SKILL.md` using that clip as existing footage (`--fresh`), through its initial plan, actual-frame/audio review and final export. Do not skip or merge its approvals.
3. Motion-graphic B-roll (`../motion-broll/SKILL.md`) and subject cutouts (`../object-separation/SKILL.md`) are optional treatments. Offer them in the plan review only when a scene needs a visual the effects library does not cover; they install local tools on first use, so say so before running them.

## 5. Finish

If a publishing pack was requested, run `../wf-publish/SKILL.md` for each exported Short (it skips questions already answered here). Reply with the list of exported files and their `publishing/Social_Copy.md` paths. Never upload or post.
