# Guided Video Edit

> Interactive step-by-step editing workflow offering effect recommendations with visual samples and mandatory preview frame approval.

## Workflow Flowchart

```mermaid
flowchart LR
    T([User: Start Video Edit]) --> I[Pick Recent Input Video & Transcribe]
    I --> R[Recommend Tailored Effects With Samples]
    R --> H[Open Interactive HTML Review]
    H --> G{Creator Approves Frames?}
    G -->|Feedback| R
    G -->|Approved| O((Final Rendered Video))
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| `/video-edit` or edit recent clip | Clip in `inputs/` | Styled, approved video in `outputs/edits/` |
