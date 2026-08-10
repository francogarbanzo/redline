import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Append-only record of editorial judgment: what was objected to, where, and
// what happened next. The document is mutable; this is not. A comment that gets
// resolved still leaves its reasoning behind.
export function traceDir(file) {
  return path.join(path.dirname(path.resolve(file)), '.redline');
}

export function docHash(text) {
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 12);
}

export function append(file, event) {
  const dir = traceDir(file);
  fs.mkdirSync(dir, { recursive: true });
  const line = JSON.stringify({
    at: new Date().toISOString(),
    doc: path.basename(file),
    ...event,
  });
  fs.appendFileSync(path.join(dir, 'trace.jsonl'), line + '\n');
}

export function read(file) {
  const p = path.join(traceDir(file), 'trace.jsonl');
  if (!fs.existsSync(p)) return [];
  return fs
    .readFileSync(p, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((l) => {
      try {
        return JSON.parse(l);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}
