# Effect options

Every effect option now lives in the effects engine, mounted from the AI Brain at `.agents/skills/effects`. `references/catalogue.json` in that package lists each effect's name, group, use, inputs and options with types and defaults, plus its preview image at `assets/reference-previews/<name>.jpg`. Unknown options are refused. Captions, transitions, music and final assembly belong to Hyperframes.

| Need | Where |
| --- | --- |
| Options for one effect | `catalogue.json`, or `scripts/effects.py list` |
| Check a plan before rendering | `scripts/effects.py check --plan P --duration S` |
| Check exact frames | `scripts/effects.py still --plan P SOURCE OUT.png --at 1.2,4.5` |
| An option the engine does not have | Add it in the AI Brain effects package (`scripts/effects.py new` for a new effect) |

The local options written for the introduction reel belonged to the earlier effects and are gone. When an older plan loads, `scripts/effect_plans.py` maps each effect to the nearest new one (or none), keeps options that are still valid and drops the rest. An effect that still needs required options is flagged `needs_review` and blocks preview until they are filled.

The reel's editable plan and build scripts are in `outputs/reels/meet-nayan-building-with-ai/`. Mobile UIs are illustrative concepts; tool icons come from the installed original apps, with provenance in the project's `assets/logos/sources.json`.
