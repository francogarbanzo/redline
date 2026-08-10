// End-to-end: start the server against a real file, drive it the way the
// browser does, and check the document on disk actually changed.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from '../src/server.js';
import { parse } from '../src/criticmarkup.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'redline-'));
const file = path.join(dir, 'cover_letter.md');
const original = `# Cover letter

I am writing to express my strong interest in the Quality Lead position.

I leveraged cross-functional synergies to drive impactful outcomes at scale.

Thank you for your consideration.
`;
fs.writeFileSync(file, original);

const server = createServer(file);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;

let failures = 0;
const check = (name, cond, extra = '') => {
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (cond ? '' : '  ' + extra));
  if (!cond) failures++;
};

// 1. the document loads as blocks
const doc = await (await fetch(base + '/api/doc')).json();
check('serves blocks', doc.blocks.length === 4, 'got ' + doc.blocks.length);
check('starts with no comments', doc.comments.length === 0);
check('renders markdown to html', doc.blocks[0].html.includes('<h1'));

// 2. comment on a phrase, the way a browser selection would
const target = 'leveraged cross-functional synergies';
const blockIndex = doc.blocks.findIndex((b) => b.html.includes('leveraged'));
check('finds the block to comment on', blockIndex !== -1);
let res = await (
  await fetch(base + '/api/comment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      blockIndex,
      text: target,
      occurrence: 0,
      cls: 'issue',
      body: 'This is filler. Say what was actually built.',
    }),
  })
).json();
check('creates a comment', !!res.id, JSON.stringify(res));
check('anchors it exactly', res.exact === true);

// 3. it landed in the file, as markup, around the right words
const onDisk = fs.readFileSync(file, 'utf8');
check('writes markup into the file', onDisk.includes('{==' + target + '==}'));
check('markup carries the class', onDisk.includes(' issue] This is filler.'));

// 4. stripping the markup gives the original document back
const parsed = parse(onDisk);
check('clean view equals the original', parsed.clean === original);
check('anchor points at the right text', parsed.comments[0].quoted === target);

// 5. the agent prompt names it
const prompt = await (await fetch(base + '/api/prompt')).text();
check('prompt lists the comment', prompt.includes('This is filler'));
check('prompt explains the format', prompt.includes('{==quoted text==}'));

// 6. an agent rewrites that paragraph, keeping the markup: anchor survives
const revised = onDisk.replace(
  '{==' + target + '==}',
  '{==rebuilt the sampling pipeline==}'
);
fs.writeFileSync(file, revised);
const after = await (await fetch(base + '/api/doc')).json();
check('comment survives a rewrite', after.comments.length === 1);
check('anchor followed the new text', after.comments[0].quoted === 'rebuilt the sampling pipeline');

// 7. resolving strips the markup and leaves the prose
await fetch(base + '/api/comment/' + res.id, { method: 'DELETE' });
const resolved = fs.readFileSync(file, 'utf8');
check('resolve removes the markup', !resolved.includes('{>>'));
check('resolve keeps the revised text', resolved.includes('rebuilt the sampling pipeline'));

// 8. the trace outlived the comment
const trace = fs
  .readFileSync(path.join(dir, '.redline', 'trace.jsonl'), 'utf8')
  .split('\n')
  .filter(Boolean)
  .map(JSON.parse);
const events = trace.map((t) => t.event);
check('trace records creation', events.includes('comment.created'));
check('trace records resolution', events.includes('comment.resolved'));
check('trace kept the reasoning after the comment was gone',
  trace.some((t) => t.event === 'comment.resolved' && /filler/.test(t.body || '')));

// 9. suggest a replacement: the document still reads as the old text
const doc2 = await (await fetch(base + '/api/doc')).json();
const sBlock = doc2.blocks.findIndex((b) => b.html.includes('strong interest'));
res = await (
  await fetch(base + '/api/suggestion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      blockIndex: sBlock,
      text: 'I am writing to express my strong interest in',
      occurrence: 0,
      next: "I'd love a crack at",
    }),
  })
).json();
check('creates a suggestion', res.ok === true, JSON.stringify(res));

let now = fs.readFileSync(file, 'utf8');
check('suggestion is stored as criticmarkup', /\{~~I am writing[\s\S]*?~>I'd love a crack at~~\}/.test(now));
check('document still reads as the old text', parse(now).clean.includes('I am writing to express'));
check('suggestion is listed', parse(now).suggestions[0].next === "I'd love a crack at");

// 10. the agent prompt spells it out as a replacement
const prompt2 = await (await fetch(base + '/api/prompt')).text();
check('prompt gives the replacement', prompt2.includes("with: \"I'd love a crack at\""));

// 11. accept it
await fetch(base + '/api/suggestion/0/accept', { method: 'POST' });
now = fs.readFileSync(file, 'utf8');
check('accept applies the new text', now.includes("I'd love a crack at the Quality Lead"));
check('accept clears the markup', !now.includes('{~~'));

// 12. reject puts the old text back
await fetch(base + '/api/suggestion', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ blockIndex: sBlock, text: 'Quality Lead', occurrence: 0, next: 'Head of Nonsense' }),
});
await fetch(base + '/api/suggestion/0/reject', { method: 'POST' });
now = fs.readFileSync(file, 'utf8');
check('reject restores the old text', now.includes('Quality Lead') && !now.includes('Head of Nonsense'));

// 13. edit a block by hand
const doc3 = await (await fetch(base + '/api/doc')).json();
const eBlock = doc3.blocks.findIndex((b) => b.html.includes('Thank you'));
await fetch(base + '/api/block/' + eBlock, {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text: 'Thanks for reading this far.' }),
});
now = fs.readFileSync(file, 'utf8');
check('block edit lands in the file', now.includes('Thanks for reading this far.'));
check('block edit left the rest alone', now.includes('Quality Lead'));

// 14. editing a block that holds a comment is refused, not silently destructive
await fetch(base + '/api/comment', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ blockIndex: eBlock, text: 'Thanks', occurrence: 0, cls: 'note', body: 'keep me' }),
});
const guard = await (
  await fetch(base + '/api/block/' + eBlock, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'clobbered' }),
  })
).json();
check('refuses to edit over a comment', !!guard.error, JSON.stringify(guard));
check('the comment is still there', fs.readFileSync(file, 'utf8').includes('keep me'));

await new Promise((r) => server.close(r));
console.log(failures === 0 ? '\nall e2e checks passed' : '\n' + failures + ' e2e check(s) failed');
process.exitCode = failures === 0 ? 0 : 1;
