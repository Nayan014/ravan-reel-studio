---
name: wf
description: Route this project's workflow commands when the user invokes wf, /wf, /WF, or asks for the workflow menu. Route single-video edits, combined recorded reels, effects, gallery and resume requests without changing their approval requirements.
metadata:
  kind: workflow
---

# Workflow commands

For every question and approval, follow `docs/WORKFLOW_REVIEW.md`: use native choice buttons and open interactive HTML reviews with script, scene and frame feedback. Read saved submissions on resume; preserve the existing actual-frame approval gates.

This is a small command menu and router. Keep the editing procedures in their existing skills. The studio root is the project working directory, where `AGENTS.md` lives; never derive it from this skill's own path. Read the studio's `AGENTS.md` for the local skill index.

Use the user's invocation and any host supplied trailing arguments. Normalize the prefix and subcommand to lowercase; preserve filenames, user text and other arguments exactly. The native command name is lowercase `wf`. Treat an uppercase `/WF` as an alias when the host passes it to the agent.

## Command menu

For bare `/wf`, `/wf help`, `/wf commands`, or an unknown subcommand, show this numbered menu and wait. If the host supports selectable replies, offer the same seven choices as selectable options. Otherwise ask the user to reply with a number or an action name. Do not start an edit, create a session or render anything just by showing the menu.

| Pick | Shortcut | What it does |
| --- | --- | --- |
| 1 | `/wf-video` | Guided edit with recent videos, sample choices and approval of actual frames before rendering |
| 2 | `/wf-gallery` | Show sample images of every effect, grouped by category |
| 3 | `/wf-effects` | Use a named effect directly |
| 4 | `/wf-resume` | Continue a saved guided edit |
| 5 | `/wf-reel-plan` | Create a portrait reel from an idea, existing footage or a saved project |
| 6 | `/wf-video-plan` | Create a landscape YouTube video from an idea, footage or a saved project |
| 7 | `/wf-repurpose` | Turn one long recording into several Shorts, then a publishing pack |

Keep the space based forms `/wf video-edit`, `/wf gallery`, `/wf effects <details>` and `/wf resume <session>` as aliases. The original `/video-edit` and `/effects <details>` also remain available. The standalone shortcut skills let a host suggest whole command names when the user filters the command menu with `/wf-`; do not claim autocomplete for arbitrary words after a space.

Map 1 to video-edit, 2 to gallery, 3 to effects, 4 to resume, 5 to reel-plan, 6 to video-plan and 7 to repurpose. An explicit `/wf 1` through `/wf 7` uses that mapping. Accept a bare numeric or action-name reply only while this workflow menu is the pending question. Never intercept numbers belonging to a video picker, effect gallery choice, preview approval or another active workflow stage. Forward any remaining user details to the chosen route. `/wf reel-plan`, `/wf video-plan` and `/wf repurpose` alias their workflow skills. The global `/wf-publish` builds a publishing pack for any finished video. `/wf-reel` and `/wf reel` have been removed as public commands; explain the replacement entry point if invoked.

Mention that every effect in `../effects/SKILL.md` is usable by name through the effects route, and that a missing effect can be created there. Do not flood the menu with every effect name. The old plain language command `Start video edit` also remains an alias.

Natural studio lighting is an optional treatment the effects engine applies before every other effect, set through a plan's `lighting` field rather than chosen as an effect. For lighting on its own, follow `../studio-lighting/SKILL.md`; reel/video plans can enable it per project or shot. Read `docs/STUDIO_LIGHTING.md` and preserve actual-frame approval. Do not change menu numbering or apply lighting automatically.

## Routes

- `reel-plan`: Read `../wf-reel-plan/SKILL.md`. Use the idea, suggestions, footage or resume entry and continue through final portrait export in the same workflow.
- `video-plan`: Read `../wf-video-plan/SKILL.md`. Use the idea, suggestions, footage or resume entry and continue through final landscape YouTube export in the same workflow.
- `repurpose`: Read `../wf-repurpose/SKILL.md`. Pick Shorts from one long recording, produce each through `reel-plan` with all its approvals, then offer `../wf-publish/SKILL.md`.
- `video-edit`: Read `../video-edit/SKILL.md` and follow it, preserving any user notes after the subcommand. Begin at its video selection stage. Wait for each choice and for explicit approval of actual preview frames before rendering. Do not ask the user to invoke another command to continue.
- `effects`: Read `../effects/SKILL.md` and handle the trailing effect request as a direct effects request. For example, `/wf effects punch-in from 3 to 6 seconds` forwards `punch-in from 3 to 6 seconds`. If the clip or effect is missing, ask for it using that skill's workflow. Do not rename the existing effects.
- `gallery`: Display the contact sheet `../effects/assets/preview.jpg` using the host's image display capability, then offer one category at a time from `../effects/references/catalogue.json` (`category`, for example Camera moves, Text, Maps), showing each effect's `assets/reference-previews/<name>.jpg` with its name and `use`. For lighting, show `lighting-softbox.jpg` and `lighting-wall-accents.jpg` from the same folder. These are reference samples, not the user's edit. A trailing argument such as `/wf gallery maps` shows that category directly. Do not create a session or start rendering.
- `resume`: Read `../video-edit/SKILL.md`. Run its helper's `status --session ID`, then continue the pending stage using the saved session rather than starting again. If the session needs sample selection, show its samples. If it needs preview approval, show its actual saved frames and plan and ask for approval. An approved plan may render only if the helper still accepts its recorded approval. If already rendered, return the saved video path. If no session identifier was provided, ask for one.

## Discovery

This skill is exposed through project links under `.agents/skills/wf` and `.claude/skills/wf`; Gemini CLI also has a project command entry under `.gemini/commands/wf.toml`. Use `/wf` in hosts that expose the skill or custom command. If a host does not offer it, the same route can be invoked as plain text such as `Use the wf skill with video-edit` or the host's skill mention, such as `$wf video-edit`. Do not claim a native command was tested in another app unless it actually was.
