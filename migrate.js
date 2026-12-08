/* Marks migration: flypod origin -> permanent GitHub Pages origin.
   Mode comes from migrate-config.js (written by deploy_pages.sh):
     'export' (flypod build): shows a "Move to permanent link" banner.
     'import' (GitHub build): merges #import=<base64url JSON> into localStorage before app.js loads.
   Loaded BEFORE app.js so imported marks are what the app reads at boot. */
(function () {
  var MODE = window.ZBLL_MIGRATE;
  if (MODE !== 'export' && MODE !== 'import') return;
  var TARGET = 'https://colecloud.github.io/zbll-trainer/';
  var KEYS = ['zbllTrainer.status.v1', 'zbllTrainer.ui.v1', 'zbllTrainer.status.byView.v1'];
  var ls = null;
  try { ls = window.localStorage; ls.getItem('x'); } catch (e) { ls = null; }

  function b64uEnc(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64uDec(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function parse(raw) { try { var v = JSON.parse(raw); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } }
  function count(o) { return o ? Object.keys(o).length : 0; }

  function css(t) { var s = document.createElement('style'); s.textContent = t; document.head.appendChild(s); }
  var BASE = '.zm-bar{position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:99999;' +
    'background:#16171C;color:#fff;border-radius:12px;padding:10px 12px;font:500 13px/1.35 Inter,system-ui,sans-serif;' +
    'box-shadow:0 4px 18px rgba(0,0,0,.35);display:flex;gap:10px;align-items:center}' +
    '.zm-bar p{margin:0;flex:1}.zm-bar small{display:block;opacity:.75;font-weight:400;margin-top:2px}' +
    '.zm-bar a.zm-go,.zm-bar button.zm-go{background:#ffd23f;color:#16171C;border:0;border-radius:9px;padding:9px 12px;' +
    'font:700 13px Inter,system-ui,sans-serif;text-decoration:none;white-space:nowrap;min-height:40px;display:inline-flex;align-items:center}' +
    '.zm-x{background:none;border:0;color:#fff;opacity:.7;font-size:18px;padding:6px}' +
    '.zm-link{background:none;border:0;color:#ffd23f;font:600 12px Inter,system-ui,sans-serif;padding:4px 0;text-decoration:underline}' +
    '.zm-toast{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);z-index:99999;' +
    'background:#16171C;color:#fff;border-radius:999px;padding:10px 16px;font:600 14px Inter,system-ui,sans-serif;' +
    'box-shadow:0 4px 18px rgba(0,0,0,.35);transition:opacity .4s}';

  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  function toast(msg) {
    ready(function () {
      css(BASE);
      var t = document.createElement('div'); t.className = 'zm-toast'; t.setAttribute('role', 'status'); t.textContent = msg;
      document.body.appendChild(t);
      setTimeout(function () { t.style.opacity = '0'; }, 3500);
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 4100);
    });
  }

  /* ---------- import (GitHub build) ---------- */
  function mergeIn(payload) {
    if (!ls || !payload || !payload.k) return -1;
    var added = 0, k = payload.k;
    ['zbllTrainer.status.v1', 'zbllTrainer.status.byView.v1'].forEach(function (key) {
      var inc = parse(k[key]); if (!inc) return;
      var cur = parse(ls.getItem(key)) || {};
      Object.keys(inc).forEach(function (id) { if (!(id in cur)) { cur[id] = inc[id]; if (key === KEYS[0]) added++; } });
      ls.setItem(key, JSON.stringify(cur));
    });
    var ui = parse(k[KEYS[1]]);
    if (ui && !ls.getItem(KEYS[1])) ls.setItem(KEYS[1], JSON.stringify(ui));
    return added;
  }
  function decode(codeOrUrl) {
    var m = /import=([A-Za-z0-9_-]+)/.exec(codeOrUrl); var code = m ? m[1] : codeOrUrl.trim();
    try { var p = JSON.parse(b64uDec(code)); return p && p.k ? p : null; } catch (e) { return null; }
  }
  function doImport(codeOrUrl) {
    var p = decode(codeOrUrl);
    if (!p) return false;
    var n = mergeIn(p);
    if (n < 0) { toast('Could not save marks in this browser'); return false; }
    return n;
  }

  if (MODE === 'import') {
    var m = /(?:^#|&)import=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (m) {
      var res = doImport(m[1]);
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      if (res !== false) toast('Marks moved' + (res > 0 ? ' (' + res + ' cases)' : ''));
      else toast('Could not read the moved marks');
    } else {
      /* Fallback for the iPhone home-screen app, which has its own empty storage:
         offer a one-time "paste marks code" bar when there are no marks yet. */
      var standalone = (window.navigator.standalone === true) || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
      var empty = ls && count(parse(ls.getItem(KEYS[0]))) === 0;
      if (standalone && empty && !(ls && ls.getItem('zbllTrainer.migrateDismissed'))) ready(function () {
        css(BASE);
        var bar = document.createElement('div'); bar.className = 'zm-bar';
        bar.innerHTML = '<p>Moving from the old link?<small>Paste the marks code copied from the old app.</small></p>' +
          '<button class="zm-go" type="button">Paste</button><button class="zm-x" type="button" aria-label="Dismiss">\u2715</button>';
        document.body.appendChild(bar);
        bar.querySelector('.zm-x').onclick = function () { try { ls.setItem('zbllTrainer.migrateDismissed', '1'); } catch (e) {} bar.remove(); };
        bar.querySelector('.zm-go').onclick = function () {
          var v = window.prompt('Paste the marks code:');
          if (!v) return;
          var r = doImport(v);
          if (r === false) { toast('That code did not work'); return; }
          toast('Marks moved'); setTimeout(function () { location.reload(); }, 900);
        };
      });
    }
    return;
  }

  /* ---------- export banner (flypod build) ---------- */
  function payload() {
    var k = {};
    KEYS.forEach(function (key) { try { var v = ls && ls.getItem(key); if (v != null) k[key] = v; } catch (e) {} });
    return { v: 1, k: k };
  }
  function code() { return b64uEnc(JSON.stringify(payload())); }
  ready(function () {
    css(BASE);
    var bar = document.createElement('div'); bar.className = 'zm-bar'; bar.id = 'zbllMoveBar';
    bar.innerHTML = '<p>This link expires Dec 22.<small>Tap to move your marks to the permanent link, then add that link to your home screen.' +
      ' <button class="zm-link" type="button" id="zmCopy">Copy marks code instead</button></small></p>' +
      '<a class="zm-go" id="zmGo" target="_blank" rel="noopener" href="' + TARGET + '">Move to permanent link</a>' +
      '<button class="zm-x" type="button" aria-label="Hide">\u2715</button>';
    document.body.appendChild(bar);
    var go = bar.querySelector('#zmGo');
    function refresh() { go.href = TARGET + '#import=' + code(); }
    refresh();
    go.addEventListener('click', refresh);
    go.addEventListener('touchstart', refresh, { passive: true });
    bar.querySelector('#zmCopy').onclick = function (e) {
      var c = code(), b = e.target;
      function done() { b.textContent = 'Copied. Paste it in the new app.'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c).then(done, function () { window.prompt('Copy this code:', c); });
      else window.prompt('Copy this code:', c);
    };
    bar.querySelector('.zm-x').onclick = function () { bar.remove(); };
  });
})();
