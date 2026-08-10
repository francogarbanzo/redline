// Redline stores comments inside the document, as CriticMarkup.
//
//   {==quoted text==}{>>[rl:ID class] body<<}   anchored to a span
//   {>>[rl:ID class] body<<}                    anchored to a point
//
// Keeping the anchor in the file is the whole trick. A sidecar database has to
// re-find its anchors every time an agent rewrites a paragraph, and that is the
// part that goes wrong. Markup travels with the text for free.

const UNIT_SRC =
  '(?:\\{==([\\s\\S]*?)==\\})?\\{>>\\[rl:([0-9a-z]+)\\s+(issue|suggestion|note)\\]\\s?([\\s\\S]*?)<<\\}';

export const CLASSES = ['issue', 'suggestion', 'note'];

export function newId() {
  return Math.random().toString(36).slice(2, 8);
}

// Strip redline markup out of `raw` and report where everything went.
//
// Returns:
//   clean    - the document as a reader (or an agent) should see it
//   comments - each with `start`/`end` as offsets into `clean`
//   segs     - kept runs of text, used to map clean offsets back to raw ones
export function parse(raw) {
  const unit = new RegExp(UNIT_SRC, 'g');
  const comments = [];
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
  while ((m = unit.exec(raw)) !== null) {
    const [full, quoted, id, cls, body] = m;
    keep(m.index);

    const start = clean.length;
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
    last = m.index + full.length;
  }
  keep(raw.length);

  return { clean, comments, segs };
}

function cleanToRaw(segs, offset) {
  for (const s of segs) {
    if (offset >= s.cleanStart && offset <= s.cleanStart + s.len) {
      return s.rawStart + (offset - s.cleanStart);
    }
  }
  return null;
}

// Anchor a new comment. `start` and `end` are offsets into the clean document.
export function insert(raw, { start, end, cls, body }) {
  if (!CLASSES.includes(cls)) throw new Error('unknown comment class: ' + cls);

  const { segs } = parse(raw);
  const rs = cleanToRaw(segs, start);
  const re = cleanToRaw(segs, end);
  if (rs === null || re === null || re < rs) throw new Error('could not anchor comment');

  const quoted = raw.slice(rs, re);
  if (quoted.includes('{>>') || quoted.includes('{==')) {
    throw new Error('selection overlaps an existing comment');
  }

  const id = newId();
  const unit = quoted.length
    ? '{==' + quoted + '==}{>>[rl:' + id + ' ' + cls + '] ' + body + '<<}'
    : '{>>[rl:' + id + ' ' + cls + '] ' + body + '<<}';

  return { id, raw: raw.slice(0, rs) + unit + raw.slice(re), quoted };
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
