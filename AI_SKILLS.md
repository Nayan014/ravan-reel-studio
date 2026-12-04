# AI skills guide: Ravan Reel Studio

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

## 2. Skills in this repository

The tables in the [README](README.md#-ai-skills) list the project skills (`skills/`) and the global skills the studio relies on. The brain's `skills-manifest.json` can switch a skill off for this project.

---

## 3. How to add a new skill

Pick the scope first (rules in the brain's `skills/global/ai-brain-manager/SKILL.md`): a skill that names this repo's scripts, data or formats is a project skill; one another kind of project could use as is goes global in the brain.

### Method A: Ask Any AI Agent (Recommended)
Simply ask your AI assistant in chat:
> *"Add a skill for video-effects-studio to handle automated color lut extraction"*

The agent will use `ai-brain-manager` to pick the scope, create `skills/<skill-name>/SKILL.md` here (or `skills/global/<skill-name>/` in the brain), run `python3 scripts/ai_brain.py` and confirm the skill is mounted for Antigravity, Claude and ChatGPT.

### Method B: Manual Addition
1. Create `skills/<skill-name>/SKILL.md` in this repo with YAML frontmatter (`name`, `description`).
2. Nothing to register: any folder with a `SKILL.md` is discovered (use the brain's `skills-manifest.json` only to disable it or set a summary).
3. Run `python3 scripts/ai_brain.py` and commit the new `skills/<skill-name>/` folder.
