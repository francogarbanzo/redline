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

await new Promise((r) => server.close(r));
console.log(failures === 0 ? '\nall e2e checks passed' : '\n' + failures + ' e2e check(s) failed');
process.exitCode = failures === 0 ? 0 : 1;
