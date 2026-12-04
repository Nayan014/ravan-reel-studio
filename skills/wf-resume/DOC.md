# Resume Edit Session (/wf-resume)

> Restores the last saved guided editing session and reads pending review feedback from the dashboard.

## Workflow Flowchart

```mermaid
flowchart LR
    T([/wf-resume]) --> L[Read session.json & Saved Review Feedback]
    L --> G{User Submitted Edits?}
    G -->|Yes| A[Apply Feedback & Re-Preview]
    G -->|No| C[Continue Next Unfinished Step]
    A --> O((Resumed & Updated Workflow))
    C --> O
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| `/wf-resume` | Saved project folder / `session.json` | Restored workflow state with feedback applied |
