# redline

Comment on markdown your AI agent wrote, then hand the comments back to it.

```
npx redline-md draft.md
```

## The problem

You ask an agent for a cover letter. It writes one. Now you need to change six
things in it, and there is no way to point. Chat is linear, the document is a
blob, so you end up describing coordinates in prose: "the third paragraph, the
bit about quality, make that less corporate." Then you do it again next turn.

Every other kind of document solved this decades ago. You select the text and
you say what is wrong with it.

## What redline does

Serves your markdown file in the browser. Then, on any text you select:

- **Comment.** Say what is wrong, classified as an **issue**, a **suggestion**, or
  a **note**. Classification matters, because it lets you tell an agent "fix the
  issues, skip the notes" and have that mean something.
- **Suggest an edit.** Rewrite the selected text directly. It shows as a
  strikethrough and a replacement, and you accept or reject it yourself, or hand
  it to the agent as an exact instruction rather than a hint. Clearing the box
  suggests a deletion.
- **Edit a paragraph outright.** Hover any block, hit `edit`, change the markdown
  in place.

Then hand the set back to whatever agent wrote the document. The agent edits the
file, the browser updates, your remaining markup stays put.

## It all lives in the file

Everything is stored in the document itself, as [CriticMarkup](http://criticmarkup.com/):

```
{==leveraged cross-functional synergies==}{>>[rl:k3f9a1 issue] This is filler. Say what was actually built.<<}
{~~I am writing to express my strong interest in~>I'd love a crack at~~}
{--and a great addition to your team--}
```

A suggestion reads as the *old* text until you accept it, so the document is
always the document as it currently stands.

This is the whole design. The obvious way to build this is a database of
comments with character offsets pointing into the file, and it breaks the first
time the agent rewrites a commented paragraph, because the offsets now point at
nothing. Storing the anchor inside the text means the anchor moves when the text
moves. No re-matching, no orphaned threads, no fuzzy heuristics.

It also means **redline needs no integration with your agent.** The comments are
in the file. Any tool that can read the file can read them: Claude Code, Codex,
Cursor, Aider, or a person with a text editor. Nothing to install on the other
side, nothing to break when a vendor changes an API.

## Use it with Claude Code

Copy the two slash commands in `commands/` into `~/.claude/commands/`, then:

```
/rl-review  draft.md    # opens the browser, you comment
/rl-address draft.md    # Claude reads the threads and works through them
```

Or skip the commands entirely and paste the output of:

```
redline draft.md --prompt
```

into any agent, anywhere. The **copy agent prompt** button in the header does the
same thing.

## The trace

Every comment, every resolution and every revision is appended to
`.redline/trace.jsonl` next to your document:

```json
{"at":"2026-08-10T14:22:31.006Z","doc":"draft.md","event":"comment.created","id":"k3f9a1","cls":"issue","body":"This is filler. Say what was actually built.","anchor":"leveraged cross-functional synergies"}
```

The document is mutable. The trace is not. When a comment is resolved the markup
disappears from the document, but what was objected to, where, and why stays in
the record.

## CLI

```
redline <file.md>              open for review
redline <file.md> --threads    list open comments
redline <file.md> --prompt     print the address-these prompt
           --port <n>          default 7345
           --no-open           do not launch a browser
```

## Keys

| | |
|---|---|
| select text | open the comment / suggest box |
| hover a paragraph, click `edit` | rewrite it in place |
| `cmd/ctrl` + `enter` | save |
| `esc` | cancel |

## Prior art

[claude-review](https://github.com/Ch00k/claude-review) does the browser-review
loop for Claude Code specifically, storing comments in SQLite.
[OpenKnowledge](https://github.com/) is a full WYSIWYG editor with agent
integrations. redline is smaller than both and deliberately agent-agnostic: the
file format is the interface.

## Status

v0.2. Anchoring works on prose. A comment on a selection that spans markdown
syntax, or that crosses a block boundary, falls back to anchoring the whole
block; a suggestion refuses rather than guessing. Editing a block that contains
markup is refused too, so an edit can never silently eat a comment. Tests:

```
npm test        # unit
npm run e2e     # end to end, against a real file on disk
```

MIT.
