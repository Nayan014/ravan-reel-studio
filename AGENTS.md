# Shared instructions for this workspace

This folder is a portable video effects workspace. Use its assets and the skills mounted by `scripts/ai_brain.py`. Resolve paths from this folder or the relevant `SKILL.md`; do not rely on the original Codex installation or a previous chat.
This studio's own skills are committed in `skills/<name>/`; global skills (effects, motion-broll, object-separation, india-map, captions, cover-image and others) come from the shared **AI Brain** (github.com/Nayan014/ai-brain). `python3 scripts/ai_brain.py` finds or clones the brain (`../ai-brain` or `.ai-brain/`), pulls updates and mounts both sets side by side into `.agents/skills`, `.claude/skills`, `.gemini/skills` (git-ignored links). The paths below use `.agents/skills/<name>`; the studio scripts, dashboard and reel plans read the effects package from `.agents/skills/effects`, the single source for all effects. `npm start`, `npm run dashboard` and Claude Code session start run it automatically. **If `.agents/skills` is empty or outdated, run `python3 scripts/ai_brain.py`.** See [AI_SKILLS.md](AI_SKILLS.md).

For reel scripts, storyboards and production plans, first read `docs/REEL_PLAN_FORMAT.md`. It records the user's reusable preferences. Create HTML for review before any PDF, with the full script followed by one integrated scene table. Update that preference file when the user changes the shared format. These planning defaults do not replace the guided workflow's effect selection or actual-frame approval requirements.

## Clickable questions and plan editing

For social posting copy, including requests paired with a cover image, read `docs/SOCIAL_COPY.md`. Default to Instagram, YouTube title/description, TikTok and LinkedIn. Use natural creator-specific writing with no em dashes in authored posting copy.

Read `docs/WORKFLOW_REVIEW.md` for all workflow questions, choices and approvals. Use native choice buttons when available. Never ask about visual effect choices in chat. When footage is provided for a plan, always start a fresh project (`--fresh`) so that folders with the same name never pick up old work or feedback; only resume when the creator explicitly selects "Resume a project".

The interactive review follows a 3-step lifecycle:
1. **Initial plan**: Creator reviews script and scenes, selects effects from preview cards, approves scenes individually or submits scene feedback directly, and submits via sticky header.
2. **Final plan**: Once initial plan is approved, preview frames with effects are generated. Creator reviews dialogue, applied effect, 1 key actual preview frame per scene (no redundant frame flood), feedback history addressed, approves scenes, and submits via sticky header.
3. **Final release**: Video render and export after final plan approval.

Open plans through the interactive review page and preserve actual-frame approval gates.

## Available skills

| Skill | When to use it | Instructions |
| --- | --- | --- |
| wf | `/wf` menu and routes for video-edit, effects, gallery and saved sessions | `.agents/skills/wf/SKILL.md` |
| wf-video | Standalone shortcut for the guided edit | `.agents/skills/wf-video/SKILL.md` |
| wf-reel-plan | Create a portrait reel from an idea, footage or saved project through final export | `.agents/skills/wf-reel-plan/SKILL.md` |
| wf-video-plan | Create a landscape YouTube video from an idea, footage or saved project through final export | `.agents/skills/wf-video-plan/SKILL.md` |
| wf-gallery | Standalone shortcut for sample pictures | `.agents/skills/wf-gallery/SKILL.md` |
| wf-effects | Standalone shortcut for named effects | `.agents/skills/wf-effects/SKILL.md` |
| wf-resume | Standalone shortcut for a saved session | `.agents/skills/wf-resume/SKILL.md` |
| wf-repurpose | Turn one long talking-head recording into several portrait Shorts/Reels and a publishing pack | `.agents/skills/wf-repurpose/SKILL.md` |
| video-edit | Start a guided edit, choose from the three newest inputs, get effect recommendations with sample images, review actual frames and approve rendering | `.agents/skills/video-edit/SKILL.md` |
| effects | Add or choose talking head video effects, animated text, graphic cards, camera movements or colour treatments: 43 named effects in 11 groups (camera, colour, person, text, overlay, transition, layout, focus, map, content, brand); find an existing effect or create one in the brain | `.agents/skills/effects/SKILL.md` |
| cover-image | Create consistent video covers and YouTube thumbnails using the shared, versioned Techno Ravan style | `.agents/skills/cover-image/SKILL.md` |
| india-map | Prepare and verify maps using the Government of India's boundary depiction for covers and video graphics | `.agents/skills/india-map/SKILL.md` |
| captions | Author multi-platform social captions (Instagram, YouTube, TikTok, LinkedIn) with zero em dashes | `.agents/skills/captions/SKILL.md` |
| studio-wall-lights | Add blue light beside artwork and red light behind a monitor, with neutral face lighting | `.agents/skills/studio-wall-lights/SKILL.md` |
| studio-lighting | Improve face and room exposure with adaptive studio lighting and review matched frames and motion | `.agents/skills/studio-lighting/SKILL.md` |
| sound-design | Mix and loudness standard for voice, sound effects and music beds across studio formats | `.agents/skills/sound-design/SKILL.md` |
| natural-narration | Audition and select local Kokoro readings for speech-free scenes | `.agents/skills/natural-narration/SKILL.md` |
| effect-tailor | Analyze speech and branding to author meaningful effect options, eliminating placeholder text | `.agents/skills/effect-tailor/SKILL.md` |
| safe-area | Enforce Instagram Reels, YouTube Shorts, and TikTok safe areas on text, captions and graphics | `.agents/skills/safe-area/SKILL.md` |

For `/wf` commands, read `.agents/skills/wf/SKILL.md` and route there. Bare `/wf` shows a menu; `/wf video-edit` starts the guided workflow. For `Start video edit` or `/video-edit`, follow the video-edit skill directly. Its sample choice, actual preview review and final approval are separate user decisions. Use its helper (`scripts/video_workflow.py`) to render only the approved plan. Recommendations and choices use effect names (for example `choose --session ID punch-in,word-behind`) and plan rows use `"effect"`. Media options (`media`, `image`, `before`, `after`, `india_outline`) are project files. Word timings come from `scripts/speech_batch.py`. Direct effect requests can use the effects skill. For a visual choice, open the contact sheet `.agents/skills/effects/assets/preview.jpg` or the preview image listed for each effect in `.agents/skills/effects/references/catalogue.json` (`assets/reference-previews/<name>.jpg`, relative to `.agents/skills/effects/`). Previews are rendered from the creator's own clip. Effects are always referred to by name, such as `punch-in` or `word-behind`.

`/wf-video`, `/wf-gallery`, `/wf-effects` and `/wf-resume` retain their existing quick-edit routes. `/wf-reel-plan` and `/wf reel-plan` create portrait reels; `/wf-video-plan` and `/wf video-plan` create landscape YouTube videos. Both planning commands offer an idea, three suggestions, existing footage or a saved project, and continue through final production. `/wf-reel` and `/wf reel` are retired public commands. The numbered menu preserves choices 1–4, with 5 for Reel Plan and 6 for YouTube Video Plan. Apply menu numbers only while that menu is pending. Read shared production instructions in `.agents/skills/wf-reel-plan/references/production.md`.

## Working on a video

- For geographic maps of India, its states/territories, or world/regional maps including India, use `.agents/skills/india-map/SKILL.md` in every cover and video-editing route. Verify the depiction against official Government of India sources; do not default to generic third-party or AI-generated outlines. Preserve source terms and the existing frame/audio approval gates.

- Effects rules: never cover the face. Use real data only: charts, timelines, counters and maps show numbers and places the creator gave. Any map that touches India needs `india_outline` from the india-map skill. Logos come from the bundled simple-icons set (open licence only) or the brand-logos cache. A `post-card` needs a real source or `example: true`. Related global skills: effects, explainer-scenes, maps, brand-logos, transitions, overlays and pacing.

- For all portrait reels and vertical videos, follow `.agents/skills/safe-area/SKILL.md`. Keep spoken captions, hook headlines, cards and graphics strictly inside safe zone boundaries across Instagram Reels, YouTube Shorts, and TikTok so content is never obscured by platform action rails (like/comment/share), profile headers, or bottom metadata. Verify safe areas in the review dashboard before release.

- For the local review dashboard, run `npm run dashboard` from this folder and open `http://127.0.0.1:4173`. See `docs/DASHBOARD.md`. It discovers reels, YouTube videos and edits. Interactive review pages accept feedback and stage-specific approvals for the agent to process. Viewing needs only Node 22.18+, without renderer setup.
- Use the actual source video and user supplied assets. `inputs/` is available for local media; an external source path also works.
- Run the local skill setup if its environment is missing (`bash .agents/skills/effects/scripts/setup.sh --reel`, or `npm start`). The `.venv` lives in the brain's effects package (`skills/global/effects` in the brain), next to `setup.sh`. Use `.agents/skills/effects/.venv/bin/python` on macOS/Linux or `.agents/skills/effects/.venv/Scripts/python.exe` on Windows.
- Save plans, check frames and renders in `outputs/` by default. Respect a different destination if the user gives one. Keep the original video intact.
- When exporting a fully AI-generated video, record `"fully_ai_generated": true` in its export.json for the dashboard. Use `false` for mixed or recorded productions. AI narration, effects, or cover art alone do not qualify.
- After each new video export, use `.agents/skills/cover-image/SKILL.md` for the shared cover style unless the user specifies another cover or opts out. Ask for a separate creator photo or create a topic-led cover without their face; do not take their portrait from video unless they explicitly request that route. Apply the cover after rendering so an extracted first frame does not replace it. Use the same skill for `/cover-image` and standalone cover/thumbnail requests. Keep older videos unchanged unless a cover refresh is requested.
- Inspect check frames before a full render. Correct face overlaps, unreadable copy, edge clipping and demo values. Use the user's actual words, handles and metrics.
- Natural studio lighting is optional. Read `docs/STUDIO_LIGHTING.md` when requested; use the portable `studio-light` treatment before graphics, preserve existing effect names and review actual frames. Keep room-specific screen polygons in project settings, not the shared preset. The effects engine applies the plan's `lighting` before every effect.
- The skill adds visuals and carries the source audio into the export. Silence removal, new sound design and captions are separate tasks. `wave-trim` only animates a waveform.
- Report the output file path and ask the user to watch the result before posting.

For new studio-specific skills, add their complete package to `skills/<name>/` in this repo; skills useful to other projects go to the AI Brain's `skills/global/` (see [AI_SKILLS.md](AI_SKILLS.md)). Run `python3 scripts/ai_brain.py` and update the index above. New effects follow the effects skill's find-or-create workflow (`effects.py new`) and are committed to the brain. Do not introduce a dependency on a particular provider or a home directory installation.

## Reference styles

Both planning commands use `.agents/skills/wf-reel-plan/references/reference-style.md` once footage is imported/attached. Offer reference filenames from root `references/` only when videos exist and no project choice is saved. Skip idea/script preparation for supplied footage. Reuse content-hashed analysis and pinned project style notes. The reference library is private and stays out of Git/public packaging.
