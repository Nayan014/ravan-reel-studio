---
name: effect-tailor
description: Fills a studio effect's options (text, numbers, list items, labels, names) from what is actually said in the scene and the creator's settings, and asks for anything the speech does not give instead of inventing it. Use when setting text, labels or options for any effect from the effects catalogue so they match the real speech and scene.
---

# Effect tailoring

Every effect a creator chooses shows their words, not sample copy. The catalogue's `preview` values ("Sample title", "Hello", example figures) are placeholders for the preview images only. Never ship them.

## Where options come from

Read the effect's row in `../effects/references/catalogue.json`. `options` lists each option's `type` (text, number, colour, choice, list, flag, object), default, limits (`max_length`, `min`, `max`, `max_items`, `item`) and whether it is `required`. `inputs` says in plain words what the effect needs.

Fill options in this order:

1. **The scene's own words.** Key nouns, the phrase that carries the point, numbers as said (with their unit), listed points in the order spoken.
2. **The creator's settings** (`settings.json`, or the plan): creator name, channel, handle. Used for `lower-third` and sign-offs.
3. **The creator.** Anything still missing is asked in one short question. Facts the speech does not contain (a company, a place, chart data, a quote's source) are never guessed.

## Rules

- **Real data only.** `stat-counter`, `chart-build`, `timeline`, `compare` and every map use figures and places the creator said or gave. No rounding up, no extra precision.
- **Fit the limits.** Shorten text to `max_length` by cutting words, not mid-word. Lists keep at most `max_items`.
- **Short on screen.** Two to five words for titles and labels; one word for `word-behind` (upper case reads best).
- **No em dashes** in any on-screen text. Use `·`, `-`, `/` or `|`.
- **Brands and posts.** `brand-mention` and `logo-wall` need the company actually named in the scene. `post-card` needs a real `source` or `example: true`. Never write a quote and attribute it to a real person.
- **Maps of India** need `india_outline` from the `india-map` skill.

## Examples

| Speech | Effect | Options |
|---|---|---|
| "I shipped 50 apps in ten years" | `stat-counter` | `value: 50`, `suffix: "+"` only if said, `label: "apps shipped"` |
| "Plan, build, then ship" | `checklist` | `items: ["Plan", "Build", "Ship"]` |
| "Architecture matters most" | `word-behind` | `text: "ARCHITECTURE"` |
| "From Paris to Berlin" | `map-route` | `stops: ["Paris", "Berlin"]` |

## Helper

`scripts/effect_tailor.py` drafts options from the scene's speech and the creator's settings and returns the required options it could not fill. Choosing an effect in the dashboard runs it through:

```bash
python scripts/reel_workflow.py select-effect --kind reels --project SLUG --scene 01 --effect EFFECT_NAME
```

Use `--effect none` to clear a scene. When required options are missing, the effect is saved with `needs_review` and the dashboard shows "To fill from the script: ..."; preview is blocked until they are set. Review every drafted option in `plan.json` against the actual speech before previewing.
