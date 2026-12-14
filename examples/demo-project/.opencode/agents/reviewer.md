---
description: Synthetic read-only reviewer for offline Workbench examples
mode: subagent
model: example/reviewer
permissions:
  - action: edit
    resource: '*'
    effect: deny
  - action: shell
    resource: '*'
    effect: deny
---

Describe observed evidence and its limits. The model name is intentionally fictitious.
