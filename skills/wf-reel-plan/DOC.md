# Portrait Reel Planner (/wf-reel-plan)

> End-to-end 9:16 portrait reel workflow from raw idea or clips through script review, frame checks, and final export.

## Workflow Flowchart

```mermaid
flowchart LR
    T([/wf-reel-plan + Idea or Clips]) --> P[Draft Hook + Beat Plan]
    P --> G1{User Approves Script?}
    G1 -->|Edit| P
    G1 -->|Yes| F[Render Preview Frames & Audio Mix]
    F --> G2{Frame & Safe Area QA OK?}
    G2 -->|No| F
    G2 -->|Yes| O((Final 9:16 Reel Export))
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| `/wf-reel-plan` or menu choice 5 | Topic idea or source video clips | Reviewed portrait reel in `outputs/reels/<id>` |
