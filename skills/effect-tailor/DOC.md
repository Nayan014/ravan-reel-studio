# Semantic Effect Tailoring

> Analyzes spoken words and creator context to inject tailored labels, metrics, and keywords into 54+ effects (zero placeholders).

## Workflow Flowchart

```mermaid
flowchart LR
    T([Chosen Effect + Spoken Transcript]) --> C[Analyze Scene Topic & Brand Settings]
    C --> P[Author Specific Metrics, Kinetic Words & Labels]
    P --> G{Contains Generic Placeholders?}
    G -->|Yes e.g. 'Claude'| P
    G -->|Clean| O((Tailored Effect JSON Options))
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| Applying/editing any visual effect | Effect ID, transcript, creator settings | Populated non-generic `options` JSON object |
