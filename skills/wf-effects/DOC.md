# Direct Effects Shortcut (/wf-effects)

> Direct command shortcut invoking `/wf effects` to apply named studio visual effects without navigating menus.

## Workflow Flowchart

```mermaid
flowchart LR
    T([/wf-effects + Effect Args]) --> D[Forward Args to wf/SKILL.md]
    D --> F[Select & Tailor Effect Parameters]
    F --> O((Preview & Approved Effect Render))
```

## Quick Reference

| Trigger | Input | Output |
|---|---|---|
| `/wf-effects <name>` | Video path + effect name | Routed `/wf effects` execution |
