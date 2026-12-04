# YouTube Video Planner (/wf-video-plan)

> Plans and produces a 16:9 landscape YouTube video from topic outline through hook, chapters, frame review, and export.

## Workflow Flowchart

```mermaid
flowchart LR
    T([/wf-video-plan + Topic]) --> S[Set KIND=videos, 16:9 Landscape]
    S --> P[Plan Hook, Chapters & Conclusion]
    P --> R[Preview Audio & Visual Frames in HTML]
    R --> G{Approved?}
    G -->|No| P
    G -->|Yes| O((Full Landscape YouTube Export))
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| `/wf-video-plan` or menu choice 6 | Video topic, outline, or clips | 16:9 YouTube video package in `outputs/videos/` |
