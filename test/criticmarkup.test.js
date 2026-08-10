import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, insert, remove, suggest, accept, reject, replaceRange } from '../src/criticmarkup.js';
import { blocks } from '../src/render.js';

const doc = 'The quick brown fox jumps over the lazy dog.\n\nA second paragraph here.\n';

test('a clean document has no comments', () => {
  const r = parse(doc);
  assert.equal(r.clean, doc);
  assert.deepEqual(r.comments, []);
});

test('insert anchors to the selected span', () => {
  const start = doc.indexOf('quick brown fox');
  const out = insert(doc, {
    start,
    end: start + 'quick brown fox'.length,
    cls: 'issue',
    body: 'too whimsical',
  });
  assert.match(out.raw, /\{==quick brown fox==\}\{>>\[rl:[0-9a-z]+ issue\] too whimsical<<\}/);
  assert.equal(out.quoted, 'quick brown fox');
});

test('parse round-trips back to the clean document', () => {
  const start = doc.indexOf('second');
  const out = insert(doc, { start, end: start + 6, cls: 'note', body: 'keep' });
  const r = parse(out.raw);
  assert.equal(r.clean, doc, 'stripping markup restores the original text');
  assert.equal(r.comments.length, 1);
  assert.equal(r.comments[0].quoted, 'second');
  assert.equal(r.comments[0].body, 'keep');
  assert.equal(r.comments[0].cls, 'note');
  assert.equal(r.clean.slice(r.comments[0].start, r.comments[0].end), 'second');
});

test('offsets stay correct with several comments in one document', () => {
  let raw = doc;
  const a = insert(raw, { start: doc.indexOf('quick'), end: doc.indexOf('quick') + 5, cls: 'issue', body: 'one' });
  raw = a.raw;
  const clean1 = parse(raw).clean;
  const s2 = clean1.indexOf('lazy');
  const b = insert(raw, { start: s2, end: s2 + 4, cls: 'suggestion', body: 'two' });
  raw = b.raw;

  const r = parse(raw);
  assert.equal(r.clean, doc);
  assert.equal(r.comments.length, 2);
  for (const c of r.comments) {
    assert.equal(r.clean.slice(c.start, c.end), c.quoted, 'each anchor still points at its own text');
  }
});

test('remove takes the markup and leaves the prose', () => {
  const start = doc.indexOf('lazy dog');
  const out = insert(doc, { start, end: start + 8, cls: 'issue', body: 'cliche' });
  const back = remove(out.raw, out.id);
  assert.equal(back, doc);
  assert.equal(remove(out.raw, 'nosuch'), null);
});

test('a comment survives the text around it being rewritten', () => {
  const start = doc.indexOf('lazy dog');
  const out = insert(doc, { start, end: start + 8, cls: 'issue', body: 'cliche' });
  // Simulate an agent rewriting an untouched part of the document.
  const edited = out.raw.replace('A second paragraph here.', 'Something else entirely, much longer than before.');
  const r = parse(edited);
  assert.equal(r.comments.length, 1);
  assert.equal(r.comments[0].quoted, 'lazy dog');
  assert.equal(r.clean.slice(r.comments[0].start, r.comments[0].end), 'lazy dog');
});

test('overlapping an existing comment is refused rather than nested', () => {
  const start = doc.indexOf('quick brown');
  const out = insert(doc, { start, end: start + 11, cls: 'issue', body: 'one' });
  const clean = parse(out.raw).clean;
  assert.throws(
    () => insert(out.raw, { start: clean.indexOf('brown fox'), end: clean.indexOf('brown fox') + 9, cls: 'note', body: 'two' }),
    /overlaps/
  );
});

test('a whitespace-padded selection still round-trips', () => {
  // A browser selection often includes a trailing space. It gets trimmed before
  // anchoring, but even untrimmed the document must survive the round trip.
  const start = doc.indexOf(' brown ');
  const out = insert(doc, { start, end: start + ' brown '.length, cls: 'note', body: 'x' });
  assert.equal(parse(out.raw).clean, doc);
  assert.equal(remove(out.raw, out.id), doc);
});

test('a suggestion reads as the old text until it is accepted', () => {
  const start = doc.indexOf('quick');
  const out = suggest(doc, { start, end: start + 5, next: 'sluggish' });
  assert.match(out.raw, /\{~~quick~>sluggish~~\}/);

  const r = parse(out.raw);
  assert.equal(r.clean, doc, 'the document still reads as it stands');
  assert.equal(r.suggestions.length, 1);
  assert.equal(r.suggestions[0].old, 'quick');
  assert.equal(r.suggestions[0].next, 'sluggish');
  assert.equal(r.clean.slice(r.suggestions[0].start, r.suggestions[0].end), 'quick');
});

test('accept applies the change, reject puts it back', () => {
  const start = doc.indexOf('quick');
  const out = suggest(doc, { start, end: start + 5, next: 'sluggish' });
  assert.equal(accept(out.raw, 0), doc.replace('quick', 'sluggish'));
  assert.equal(reject(out.raw, 0), doc);
  assert.equal(accept(out.raw, 7), null);
});

test('an empty replacement is a deletion', () => {
  const start = doc.indexOf(' brown');
  const out = suggest(doc, { start, end: start + 6, next: '' });
  assert.match(out.raw, /\{-- brown--\}/);
  assert.equal(parse(out.raw).clean, doc);
  assert.equal(accept(out.raw, 0), doc.replace(' brown', ''));
});

test('comments and suggestions coexist without confusing each other', () => {
  let raw = doc;
  raw = insert(raw, { start: doc.indexOf('fox'), end: doc.indexOf('fox') + 3, cls: 'note', body: 'hi' }).raw;
  const clean = parse(raw).clean;
  raw = suggest(raw, { start: clean.indexOf('lazy'), end: clean.indexOf('lazy') + 4, next: 'idle' }).raw;

  const r = parse(raw);
  assert.equal(r.clean, doc);
  assert.equal(r.comments.length, 1);
  assert.equal(r.suggestions.length, 1);
  assert.equal(r.comments[0].quoted, 'fox');
  assert.equal(r.suggestions[0].old, 'lazy');
  assert.equal(r.clean.slice(r.suggestions[0].start, r.suggestions[0].end), 'lazy');
});

test('a suggestion refuses to swallow an existing comment', () => {
  const out = insert(doc, { start: doc.indexOf('quick'), end: doc.indexOf('quick') + 5, cls: 'note', body: 'x' });
  const clean = parse(out.raw).clean;
  assert.throws(
    () => suggest(out.raw, { start: clean.indexOf('quick brown'), end: clean.indexOf('quick brown') + 11, next: 'y' }),
    /overlaps/
  );
  assert.throws(() => suggest(doc, { start: 0, end: 3, next: 'The' }), /same text/);
});

test('replaceRange rewrites a block but not over markup', () => {
  const bs = blocks(doc);
  const out = replaceRange(doc, bs[1].start, bs[1].end, 'Rewritten entirely.');
  assert.equal(parse(out).clean, doc.replace('A second paragraph here.', 'Rewritten entirely.'));

  const withComment = insert(doc, { start: doc.indexOf('second'), end: doc.indexOf('second') + 6, cls: 'issue', body: 'x' }).raw;
  const b2 = blocks(parse(withComment).clean)[1];
  assert.throws(() => replaceRange(withComment, b2.start, b2.end, 'nope'), /overlaps/);
});

test('blocks carry offsets that address the clean document', () => {
  const bs = blocks(doc);
  assert.equal(bs.length, 2);
  assert.equal(doc.slice(bs[0].start, bs[0].end), 'The quick brown fox jumps over the lazy dog.');
  assert.equal(doc.slice(bs[1].start, bs[1].end), 'A second paragraph here.');
});
