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
  --issue:#c0392b; --suggestion:#b7791f; --note:#4a6fa5; --accent:#1b1b1a;
}
@media (prefers-color-scheme: dark){
  :root{
    --bg:#14140f; --panel:#1c1c18; --ink:#eceae2; --muted:#9a978c; --line:#2e2e28;
    --issue:#e8705f; --suggestion:#d9a94a; --note:#7fa5d9; --accent:#eceae2;
  }
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);
  font:16px/1.65 ui-serif,Georgia,"Times New Roman",serif;}
header{position:sticky;top:0;z-index:20;display:flex;gap:12px;align-items:center;
  padding:10px 20px;background:var(--panel);border-bottom:1px solid var(--line);
  font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;}
header .path{font-weight:600}
header .count{color:var(--muted)}
header .spacer{flex:1}
button{font:inherit;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;
  background:var(--panel);color:var(--ink);border:1px solid var(--line);
  border-radius:6px;padding:5px 10px;cursor:pointer}
button:hover{border-color:var(--accent)}
button.primary{background:var(--accent);color:var(--panel);border-color:var(--accent)}
main{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:0;align-items:start}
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
.blk{position:relative}
mark.rl{background:transparent;color:inherit;border-bottom:2px solid;cursor:pointer;
  padding-bottom:1px}
mark.rl-issue{border-color:var(--issue)}
mark.rl-suggestion{border-color:var(--suggestion)}
mark.rl-note{border-color:var(--note)}
mark.rl.on{background:color-mix(in srgb, currentColor 12%, transparent)}
aside{position:sticky;top:41px;height:calc(100vh - 41px);overflow-y:auto;
  border-left:1px solid var(--line);background:var(--panel);padding:16px}
.thread{border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin-bottom:10px;
  font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.5}
.thread.on{border-color:var(--accent)}
.thread .top{display:flex;gap:8px;align-items:center;margin-bottom:6px}
.badge{text-transform:uppercase;letter-spacing:.06em;font-size:10px;font-weight:700}
.badge.issue{color:var(--issue)} .badge.suggestion{color:var(--suggestion)} .badge.note{color:var(--note)}
.thread .id{color:var(--muted)}
.thread .quoted{color:var(--muted);font-style:italic;margin-bottom:6px;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.thread .body{white-space:pre-wrap}
.thread .acts{margin-top:8px}
.empty{color:var(--muted);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px}
#bar{position:absolute;z-index:30;display:none;background:var(--panel);
  border:1px solid var(--line);border-radius:10px;padding:10px;width:300px;
  box-shadow:0 8px 28px rgba(0,0,0,.16)}
#bar.open{display:block}
#bar .row{display:flex;gap:6px;margin-bottom:8px}
#bar textarea{width:100%;min-height:64px;resize:vertical;font:inherit;
  font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;
  background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:7px}
#bar .cls{flex:1}
#bar .cls.sel{background:var(--accent);color:var(--panel);border-color:var(--accent)}
#toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:40;
  background:var(--accent);color:var(--panel);padding:8px 14px;border-radius:20px;
  font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;display:none}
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
  <div class="row">
    <button class="cls sel" data-cls="issue">issue</button>
    <button class="cls" data-cls="suggestion">suggestion</button>
    <button class="cls" data-cls="note">note</button>
  </div>
  <textarea id="body" placeholder="What is wrong with this, and what should happen instead?"></textarea>
  <div class="row" style="margin:8px 0 0">
    <button class="primary" id="save" style="flex:1">comment</button>
    <button id="cancel">cancel</button>
  </div>
</div>
<div id="toast"></div>
<script>
var state = {blocks:[], comments:[], path:''};
var pending = null, cls = 'issue', active = null;
var docEl = document.getElementById('doc');
var bar = document.getElementById('bar');

function toast(msg){
  var t = document.getElementById('toast');
  t.textContent = msg; t.style.display = 'block';
  clearTimeout(t._h); t._h = setTimeout(function(){ t.style.display = 'none'; }, 2200);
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

function markText(root, needle, c){
  if (!needle) return false;
  var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  var n;
  while ((n = walker.nextNode())){
    var idx = n.nodeValue.indexOf(needle);
    if (idx < 0) continue;
    var range = document.createRange();
    range.setStart(n, idx);
    range.setEnd(n, idx + needle.length);
    var mark = document.createElement('mark');
    mark.className = 'rl rl-' + c.cls;
    mark.dataset.id = c.id;
    try { range.surroundContents(mark); } catch (e) { return false; }
    return true;
  }
  return false;
}

function draw(){
  document.getElementById('path').textContent = state.path;
  var n = state.comments.length;
  document.getElementById('count').textContent =
    n === 0 ? 'no open comments' : n + (n === 1 ? ' open comment' : ' open comments');

  docEl.innerHTML = '';
  state.blocks.forEach(function(b, i){
    var w = document.createElement('div');
    w.className = 'blk';
    w.dataset.i = i;
    w.innerHTML = b.html;
    docEl.appendChild(w);
  });

  state.comments.forEach(function(c){
    var bi = blockIndexFor(c.start);
    if (bi < 0) return;
    var w = docEl.querySelector('.blk[data-i="' + bi + '"]');
    if (w) markText(w, c.quoted, c);
  });

  drawSide();
}

function drawSide(){
  var side = document.getElementById('side');
  side.innerHTML = '';
  if (!state.comments.length){
    var e = document.createElement('div');
    e.className = 'empty';
    e.textContent = 'Select any text to leave a comment.';
    side.appendChild(e);
    return;
  }
  state.comments.forEach(function(c){
    var t = document.createElement('div');
    t.className = 'thread';
    t.dataset.id = c.id;

    var top = document.createElement('div');
    top.className = 'top';
    var b = document.createElement('span');
    b.className = 'badge ' + c.cls;
    b.textContent = c.cls;
    var id = document.createElement('span');
    id.className = 'id';
    id.textContent = c.id;
    top.appendChild(b); top.appendChild(id);
    t.appendChild(top);

    if (c.quoted){
      var q = document.createElement('div');
      q.className = 'quoted';
      q.textContent = '"' + c.quoted + '"';
      t.appendChild(q);
    }

    var body = document.createElement('div');
    body.className = 'body';
    body.textContent = c.body;
    t.appendChild(body);

    var acts = document.createElement('div');
    acts.className = 'acts';
    var del = document.createElement('button');
    del.textContent = 'resolve';
    del.onclick = function(ev){
      ev.stopPropagation();
      fetch('/api/comment/' + c.id, {method:'DELETE'}).then(load);
    };
    acts.appendChild(del);
    t.appendChild(acts);

    t.onclick = function(){ focusComment(c.id); };
    side.appendChild(t);
  });
}

function focusComment(id){
  active = id;
  document.querySelectorAll('mark.rl').forEach(function(m){
    m.classList.toggle('on', m.dataset.id === id);
  });
  document.querySelectorAll('.thread').forEach(function(t){
    t.classList.toggle('on', t.dataset.id === id);
  });
  var m = document.querySelector('mark.rl[data-id="' + id + '"]');
  if (m) m.scrollIntoView({behavior:'smooth', block:'center'});
}

docEl.addEventListener('click', function(e){
  var m = e.target.closest('mark.rl');
  if (m) focusComment(m.dataset.id);
});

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
  if (bar.contains(e.target)) return;
  var sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount){ closeBar(); return; }
  var blk = ancestorBlock(sel.anchorNode);
  // Trim the selection. Double-click and drag routinely grab a trailing space,
  // and an anchor that swallows whitespace makes an ugly file for no gain.
  var text = sel.toString().replace(/^\s+|\s+$/g, '');
  if (!blk || !text){ closeBar(); return; }

  pending = {blockIndex: +blk.dataset.i, text: text, occurrence: occurrenceOf(blk, text)};
  var rect = sel.getRangeAt(0).getBoundingClientRect();
  bar.style.top = (window.scrollY + rect.bottom + 8) + 'px';
  bar.style.left = Math.max(12, Math.min(rect.left, window.innerWidth - 320)) + 'px';
  bar.classList.add('open');
  document.getElementById('body').focus();
});

function closeBar(){
  bar.classList.remove('open');
  document.getElementById('body').value = '';
  pending = null;
}

document.querySelectorAll('#bar .cls').forEach(function(b){
  b.onclick = function(){
    cls = b.dataset.cls;
    document.querySelectorAll('#bar .cls').forEach(function(x){
      x.classList.toggle('sel', x === b);
    });
    document.getElementById('body').focus();
  };
});

document.getElementById('cancel').onclick = closeBar;

function save(){
  var body = document.getElementById('body').value.trim();
  if (!pending || !body) return;
  var payload = Object.assign({}, pending, {cls: cls, body: body});
  fetch('/api/comment', {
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

document.getElementById('body').addEventListener('keydown', function(e){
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
  load().then(function(){ toast('document changed on disk'); });
};

load();
</script>
</body>
</html>`;
}
