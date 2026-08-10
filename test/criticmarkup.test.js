import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, insert, remove } from '../src/criticmarkup.js';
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

test('blocks carry offsets that address the clean document', () => {
  const bs = blocks(doc);
  assert.equal(bs.length, 2);
  assert.equal(doc.slice(bs[0].start, bs[0].end), 'The quick brown fox jumps over the lazy dog.');
  assert.equal(doc.slice(bs[1].start, bs[1].end), 'A second paragraph here.');
});
