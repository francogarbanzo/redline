import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: false });

// Split a document into top-level blocks, each carrying the source offsets it
// came from. Comments are anchored against those offsets, so a selection in the
// browser can be turned back into a position in the file.
export function blocks(clean) {
  const out = [];
  let offset = 0;

  for (const token of marked.lexer(clean)) {
    const raw = token.raw ?? '';
    const start = offset;
    offset += raw.length;
    if (!raw.trim()) continue;

    out.push({
      start,
      end: start + raw.trimEnd().length,
      source: raw,
      html: marked.parse(raw),
    });
  }

  return out;
}
