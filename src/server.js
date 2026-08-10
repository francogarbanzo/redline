import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { parse, insert, remove, suggest, accept, reject, replaceRange } from './criticmarkup.js';
import { blocks } from './render.js';
import { page } from './page.js';
import * as trace from './trace.js';

const json = (res, code, obj) => {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
};

const body = (req) =>
  new Promise((resolve, reject_) => {
    let d = '';
    req.on('data', (c) => {
      d += c;
      if (d.length > 1e6) reject_(new Error('payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(d || '{}'));
      } catch (e) {
        reject_(e);
      }
    });
  });

// Find the nth (0-based) occurrence of `needle`, falling back to the first.
function nth(haystack, needle, n) {
  let i = -1;
  for (let k = 0; k <= n; k++) {
    const next = haystack.indexOf(needle, i + 1);
    if (next === -1) return k === 0 ? -1 : i;
    i = next;
  }
  return i;
}

export function agentPrompt(file, { comments, suggestions }) {
  if (!comments.length && !suggestions.length) return 'No open redline markup in ' + file + '.\n';

  const lines = [
    'Address the redline markup in ' + file + '.',
    '',
    'It lives in the file itself, as CriticMarkup:',
    '  {==quoted text==}{>>[rl:ID class] body<<}   a comment to act on',
    '  {~~old~>new~~}                             a specific replacement to make',
    '  {--old--}                                  text to delete',
    '',
    'Apply every suggestion exactly as written, replacing the whole unit with the',
    'new text (or nothing, for a deletion). Suggestions are not up for interpretation.',
    '',
    'For each comment: make the change it asks for, then delete that comment markup,',
    'leaving the quoted text (as revised) in place. Work through issues first, then',
    'suggestions, then notes. Do not remove a comment you did not act on. If you',
    'disagree with one, leave it in place and say so.',
  ];

  if (suggestions.length) {
    lines.push('', 'Suggested edits:');
    for (const s of suggestions) {
      lines.push('');
      lines.push('  replace: "' + s.old.replace(/\s+/g, ' ').slice(0, 160) + '"');
      lines.push('     with: ' + (s.next ? '"' + s.next.replace(/\s+/g, ' ').slice(0, 160) + '"' : '(delete it)'));
    }
  }

  if (comments.length) {
    lines.push('', 'Comments:');
    for (const c of comments) {
      lines.push('');
      lines.push('[' + c.id + '] ' + c.cls.toUpperCase());
      if (c.quoted) lines.push('  on: "' + c.quoted.replace(/\s+/g, ' ').slice(0, 160) + '"');
      lines.push('  says: ' + c.body);
    }
  }

  lines.push('');
  return lines.join('\n');
}

export function createServer(file) {
  const abs = path.resolve(file);
  const clients = new Set();
  let lastWritten = null;

  const readDoc = () => {
    const raw = fs.readFileSync(abs, 'utf8');
    const { clean, comments, suggestions } = parse(raw);
    return { raw, clean, comments, suggestions, blocks: blocks(clean) };
  };

  const write = (raw) => {
    lastWritten = trace.docHash(raw);
    fs.writeFileSync(abs, raw);
  };

  // Turn "this text, in this block, this many occurrences in" into a span of the
  // clean document. Falls back to the whole block when the selection carries
  // markdown syntax that the rendered text does not.
  const anchor = (doc, b) => {
    const blk = doc.blocks[b.blockIndex];
    if (!blk) return null;
    const text = String(b.text ?? '').replace(/^\s+|\s+$/g, '');
    const idx = text ? nth(blk.source, text, b.occurrence ?? 0) : -1;
    if (idx === -1) return { start: blk.start, end: blk.end, exact: false };
    return { start: blk.start + idx, end: blk.start + idx + text.length, exact: true };
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const route = url.pathname;

    try {
      if (route === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(page(path.basename(abs)));
      }

      if (route === '/api/doc') {
        const d = readDoc();
        return json(res, 200, {
          path: abs,
          blocks: d.blocks.map((b) => ({ start: b.start, end: b.end, source: b.source, html: b.html })),
          comments: d.comments,
          suggestions: d.suggestions,
        });
      }

      if (route === '/api/prompt') {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end(agentPrompt(abs, readDoc()));
      }

      if (route === '/api/comment' && req.method === 'POST') {
        const b = await body(req);
        const d = readDoc();
        const at = anchor(d, b);
        if (!at) return json(res, 400, { error: 'unknown block' });

        let out;
        try {
          out = insert(d.raw, { ...at, cls: b.cls, body: b.body });
        } catch (e) {
          return json(res, 400, { error: e.message });
        }
        write(out.raw);
        trace.append(abs, {
          event: 'comment.created',
          id: out.id,
          cls: b.cls,
          body: b.body,
          anchor: out.quoted,
          exact: at.exact,
        });
        return json(res, 200, { id: out.id, exact: at.exact });
      }

      if (route.startsWith('/api/comment/') && req.method === 'DELETE') {
        const id = route.split('/').pop();
        const d = readDoc();
        const was = d.comments.find((c) => c.id === id);
        const raw = remove(d.raw, id);
        if (raw === null) return json(res, 404, { error: 'no such comment' });
        write(raw);
        trace.append(abs, { event: 'comment.resolved', id, by: 'human', cls: was?.cls, body: was?.body });
        return json(res, 200, { ok: true });
      }

      if (route === '/api/suggestion' && req.method === 'POST') {
        const b = await body(req);
        const d = readDoc();
        const at = anchor(d, b);
        if (!at) return json(res, 400, { error: 'unknown block' });
        if (!at.exact) return json(res, 400, { error: 'could not pin that selection, try selecting plain words' });

        let out;
        try {
          out = suggest(d.raw, { ...at, next: String(b.next ?? '') });
        } catch (e) {
          return json(res, 400, { error: e.message });
        }
        write(out.raw);
        trace.append(abs, { event: 'suggestion.created', old: out.old, next: out.next });
        return json(res, 200, { ok: true });
      }

      const verdict = route.match(/^\/api\/suggestion\/(\d+)\/(accept|reject)$/);
      if (verdict && req.method === 'POST') {
        const i = Number(verdict[1]);
        const d = readDoc();
        const s = d.suggestions[i];
        const raw = verdict[2] === 'accept' ? accept(d.raw, i) : reject(d.raw, i);
        if (raw === null) return json(res, 404, { error: 'no such suggestion' });
        write(raw);
        trace.append(abs, {
          event: 'suggestion.' + verdict[2] + 'ed',
          by: 'human',
          old: s?.old,
          next: s?.next,
        });
        return json(res, 200, { ok: true });
      }

      const blockEdit = route.match(/^\/api\/block\/(\d+)$/);
      if (blockEdit && req.method === 'PUT') {
        const b = await body(req);
        const d = readDoc();
        const blk = d.blocks[Number(blockEdit[1])];
        if (!blk) return json(res, 400, { error: 'unknown block' });

        let raw;
        try {
          raw = replaceRange(d.raw, blk.start, blk.end, String(b.text ?? ''));
        } catch (e) {
          return json(res, 400, { error: 'resolve the markup in this block before editing it' });
        }
        write(raw);
        trace.append(abs, { event: 'block.edited', was: blk.source.trimEnd(), now: String(b.text ?? '') });
        return json(res, 200, { ok: true });
      }

      if (route === '/api/events') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        });
        res.write(': connected\n\n');
        clients.add(res);
        req.on('close', () => clients.delete(res));
        return;
      }

      res.writeHead(404).end('not found');
    } catch (e) {
      json(res, 500, { error: e.message });
    }
  });

  // Watch the file so an agent rewriting it refreshes the browser. Skip the
  // writes we made ourselves, or every edit would bounce back as a change.
  let timer = null;
  const watcher = fs.watch(abs, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      let raw;
      try {
        raw = fs.readFileSync(abs, 'utf8');
      } catch {
        return;
      }
      const hash = trace.docHash(raw);
      if (hash === lastWritten) return;
      lastWritten = hash;
      trace.append(abs, { event: 'doc.revised', hash });
      for (const c of clients) c.write('data: change\n\n');
    }, 120);
  });

  let watching = true;
  server.on('close', () => {
    if (!watching) return;
    watching = false;
    clearTimeout(timer);
    watcher.close();
    for (const c of clients) c.end();
    clients.clear();
  });
  return server;
}
