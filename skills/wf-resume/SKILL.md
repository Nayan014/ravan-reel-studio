---
name: wf-resume
description: Shortcut for /wf resume when the user invokes wf-resume or /wf-resume. Continue a saved guided video edit session.
metadata:
  kind: workflow
---

# Continue a saved guided video edit session

Read `../wf/SKILL.md` and handle this invocation as `/wf resume`, preserving any user supplied trailing arguments. Follow that route immediately rather than asking the user to invoke a different command. Inherit its existing selection and approval requirements. The studio root is the project working directory, where `AGENTS.md` lives; never derive it from this skill's own path.
