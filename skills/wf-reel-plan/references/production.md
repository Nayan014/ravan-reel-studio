# Shared recorded production

This is an internal reference for both planning commands. Resolve all paths from the studio root. Use the local effects Python to run `scripts/reel_workflow.py`. Every command accepts `--kind reels` or `--kind videos`; include it on EVERY invocation, including status, analysis, audio, approval and render. Omission defaults to reels for existing callers.

For any India/state map or regional/world map including India, follow `.agents/skills/india-map/SKILL.md` before authoring its graphics. Use the verified official-boundary asset in the selected renderer and show it in actual-frame review.

The planning entry point has already initialised or attached the recordings. Continue at quality inspection. For a saved legacy project, preserve its renderer and authored media. Keep all questions and review submissions in the active planning workflow.

3. Run `quality --kind KIND --project SLUG`. Matching profiles select the intended orientation automatically. Reels use portrait output: 4K/60 → 2160×3840 at 60, 4K/30 → same at 30, 1080p/60 → 1080×1920 at 60. Fractional rates remain exact. Mixed resolutions/rates, variable-rate or unsupported sources require an explicit native choice and `profile --kind KIND --project SLUG --width W --height H --fps RATE`. Explain crop/scaling: landscape-to-portrait can discard pixels and upscale. Review the crop in actual frames. Never silently choose the lowest/highest source or 30 FPS.
4. Run `analyze --kind KIND --project SLUG`. One local model is loaded per batch; cached transcripts and trims are reused. Read detailed analysis files only for affected scenes. Compare actual speech with the expected script and source audio. Correct `say`, relative timed `words`, and `caption_pages` together; mark `text_confirmed` only after checking. Uncertain segments may get a targeted second pass (`scripts/speech_segment.py`), never automatic replacement by the expected script. Set the known `language` before analysis.
For speech-free scenes or a fully narrated project, follow `skills/natural-narration/SKILL.md`. Audition the actual approved words in each scene and use the selected take’s timings.
Before populating visual choices, follow `skills/wf-reel-plan/references/reference-style.md`. Ask only after actual footage is ready, and only when the library has videos and the project has no saved choice. Reuse a selected style snapshot or a saved No reference choice on resume. Apply reference patterns through proposed scene treatments and keep actual-frame approval.

5. **Populate visual effect suggestions; never ask effect choices in chat.**
Do NOT prompt the creator about visual effects in chat. Visual choices must be reviewed visually with sample cards in the interactive HTML plan. In each shot, set `effects.status: "pending"`, provide a clear `none_suggestion` (such as natural studio framing with clean blurred backdrop and no overlay graphics), and add 2 to 3 tailored effect `suggestions` from `.agents/skills/effects/references/catalogue.json`. Each suggestion MUST include the effect name as `id` (for example `word-behind`), plus `title`, `reason`, and any relevant options tailored to the scene dialogue using `skills/effect-tailor/SKILL.md`. Never use generic placeholder template text in effect options. Keep `remotion.status: "none"` in new Hyperframes reels. `focus: [x,y]` controls crop. Effect `start`/`end` are relative to the trimmed shot; preserve approved label text in effect options. Effects never add spoken subtitles. Plans saved with the earlier numbered effects are moved to effect names when loaded; an effect marked `needs_review` needs its missing options filled from the script before preview. Keep new layouts `full`; author additional composition graphics in Hyperframes.

Show Project lighting examples once above the scene table in script and plan review. The [blue/red wall lights skill](../../studio-wall-lights/SKILL.md) adds calibrated wall colours with a neutral face key.

For adaptive face and recorded-room lighting, use the [studio-lighting skill](../../studio-lighting/SKILL.md) and set the preset to `adaptive-studio` on the project or shot.

For requested natural studio lighting, read `docs/STUDIO_LIGHTING.md`. Set project-level `lighting: {"preset":"natural-studio"}` or a per-shot setting; `lighting: null` disables it for that shot. The compiled `studio-light` runs before existing graphics, including on shots with no other effect. Keep the script, cuts, captions, audio and authored Hyperframes layers. Calibrate visible displays on actual footage, retain exact output quality, inspect every shot and preserve frame/audio approval. Existing intentionally stylized grades may alter the lighting afterwards; do not remove them silently.

6. **Generate Step 1 (Initial Plan) and present interactive HTML review.**
Run `plan --kind KIND --project SLUG`, then prepare the initial plan review: `node scripts/review.mjs prepare --kind KIND --id SLUG --stage plan --document outputs/KIND/SLUG/review.html`. Immediately open and present the interactive review URL (`http://127.0.0.1:4173/review/KIND/SLUG`) to the creator.
The creator inspects the full script and scene table, views sample cards for suggested effects, and selects their choice directly from the effect dropdown in the review UI. Each scene has an Approve button and a Submit feedback button, plus a sticky action bar on top.
Run `node scripts/review.mjs wait --kind KIND --id SLUG` (run in background if supported). When the creator submits feedback or approves, the agent automatically wakes up to process the submission. If feedback was submitted, apply the changes and update the plan. If approved, record the chosen effect in `effects.status: "selected"` (or `"none"`), top-level `visual_selection`, and proceed immediately to Step 2.

7. **Prepare Step 2 (Final Plan with actual preview frames and applied effects).**
Run `preview --kind KIND --project SLUG`. The helper renders actual effects-engine stills with the selected effects applied, then captures them with authored Hyperframes captions at matching times. It builds a native-resolution composition and captures 1 clean key frame per scene showing the effect in action.
Prepare the frames review: `node scripts/review.mjs prepare --kind KIND --id SLUG --stage frames --document outputs/KIND/SLUG/review.html`. Present the URL to the creator.
In Step 2 (Final Plan), each scene displays:
- Scene dialogue and shooting notes
- Applied visual effect title
- 1 key actual preview frame showing the footage with the effect applied (clean, focused, no clutter of redundant frames)
- Safe area toolbar and overlays (Universal, Instagram, TikTok, YouTube Shorts) simulating platform controls to verify that text, captions, and graphics are clear of UI elements
- History of feedback addressed for this scene from earlier revisions
- Per-scene Approve button
- Per-scene Feedback textarea and Submit feedback button
- Sticky action bar on top with "Submit feedback" and "Approve final plan"

Run `node scripts/review.mjs wait --kind KIND --id SLUG` (in background if supported). When feedback is submitted, refine the composition/effects, regenerate previews, and present updated frames.

8. **Step 3 (Final Release) and export.**
After explicit approval of the final plan frames, run `approve --kind KIND --project SLUG --preview-id CURRENT_ID --message "Exact user approval"`, then `render --kind KIND --project SLUG`. Never manufacture approval. The helper checks source/engine/profile/composition/frame fingerprints, renders full caption-free effects clips, and finishes with Hyperframes. Encoded dimensions, exact FPS, frame count, duration, audio and decode checks must pass.
After rendering, follow `.agents/skills/cover-image/SKILL.md` to create `export/cover.png` in the shared channel style, and author posting copy following `docs/SOCIAL_COPY.md`. The review stepper advances to Step 3 (Final release). Give the video path and ask the user to watch before posting.

For legacy Remotion projects, preserve bundled scenes, prior decisions and existing preview/approve/render helpers. Manually authored legacy Hyperframes projects keep their explicit export process. No automatic rewriting of existing exports.

For YouTube videos, matching landscape 4K/60 sources produce 3840×2160 at 60 FPS. Use short-side sizing for the effects engine and landscape caption safe areas. Adapt each selected effect for landscape and inspect its actual stills for overlap/clipping. Where it cannot be fitted, discuss an alternative before rendering. Never silently change the selected effect.

Setup: Node 22.18+, local ffmpeg/ffprobe and the effects environment (`.agents/skills/effects/SKILL.md`). Install Hyperframes with `npm ci` in `tools/hyperframes/` when missing; use `node tools/hyperframes/hyperframes.mjs COMMAND ABSOLUTE_COMPOSITION_DIR`. New projects support even portrait 9:16 up to 2160×3840 and landscape 16:9 up to 3840×2160, at 1–60 FPS. Unsupported profiles require an explicit supported choice. Smaller review pictures never become production video sources.
