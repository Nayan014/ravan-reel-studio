# Quick Video Edit (/wf-video)

> Direct shortcut invoking `/wf video-edit` to launch the guided editing pipeline on a clip with preview approval.

## Workflow Flowchart

```mermaid
flowchart LR
    T([/wf-video + Clip Path]) --> D[Forward Directly to /wf video-edit]
    D --> R[Run Effect Recommendations & HTML Review]
    R --> O((Approved Edited Video))
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| `/wf-video` | Recent clip or target filename | Guided edit pipeline execution |
