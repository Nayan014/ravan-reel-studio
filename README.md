<div align="center">

<h1><img src="docs/images/wordmark-ivory.svg" width="900" alt="Ravan Reel Studio"></h1>

**Create → Review → Finish**  
Plan, review and finish reels and YouTube videos locally with your coding agent.

[![Node.js 22.18+](https://img.shields.io/badge/Node.js-22.18+-339933?style=flat&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Python 3.10+](https://img.shields.io/badge/Python-3.10+-3776AB?style=flat&logo=python&logoColor=white)](https://www.python.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[🚀 Quickstart](#-quickstart) · [🏗️ How it works](#️-how-it-works) · [⌨️ Commands](#️-commands) · [🧠 AI skills](#-ai-skills) · [📁 Structure](#-project-structure) · <a href="https://www.youtube.com/@techno_ravan"><img src="docs/images/youtube.png" width="16" alt=""> Techno Ravan on YouTube</a>

Built by **[Nayan Vekariya (Techno Ravan)](#about-the-creator)**

</div>

---

## 💡 Why

Editing a talking-head reel means scripting, cutting, picking effects, checking every frame and mixing audio. Ravan Reel Studio lets your coding agent (Antigravity, Claude Code, Codex, Cursor) run that whole pipeline on your own machine, and nothing renders until you approve the actual frames.

## ✨ Features

- **Reel Plan and Video Plan**: 9:16 portrait reels or 16:9 YouTube videos, from an idea, your recordings or a saved project, through to final export.
- **Two effect collections**: the Vibha pack (1-51, B1-B3) and Techno Ravan `ravan-*` effects (TR ids), from the shared effects package.
- **Interactive review**: comment on the script and scenes, then approve actual preview frames and audio before rendering.
- **Local dashboard**: browse reels, YouTube videos and edits at `http://127.0.0.1:4173`; viewing needs only Node.
- **Safe areas**: captions, headlines and cards stay clear of Instagram Reels, YouTube Shorts and TikTok overlays.
- **Nafay standalone editor**: seven landscape motion-graphics styles for single videos.
- **Local audio**: CC0 music and sound effects, plus optional local Kokoro narration.

## 🏗️ How it works

```mermaid
flowchart LR
    U([You + coding agent]) --> W["/wf commands"]
    W --> P[Plan: script and scenes]
    P --> R{Frame and audio review}
    R -->|feedback| P
    R -->|approved| X[Render: effects + Hyperframes]
    X --> O[("outputs/")]
    O --> D[Dashboard :4173]
```

You send a `/wf` command, the agent builds the plan and an interactive review page, and the render only starts after you approve. Finished exports land in `outputs/` and show up in the dashboard.

<picture>
  <source media="(max-width: 640px)" srcset="docs/images/workflow-mobile-ivory-planning.svg">
  <img src="docs/images/workflow-ivory-planning.svg" width="1260" alt="Idea → Script → Record, or existing recordings → Scene plan → Frame and audio review → Your approval → Render and download">
</picture>

## 🚀 Quickstart

**Needs:** Node.js 22.18+. Production also needs Python 3.10+ (3.12 or 3.13 recommended), ffmpeg/ffprobe and Chrome/Chromium; `npm start` finds or installs them. Details in [docs/SETUP.md](docs/SETUP.md).

Paste this into a coding assistant with access to your workspace and terminal:

```text
Install Ravan Reel Studio from https://github.com/Nayan014/ravan-reel-studio and open the demo dashboard on my computer.
```

Or from a local checkout:

```bash
npm start
```

This prepares the runtime, adds the synthetic demo, connects the AI skills and opens the dashboard at the printed URL (default `http://127.0.0.1:4173`). To only browse existing work, without production setup:

```bash
npm run dashboard
```

**Your first reel:** put numbered clips (`1.mp4`, `2.mp4`...) in `inputs/my-first-reel/`, send `/wf-reel-plan` (or `/wf-video-plan` for YouTube), choose **I have footage**, review the plan, approve the actual frames and let it render. Starting from an idea? Choose **I have an idea** or **Suggest ideas** instead.

<details>
<summary><strong>See a frame review and sample effects</strong></summary>

![Review page with feedback fields beneath individual preview frames](docs/images/review.jpg)

![Dummy reference samples for the first effects in the catalogue](docs/effect-gallery/effects-1.jpg)

[Browse the illustrated effects guide](docs/Video_Effects_Visual_Guide.pdf)

</details>

## ⌨️ Commands

**npm scripts** (from [package.json](package.json)):

| Command | What it does |
| :--- | :--- |
| `npm start` | Set up the runtime, add the demo, start the dashboard and open it |
| `npm run dashboard` | Start the review dashboard only (`DASHBOARD_PORT` changes the port) |
| `npm run demo` | Copy the synthetic demo project into `outputs/` |
| `npm run test:dashboard` | Run the Node test suite |

**Agent commands**, sent to your coding assistant:

| Command | Purpose |
| :--- | :--- |
| `/wf` | Workflow menu and routes |
| `/wf-reel-plan` | Portrait reel from an idea, recordings or a saved project |
| `/wf-video-plan` | Landscape YouTube video from an idea, footage or a saved project |
| `/wf-video` | Guided single-video edit with Vibha effects or Nafay graphics |
| `/wf-nafay` | Edit one landscape video with Nafay 3D's motion-graphics styles |
| `/wf-repurpose` | Turn one long recording into several Shorts/Reels |
| `/wf-gallery` | Show the effect reference pictures |
| `/wf-effects` | Apply a named effect directly |
| `/wf-resume` | Resume a saved video edit session |
| `/cover-image` | Create or revise a cover in the Techno Ravan style |
| `/india-map` | Prepare a map using the Government of India's boundary depiction |
| `/captions` | Write posting copy for Instagram, YouTube, TikTok and LinkedIn |

## 🧠 AI skills

Skills have two homes. This repo's own skills are committed in [`skills/`](skills); general ones come from the shared [AI Brain](https://github.com/Nayan014/ai-brain). Both are mounted side by side, as git-ignored links, into `.agents/skills`, `.claude/skills` and `.gemini/skills`.

```bash
python3 scripts/ai_brain.py
```

It finds the brain (`$AI_BRAIN_HOME`, `../ai-brain` or a clone in `.ai-brain/`), pulls updates at most hourly and mounts the skills. `npm start`, `npm run dashboard` and Claude Code session start run it for you. Full guide: [AI_SKILLS.md](AI_SKILLS.md).

**Project skills** (`skills/`):

| Skill | What it does |
| :--- | :--- |
| `wf` | Routes `/wf` commands and shows the menu |
| `wf-reel-plan` | Portrait reel from idea or footage through final export |
| `wf-video-plan` | Landscape YouTube video from idea or footage through final export |
| `wf-video` | Shortcut for the guided video edit |
| `wf-nafay` | Nafay 3D motion-graphics edit of one talking-head video |
| `wf-repurpose` | Long recording into several portrait Shorts/Reels |
| `wf-gallery` | Shortcut for the effect reference gallery |
| `wf-effects` | Shortcut for applying a named effect |
| `wf-resume` | Shortcut for resuming a saved edit |
| `video-edit` | Guided edit with effect recommendations and actual-frame approval |
| `effect-tailor` | Effect options written from the scene's speech and branding |
| `studio-lighting` | Adaptive face and room lighting with before/after review |
| `studio-wall-lights` | Blue and red wall lights with a neutral face |
| `natural-narration` | Local Kokoro narration auditions and caption timing |
| `sound-design` | CC0 music and sound effects and the scene mix |
| `safe-area` | Platform safe areas on every portrait preview and render |

**Global skills used from the AI Brain** include `effects` (the effects engine and both catalogues, with its `.venv` and model caches), `motion-broll`, `object-separation`, `india-map`, `captions`, `cover-image`, `safe-area-standard` and `creator-brand-voice`.

**Tool-owned skills** stay with their bundled tools and are not mounted: the Techno Reel kit's skills in [tools/techno-reel/.claude/skills](tools/techno-reel/.claude/skills) and the original Nafay editor skill at [tools/nafay-video-editor/SKILL.md](tools/nafay-video-editor/SKILL.md).

The dashboard and review pages also load the AI Brain DevBar from the brain console (`:4999`) when it is running.

## 📁 Project structure

```
ravan-reel-studio/
├── dashboard/        # Local review dashboard and review pages
├── scripts/          # Launcher, dashboard server, workflow helpers, ai_brain.py
├── skills/           # This repo's own agent skills (committed)
├── tools/            # Hyperframes runtime, Techno Reel kit, Nafay editor
├── assets/           # Audio catalogue and Nafay styles
├── docs/             # Setup, dashboard, workflow and format guides
├── examples/         # Synthetic demo and example plan
├── tests/            # Node and Python tests
├── inputs/           # Your recordings (git-ignored)
├── outputs/          # Plans, previews and exports (git-ignored)
└── AGENTS.md         # Shared agent instructions and skill index
```

## 🧪 Testing

```bash
npm run test:dashboard
```

The Python suite runs after effects setup; see [CONTRIBUTING.md](CONTRIBUTING.md).

## 💻 System requirements

| Use | Processor guidance | RAM | Suggested SSD space |
| :--- | :--- | ---: | ---: |
| **Dashboard & file review** | Modern laptop supporting Node.js 22.18+ | 8 GB | Standard media space |
| **Short 1080p reels** | Apple Silicon or modern multicore CPU | 16 GB | 20 GB+ |
| **4K/60 master reels** | Apple Silicon Pro/Max or strong workstation CPU | 32 GB+ | 50 GB+ |

macOS on Apple Silicon is validated; Linux and Windows are unverified end to end. See [docs/SETUP.md](docs/SETUP.md).

## 📜 Credits and license

| Contribution | Credit |
| :--- | :--- |
| **Original effects engine & catalogue** | [Vibha Ramprakash — claude-video-effects](https://github.com/Vibha-Ramprakash/claude-video-effects) |
| **Guided workflows, review studio & DevBar** | [Techno Ravan (Nayan Vekariya)](https://github.com/Nayan014) |
| **Dashboard & Remotion kit** | [Techno Reel by Nayan V.](https://github.com/Nayan014/techno-reel) |
| **7 Motion graphics styles** | [Nafay 3D](https://nafay3d.com/) · [YouTube](https://www.youtube.com/@nafay3d) |
| **HTML finishing and Studio editor** | [Hyperframes by HeyGen](https://github.com/heygen-com/hyperframes) |

Distributed under the **[MIT License](LICENSE)**. Third-party components keep their own terms: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---

## About the Creator

<div align="center">

<a href="https://vekariya.ai.studio/"><img src="https://github.com/Nayan014.png?size=400" width="140" height="140" style="border-radius:50%;" alt="Nayan Vekariya"></a>

### Nayan Vekariya
**Techno Ravan**

I build developer tools, AI workflows, and share engineering tutorials on YouTube.<br>
Connect through my website and social platforms:

<a href="https://www.youtube.com/@techno_ravan"><img src="docs/images/social-youtube-ivory.svg" width="160" height="44" alt="YouTube"></a>
<a href="https://www.linkedin.com/in/nayan-vekariya/"><img src="docs/images/social-linkedin-ivory.svg" width="160" height="44" alt="LinkedIn"></a>
<a href="https://www.instagram.com/techno_ravan/"><img src="docs/images/social-instagram-ivory.svg" width="160" height="44" alt="Instagram"></a>
<a href="https://vekariya.ai.studio/"><img src="docs/images/social-website-ivory.svg" width="160" height="44" alt="Website"></a>

</div>
