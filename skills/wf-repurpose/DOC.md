# Repurpose workflow

> User-run command that turns one long talking-head recording into several finished portrait Shorts, each produced through the reel workflow.

## Workflow Flowchart

```mermaid
flowchart LR
    T(["/wf-repurpose"]) --> Q[Ask source, count, clean-up]
    Q --> X["analyze: cached transcript"]
    X --> E["yt-edit: dead air and filler cuts"]
    E --> P["yt-shorts: scored candidates"]
    P --> C{Creator picks clips}
    C --> R["wf-reel-plan per clip (all approvals)"]
    R --> W["wf-publish per Short"]
    W --> O(("Exported Shorts + publishing packs"))
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| `/wf-repurpose` or `/wf repurpose` | Long recording in `inputs/` | Several exported 9:16 Shorts with publishing packs |
