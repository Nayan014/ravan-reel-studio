# Studio Face Lighting

> Fixes backlit or uneven cheek shadows on talking-head video using adaptive or natural-studio lighting presets with A/B motion review.

## Workflow Flowchart

```mermaid
flowchart LR
    T([Dark / Backlit Talking-Head Clip]) --> L[Select Preset: adaptive-studio or natural]
    L --> M[Generate Before/After Comparison Clip]
    M --> A{User Approves Motion Sample?}
    A -->|Tweak| L
    A -->|Approved| O((Relit Source-Quality Video))
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| Improve face lighting request | Raw footage + lighting preset | Balanced face-lit clip + comparison preview |
