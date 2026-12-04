---
name: wf-effects
description: Shortcut for /wf effects when the user invokes wf-effects or /wf-effects. Use an existing named effect directly.
metadata:
  kind: workflow
---

# Use an existing named effect directly

Read `../wf/SKILL.md` and handle this invocation as `/wf effects`, preserving any user supplied trailing arguments. Follow that route immediately rather than asking the user to invoke a different command. Inherit its existing selection and approval requirements. The studio root is the project working directory, where `AGENTS.md` lives; never derive it from this skill's own path.
