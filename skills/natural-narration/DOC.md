# Natural Kokoro Narration

> Auditions local Kokoro English presets and generates natural-paced voiceovers synced to captions while preserving live speech.

## Workflow Flowchart

```mermaid
flowchart LR
    T([Silent Demo or Narration Script]) --> V[Read Saved Voice Preset in Settings]
    V --> G[Synthesize Kokoro Local Audio Segments]
    G --> A{Timed Cleanly With Captions?}
    A -->|Retiming Needed| G
    A -->|Yes| O((Synced Voiceover Track))
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| Voiceover needed for demo/reel | Script + Studio Audio Settings voice | Matched `.wav` track + caption timings |
