# Semantic Effect Tailoring

> Fills effect options from the scene's own words and the creator's settings, and asks for anything the speech does not give.

## Workflow Flowchart

```mermaid
flowchart LR
    T([Chosen Effect + Spoken Transcript]) --> C[Analyze Scene Topic & Brand Settings]
    C --> P[Author Specific Metrics, Kinetic Words & Labels]
    P --> G{Contains Generic Placeholders?}
    G -->|Yes, sample copy| P
    G -->|Clean| O((Tailored Effect JSON Options))
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| Applying/editing any visual effect | Effect name, transcript, creator settings | Populated non-generic `options` JSON object |
