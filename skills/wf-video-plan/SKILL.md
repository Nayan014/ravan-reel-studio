---
name: wf-video-plan
description: Create a landscape YouTube video from an idea, existing footage or a saved project. Use for /wf-video-plan, /wf video-plan or menu choice 6. Plan a hook, sections and conclusion, then review frames/audio and export the complete video.
metadata:
  kind: workflow
---

# Plan and create a YouTube video

Set KIND to `videos`, project_type to `video`, orientation to landscape 16:9. Read `../wf-reel-plan/references/planning.md` and follow it for the supplied topic, folder or project. Resolve the studio two directories above this skill. Use the shared production reference for rendering, rather than the single-video quick-edit workflow.

When footage is supplied, always start fresh (`--fresh`) so that folders with the same name never pick up old work or feedback. The interactive review guides the creator through 3 steps:
1. **Initial plan**: Full script, scene breakdown, dummy reference cards for visual choices, per-scene Approve button, per-scene Feedback button with submit, and sticky action bar.
2. **Final plan**: Actual preview frames with applied effects (1 key frame per scene, dialogue, effect title, feedback history addressed, per-scene Approve button and Feedback button).
3. **Final release**: Video render and export.

Never ask about visual effects in chat. Visual choices must be selected by the creator in the interactive HTML plan review (`/review/videos/<slug>`), where suggested effects display dummy sample cards and reasons.
