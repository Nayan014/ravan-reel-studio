---
name: video-edit
description: Run the guided local video editing workflow when the user says start video edit, invokes video-edit, wants to choose a recent input video, or asks for effect recommendations with sample images and approval of actual preview frames before rendering.
metadata:
  kind: workflow
---

# Guided video edit

For every question and approval, follow `docs/WORKFLOW_REVIEW.md`: use native choice buttons and open interactive HTML reviews with script, scene and frame feedback. Read saved submissions on resume; preserve the existing actual-frame approval gates.

Use this workflow in the conversation with the user. The helper handles files and stages; you analyze the video, recommend suitable effects and show the images. It does not call a model service itself.

For a request to improve face lighting or balance a backlit room, use the [studio-lighting skill](../studio-lighting/SKILL.md) and the `adaptive-studio` preset. When the user requests natural studio lighting, read `docs/STUDIO_LIGHTING.md`. It is opt-in, before graphics, and can accompany selected effects through the plan's `lighting` field. Show actual frames across the whole clip, not only the graphic windows. For lighting alone, run `lighting-preview SOURCE` (an optional `--plan` holds a lighting-only plan with an empty effects list) and use its actual-frame review rather than choosing an unrelated effect. Never reuse approval after changing the lighting or its calibrated screen regions.

The preferred project shortcut is `/wf video-edit`, routed by `../wf/SKILL.md`. `/video-edit` and `Start video edit` still invoke this same workflow.

The studio root is the project working directory, where `AGENTS.md` lives; never derive it from this skill's own path. Read `../effects/SKILL.md` for effect options and setup. Use the studio's local effects Python environment; if it is missing, perform its setup. Commands below run from the studio root:

```text
.agents/skills/effects/.venv/bin/python scripts/video_workflow.py COMMAND
```

On Windows, use `.agents/skills/effects/.venv/Scripts/python.exe`. Use absolute paths if the current directory differs. Each helper command returns JSON. Keep its `session` identifier for subsequent commands; `status --session ID` restores progress after a new chat.

## 1 Choose the video

Run `start`. Show only its returned videos, numbered 1 to 3, newest first. Ask which one the user wants and wait. Never choose automatically, even if only one exists. If the list is empty, ask the user to put a video in `inputs/` and stop this stage. An attachment should be placed there with the user's supplied filename before listing.

After the user chooses a displayed number, run `select NUMBER`. Selection uses the displayed snapshot so adding a newer video cannot change what a number means. If the chosen file changed, refresh the list and ask again.

## 2 Analyze and suggest effects

Run `analyze --session ID --transcribe`. It extracts metadata, six source frames and, if audio exists, word timings from the studio's own transcription (`scripts/speech_batch.py`, cached next to the audio). First time transcription may download packages and a model. If the host already provides reliable speech transcription, omit `--transcribe` and use that capability instead. If speech cannot be understood, disclose that limit and ask for the key message when it affects the recommendation. Do not invent the transcript.

Inspect the source overview and individual frames. Read available speech timings. Consider the opening hook, key statements, pace, face position, available space, lighting, orientation and whether the video actually has a talking head. If it has no suitable person in frame, explain the limitation before proposing face based effects.

Choose up to three suitable effects from the catalogue. Explain each in one short sentence tied to this clip, with a proposed time window and any words or assets needed. Use real spoken words and values. If an effect needs media (a screen recording, an image, a map outline) that is not available, say what it needs. Charts, counters, timelines and maps use only figures and places the creator gave.

Clearly label whether the recommendations are alternatives or a combined sequence. The user may pick one effect or ask to combine several; do not leave that distinction implicit.

Save a JSON file in the session folder and run `recommend --session ID --file PATH`. Format:

```json
{
  "summary": "What the clip says and how it is framed",
  "recommendations": [
    {"id": "word-behind", "reason": "Why this visual fits the actual clip", "suggested_timing": "2 to 4 seconds"},
    {"id": "slow-push", "reason": "Why a gentle push fits this moment", "suggested_timing": "4 to 7 seconds"},
    {"id": "highlight-box", "reason": "Why a short label suits this takeaway", "suggested_timing": "8 to 10 seconds"}
  ]
}
```

The example timings are placeholders for the agent to replace, not assumed clip facts. `id` is the effect name from `../effects/references/catalogue.json` (its `use`, `inputs` and `category` say when each fits). If nothing in the catalogue fits the clip, say so and offer to create a new effect through `../effects/SKILL.md` (Find or create) instead of forcing a weak match.

Show the recommended **sample images** returned by the helper (`recommended_samples`), labeled with effect names and reasons. Also show the `all_samples` contact sheet so the user can choose by picture. These are reference samples, not the user's edit; do not yet render effects on the user's video. Use the host's image display capability or inline Markdown image embeds with absolute local paths. Links alone are not a substitute for the requested image comparison when image display is supported.

Ask which effect or combination the user prefers and wait. They may choose any effect, not just a recommendation. If they point to an ambiguous picture, clarify which effect they mean. If they explicitly ask for all recommendations, select all of them.

## 3 Show actual frames and the plan

For an India/state map or regional/world map including India, follow `../india-map/SKILL.md` before preparing the map asset. Include the verified graphic in the existing actual-frame review.

After the user's choice, run `choose EFFECT --session ID`, or `choose punch-in,word-behind --session ID` for several. Draft a plan containing each chosen effect exactly once:

```json
{"effects": [
  {"effect": "punch-in", "start": 0.4, "end": 1.6},
  {"effect": "word-behind", "start": 2.1, "end": 4.0, "text": "BUILD"}
], "lighting": {"preset": "adaptive-studio", "look": "softbox"}}
```

Options sit on the row; the catalogue lists each option's type, range and choices, and which are required. `lighting` is optional. Media options (`media`, `image`, `before`, `after`, `india_outline`) name project files. The catalogue's `preview` values are sample copy, not the user's data: fill text from the clip's own words (see `../effect-tailor/SKILL.md`).

Use the actual clip's words and timing. If exact text or necessary assets are still missing, ask before previewing. Save the plan in the session folder, then run:

```text
preview --session ID --plan PATH
```

Inspect all generated frames, including samples from every selected effect window; fix unreadable copy, face overlaps or cropping by revising the plan and rerunning `preview`. Show the user the actual frame images, every included effect with its start/end seconds and text/metrics, and the output resolution. Explicitly ask them to approve these frames and the entire plan, or describe changes. Stop and wait for their answer. Their earlier sample selection is not approval of actual frames.

If the user asks for changes, revise and preview again. Every new preview invalidates the prior approval. Do not render a full clip during this review stage.

## 4 Render only after approval

Only after the user explicitly approves the displayed actual frames and plan, run:

```text
approve --session ID --preview-id CURRENT_PREVIEW_ID --message "Exact approval message from the user"
render --session ID
```

Never manufacture an approval message or treat silence as approval. `approve` records the user's decision; it is not a command to call speculatively. Use the helper's `render` command rather than bypassing this stage with a direct `effects.py render` command.

The helper blocks a render without approval and rejects changed plans, sources, assets or preview frames. If it rejects stale approval, generate new preview frames and ask again. The output stays in this session's directory under `outputs/edits/`. After rendering, follow `../cover-image/SKILL.md` for the shared-style cover unless the user requested another cover or opted out. Give the finished MP4 path and remind the user to watch the result before posting.
