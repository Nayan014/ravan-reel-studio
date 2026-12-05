---
name: wf-gallery
description: Shortcut for /wf gallery when the user invokes wf-gallery or /wf-gallery. Show sample images of every effect.
metadata:
  kind: workflow
---

# Show sample images of every effect

Read `../wf/SKILL.md` and handle this invocation as `/wf gallery`, preserving any user supplied trailing arguments. Follow that route immediately rather than asking the user to invoke a different command. Inherit its existing selection and approval requirements. The studio root is the project working directory, where `AGENTS.md` lives; never derive it from this skill's own path.
