# Studio Sound Design

> Picks documented CC0 music and sound cues from the studio catalogue for reels and YouTube videos, then reviews the full mix scene by scene.

## Workflow Flowchart

```mermaid
flowchart LR
    T([Reel or video plan]) --> M[Start from Studio Settings music]
    M --> C[Place cues from assets/audio/catalogue.json]
    C --> R{Creator approves mix in frame review?}
    R -->|Adjust| C
    R -->|Approved| O((Plan audio ready for export))
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| Music or SFX choice in a studio plan | Scenes + catalogue | `audio.music` and `audio.sfx` in the plan |
