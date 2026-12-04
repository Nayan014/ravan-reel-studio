# 🧠 AI Skills & Architecture Guide: Video Effects Studio

This repository is connected to the **Centralized AI Brain** (`../ai-brain`). All AI coding agents working in this repository (Google Antigravity, Claude Code, ChatGPT, OpenAI Codex, and Cursor) share a synchronized set of skills, brand rules, and cross-session memory.

---

## 1. Where Skills Live

Skills have two homes, and `scripts/ai_brain.py` mounts both side by side:

- **Project skills** (studio-specific) are committed in this repo under `skills/<skill>/SKILL.md`.
- **Global skills** (useful to other projects too) live in the shared `ai-brain` repo under `skills/global/<skill>/`.

Never author skills in `.claude/skills`, `.agents/skills` or `.gemini/skills`: those are generated, git-ignored links. A project skill with the same name as a global one wins. `scripts/ai_brain.py`:

1. Finds the brain: `$AI_BRAIN_HOME`, `../ai-brain` (side-by-side dev layout) or `.ai-brain/` (auto-cloned on first run).
2. Pulls the latest brain (fast-forward only, at most once an hour, skipped offline or when the brain has local edits).
3. Mounts global and project skills: `.claude/skills` (Claude Code), `.agents/skills` (Codex, Cursor, others), `.gemini/skills` and `.gemini/commands` (Antigravity/Gemini), plus `STATE.md`.

It runs from `npm start`, `npm run dashboard` (via `scripts/ai-brain.mjs`) and a Claude Code `SessionStart` hook. The mounted folders are git-ignored, never committed. Force it any time: `python3 scripts/ai_brain.py --pull`.

The studio runtime reads skills from the mount: `scripts/skills_mount.py` and `scripts/skills-mount.mjs` resolve `.agents/skills/<name>`. Guided edits, reel plans and the dashboard load both effect catalogues from `.agents/skills/effects` (the brain's global `effects` package), so a Techno Ravan effect registered in the brain is available here after the next mount. The effects `.venv` and model caches live in the brain's effects package (`skills/global/effects`), next to `setup.sh` (git-ignored there). If the mount is missing, the scripts stop with `Run: python3 scripts/ai_brain.py` and the dashboard shows no effects until it is mounted.

## 2. Active Skills in this Repository

### Global Skills (from the AI Brain)
All enabled global skills are mounted. The studio relies on these:
- **`effects`**: Computer vision and effects pipeline (depth estimation, selfie segmentation, glow shaders, text layers). One library, two collections: the Vibha pack (`references/catalogue.json`) and our Techno Ravan `ravan-*` effects (`references/custom-catalogue.json`, TR ids, one file each in `scripts/ravan/`).
- **`motion-broll`**: Motion-graphic B-roll timed to the speaker's words.
- **`object-separation`**: Local subject cutouts (person, product or hand) with SAM 2.
- **`india-map`**: Maps using the Government of India's boundary depiction.
- **`captions`**: Platform-optimized social posting copy (Instagram, YouTube, TikTok, LinkedIn) without em dashes.
- **`cover-image`**: High-CTR portrait covers and landscape thumbnails in the Techno Ravan style standard.
- **`safe-area-standard`**: Multi-platform 9:16 vertical video safe area boundaries (Shorts, Reels, TikTok) and preview overlay HUD.
- **`creator-brand-voice`**: Techno Ravan brand voice, direct developer tone, and strict zero-em-dash rule.
- **`ai-brain-manager`**: Skill manager to create, toggle, and synchronize skills across repos.

### Project Skills (committed in `skills/`)
- **`wf` / `wf-effects` / `wf-gallery` / `wf-nafay` / `wf-repurpose` / `wf-resume` / `wf-video`**: `/wf` command routes and shortcuts.
- **`wf-reel-plan`** / **`wf-video-plan`**: Portrait reels and landscape YouTube videos from idea or footage through final export.
- **`video-edit`**: Guided local edit with effect recommendations and actual-frame approval.
- **`effect-tailor`**: Tailored effect options from scene speech and branding.
- **`studio-lighting`** / **`studio-wall-lights`**: Adaptive face/room lighting and coloured wall lights.
- **`natural-narration`**: Local Kokoro narration auditions and timing.
- **`sound-design`**: Documented CC0 music and sound effects and the scene mix.
- **`safe-area`**: Safe areas on every portrait reel preview and render.

---

## 3. How to Add a New Skill to this Project

Pick the scope first (rules in the brain's `skills/global/ai-brain-manager/SKILL.md`): a skill that names this repo's scripts, data or formats is a project skill; one another kind of project could use as is goes global in the brain.

### Method A: Ask Any AI Agent (Recommended)
Simply ask your AI assistant in chat:
> *"Add a skill for video-effects-studio to handle automated color lut extraction"*

The agent will use `ai-brain-manager` to pick the scope, create `skills/<skill-name>/SKILL.md` here (or `skills/global/<skill-name>/` in the brain), run `python3 scripts/ai_brain.py` and confirm the skill is mounted for Antigravity, Claude and ChatGPT.

### Method B: Manual Addition
1. Create `skills/<skill-name>/SKILL.md` in this repo with YAML frontmatter (`name`, `description`).
2. Nothing to register: any folder with a `SKILL.md` is discovered (use the brain's `skills-manifest.json` only to disable it or set a summary).
3. Run `python3 scripts/ai_brain.py` and commit the new `skills/<skill-name>/` folder.

---

## 4. Visual DevBar in Dashboard & Review Studio

When running the local dashboard or review studio (`npm start` or `npm run dashboard` on port `4173`), the **Universal AI DevBar** is automatically loaded at the bottom-right of the screen (`review.html` and `index.html`).

- Click the pill `🧠 AI Brain` to open the control drawer.
- Toggle active skills ON/OFF instantly.
- Jump to the Standalone Console (`:4999`) or Faceless Shorts (`:8765`).
- View and update session notes from `STATE.md`.
