/* Design-mockup effects layer. Shared by all four directions.
   - #dz-back sits behind the cube (dials, reticles, plinths); #dz-front holds HUD text + the direction switcher.
   - body.dz-case flashes on case change, body.dz-playing while the alg plays, body.dz-step on every move.
   - Storage: only zbllDesigns.* keys (app.js copy is renamed at build time). Never zbllTrainer.* */
(function(){
  'use strict';
  var THEMES = window.DZ_THEMES || [], CUR = window.DZ_THEME;
  var LS = 'zbllDesigns.status.v1';
  // Seed a few demo marks the first time so indicators have something to show (designs-only key).
  try {
    if (!localStorage.getItem(LS)) {
      localStorage.setItem(LS, JSON.stringify({'T-BBFF-AsA':3,'T-BBFF-AsC':2,'T-BBFF-AsO':1,'T-BBFF-CsA':3}));
    }
  } catch(e){}
  function el(tag, cls, html){ var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var primary = document.getElementById('primary');
  var back = el('div', '', ''); back.id = 'dz-back';
  back.innerHTML = '<div class="dz-dial"><i class="dz-r1"></i><i class="dz-r2"></i><i class="dz-r3"></i><i class="dz-r4"></i><i class="dz-sweep"></i><i class="dz-pad"></i></div>' +
    '<b class="dz-c tl"></b><b class="dz-c tr"></b><b class="dz-c bl"></b><b class="dz-c br"></b>' +
    '<div class="dz-num"></div>';
  var nums = back.querySelector('.dz-num');
  for (var k = 0; k < 12; k++){ var s = el('span', '', String(k === 0 ? 12 : k)); s.style.setProperty('--a', (k*30) + 'deg'); nums.appendChild(s); }
  var front = el('div'); front.id = 'dz-front';
  front.innerHTML = '<div class="dz-hud tl"><span class="dz-k">CASE</span><span class="dz-v" id="dzCase">—</span></div>' +
    '<div class="dz-hud tr"><span class="dz-k">SET</span><span class="dz-v" id="dzSet">—</span></div>' +
    '<div class="dz-hud bl"><span class="dz-k">MOVES</span><span class="dz-v" id="dzLen">—</span></div>' +
    '<div class="dz-hud br"><span class="dz-k">STEP</span><span class="dz-v" id="dzStep">—</span></div>';
  var sw = el('nav', 'dz-switch');
  sw.setAttribute('aria-label', 'Design directions');
  THEMES.forEach(function(t){
    var a = el('a', t.id === CUR ? 'on' : '', '<b>' + t.key + '</b><span>' + t.name + '</span>');
    a.href = t.id + '.html' + location.hash; a.title = t.name;
    sw.appendChild(a);
  });
  var home = el('a', 'dz-home', '<b>☰</b><span>All</span>'); home.href = './'; home.title = 'All directions';
  sw.appendChild(home);
  primary.appendChild(back); primary.appendChild(front); document.body.appendChild(sw);

  function target(){
    var st = document.getElementById('stage'), fl = document.getElementById('flat');
    if (document.body.classList.contains('show-2d') && fl && !fl.hidden) return fl;
    return st;
  }
  function place(){
    var t = target(); if (!t) return;
    var pr = primary.getBoundingClientRect(), r = t.getBoundingClientRect();
    var box = { left: (r.left - pr.left) + 'px', top: (r.top - pr.top) + 'px', width: r.width + 'px', height: r.height + 'px' };
    [back, front].forEach(function(l){ for (var k in box) l.style[k] = box[k]; });
    var m = Math.min(r.width, r.height);
    back.style.setProperty('--m', m + 'px'); front.style.setProperty('--m', m + 'px');
    // switcher: top-right of the stage on phones, bottom-left of the main column on desktop
    var wide = innerWidth >= 900;
    sw.classList.toggle('wide', wide);
    sw.style.right = (innerWidth - pr.right + 10) + 'px';
    if (document.body.classList.contains('stage-sheet')){ sw.style.top = ''; sw.style.bottom = 'calc(14px + env(safe-area-inset-bottom, 0px))'; }
    else { sw.style.bottom = ''; sw.style.top = (r.top + 8) + 'px'; }
  }
  var lastId = null, lastStep = null;
  function sync(){
    var z = window.__zbll; if (!z) return;
    var c = z.cur;
    if (c){
      if (c.id !== lastId){
        if (lastId !== null){ document.body.classList.remove('dz-case'); void document.body.offsetWidth; document.body.classList.add('dz-case');
          clearTimeout(sync.t); sync.t = setTimeout(function(){ document.body.classList.remove('dz-case'); }, 900); }
        lastId = c.id;
        document.getElementById('dzCase').textContent = c.id;
        document.getElementById('dzSet').textContent = c.coll;
        document.getElementById('dzLen').textContent = String((c.alg || '').trim().split(/\s+/).length).padStart(2, '0');
      }
    }
    var p = document.getElementById('l6pos');
    var step = p ? p.textContent.trim() : '';
    if (step !== lastStep){
      lastStep = step;
      var mm = step.match(/(\d+)\s*\/\s*(\d+)/);
      document.getElementById('dzStep').textContent = mm ? (mm[1].padStart(2,'0') + '/' + mm[2].padStart(2,'0')) : '—';
      document.body.classList.remove('dz-step'); void document.body.offsetWidth; document.body.classList.add('dz-step');
      back.style.setProperty('--prog', mm && +mm[2] ? (+mm[1] / +mm[2]) : 0);
      front.style.setProperty('--prog', mm && +mm[2] ? (+mm[1] / +mm[2]) : 0);
    }
    var pl = document.getElementById('l6play');
    document.body.classList.toggle('dz-playing', !!(pl && pl.querySelector('rect')));
    place();
  }
  var mo = new MutationObserver(function(){ cancelAnimationFrame(sync.r); sync.r = requestAnimationFrame(sync); });
  mo.observe(document.getElementById('workspace'), { childList: true, subtree: true, characterData: true });
  mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', place);
  (window.__zbll && window.__zbll.ready ? window.__zbll.ready : Promise.resolve()).then(function(){ sync(); setTimeout(sync, 300); });
  // Keyboard: Shift+1..4 switches direction
  addEventListener('keydown', function(e){
    if (!e.shiftKey || e.metaKey || e.ctrlKey) return;
    var i = ['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code);
    if (i >= 0 && THEMES[i]) location.href = THEMES[i].id + '.html';
  });
})();
