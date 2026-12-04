# Nafay 3D Motion Editor (/wf-nafay)

> Edits a talking-head video in landscape using Nafay 3D's seven motion-graphics styles with cut and frame review gates.

## Workflow Flowchart

```mermaid
flowchart LR
    T([/wf-nafay + Talking-Head Clip]) --> C[Review Silence/Jump Cuts & Story Beats]
    C --> M[Apply 1 of 7 Nafay 3D Motion Styles]
    M --> G{Frames & Audio Approved?}
    G -->|Revise| M
    G -->|Yes| O((Source-Quality Landscape Export))
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| `/wf-nafay` or Nafay style selected | 16:9 talking-head footage | 3D motion-graphics enhanced landscape `.mp4` |
