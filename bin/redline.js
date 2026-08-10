#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createServer, agentPrompt } from '../src/server.js';
import { parse } from '../src/criticmarkup.js';

const args = process.argv.slice(2);
const flag = (name) => args.includes('--' + name);
const file = args.find((a) => !a.startsWith('-'));

if (!file || flag('help')) {
  console.log(`redline - comment on markdown your agent wrote, then hand it back

  redline <file.md>            open the document for review
  redline <file.md> --threads  print open comments for an agent
  redline <file.md> --prompt   print the full address-these prompt

  --port <n>   port to listen on (default 7345)
  --no-open    do not launch a browser
`);
  process.exit(file ? 0 : 1);
}

const abs = path.resolve(file);
if (!fs.existsSync(abs)) {
  console.error('redline: no such file: ' + abs);
  process.exit(1);
}

const { comments } = parse(fs.readFileSync(abs, 'utf8'));

if (flag('prompt')) {
  process.stdout.write(agentPrompt(abs, comments));
  process.exit(0);
}

if (flag('threads')) {
  if (!comments.length) console.log('no open comments');
  for (const c of comments) {
    console.log('[' + c.id + '] ' + c.cls + ': ' + c.body);
    if (c.quoted) console.log('    on: "' + c.quoted.replace(/\s+/g, ' ').slice(0, 120) + '"');
  }
  process.exit(0);
}

const wanted = Number(args[args.indexOf('--port') + 1]) || 7345;
const server = createServer(abs);

function listen(port, tries = 0) {
  server.once('error', (e) => {
    if (e.code === 'EADDRINUSE' && tries < 20) return listen(port + 1, tries + 1);
    console.error('redline: ' + e.message);
    process.exit(1);
  });
  server.listen(port, '127.0.0.1', () => {
    const url = 'http://127.0.0.1:' + port;
    console.log('redline  ' + path.basename(abs) + '  ' + url);
    console.log('         ' + comments.length + ' open comment(s). ctrl-c to stop.');
    if (!flag('no-open')) open(url);
  });
}

function open(url) {
  const cmd =
    process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin' ? ['open', [url]]
    : ['xdg-open', [url]];
  try {
    spawn(cmd[0], cmd[1], { stdio: 'ignore', detached: true }).unref();
  } catch {
    /* the URL is printed above either way */
  }
}

listen(wanted);
