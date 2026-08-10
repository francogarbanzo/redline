import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { page } from '../src/page.js';
import { parse, insert } from '../src/criticmarkup.js';

const html = page('doc.md');
const script = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));

test('the client script parses', () => {
  // The page is a template literal, so a stray backtick or a dollar-brace in the
  // client code breaks it. That has happened. Catch it here rather than in a
  // browser tab.
  assert.doesNotThrow(() => new vm.Script(script));
});

test('the client script has no unescaped interpolation left in it', () => {
  assert.ok(!/\$\{/.test(script), 'a ${ in the client code would have been interpolated at build time');
});

// The matcher runs in the browser, so lift it out and exercise it directly.
function loadMatcher() {
  const ctx = vm.createContext({});
  const body = script.slice(0, script.indexOf('function textMap'));
  vm.runInContext(body.slice(body.indexOf('function normalize')) + '\nglobalThis.normalize = normalize;', ctx);
  return ctx.normalize;
}

test('normalize collapses whitespace and maps back to real offsets', () => {
  const normalize = loadMatcher();
  const src = 'the quick\nbrown   fox';
  const n = normalize(src);
  assert.equal(n.out, 'the quick brown fox');
  // Every normalized offset points at the right character in the original.
  assert.equal(src[n.map[n.out.indexOf('brown')]], 'b');
  assert.equal(src[n.map[n.out.indexOf('fox')]], 'f');
});

test('a hard-wrapped quote normalizes to match the rendered text', () => {
  const normalize = loadMatcher();
  // What gets stored when a selection spans a line break in the source.
  const stored = 'my strong\ninterest in the role';
  // What the browser renders it as.
  const rendered = 'I am writing to express my strong interest in the role today.';
  assert.equal(
    normalize(rendered).out.indexOf(normalize(stored).out.trim()) > -1,
    true,
    'the whitespace-insensitive match finds it'
  );
  assert.equal(rendered.indexOf(stored), -1, 'a literal match would have missed it, which was the bug');
});

test('an anchor really does capture the newline that broke matching', () => {
  const doc = 'I am writing to express my strong\ninterest in the Quality Lead role.\n';
  const start = doc.indexOf('my strong');
  const out = insert(doc, { start, end: doc.indexOf('interest') + 8, cls: 'issue', body: 'x' });
  const quoted = parse(out.raw).comments[0].quoted;
  assert.ok(quoted.includes('\n'), 'the stored anchor spans the hard wrap');
});
