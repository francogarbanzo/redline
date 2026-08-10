---
description: Open a markdown file in redline so the user can comment on it
argument-hint: <file.md>
allowed-tools: Bash(npx redline:*), Bash(redline:*)
---

Open `$1` for review by running redline in the background:

```
redline $1
```

It serves the document at a local URL and opens a browser. Tell the user the URL,
then stop and wait. Do not keep editing the document while they are reading it.

When they say they are done commenting, run `/rl-address $1`.
