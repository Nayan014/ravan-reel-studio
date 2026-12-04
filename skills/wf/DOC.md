# Workflow Command Router (/wf)

> Master dispatcher routing `/wf` shortcuts (edits, reels, effects, gallery, resume) directly to the target workflow with full approval gates.

## Workflow Flowchart

```mermaid
flowchart LR
    T([/wf Command]) --> R{Subcommand?}
    R -->|video-edit / video| V[Route to Guided Edit]
    R -->|effects / gallery| E[Route to Effects / Gallery]
    R -->|reel-plan / video-plan| P[Route to Planner]
    R -->|resume| S[Load Saved Review Session]
    V --> O((Active Workflow Session))
    E --> O
    P --> O
    S --> O
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| `/wf` or `/WF` invoked | Subcommand + trailing arguments | Immediate routing to matching workflow |
