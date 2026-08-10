import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { parse, insert, remove } from './criticmarkup.js';
import { blocks } from './render.js';
import { page } from './page.js';
import * as trace from './trace.js';

const json = (res, code, obj) => {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
};

const body = (req) =>
  new Promise((resolve, reject) => {
    let d = '';
    req.on('data', (c) => {
      d += c;
      if (d.length > 1e6) reject(new Error('payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(d || '{}'));
      } catch (e) {
        reject(e);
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

export function agentPrompt(file, comments) {
  if (!comments.length) return 'No open redline comments in ' + file + '.\n';

  const lines = [
    'Address the redline comments in ' + file + '.',
    '',
    'Comments live in the file itself as CriticMarkup:',
    '  {==quoted text==}{>>[rl:ID class] body<<}',
    '',
    'For each one: make the change it asks for, then delete that comment markup,',
    'leaving the quoted text (as revised) in place. Work through issues first,',
    'then suggestions. Notes are context and may need no edit.',
    'Do not remove a comment you did not act on.',
    '',
    'Open comments:',
  ];
  for (const c of comments) {
    lines.push('');
    lines.push('[' + c.id + '] ' + c.cls.toUpperCase());
    if (c.quoted) lines.push('  on: "' + c.quoted.replace(/\s+/g, ' ').slice(0, 160) + '"');
    lines.push('  says: ' + c.body);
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
    const { clean, comments } = parse(raw);
    return { raw, clean, comments, blocks: blocks(clean) };
  };

  const write = (raw) => {
    lastWritten = trace.docHash(raw);
    fs.writeFileSync(abs, raw);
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
          blocks: d.blocks.map((b) => ({ start: b.start, end: b.end, html: b.html })),
          comments: d.comments,
        });
      }

      if (route === '/api/prompt') {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end(agentPrompt(abs, readDoc().comments));
      }

      if (route === '/api/comment' && req.method === 'POST') {
        const b = await body(req);
        const d = readDoc();
        const blk = d.blocks[b.blockIndex];
        if (!blk) return json(res, 400, { error: 'unknown block' });

        let start = blk.start;
        let end = blk.end;
        const text = String(b.text ?? '').replace(/^\s+|\s+$/g, '');
        const idx = text ? nth(blk.source, text, b.occurrence ?? 0) : -1;
        if (idx !== -1) {
          start = blk.start + idx;
          end = start + text.length;
        }

        let out;
        try {
          out = insert(d.raw, { start, end, cls: b.cls, body: b.body });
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
          exact: idx !== -1,
          hash: trace.docHash(out.raw),
        });
        return json(res, 200, { id: out.id, exact: idx !== -1 });
      }

      if (route.startsWith('/api/comment/') && req.method === 'DELETE') {
        const id = route.split('/').pop();
        const d = readDoc();
        const was = d.comments.find((c) => c.id === id);
        const raw = remove(d.raw, id);
        if (raw === null) return json(res, 404, { error: 'no such comment' });
        write(raw);
        trace.append(abs, {
          event: 'comment.resolved',
          id,
          by: 'human',
          cls: was?.cls,
          body: was?.body,
          hash: trace.docHash(raw),
        });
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
  // writes we made ourselves, or every comment would bounce back as a change.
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
