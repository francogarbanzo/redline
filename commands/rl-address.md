---
description: Read and address the redline comments left in a markdown file
argument-hint: <file.md>
allowed-tools: Bash(npx redline:*), Bash(redline:*), Read, Edit
---

Run `redline $1 --prompt` and follow the instructions it prints.

In short: the comments are stored in `$1` itself as CriticMarkup, in the form
`{==quoted text==}{>>[rl:ID class] body<<}`. For each open comment, make the
change it asks for, then delete that comment's markup while leaving the quoted
text (as revised) in place.

Work issues first, then suggestions. Notes are context and may need no edit.
Never delete a comment you did not act on. If you disagree with one, leave the
markup in place and say so.

When you are done, report back per comment: the ID, and what you changed.
