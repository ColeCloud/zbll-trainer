(function(){
'use strict';
const DATA = window.ZBLL_DATA;
const CASES = DATA.cases;
const BYID = Object.fromEntries(CASES.map(c => [c.id, c]));
const OCLLS = ['T','U','L','Pi','H'];
const COLLS = []; CASES.forEach(c => { if (!COLLS.includes(c.coll)) COLLS.push(c.coll); });
COLLS.sort((a,b) => OCLLS.indexOf(a.split('-')[0]) - OCLLS.indexOf(b.split('-')[0]) || a.localeCompare(b));
const BASE_ORDER = CASES.slice().sort((a,b) => COLLS.indexOf(a.coll) - COLLS.indexOf(b.coll) || a.name.localeCompare(b.name));
BASE_ORDER.forEach((c,i) => c.baseIdx = i);
const COLL_REP = {};
COLLS.forEach(k => { const c = BASE_ORDER.find(x => x.coll === k); if (c) COLL_REP[k] = c; });
const STATUS_NAMES = {0:'Untouched',1:'Encountered',2:'Partially learned',3:'Mastered'};
const REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/* Crisp is the default. Split remains as the other option. */
const COMBOS = [
  {id:'split-crisp', name:'Split Crisp',
    cube:{y:'#FFE600',w:'#FFFFFF',r:'#E0202A',o:'#FF7A00',b:'#0060E8',g:'#00B844'},
    blocks:['#D42828','#1A5CE0','#D49000','#0A8A80','#5A38C8','#0A9A40'],
    theme:{bg:'#c5c9d0', band:'#e6e8ec', ink:'#0e1116', mute:'#4a5058', setup:'#3c424a'}},
  {id:'split', name:'Split',
    cube:{y:'#FFE200',w:'#FFFFFF',r:'#BE1230',o:'#FF9A00',b:'#0055D4',g:'#00A35A'},
    blocks:['#C43A32','#2A62C8','#C49214','#1A8A86','#6B4EC4','#1A9A52'],
    theme:{bg:'#d0d2d5', band:'#ececea', ink:'#16171C', mute:'#5c5f66', setup:'#5a5d64'}}
];
const COMBO_BY = Object.fromEntries(COMBOS.map(c => [c.id, c]));

const LS_STATUS = 'zbllDesigns.status.v1', LS_UI = 'zbllDesigns.ui.v1', LS_VIEW = 'zbllDesigns.status.byView.v1';
const LS_STATUS_LEGACY = ['zbllDesigns.status', 'zbllDesigns-legacy', 'zbllDesigns.progress'];
const CASE_ID_RE = /^(T|U|L|Pi|H)-[A-Z]+-[A-Za-z]+$/;

const MEM = {}; let STORAGE_OK = true;
const store = (() => { try { const s = window.localStorage; const t = '__zbll_t'; s.setItem(t, '1'); s.removeItem(t); return s; } catch(e){ STORAGE_OK = false; return null; } })();
function sget(k){ try { return store ? store.getItem(k) : (k in MEM ? MEM[k] : null); } catch(e){ return k in MEM ? MEM[k] : null; } }
function sset(k, v){ MEM[k] = v; try { if (store) store.setItem(k, v); } catch(e){ STORAGE_OK = false; } }
function load(k, d){ try { const raw = sget(k); if (raw == null || raw === '') return d; const v = JSON.parse(raw); return v ?? d; } catch(e){ return d; } }
function viewKey(c){ const v = c.view; return 'v:' + v.U.flat().join('') + '|' + v.B.join('') + '|' + v.F.join('') + '|' + v.L.join('') + '|' + v.R.join(''); }
const VIEW_TO_ID = Object.fromEntries(CASES.flatMap(c => (c.legacyViews||[]).map(k => [k, c.id])).concat(CASES.map(c => [viewKey(c), c.id])));
function viewIndex(){ const m = {}; for (const [id, lv] of Object.entries(status)){ const c = BYID[id]; if (c && lv) m[viewKey(c)] = lv; } return m; }
function applyIncoming(map, byView){
  if (map && typeof map === 'object'){
    const keys = Object.keys(map);
    if (keys.length && keys.every(k => /^\d+$/.test(k))){
      for (const k of keys){ const c = BASE_ORDER[+k]; const lv = +map[k]; if (c && [1,2,3].includes(lv)) status[c.id] = lv; }
    } else {
      for (const [k,v] of Object.entries(map)){
        const lv = +v; if (![1,2,3].includes(lv)) continue;
        if (BYID[k] || CASE_ID_RE.test(k)) status[k] = lv;
        else if (typeof k === 'string' && k.startsWith('v:') && VIEW_TO_ID[k]) status[VIEW_TO_ID[k]] = lv;
      }
    }
  }
  if (byView && typeof byView === 'object'){
    for (const [k,v] of Object.entries(byView)){
      const lv = +v; if (![1,2,3].includes(lv)) continue;
      const id = VIEW_TO_ID[k];
      if (id && !status[id]) status[id] = lv;
    }
  }
}
function migrateLocal(){
  if (Object.keys(status).length) return;
  for (const k of LS_STATUS_LEGACY){
    const raw = load(k, null);
    if (raw) applyIncoming(raw, null);
  }
  const bv = load(LS_VIEW, null);
  if (bv) applyIncoming(null, bv);
}
function writeHash(){
  try {
    const p = new URLSearchParams();
    if (ui.cur) p.set('c', ui.cur);
    if (ui.stage && ui.stage !== 'cube') p.set('stage', ui.stage);
    if (ui.palette && ui.palette !== 'split-crisp') p.set('pal', ui.palette);
    const qs = p.toString();
    history.replaceState(null, '', qs ? ('?' + qs + location.hash) : (location.pathname + location.hash));
  } catch(e){}
}
function applyHash(){
  try {
    const p = Object.fromEntries(new URLSearchParams(location.search));
    if (p.c && BYID[p.c]) ui.cur = p.c;
    if (p.stage === 'sheet' || p.stage === 'cube') ui.stage = p.stage;
    if (p.stage === 'orbit') ui.stage = 'cube';
    if (p.pal && COMBO_BY[p.pal]) ui.palette = p.pal;
    if (p.v === 'grid') ui.stage = 'sheet';
  } catch(e){}
}
function canSync(){ if (window.ZBLL_STATIC) return false; return /^https?:$/.test(location.protocol) && location.hostname !== ''; }
let syncTimer = null;
function scheduleSync(){ if (!canSync()) return; clearTimeout(syncTimer); syncTimer = setTimeout(pushProgress, 300); }
async function pushProgress(){
  if (!canSync()) return;
  try {
    await fetch(new URL('__progress', location.href).href, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ app:'zbll-trainer', version:1, saved:new Date().toISOString(), status, byView: viewIndex() })
    });
  } catch(e){}
}
async function pullIfEmpty(){
  if (!canSync() || Object.keys(status).length) return false;
  try {
    const r = await fetch(new URL('__progress', location.href).href, { cache: 'no-store' });
    if (!r.ok) return false;
    const j = await r.json();
    applyIncoming(j.status || (j.app ? {} : j), j.byView);
    return Object.keys(status).length > 0;
  } catch(e){ return false; }
}
function save(){
  sset(LS_STATUS, JSON.stringify(status));
  sset(LS_UI, JSON.stringify(ui));
  sset(LS_VIEW, JSON.stringify(viewIndex()));
  writeHash();
  scheduleSync();
}
function saveNow(){ save(); return pushProgress(); }

let status = load(LS_STATUS, {});
if (status && typeof status === 'object' && status.status && !Object.keys(status).some(k => CASE_ID_RE.test(k))) status = status.status;
let ui = Object.assign({view:'single', setupOpen:false, speed:1, sort:'coll', mode:null, ocll:[], coll:[], status:[], cur:null, shuffle:null, stage:'cube', palette:'split-crisp', show2d:false}, load(LS_UI, {}));
if (ui.sort === 'oll' || ui.sort === 'easy') ui.sort = 'coll';
if (ui.mode === 'random' || ui.sort === 'random'){ ui.mode = 'sets'; ui.sort = 'coll'; }
if (ui.mode !== 'sets' && ui.mode !== 'all'){
  ui.mode = 'sets';
}
if (ui.stage === 'orbit') ui.stage = 'cube';
if (ui.stage !== 'cube' && ui.stage !== 'sheet'){
  ui.stage = (ui.view === 'grid') ? 'sheet' : 'cube';
}
if (ui.palette === 'split-soft' || !COMBO_BY[ui.palette]) ui.palette = 'split-crisp';
function ensureSetsDefaults(){
  if (ui.mode !== 'sets') return;
  let fam = (ui.ocll.length === 1 && OCLLS.includes(ui.ocll[0])) ? ui.ocll[0] : null;
  if (!fam && ui.cur && BYID[ui.cur]) fam = BYID[ui.cur].ocll;
  if (!fam && ui.ocll.length && OCLLS.includes(ui.ocll[0])) fam = ui.ocll[0];
  if (!fam) fam = 'T';
  ui.ocll = [fam];
  const sets = COLLS.filter(k => k.startsWith(fam + '-'));
  let set = (ui.coll.length === 1 && sets.includes(ui.coll[0])) ? ui.coll[0] : null;
  if (!set && ui.cur && BYID[ui.cur] && BYID[ui.cur].ocll === fam) set = BYID[ui.cur].coll;
  if (!set) set = sets[0] || null;
  ui.coll = set ? [set] : [];
  if (ui.cur && BYID[ui.cur] && BYID[ui.cur].coll === set) return;
  const first = BASE_ORDER.find(c => c.coll === set);
  if (first) ui.cur = first.id;
}
migrateLocal();
applyHash();
ensureSetsDefaults();
const st = id => status[id] || 0;

function shuffleIds(){ const a = CASES.map(c => c.id); for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function sorted(){
  if (ui.mode === 'random' || ui.sort === 'random'){
    if (!ui.shuffle || ui.shuffle.length !== CASES.length) ui.shuffle = shuffleIds();
    return ui.shuffle.map(id => BYID[id]).filter(Boolean);
  }
  return BASE_ORDER;
}
function filtered(){
  return sorted().filter(c =>
    (!ui.ocll.length || ui.ocll.includes(c.ocll)) &&
    (!ui.coll.length || ui.coll.includes(c.coll)) &&
    (!ui.status.length || ui.status.includes(st(c.id))));
}
let LIST = [];
function curCase(){
  if (!LIST.length) return null;
  let c = LIST.find(x => x.id === ui.cur);
  if (!c){ c = LIST[0]; ui.cur = c.id; }
  return c;
}
function setCases(){
  const c = curCase();
  if (!c) return [];
  if (ui.mode === 'sets' && ui.coll[0]) return BASE_ORDER.filter(x => x.coll === ui.coll[0]);
  return LIST.slice(0, 12);
}

/* ---------- palette / svg ---------- */
function activeCombo(){ return COMBO_BY[ui.palette] || COMBOS[0]; }
function PAL(){ return activeCombo().cube; }
function CHUNK(){ return activeCombo().blocks; }
function applyTheme(){
  const c = activeCombo();
  const t = c.theme || {};
  const root = document.documentElement.style;
  root.setProperty('--bg', t.bg || '#c5c9d0');
  root.setProperty('--band', t.band || '#ececea');
  root.setProperty('--ink', t.ink || '#16171C');
  root.setProperty('--mute', t.mute || '#5c5f66');
  root.setProperty('--setup', t.setup || '#5a5d64');
  root.setProperty('--card', t.card || '#f4f5f7');
  document.body.classList.toggle('pal-night', !!t.night);
  document.body.classList.toggle('stage-sheet', ui.stage === 'sheet');
  document.body.classList.toggle('show-2d', ui.stage === 'cube' && !!ui.show2d);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t.bg || '#c5c9d0');
  if (window.Cube3D) window.Cube3D.setDefaultPalette(c.cube);
  if (player) player.setPalette(c.cube);
}
function cubeSVG(v, size){
  const pal = PAL();
  const u = Math.max(6, Math.round(size/3.7));
  const t = Math.max(3, Math.round(u*0.32));
  const W = 3*u + 2*t;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" class="cube" width="${W}" height="${W}" viewBox="0 0 ${W} ${W}" shape-rendering="crispEdges">`;
  // Integer grid, exact shared edges — no overlap, no gap.
  const rect = (x,y,w,h,c) => { s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${pal[c]||c}"/>`; };
  for (let i=0;i<3;i++) for (let j=0;j<3;j++) rect(t+j*u, t+i*u, u, u, v.U[i][j]);
  for (let k=0;k<3;k++) rect(t+k*u, 0, u, t, v.B[k]);
  for (let k=0;k<3;k++) rect(t+k*u, t+3*u, u, t, v.F[k]);
  for (let k=0;k<3;k++) rect(0, t+k*u, t, u, v.L[k]);
  for (let k=0;k<3;k++) rect(t+3*u, t+k*u, t, u, v.R[k]);
  return s + '</svg>';
}
function collIconSVG(v, size=36){
  const pal = PAL();
  const sl = Math.max(2, Math.round(size*0.07));
  const t = Math.max(4, Math.round((size - sl*2)/2));
  const W = sl*2 + t*2;
  const rr = Math.max(1, Math.round(t*0.12));
  const UL=v.U[0][0], UR=v.U[0][2], DL=v.U[2][0], DR=v.U[2][2];
  const rect=(x,y,w,h,c,rtl,rtr,rbr,rbl)=>{
    return `<path d="M${x+rtl},${y} H${x+w-rtr} Q${x+w},${y} ${x+w},${y+rtr} V${y+h-rbr} Q${x+w},${y+h} ${x+w-rbr},${y+h} H${x+rbl} Q${x},${y+h} ${x},${y+h-rbl} V${y+rtl} Q${x},${y} ${x+rtl},${y} Z" fill="${pal[c]||c}"/>`;
  };
  let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="0 0 ${W} ${W}" shape-rendering="crispEdges">`;
  s+=rect(sl,     0,      t, sl, v.B[0], rr,rr,0,0);
  s+=rect(sl+t,   0,      t, sl, v.B[2], rr,rr,0,0);
  s+=rect(sl,     sl+2*t, t, sl, v.F[0], 0,0,rr,rr);
  s+=rect(sl+t,   sl+2*t, t, sl, v.F[2], 0,0,rr,rr);
  s+=rect(0,      sl,     sl,t, v.L[0], rr,0,0,rr);
  s+=rect(0,      sl+t,   sl,t, v.L[2], rr,0,0,rr);
  s+=rect(sl+2*t, sl,     sl,t, v.R[0], 0,rr,rr,0);
  s+=rect(sl+2*t, sl+t,   sl,t, v.R[2], 0,rr,rr,0);
  s+=rect(sl,   sl,   t,t, UL, rr,0,0,0);
  s+=rect(sl+t, sl,   t,t, UR, 0,rr,0,0);
  s+=rect(sl,   sl+t, t,t, DL, 0,0,0,rr);
  s+=rect(sl+t, sl+t, t,t, DR, 0,0,rr,0);
  return s+'</svg>';
}
function cloneV(v){ return {U:v.U.map(r=>r.slice()), B:v.B.slice(), F:v.F.slice(), L:v.L.slice(), R:v.R.slice()}; }
function rotY(v){
  const U=v.U, nU=[[null,null,null],[null,null,null],[null,null,null]];
  for(let i=0;i<3;i++) for(let j=0;j<3;j++) nU[j][2-i]=U[i][j];
  return {U:nU, F:v.R.slice().reverse(), R:v.B.slice(), B:v.L.slice().reverse(), L:v.F.slice()};
}
function rotYn(v,n){ n=((n%4)+4)%4; let o=cloneV(v); for(let i=0;i<n;i++) o=rotY(o); return o; }
function isY(c){ return c==='y'; }
function scoreCanon(v, ocll){
  const ul=v.U[0][0], ur=v.U[0][2], dl=v.U[2][0], dr=v.U[2][2];
  const backPair=!isY(ul)&&!isY(ur)&&isY(dl)&&isY(dr);
  const diag=!isY(ul)&&isY(ur)&&isY(dl)&&!isY(dr);
  const yy=f=>v[f][0]==='y'&&v[f][2]==='y';
  let s=0;
  if(ocll==='T'||ocll==='U'){
    if(backPair) s+=10;
    if(ocll==='U' && yy('B')) s+=5;
    if(ocll==='T' && v.L[0]==='y' && v.R[0]==='y') s+=5;
  } else if(ocll==='L'){
    if(diag) s+=10;
    if(v.B[0]==='y'||v.B[2]==='y') s+=3;
  } else if(ocll==='Pi'){
    if(yy('B')) s+=10;
  } else if(ocll==='H'){
    if(yy('L')&&yy('R')) s+=10;
  }
  return s;
}
function canonView(v, ocll){
  let best=v, bs=-1;
  for(let n=0;n<4;n++){
    const cand=rotYn(v,n);
    const sc=scoreCanon(cand, ocll);
    if(sc>bs){ bs=sc; best=cand; }
  }
  return best;
}

function parseTok(t){ const m = String(t).match(/^([RLUDFBrludfbMESxyz])(\d?)('?)$/); if(!m) return null; let n = +(m[2]||1) % 4; if (m[3]) n = (4-n)%4; return {f:m[1], n, t}; }
const TRIGGERS = [
  ['B+','A+','U*','A-','U*','B-'],
  ['A+','B+','A-','B-'],
  ['A+','U*','A-','U*'],
  ['U*','A+','U*','A-'],
  ['A+','X*','A-'],
];
function matchAt(toks, i, pat){
  const bind = {}; const used = [];
  for (let k = 0; k < pat.length; k++){
    const t = toks[i+k]; if (!t || t.f === '?' || 'xyz'.includes(t.f)) return false;
    const v = pat[k][0], s = pat[k][1];
    if (v === 'U'){ if (t.f !== 'U') return false; continue; }
    if (v === 'X'){ if (bind.A && t.f === bind.A.f) return false; continue; }
    if (t.f === 'U') return false;
    if (!bind[v]){ if (s !== '+') return false; if (used.includes(t.f)) return false; bind[v] = t; used.push(t.f); continue; }
    const want = s === '+' ? bind[v].n : (4 - bind[v].n) % 4;
    if (t.f !== bind[v].f || t.n !== want) return false;
  }
  return true;
}
function chunkAlg(alg){
  const toks = String(alg||'').split(/\s+/).filter(Boolean).map(t => parseTok(t) || {f:'?',n:0,t});
  const out = []; let other = []; let i = 0;
  const isRot = x => 'xyz'.includes(x.f), isU = x => x.f === 'U';
  const flush = () => { if (other.length){ out.push({moves: other.map(x=>x.t)}); other = []; } };
  while (i < toks.length){
    if (isRot(toks[i])){ flush(); const r = []; while (i < toks.length && isRot(toks[i])) r.push(toks[i++].t); out.push({rot:true, moves:r}); continue; }
    let hit = 0;
    for (const p of TRIGGERS){ if (matchAt(toks, i, p)) { hit = p.length; break; } }
    if (hit){
      flush(); const m = toks.slice(i, i+hit); i += hit;
      if (hit === 3 && i < toks.length && isU(toks[i]) && !TRIGGERS.slice(0,4).some(p => matchAt(toks, i, p))) m.push(toks[i++]);
      out.push({moves: m.map(x=>x.t)}); continue;
    }
    const last = out[out.length-1];
    if (isU(toks[i]) && !other.length && last && !last.rot && last.moves.length < 4 && !TRIGGERS.some(p => matchAt(toks, i, p))){ last.moves.push(toks[i++].t); continue; }
    other.push(toks[i++]);
    if (other.length >= 3) flush();
  }
  flush();
  for (let k = out.length - 1; k > 0; k--){
    const a = out[k], b = out[k-1];
    if (!a.rot && !b.rot && a.moves.length === 1 && b.moves.length <= 4 && a.moves[0][0] === b.moves[0][0]) { b.moves.push(...a.moves); out.splice(k,1); }
  }
  return out;
}
function fmtMove(t){
  const m = String(t).match(/^([RLUDFBrludfbMESxyz]+)(2?)(')?$/);
  if (!m) return esc(t);
  let s = `<span class="mv"><span class="fc">${esc(m[1])}</span>`;
  if (m[2]) s += `<span class="two">2</span>`;
  if (m[3]) s += `<span class="prime">′</span>`;
  return s + '</span>';
}
function fmtMoves(arr){ return arr.map(fmtMove).join(''); }
function fmtPlain(alg){ return String(alg||'').split(/\s+/).filter(Boolean).map(fmtMove).join(''); }
function blocksOf(alg){ let p = 0; return chunkAlg(alg).map(ch => { const b = {moves: ch.moves, rot: !!ch.rot, start: p, end: p + ch.moves.length}; p = b.end; return b; }); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function algPills(alg, cursor){
  const blocks = blocksOf(alg);
  return blocks.map((b, i) => {
    const applied = cursor >= b.end;
    const atEnd = cursor === b.end;
    const on = atEnd || (cursor > b.start && cursor <= b.end);
    const cls = 'blk' + (b.rot ? ' rot' : '') + (applied ? ' applied' : '') + (on ? ' is-current' : '');
    return `<button type="button" class="${cls}" data-block="${i}">${fmtMoves(b.moves)}</button>`;
  }).join('');
}

const $ = id => document.getElementById(id);
function statusBtns(id){
  const s = st(id);
  return `<span class="bars-wrap" data-id="${id}" data-lv="${s}">${[1,2,3].map(l =>
    `<span role="button" tabindex="0" data-l="${l}" class="barhit" title="${STATUS_NAMES[l]} (${l})" aria-label="${STATUS_NAMES[l]}"><span class="bar b${l}"></span></span>`
  ).join('')}</span>`;
}
function barsGlyph(level){
  return `<span class="bars-vis lv${level||0}" aria-hidden="true"><span class="bar b1"></span><span class="bar b2"></span><span class="bar b3"></span></span>`;
}

function renderSidebar(){
  document.querySelectorAll('#modeList button').forEach(b => b.classList.toggle('on', b.dataset.mode === ui.mode));
  document.querySelectorAll('#stageList button').forEach(b => b.classList.toggle('on', b.dataset.stage === ui.stage));
  $('palList').innerHTML = COMBOS.map(c => {
    const dots = [c.cube.y,c.cube.r,c.cube.g,c.cube.b].map(h => `<i style="background:${h}"></i>`).join('');
    return `<button type="button" class="pal-opt ${c.id===ui.palette?'on':''}" data-pal="${c.id}"><span class="dots">${dots}</span>${esc(c.name)}</button>`;
  }).join('');
  $('statusChips').innerHTML = [0,1,2,3].map(s =>
    `<span class="chip ${ui.status.includes(s)?'on':''}" data-k="status" data-v="${s}" data-lv="${s}">${barsGlyph(s)}${STATUS_NAMES[s]}</span>`
  ).join('');
}
function renderPicker(){
  const el = $('picker'); if (!el) return;
  const letters = OCLLS.map(o => {
    const on = ui.mode === 'sets' ? ui.ocll[0] === o : ui.ocll.includes(o);
    const label = o === 'Pi' ? 'π' : o;
    return `<button type="button" class="ocll-btn ${on?'on':''}" data-ocll="${o}" aria-label="${o}">${label}</button>`;
  }).join('');
  let icons = '';
  const fam = (ui.mode === 'sets') ? (ui.ocll[0] || 'T') : (ui.ocll.length === 1 ? ui.ocll[0] : null);
  if (fam){
    icons = `<div class="coll-row" id="collBar">` + COLLS.filter(k => k.startsWith(fam+'-')).map(k => {
      const rep = COLL_REP[k]; if (!rep) return '';
      const on = ui.coll.length === 1 && ui.coll[0] === k;
      const v = canonView(rep.view, fam);
      return `<button type="button" class="coll-icon ${on?'on':''}" data-coll="${k}" aria-label="${k}">${collIconSVG(v,40)}</button>`;
    }).join('') + `</div>`;
  }
  el.innerHTML = `<div class="ocll-row" id="ocllBar">${letters}</div>${icons}`;
}

let player = null;
let moveCursor = 0;

function fillAlgBand(c, cursor){
  const el = $('algBand'); if (!el || !c) return;
  const cur = cursor == null ? (player ? player.step : moveCursor) : cursor;
  const main = $('algMain');
  el.classList.add('setup-only');
  el.innerHTML = `<div class="setup-line setup-only-line">${fmtPlain(c.setup)}</div>`;
  if (ui.stage === 'sheet'){
    if (main){ main.hidden = true; main.innerHTML = ''; }
    return;
  }
  if (main){
    main.hidden = false;
    main.innerHTML = `<div class="alg-pills">${algPills(c.alg, cur)}</div>`;
    main.querySelectorAll('[data-block]').forEach(b => b.addEventListener('click', ev => {
      ev.stopPropagation();
      onBlockTap(+b.dataset.block);
    }));
  }
}
function setFlatView(on, persist){
  ui.show2d = !!on;
  document.body.classList.toggle('show-2d', ui.stage === 'cube' && ui.show2d);
  const flat = $('flat');
  if (flat){
    flat.hidden = !(ui.stage === 'cube' && ui.show2d);
    if (ui.stage === 'cube' && ui.show2d){
      const c = curCase();
      if (c) flat.innerHTML = cubeSVG(c.view, 156);
    }
  }
  $('l6tog')?.classList.toggle('on', ui.show2d);
  if (!ui.show2d && player && player.world){
    requestAnimationFrame(() => { try { player.world.resize(); player.kick(); } catch(e){} });
  }
  if (persist !== false) save();
}
function markAlg(n){
  moveCursor = n;
  const c = curCase();
  if (c) fillAlgBand(c, n);
  const pos = $('l6pos');
  if (pos && player) pos.textContent = Math.min(n, player.total) + ' / ' + player.total;
}

function svgPlay(on){
  return on
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.8v14.4l12-7.2z"/></svg>';
}
function toolsHTML(c){
  const n = player ? player.step : 0, tot = player ? player.total : 0;
  return `
    <button type="button" class="l-btn" id="l6prev" aria-label="Step back"><svg viewBox="0 0 24 24"><path d="M11 12 19 5v14zm-6 7h3V5H5z"/></svg></button>
    <button type="button" class="l-btn play" id="l6play" aria-label="Play">${svgPlay(false)}</button>
    <button type="button" class="l-btn" id="l6next" aria-label="Step forward"><svg viewBox="0 0 24 24"><path d="M13 12 5 5v14zm6-7h-3v14h3z"/></svg></button>
    <button type="button" class="l-btn" id="l6reset" aria-label="Reset"><svg viewBox="0 0 24 24"><path d="M12 6V2L7 7l5 5V8c2.8 0 5 2.2 5 5s-2.2 5-5 5-5-2.2-5-5H5c0 3.9 3.1 7 7 7s7-3.1 7-7-3.1-7-7-7z"/></svg></button>
    <span class="l-pos" id="l6pos">${n} / ${tot}</span>
    <button type="button" class="l-tog ${ui.show2d?'on':''}" id="l6tog">2D</button>
    <button type="button" class="l-rec" id="l6rec">Recenter</button>`;
}

function disposePlayer(){
  if (player){ try { player.dispose(); } catch(e){} player = null; }
}

function mountCube(c){
  const stage = $('stage');
  stage.className = 'stage';
  stage.innerHTML = '';
  $('stageTools').hidden = false;
  $('stageTools').innerHTML = toolsHTML(c);
  setFlatView(ui.show2d, false);
  if (!window.THREE || !window.Cube3D){
    stage.innerHTML = '<p class="empty">3D needs WebGL. The 2D diagram is still available.</p>';
    ui.show2d = true; setFlatView(true, false);
    return;
  }
  player = window.Cube3D.create(stage, {});
  player.setPalette(PAL());
  player.load(c).then(() => markAlg(0));
  $('l6play').addEventListener('click', async () => {
    if (!player) return;
    if (player.playing){ player.stopPlay = true; $('l6play').innerHTML = svgPlay(false); return; }
    $('l6play').innerHTML = svgPlay(true);
    if (player.step >= player.total) await player.load(c);
    await player.play(markAlg);
    $('l6play').innerHTML = svgPlay(false);
  });
  $('l6next').addEventListener('click', () => player && player.stepBy(1, markAlg));
  $('l6prev').addEventListener('click', () => player && player.stepBy(-1, markAlg));
  $('l6reset').addEventListener('click', async () => {
    if (!player) return;
    player.stopPlay = true;
    await player.reset();
    markAlg(0);
    $('l6play').innerHTML = svgPlay(false);
  });
  $('l6tog').addEventListener('click', () => setFlatView(!ui.show2d));
  $('l6rec').addEventListener('click', () => player && player.recenter());
}

function renderRail(){
  const el = $('caseRail'); if (!el) return;
  const set = setCases();
  const cur = curCase();
  el.innerHTML = set.map(x =>
    `<button type="button" class="tick ${cur && x.id===cur.id?'on':''}" data-open="${x.id}">${cubeSVG(x.view, 84)}</button>`
  ).join('');
}
function renderSide(){
  const el = $('sidePanel'); if (!el) return;
  const set = setCases();
  const cur = curCase();
  if (!set.length){ el.innerHTML = '<div class="empty">No cases.</div>'; return; }
  const mastered = set.filter(x => st(x.id)===3).length;
  el.innerHTML = `<div class="side-head"><span class="side-name">${esc((cur && cur.coll) || 'Cases')}</span><span class="side-progress">${mastered} / ${set.length}</span></div>
    <div class="side-grid">${set.map(x =>
      `<button type="button" class="side-card ${cur && x.id===cur.id?'on':''}" data-open="${x.id}">
        ${cubeSVG(x.view, 106)}${statusBtns(x.id)}
      </button>`
    ).join('')}</div>`;
}

async function onBlockTap(i){
  const c = curCase(); if (!c || !player || ui.stage !== 'cube') return;
  const blocks = blocksOf(c.alg);
  const b = blocks[i]; if (!b) return;
  const cur = player.step;
  let target;
  if (cur === b.end) target = b.start;          /* applied: undo this block */
  else if (cur > b.end) target = b.end;          /* rewind to this block's end */
  else target = b.end;                           /* play forward to this block's end */
  $('l6play').innerHTML = svgPlay(true);
  await player.goToMove(target, true, markAlg);
  $('l6play').innerHTML = svgPlay(false);
}

function renderOrbit(c){
  disposePlayer();
  $('stageTools').hidden = true;
  $('flat').hidden = true;
  const stage = $('stage');
  const fam = c.ocll;
  const icons = COLLS.filter(k => k.startsWith(fam+'-')).map(k => COLL_REP[k]).filter(Boolean);
  const N = icons.length || 1;
  const sel = Math.max(0, icons.findIndex(x => x.coll === c.coll));
  const baseRot = 90 - sel*(360/N);
  const set = setCases();
  stage.className = 'stage orbit';
  stage.innerHTML = `
    <div class="wheel-wrap">
      <div class="wheel" id="wheel" style="transform:rotate(${baseRot}deg)">${icons.map((ic,i)=>{
        const a=i*(360/N);
        const v=canonView(ic.view, ic.ocll);
        return `<button type="button" class="coll-icon ${ic.coll===c.coll?'on':''}" data-coll="${ic.coll}"
          style="transform:rotate(${a}deg) translate(122px) rotate(${-a-baseRot}deg)">${collIconSVG(v,40)}</button>`;
      }).join('')}</div>
      <div class="hub" id="hub">${cubeSVG(c.view, 152)}</div>
    </div>
    <div class="fan" id="fan">${set.map(x =>
      `<button type="button" class="leaf ${x.id===c.id?'on':''}" data-open="${x.id}">
        ${cubeSVG(x.view,32)}<div class="alg">${fmtPlain(x.alg)}</div>${statusBtns(x.id)}
      </button>`).join('')}</div>`;
  const on = stage.querySelector('.leaf.on');
  if (on) on.scrollIntoView({inline:'center',block:'nearest'});
}
function renderSheet(c){
  disposePlayer();
  $('stageTools').hidden = true;
  $('flat').hidden = true;
  const stage = $('stage');
  const set = setCases();
  stage.className = 'stage sheet';
  stage.innerHTML = `
    <div class="index" id="index">${set.map(x =>
      `<button type="button" class="row ${x.id===c.id?'on':''}" data-sheet="${x.id}">
        <span class="row-diag">${cubeSVG(x.view,92)}</span>
        <div class="row-body">${statusBtns(x.id)}<div class="alg">${fmtPlain(x.alg)}</div></div>
      </button>`).join('')}</div>`;
  const on = stage.querySelector('.row.on');
  if (on) on.scrollIntoView({block:'nearest', inline:'nearest'});
}

function render(){
  LIST = filtered();
  const c = curCase();
  applyTheme();
  renderSidebar();
  renderPicker();
  const sameCase = player && player._id === (c && c.id);
  const keepCube = ui.stage === 'cube' && sameCase && player;
  if (c){
    fillAlgBand(c, player && ui.stage==='cube' ? player.step : 0);
    if (ui.stage === 'cube'){
      if (!keepCube){ disposePlayer(); mountCube(c); if (player) player._id = c.id; }
      else {
        setFlatView(ui.show2d, false);
        markAlg(player.step);
      }
    } else {
      document.body.classList.remove('show-2d');
      renderSheet(c);
    }
    const meta = $('stageMeta');
    if (meta){
      const set = setCases();
      const idx = Math.max(0, set.findIndex(x => x.id === c.id));
      meta.innerHTML = `<span class="meta-idx">${idx+1} / ${set.length || LIST.length}</span>${statusBtns(c.id)}`;
    }
  } else {
    disposePlayer();
    $('stage').innerHTML = '<div class="empty">No cases match the current filters.</div>';
    $('algBand').innerHTML = ''; const am = $('algMain'); if (am){ am.hidden = true; am.innerHTML = ''; }
    $('stageTools').hidden = true;
    const meta = $('stageMeta'); if (meta) meta.innerHTML = '';
  }
  renderRail();
  renderSide();
  save();
}

function openSheet(id){
  practiceSet(id, {keepStage:true});
}
function closeSheet(){
  ui._sheetOpen = false;
  const s = $('sheetPanel'), sc = $('scrim');
  if (s) s.classList.remove('on');
  if (sc) sc.classList.remove('on');
}

function burstAt(el){
  if (!el || REDUCE) return;
  const r = el.getBoundingClientRect();
  const b = document.createElement('div');
  b.className = 'burst';
  b.style.left = (r.left + r.width/2) + 'px';
  b.style.top = (r.top + r.height/2) + 'px';
  const cols = ['#16c25b','#FFEB14','#7ad9ff','#ff8c6b'];
  for (let i=0;i<10;i++){
    const a = (i/10)*Math.PI*2, d = 16 + (i%3)*10;
    const sp = document.createElement('i');
    sp.style.setProperty('--dx', (Math.cos(a)*d)+'px');
    sp.style.setProperty('--dy', (Math.sin(a)*d)+'px');
    sp.style.background = cols[i%cols.length];
    b.appendChild(sp);
  }
  document.body.appendChild(b);
  setTimeout(() => b.remove(), 750);
}
function setStatus(id, l){
  if (!id) return;
  const prev = st(id);
  if (prev === l) delete status[id]; else status[id] = l;
  const next = st(id);
  render();
  if (!REDUCE && next > prev){
    requestAnimationFrame(() => {
      document.querySelectorAll(`.bars-wrap[data-id="${CSS.escape(id)}"]`).forEach(el => {
        el.classList.add('shimmer');
        setTimeout(() => el.classList.remove('shimmer'), 800);
        if (next === 3) burstAt(el);
      });
    });
  }
}
function toggle(k, v){
  const a = ui[k]; const i = a.indexOf(v);
  if (i>=0) a.splice(i,1); else a.push(v);
  render();
}
function setStage(s){
  if (s === 'orbit') s = 'cube';
  ui.stage = s;
  if (s !== 'cube') ui.show2d = false;
  ui._sheetOpen = false;
  setDrawer(false);
  if (s !== 'cube') disposePlayer();
  render();
}
function setPalette(id){
  if (!COMBO_BY[id]) return;
  ui.palette = id;
  applyTheme();
  render();
}
function setMode(m){
  if (m === 'random') m = 'sets';
  ui.mode = m;
  ui.sort = 'coll';
  if (m === 'all'){ ui.ocll = []; ui.coll = []; }
  if (m === 'sets') ensureSetsDefaults();
  setDrawer(false);
  disposePlayer();
  render();
}
function pickOcll(o){
  if (ui.mode === 'sets'){
    ui.ocll = [o];
    const sets = COLLS.filter(k => k.startsWith(o+'-'));
    ui.coll = sets[0] ? [sets[0]] : [];
    const first = BASE_ORDER.find(c => c.coll === ui.coll[0]);
    if (first) ui.cur = first.id;
  } else {
    const i = ui.ocll.indexOf(o);
    if (i>=0) ui.ocll.splice(i,1); else ui.ocll.push(o);
  }
  disposePlayer();
  render();
}
function pickColl(k){
  if (ui.mode !== 'sets'){
    ui.mode = 'sets';
    ui.sort = 'coll';
    ui.ocll = [k.split('-')[0]];
  }
  ui.coll = [k];
  if (!ui.cur || !BYID[ui.cur] || BYID[ui.cur].coll !== k){
    const first = BASE_ORDER.find(x => x.coll === k);
    if (first) ui.cur = first.id;
  }
  disposePlayer();
  render();
}
function step(d){
  if (!LIST.length) return;
  const i = LIST.indexOf(curCase());
  ui.cur = LIST[(i + d + LIST.length) % LIST.length].id;
  disposePlayer();
  render();
}
function stepSet(d){
  const c = curCase(); if (!c) return;
  const pool = (ui.mode === 'sets' && ui.ocll[0])
    ? COLLS.filter(k => k.startsWith(ui.ocll[0]+'-'))
    : COLLS.filter(k => !ui.ocll.length || ui.ocll.includes(k.split('-')[0]));
  if (!pool.length) return;
  const ns = pool[(pool.indexOf(c.coll) + d + pool.length) % pool.length];
  if (ui.mode === 'sets') ui.coll = [ns];
  const inSet = BASE_ORDER.filter(x => x.coll === ns);
  ui.cur = (inSet.find(x => x.id === ui.cur) || inSet[0] || c).id;
  disposePlayer();
  render();
}
function randomJump(){ /* random mode removed */ }
function practiceSet(id, opts){
  const c = BYID[id]; if (!c) return;
  opts = opts || {};
  ui.cur = id;
  if (ui.mode !== 'random'){
    ui.mode = 'sets';
    ui.sort = 'coll';
    ui.ocll = [c.ocll];
    ui.coll = [c.coll];
  }
  if (opts.openSheet) ui._sheetOpen = true;
  if (!opts.keepStage) setDrawer(false);
  const keepPlayer = opts.keepStage && ui.stage === 'cube' && player && player._id === id;
  if (!keepPlayer) disposePlayer();
  render();
  if (opts.openSheet && ui.stage === 'sheet'){
    $('sheetPanel')?.classList.add('on');
    $('scrim')?.classList.add('on');
  }
}

function setDrawer(open){
  const a = $('sidebar'), b = $('drawerBackdrop');
  if (a) a.classList.toggle('open', !!open);
  if (b) b.hidden = !open;
  document.body.classList.toggle('drawer-open', !!open);
}
function exportJSON(){
  const blob = new Blob([JSON.stringify({app:'zbll-trainer', version:1, exported:new Date().toISOString(), status, byView: viewIndex()}, null, 1)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'zbll-progress.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
}

document.addEventListener('mousedown', e => {
  if (e.target.closest('button,.btnlike') && !e.target.closest('select,input')) e.preventDefault();
  if (!e.target.closest('select,input,textarea,summary')) { try { document.body.focus({preventScroll:true}); } catch(_){} }
});
document.addEventListener('click', e => {
  const t = e.target.closest('#btnMenu,#btnCloseDrawer,#drawerBackdrop,[data-k],[data-v],[data-l],[data-open],[data-clear],[data-mode],[data-stage],[data-ocll],[data-coll],[data-pal],[data-sheet],#btnExport,#btnHelp,#scrim');
  if (t && t.id === 'btnMenu'){ setDrawer(!$('sidebar').classList.contains('open')); return; }
  if (t && (t.id === 'btnCloseDrawer' || t.id === 'drawerBackdrop')){ setDrawer(false); return; }
  if (!t) { if (e.target.id === 'help') $('help').hidden = true; return; }
  if (t.id === 'scrim'){ closeSheet(); return; }
  if (t.dataset.l){ e.stopPropagation(); setStatus(t.closest('.bars-wrap').dataset.id, +t.dataset.l); return; }
  if (t.dataset.mode) return setMode(t.dataset.mode);
  if (t.dataset.stage) return setStage(t.dataset.stage);
  if (t.dataset.pal) return setPalette(t.dataset.pal);
  if (t.dataset.ocll) return pickOcll(t.dataset.ocll);
  if (t.dataset.coll) return pickColl(t.dataset.coll);
  if (t.dataset.k) return toggle(t.dataset.k, t.dataset.k === 'status' ? +t.dataset.v : t.dataset.v);
  if (t.dataset.clear){ e.preventDefault(); ui[t.dataset.clear] = []; return render(); }
  if (t.dataset.sheet){ openSheet(t.dataset.sheet); return; }
  if (t.dataset.open){ practiceSet(t.dataset.open, {keepStage:true}); return; }
  if (t.id === 'btnExport') return exportJSON();
  if (t.id === 'btnHelp'){ const el = $('help'); if (el) el.hidden = !el.hidden; return; }
});
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) { e.target.blur(); }
  const k = e.key;
  if (k === '?' ) { $('help').hidden = !$('help').hidden; e.preventDefault(); return; }
  if (k === 'Escape') { $('help').hidden = true; setDrawer(false); closeSheet(); return; }
  if (k === ' ' ){
    e.preventDefault();
    if (ui.stage === 'cube') $('l6play')?.click();
    return;
  }
  if (k === 'v' || k === 'V'){
    if (ui.stage === 'cube'){ setFlatView(!ui.show2d); }
    e.preventDefault(); return;
  }
  if (k === 'ArrowRight' && e.shiftKey) { step(1); e.preventDefault(); return; }
  if (k === 'ArrowLeft' && e.shiftKey) { step(-1); e.preventDefault(); return; }
  if (k === 'ArrowRight'){
    if (ui.stage === 'cube' && player) player.stepBy(1, markAlg);
    else step(1);
    e.preventDefault(); return;
  }
  if (k === 'ArrowLeft'){
    if (ui.stage === 'cube' && player) player.stepBy(-1, markAlg);
    else step(-1);
    e.preventDefault(); return;
  }
  if (k === 'ArrowDown') { step(1); e.preventDefault(); return; }
  if (k === 'ArrowUp') { step(-1); e.preventDefault(); return; }
  if (k === '1' || k === '2' || k === '3') { setStatus(ui.cur, +k); e.preventDefault(); return; }
});
const fileImport = $('fileImport');
if (fileImport) fileImport.addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const j = JSON.parse(await f.text()); status = {}; applyIncoming(j.status || j, j.byView); save(); render(); alert(`Imported status for ${Object.keys(status).length} cases.`);
  } catch(err){ alert('Could not read that file: ' + err.message); }
  e.target.value = '';
});

/* sheet swipe */
document.addEventListener('pointerup', e => {
  /* handled in renderSheet via click on rows / scrim */
});

(function swipeNav(){
  const el = $('primary'); if (!el) return;
  let start = null;
  el.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return;
    if (e.target.closest('button,a,input,select,details,aside,canvas,.blk,.pill,.barhit,.coll-icon,.ocll-btn,.sheet-panel,.alg-band')) return;
    const t = e.touches[0]; start = {x:t.clientX,y:t.clientY,t:Date.now()};
  }, {passive:true});
  el.addEventListener('touchend', e => {
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x, dy = t.clientY - start.y, dt = Date.now() - start.t;
    start = null;
    if (dt > 700 || Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    step(dx < 0 ? 1 : -1);
  }, {passive:true});
})();

const COLOR = {y:'#FFE600',w:'#FFFFFF',g:'#00B844',b:'#0060E8',o:'#FF7A00',r:'#E0202A'};
window.__zbll = {
  get storageOK(){return STORAGE_OK}, chunkAlg, blocksOf, fmtMove,
  get list(){return LIST}, get ui(){return ui}, get status(){return status},
  saveNow, viewKey, applyIncoming, CASE_ID_RE, canSync, pullIfEmpty, pushProgress,
  practiceSet, setMode, setStage, setPalette, render, COLOR,
  get player(){ return player; }, get cur(){ return curCase(); },
  onBlockTap, markAlg
};

window.__zbll.ready = (async function boot(){
  const restored = await pullIfEmpty();
  if (restored) save();
  render();
  try { document.body.focus({preventScroll:true}); window.focus(); } catch(_){}
  if (!STORAGE_OK) { const n = document.createElement('div'); n.className = 'storenote'; n.textContent = 'Progress can’t be saved in this viewer (storage blocked). Open the file in a browser tab, or use Export.'; document.body.appendChild(n); }
  return true;
})();
})();
