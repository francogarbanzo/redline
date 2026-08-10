// Redline stores everything a reviewer does inside the document, as CriticMarkup.
//
//   {==quoted text==}{>>[rl:ID class] body<<}   a comment anchored to a span
//   {>>[rl:ID class] body<<}                    a comment anchored to a point
//   {~~old~>new~~}                              a suggested replacement
//   {--old--}                                   a suggested deletion
//
// Keeping all of it in the file is the whole trick. A sidecar database has to
// re-find its anchors every time an agent rewrites a paragraph, and that is the
// part that goes wrong. Markup travels with the text for free.

const COMMENT = '(?:\\{==([\\s\\S]*?)==\\})?\\{>>\\[rl:([0-9a-z]+)\\s+(issue|suggestion|note)\\]\\s?([\\s\\S]*?)<<\\}';
const SUB = '\\{~~([\\s\\S]*?)~>([\\s\\S]*?)~~\\}';
const DEL = '\\{--([\\s\\S]*?)--\\}';

export const CLASSES = ['issue', 'suggestion', 'note'];

export function newId() {
  return Math.random().toString(36).slice(2, 8);
}

// Strip redline markup out of `raw` and report where everything went.
//
//   clean       - the document as it currently stands, suggestions not applied
//   comments    - each with `start`/`end` as offsets into `clean`
//   suggestions - each with `old` (in `clean`) and the proposed `next`
//   segs        - kept runs of text, used to map clean offsets back to raw ones
export function parse(raw) {
  const all = new RegExp(COMMENT + '|' + SUB + '|' + DEL, 'g');
  const comments = [];
  const suggestions = [];
  const segs = [];
  let clean = '';
  let last = 0;

  const keep = (upto) => {
    if (upto <= last) return;
    segs.push({ rawStart: last, cleanStart: clean.length, len: upto - last });
    clean += raw.slice(last, upto);
    last = upto;
  };

  let m;
  while ((m = all.exec(raw)) !== null) {
    const [full, quoted, id, cls, body, subOld, subNew, delOld] = m;
    keep(m.index);
    const start = clean.length;

    if (id !== undefined) {
      // A comment. The quoted text stays; only the markup goes.
      if (quoted !== undefined) {
        segs.push({ rawStart: m.index + 3, cleanStart: start, len: quoted.length });
        clean += quoted;
      }
      comments.push({
        id,
        cls,
        body: body.trim(),
        quoted: quoted ?? '',
        start,
        end: clean.length,
      });
    } else {
      // A suggestion. The document still reads as the old text until accepted.
      const old = subOld !== undefined ? subOld : delOld;
      const next = subOld !== undefined ? subNew : '';
      const offset = subOld !== undefined ? 3 : 3; // past '{~~' or '{--'
      segs.push({ rawStart: m.index + offset, cleanStart: start, len: old.length });
      clean += old;
      suggestions.push({
        i: suggestions.length,
        old,
        next,
        start,
        end: clean.length,
        rawStart: m.index,
        rawEnd: m.index + full.length,
      });
    }

    last = m.index + full.length;
  }
  keep(raw.length);

  return { clean, comments, suggestions, segs };
}

export function cleanToRaw(segs, offset) {
  for (const s of segs) {
    if (offset >= s.cleanStart && offset <= s.cleanStart + s.len) {
      return s.rawStart + (offset - s.cleanStart);
    }
  }
  return null;
}

// Resolve a clean span to a raw one, refusing anything that would nest markup.
function span(raw, start, end) {
  const { segs } = parse(raw);
  const rs = cleanToRaw(segs, start);
  const re = cleanToRaw(segs, end);
  if (rs === null || re === null || re < rs) throw new Error('could not anchor to that text');
  const text = raw.slice(rs, re);
  if (/\{==|\{>>|\{~~|\{--/.test(text)) {
    throw new Error('selection overlaps existing markup');
  }
  return { rs, re, text };
}

// Anchor a new comment. `start` and `end` are offsets into the clean document.
export function insert(raw, { start, end, cls, body }) {
  if (!CLASSES.includes(cls)) throw new Error('unknown comment class: ' + cls);
  const { rs, re, text } = span(raw, start, end);

  const id = newId();
  const unit = text.length
    ? '{==' + text + '==}{>>[rl:' + id + ' ' + cls + '] ' + body + '<<}'
    : '{>>[rl:' + id + ' ' + cls + '] ' + body + '<<}';

  return { id, raw: raw.slice(0, rs) + unit + raw.slice(re), quoted: text };
}

// Propose replacing a span with something else. An empty replacement is a
// deletion, which CriticMarkup spells differently but means the same here.
export function suggest(raw, { start, end, next }) {
  const { rs, re, text } = span(raw, start, end);
  if (!text.length) throw new Error('select the text you want to change');
  if (text === next) throw new Error('that is the same text');

  const unit = next.length ? '{~~' + text + '~>' + next + '~~}' : '{--' + text + '--}';
  return { raw: raw.slice(0, rs) + unit + raw.slice(re), old: text, next };
}

const nthSuggestion = (raw, i) => parse(raw).suggestions[i] ?? null;

export function accept(raw, i) {
  const s = nthSuggestion(raw, i);
  if (!s) return null;
  return raw.slice(0, s.rawStart) + s.next + raw.slice(s.rawEnd);
}

export function reject(raw, i) {
  const s = nthSuggestion(raw, i);
  if (!s) return null;
  return raw.slice(0, s.rawStart) + s.old + raw.slice(s.rawEnd);
}

// Drop a comment, leaving the text it was anchored to in place.
export function remove(raw, id) {
  if (!/^[0-9a-z]+$/.test(id)) return null;
  const unit = new RegExp(
    '(?:\\{==([\\s\\S]*?)==\\})?\\{>>\\[rl:' + id + '\\s+(?:issue|suggestion|note)\\]\\s?[\\s\\S]*?<<\\}'
  );
  const m = raw.match(unit);
  if (!m) return null;
  return raw.slice(0, m.index) + (m[1] ?? '') + raw.slice(m.index + m[0].length);
}

// Rewrite a clean span outright, for editing a block by hand. Refuses to run
// over markup, so an edit can never silently eat a comment.
export function replaceRange(raw, start, end, text) {
  const { rs, re } = span(raw, start, end);
  return raw.slice(0, rs) + text + raw.slice(re);
}
