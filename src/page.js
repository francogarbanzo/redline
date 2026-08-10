export function page(title) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} - redline</title>
<style>
:root{
  --bg:#fbfbf9; --panel:#fff; --ink:#1b1b1a; --muted:#6b6b66; --line:#e4e3dd;
  --issue:#c0392b; --suggestion:#b7791f; --note:#4a6fa5;
  --del:#c0392b; --ins:#2f7d4f; --accent:#1b1b1a;
}
@media (prefers-color-scheme: dark){
  :root{
    --bg:#14140f; --panel:#1c1c18; --ink:#eceae2; --muted:#9a978c; --line:#2e2e28;
    --issue:#e8705f; --suggestion:#d9a94a; --note:#7fa5d9;
    --del:#e8705f; --ins:#6fbf8c; --accent:#eceae2;
  }
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);
  font:16px/1.65 ui-serif,Georgia,"Times New Roman",serif;}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
header{position:sticky;top:0;z-index:20;display:flex;gap:12px;align-items:center;
  padding:10px 20px;background:var(--panel);border-bottom:1px solid var(--line);
  font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;}
header .path{font-weight:600}
header .count{color:var(--muted)}
header .spacer{flex:1}
button{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;
  background:var(--panel);color:var(--ink);border:1px solid var(--line);
  border-radius:6px;padding:5px 10px;cursor:pointer}
button:hover{border-color:var(--accent)}
button.primary{background:var(--accent);color:var(--panel);border-color:var(--accent)}
main{display:grid;grid-template-columns:minmax(0,1fr) 350px}
@media (max-width:900px){main{grid-template-columns:minmax(0,1fr)}}
#doc{padding:36px 40px 45vh;max-width:46em}
#doc h1,#doc h2,#doc h3{font-weight:600;line-height:1.25;margin:1.8em 0 .5em}
#doc h1{font-size:1.7em} #doc h2{font-size:1.35em} #doc h3{font-size:1.1em}
#doc p,#doc li{margin:0 0 .9em}
#doc pre{background:var(--panel);border:1px solid var(--line);border-radius:8px;
  padding:12px 14px;overflow-x:auto;font-size:13px;
  font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
#doc code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.88em}
#doc blockquote{margin:0 0 .9em;padding-left:1em;border-left:3px solid var(--line);color:var(--muted)}
#doc table{border-collapse:collapse;margin-bottom:1em}
#doc td,#doc th{border:1px solid var(--line);padding:5px 9px;text-align:left}
.blk{position:relative;border-radius:6px;transition:background .12s}
.blk:hover{background:color-mix(in srgb, var(--panel) 60%, transparent)}
.blk .pen{position:absolute;left:-26px;top:2px;opacity:0;font-size:11px;
  color:var(--muted);cursor:pointer;font-family:ui-monospace,monospace}
.blk:hover .pen{opacity:1}
.blk textarea{width:100%;min-height:9em;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
  font-size:13px;line-height:1.6;background:var(--panel);color:var(--ink);
  border:1px solid var(--accent);border-radius:8px;padding:10px}
.blk .editacts{display:flex;gap:6px;margin:6px 0 12px}
mark.rl{color:inherit;border-bottom:2px solid;cursor:pointer;padding:1px 0;
  border-radius:2px;transition:background .12s}
mark.rl-issue{border-color:var(--issue);background:color-mix(in srgb, var(--issue) 15%, transparent)}
mark.rl-suggestion{border-color:var(--suggestion);background:color-mix(in srgb, var(--suggestion) 15%, transparent)}
mark.rl-note{border-color:var(--note);background:color-mix(in srgb, var(--note) 15%, transparent)}
mark.rl-issue.on{background:color-mix(in srgb, var(--issue) 34%, transparent)}
mark.rl-suggestion.on{background:color-mix(in srgb, var(--suggestion) 34%, transparent)}
mark.rl-note.on{background:color-mix(in srgb, var(--note) 34%, transparent)}
.sug{cursor:pointer}
.sug del{color:var(--del);text-decoration:line-through;text-decoration-thickness:1px}
.sug ins{color:var(--ins);text-decoration:none;background:color-mix(in srgb, var(--ins) 12%, transparent);
  border-radius:3px;padding:0 2px}
.sug.on del,.sug.on ins{outline:1px dashed currentColor;outline-offset:2px}
aside{position:sticky;top:41px;height:calc(100vh - 41px);overflow-y:auto;
  border-left:1px solid var(--line);background:var(--panel);padding:16px}
.card{border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin-bottom:10px;
  font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.5;cursor:pointer}
.card.on{border-color:var(--accent)}
.card .top{display:flex;gap:8px;align-items:center;margin-bottom:6px}
.badge{text-transform:uppercase;letter-spacing:.06em;font-size:10px;font-weight:700}
.badge.issue{color:var(--issue)} .badge.suggestion{color:var(--suggestion)} .badge.note{color:var(--note)}
.badge.edit{color:var(--ins)}
.card .id{color:var(--muted)}
.card .quoted{color:var(--muted);font-style:italic;margin-bottom:6px;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.card .body{white-space:pre-wrap}
.card .acts{display:flex;gap:6px;margin-top:8px}
.card del{color:var(--del);text-decoration:line-through}
.card ins{color:var(--ins);text-decoration:none}
.sechead{font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.08em;
  text-transform:uppercase;color:var(--muted);margin:4px 0 8px}
.empty{color:var(--muted);font-family:ui-monospace,monospace;font-size:12px}
#bar{position:absolute;z-index:30;display:none;background:var(--panel);
  border:1px solid var(--line);border-radius:10px;padding:10px;width:320px;
  box-shadow:0 8px 28px rgba(0,0,0,.18)}
#bar.open{display:block}
#bar .row{display:flex;gap:6px;margin-bottom:8px}
#bar .row.modes{border-bottom:1px solid var(--line);padding-bottom:8px}
#bar textarea{width:100%;min-height:66px;resize:vertical;
  font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.5;
  background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:7px}
#bar .cls,#bar .mode{flex:1}
#bar .sel{background:var(--accent);color:var(--panel);border-color:var(--accent)}
#bar .hint{color:var(--muted);font-family:ui-monospace,monospace;font-size:10px;margin-top:6px}
#toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:40;
  background:var(--accent);color:var(--panel);padding:8px 14px;border-radius:20px;
  font-family:ui-monospace,monospace;font-size:12px;display:none;max-width:80vw}
</style>
</head>
<body>
<header>
  <span class="path" id="path"></span>
  <span class="count" id="count"></span>
  <span class="spacer"></span>
  <button id="copy">copy agent prompt</button>
</header>
<main>
  <div id="doc"></div>
  <aside id="side"></aside>
</main>
<div id="bar">
  <div class="row modes">
    <button class="mode sel" data-mode="comment">comment</button>
    <button class="mode" data-mode="suggest">suggest an edit</button>
  </div>
  <div class="row" id="clsrow">
    <button class="cls sel" data-cls="issue">issue</button>
    <button class="cls" data-cls="suggestion">suggestion</button>
    <button class="cls" data-cls="note">note</button>
  </div>
  <textarea id="input"></textarea>
  <div class="hint" id="hint"></div>
  <div class="row" style="margin:8px 0 0">
    <button class="primary" id="save" style="flex:1">save</button>
    <button id="cancel">cancel</button>
  </div>
</div>
<div id="toast"></div>
<script>
var state = {blocks:[], comments:[], suggestions:[], path:''};
var pending = null, cls = 'issue', mode = 'comment', active = null, editing = null;
var docEl = document.getElementById('doc');
var bar = document.getElementById('bar');
var input = document.getElementById('input');

function toast(msg){
  var t = document.getElementById('toast');
  t.textContent = msg; t.style.display = 'block';
  clearTimeout(t._h); t._h = setTimeout(function(){ t.style.display = 'none'; }, 2600);
}

function load(){
  return fetch('/api/doc').then(function(r){ return r.json(); }).then(function(d){
    state = d; draw();
  });
}

function blockIndexFor(offset){
  for (var i = 0; i < state.blocks.length; i++){
    var b = state.blocks[i];
    if (offset >= b.start && offset <= b.end) return i;
  }
  return -1;
}

// Collapse whitespace, keeping a map back to the original offsets. The file is
// hard-wrapped, so a quote that spans a line break is stored with a newline in
// it while the rendered page has a space. Matching literally misses every one.
function normalize(s){
  var out = '', map = [], i = 0;
  while (i < s.length){
    if (/\\s/.test(s[i])){
      var j = i;
      while (j < s.length && /\\s/.test(s[j])) j++;
      out += ' '; map.push(i); i = j;
    } else {
      out += s[i]; map.push(i); i++;
    }
  }
  map.push(s.length);
  return {out: out, map: map};
}

// Every text node under root, as one string plus the offsets to get back.
function textMap(root){
  var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  var nodes = [], text = '', n;
  while ((n = walker.nextNode())){
    if (!n.parentElement || n.parentElement.closest('mark.rl, .sug, .pen, textarea')) continue;
    nodes.push({node: n, start: text.length});
    text += n.nodeValue;
  }
  return {nodes: nodes, text: text};
}

// Wrap [s,e) with make(), one text node at a time. Doing it per node means a
// span crossing bold, a link, or an element boundary still gets marked, where
// surroundContents on the whole range would throw and mark nothing.
function wrapSpan(nodes, s, e, make){
  var jobs = [];
  for (var i = 0; i < nodes.length; i++){
    var nd = nodes[i], len = nd.node.nodeValue.length;
    var a = Math.max(s, nd.start), b = Math.min(e, nd.start + len);
    if (a < b) jobs.push({node: nd.node, from: a - nd.start, to: b - nd.start});
  }
  var ok = false;
  jobs.forEach(function(j){
    var r = document.createRange();
    r.setStart(j.node, j.from);
    r.setEnd(j.node, j.to);
    try { r.surroundContents(make()); ok = true; } catch (err) {}
  });
  return ok;
}

// Find the needle inside root, whitespace-insensitively, and wrap it.
function wrapText(root, needle, make){
  if (!needle || !needle.trim()) return false;
  var tm = textMap(root);
  var hay = normalize(tm.text);
  var want = normalize(needle).out.trim();
  if (!want) return false;

  var idx = hay.out.indexOf(want);
  if (idx < 0) return false;

  var s = hay.map[idx];
  var e = hay.map[idx + want.length];
  return wrapSpan(tm.nodes, s, e === undefined ? tm.text.length : e, make);
}

function draw(){
  document.getElementById('path').textContent = state.path;
  var n = state.comments.length, s = state.suggestions.length;
  var bits = [];
  if (n) bits.push(n + (n === 1 ? ' comment' : ' comments'));
  if (s) bits.push(s + (s === 1 ? ' edit' : ' edits'));
  document.getElementById('count').textContent = bits.length ? bits.join(', ') + ' open' : 'nothing open';

  docEl.innerHTML = '';
  state.blocks.forEach(function(b, i){
    var w = document.createElement('div');
    w.className = 'blk';
    w.dataset.i = i;
    w.innerHTML = b.html;
    var pen = document.createElement('span');
    pen.className = 'pen';
    pen.textContent = 'edit';
    pen.onclick = function(e){ e.stopPropagation(); editBlock(i); };
    w.appendChild(pen);
    docEl.appendChild(w);
  });

  state.suggestions.forEach(function(sg){
    var bi = blockIndexFor(sg.start);
    if (bi < 0) return;
    var w = docEl.querySelector('.blk[data-i="' + bi + '"]');
    if (!w) return;
    wrapText(w, sg.old, function(){
      var span = document.createElement('span');
      span.className = 'sug';
      span.dataset.i = sg.i;
      var d = document.createElement('del');
      d.textContent = sg.old;
      span.appendChild(d);
      if (sg.next){
        var ins = document.createElement('ins');
        ins.textContent = sg.next;
        span.appendChild(ins);
      }
      return span;
    });
  });

  state.comments.forEach(function(c){
    var bi = blockIndexFor(c.start);
    if (bi < 0) return;
    var w = docEl.querySelector('.blk[data-i="' + bi + '"]');
    if (!w) return;
    wrapText(w, c.quoted, function(){
      var mark = document.createElement('mark');
      mark.className = 'rl rl-' + c.cls;
      mark.dataset.id = c.id;
      return mark;
    });
  });

  drawSide();
}

function card(cls_, label, quotedNode, bodyNode, acts, key){
  var t = document.createElement('div');
  t.className = 'card';
  t.dataset.key = key;
  var top = document.createElement('div');
  top.className = 'top';
  var b = document.createElement('span');
  b.className = 'badge ' + cls_;
  b.textContent = label;
  top.appendChild(b);
  t.appendChild(top);
  if (quotedNode) t.appendChild(quotedNode);
  if (bodyNode) t.appendChild(bodyNode);
  if (acts) t.appendChild(acts);
  return t;
}

function drawSide(){
  var side = document.getElementById('side');
  side.innerHTML = '';

  if (!state.comments.length && !state.suggestions.length){
    var e = document.createElement('div');
    e.className = 'empty';
    e.innerHTML = 'Select text to comment or suggest an edit.<br><br>Hover a paragraph and hit <b>edit</b> to rewrite it directly.';
    side.appendChild(e);
    return;
  }

  if (state.suggestions.length){
    var h = document.createElement('div');
    h.className = 'sechead';
    h.textContent = 'suggested edits';
    side.appendChild(h);
  }
  state.suggestions.forEach(function(sg){
    var bodyNode = document.createElement('div');
    bodyNode.className = 'body';
    var d = document.createElement('del');
    d.textContent = sg.old;
    bodyNode.appendChild(d);
    bodyNode.appendChild(document.createTextNode(' '));
    if (sg.next){
      var ins = document.createElement('ins');
      ins.textContent = sg.next;
      bodyNode.appendChild(ins);
    } else {
      var em = document.createElement('span');
      em.textContent = '(delete)';
      bodyNode.appendChild(em);
    }

    var acts = document.createElement('div');
    acts.className = 'acts';
    var ok = document.createElement('button');
    ok.className = 'primary';
    ok.textContent = 'accept';
    ok.onclick = function(ev){
      ev.stopPropagation();
      fetch('/api/suggestion/' + sg.i + '/accept', {method:'POST'}).then(load);
    };
    var no = document.createElement('button');
    no.textContent = 'reject';
    no.onclick = function(ev){
      ev.stopPropagation();
      fetch('/api/suggestion/' + sg.i + '/reject', {method:'POST'}).then(load);
    };
    acts.appendChild(ok); acts.appendChild(no);

    var t = card('edit', 'edit', null, bodyNode, acts, 's' + sg.i);
    t.onclick = function(){ focusKey('s' + sg.i); };
    side.appendChild(t);
  });

  if (state.comments.length){
    var h2 = document.createElement('div');
    h2.className = 'sechead';
    h2.textContent = 'comments';
    side.appendChild(h2);
  }
  state.comments.forEach(function(c){
    var quotedNode = null;
    if (c.quoted){
      quotedNode = document.createElement('div');
      quotedNode.className = 'quoted';
      quotedNode.textContent = '"' + c.quoted + '"';
    }
    var bodyNode = document.createElement('div');
    bodyNode.className = 'body';
    bodyNode.textContent = c.body;

    var acts = document.createElement('div');
    acts.className = 'acts';
    var del = document.createElement('button');
    del.textContent = 'resolve';
    del.onclick = function(ev){
      ev.stopPropagation();
      fetch('/api/comment/' + c.id, {method:'DELETE'}).then(load);
    };
    acts.appendChild(del);

    var t = card(c.cls, c.cls, quotedNode, bodyNode, acts, c.id);
    var top = t.querySelector('.top');
    var id = document.createElement('span');
    id.className = 'id';
    id.textContent = c.id;
    top.appendChild(id);
    t.onclick = function(){ focusKey(c.id); };
    side.appendChild(t);
  });
}

function focusKey(key){
  active = key;
  document.querySelectorAll('.card').forEach(function(t){
    t.classList.toggle('on', t.dataset.key === key);
  });
  document.querySelectorAll('mark.rl').forEach(function(m){
    m.classList.toggle('on', m.dataset.id === key);
  });
  document.querySelectorAll('.sug').forEach(function(s){
    s.classList.toggle('on', 's' + s.dataset.i === key);
  });
  var el = document.querySelector('mark.rl[data-id="' + key + '"]')
        || document.querySelector('.sug[data-i="' + key.slice(1) + '"]');
  if (el) el.scrollIntoView({behavior:'smooth', block:'center'});
}

docEl.addEventListener('click', function(e){
  var m = e.target.closest('mark.rl');
  if (m) return focusKey(m.dataset.id);
  var s = e.target.closest('.sug');
  if (s) return focusKey('s' + s.dataset.i);
});

// ---- editing a block in place -------------------------------------------

function editBlock(i){
  if (editing !== null) return;
  editing = i;
  closeBar();
  var w = docEl.querySelector('.blk[data-i="' + i + '"]');
  var source = state.blocks[i].source.replace(/\\s+$/, '');
  w.innerHTML = '';
  var ta = document.createElement('textarea');
  ta.value = source;
  w.appendChild(ta);
  var acts = document.createElement('div');
  acts.className = 'editacts';
  var ok = document.createElement('button');
  ok.className = 'primary';
  ok.textContent = 'save';
  ok.onclick = function(){ commitBlock(i, ta.value); };
  var no = document.createElement('button');
  no.textContent = 'cancel';
  no.onclick = function(){ editing = null; draw(); };
  acts.appendChild(ok); acts.appendChild(no);
  w.appendChild(acts);
  ta.focus();
  ta.setSelectionRange(ta.value.length, ta.value.length);
  ta.addEventListener('keydown', function(e){
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter'){ e.preventDefault(); commitBlock(i, ta.value); }
    if (e.key === 'Escape'){ editing = null; draw(); }
  });
}

function commitBlock(i, text){
  fetch('/api/block/' + i, {
    method: 'PUT',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({text: text})
  }).then(function(r){ return r.json(); }).then(function(res){
    editing = null;
    if (res.error){ toast(res.error); return draw(); }
    load();
  });
}

// ---- selecting text ------------------------------------------------------

function ancestorBlock(node){
  var el = node && node.nodeType === 3 ? node.parentElement : node;
  return el ? el.closest('.blk') : null;
}

function occurrenceOf(blk, text){
  var sel = window.getSelection();
  var r = document.createRange();
  r.selectNodeContents(blk);
  r.setEnd(sel.getRangeAt(0).startContainer, sel.getRangeAt(0).startOffset);
  var prefix = r.toString();
  var n = 0, i = 0;
  while ((i = prefix.indexOf(text, i)) !== -1){ n++; i += text.length; }
  return n;
}

document.addEventListener('mouseup', function(e){
  if (bar.contains(e.target) || editing !== null) return;
  var sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount){ closeBar(); return; }
  var blk = ancestorBlock(sel.anchorNode);
  // Trim the selection. Double-click and drag routinely grab a trailing space,
  // and an anchor that swallows whitespace makes an ugly file for no gain.
  var text = sel.toString().replace(/^\\s+|\\s+$/g, '');
  if (!blk || !text){ closeBar(); return; }

  pending = {blockIndex: +blk.dataset.i, text: text, occurrence: occurrenceOf(blk, text)};
  var rect = sel.getRangeAt(0).getBoundingClientRect();
  bar.style.top = (window.scrollY + rect.bottom + 8) + 'px';
  bar.style.left = Math.max(12, Math.min(rect.left, window.innerWidth - 340)) + 'px';
  bar.classList.add('open');
  setMode(mode);
  input.focus();
});

function setMode(m){
  mode = m;
  document.querySelectorAll('#bar .mode').forEach(function(b){
    b.classList.toggle('sel', b.dataset.mode === m);
  });
  document.getElementById('clsrow').style.display = m === 'comment' ? 'flex' : 'none';
  if (m === 'suggest'){
    input.value = pending ? pending.text : '';
    input.placeholder = '';
    document.getElementById('hint').textContent = 'rewrite the selected text. empty means delete it.';
    document.getElementById('save').textContent = 'suggest';
  } else {
    if (input.dataset.mode === 'suggest') input.value = '';
    input.placeholder = 'What is wrong with this, and what should happen instead?';
    document.getElementById('hint').textContent = 'cmd/ctrl + enter to save';
    document.getElementById('save').textContent = 'comment';
  }
  input.dataset.mode = m;
}

function closeBar(){
  bar.classList.remove('open');
  input.value = '';
  pending = null;
}

document.querySelectorAll('#bar .mode').forEach(function(b){
  b.onclick = function(){ setMode(b.dataset.mode); input.focus(); };
});

document.querySelectorAll('#bar .cls').forEach(function(b){
  b.onclick = function(){
    cls = b.dataset.cls;
    document.querySelectorAll('#bar .cls').forEach(function(x){ x.classList.toggle('sel', x === b); });
    input.focus();
  };
});

document.getElementById('cancel').onclick = closeBar;

function save(){
  if (!pending) return;
  var value = input.value;
  var url, payload;

  if (mode === 'suggest'){
    if (value === pending.text){ toast('that is the same text'); return; }
    url = '/api/suggestion';
    payload = Object.assign({}, pending, {next: value});
  } else {
    if (!value.trim()) return;
    url = '/api/comment';
    payload = Object.assign({}, pending, {cls: cls, body: value.trim()});
  }

  fetch(url, {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(payload)
  }).then(function(r){ return r.json(); }).then(function(res){
    if (res.error){ toast(res.error); return; }
    closeBar();
    window.getSelection().removeAllRanges();
    load();
  });
}
document.getElementById('save').onclick = save;

input.addEventListener('keydown', function(e){
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter'){ e.preventDefault(); save(); }
  if (e.key === 'Escape'){ closeBar(); }
});

document.getElementById('copy').onclick = function(){
  fetch('/api/prompt').then(function(r){ return r.text(); }).then(function(t){
    navigator.clipboard.writeText(t).then(function(){
      toast('copied - paste it into your agent');
    });
  });
};

new EventSource('/api/events').onmessage = function(){
  if (editing !== null) return;
  load().then(function(){ toast('document changed on disk'); });
};

load();
</script>
</body>
</html>`;
}
