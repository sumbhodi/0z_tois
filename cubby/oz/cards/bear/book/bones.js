







async function bookData(){
  const B = window.BOOK || {};
  if (B.data) return B.data;
  const get = async n => { const r = await fetch(n, {cache: 'no-store'}); if (!r.ok) throw new Error(n + ' → ' + r.status); return r.json(); };
  const packs = {}, mines = {};
  for (const s of (B.scope || [])) {
    try { packs[s] = await get('pack-' + s + '.json'); } catch (e) { packs[s] = null; }
    try { mines[s] = await get('mine-' + s + '.json'); } catch (_) { mines[s] = null; }
  }
  const dress = s => { const p = packs[s]; if (!p) return null; const m = mines[s] || {}; const ov = m.cards || {};
    const cards = (p.cards || []).map(c => Object.assign({}, c, ov[c.id] || {}));
    return Object.assign({}, p, {cards, addendum: m.addendum || null, prep: m.prep || null, mycode: m.mycode || null, transcripts: m.transcripts || null, degree: m.degree || null}); };   
  const D = B.combined ? combine(B, (B.own || []).map(dress).filter(Boolean)) : (dress((B.own || [])[0]) || {cards: [], items: [], modules: [], anchors: []});
  Object.assign(D, {slug: B.slug, share: !!B.share, strip: !!B.strip, sibling: B.sibling || null,
                    code: B.code || D.code || '', term: B.term || D.term || '', course: B.course || D.course || '', desc: B.desc || D.desc || ''});
  D.scopePacks = (B.scope || []).filter(s => !(B.own || []).includes(s)).map(dress).filter(Boolean);
  D.missing = (B.scope || []).filter(s => !packs[s]);
  return D;
}
function combine(B, packs){
  
  
  
  const seen = new Set(), cards = [], items = [], gradingOf = {};
  packs.forEach(p => {
    gradingOf[p.slug] = p.grading || null; const ren = {};
    (p.cards || []).forEach(c => { c = Object.assign({}, c, {cls: p.slug, clsname: p.clsname || p.slug}); if (seen.has(c.id)) { ren[c.id] = c.id + '-' + p.slug; c.id = ren[c.id]; } seen.add(c.id); cards.push(c); });
    (p.items || []).forEach(it => items.push(Object.assign({}, it, {cls: p.slug, clsname: p.clsname || p.slug, card: it.card ? (ren[it.card] || it.card) : it.card,
                                                                     module: (p.clsname || p.slug) + ' · ' + (it.module || 'no module')})));
  });
  items.sort((a, b) => ((a.due || '9999') + (a.time || '23:59')).localeCompare((b.due || '9999') + (b.time || '23:59')) || String(a.clsname).localeCompare(String(b.clsname)));
  const modules = [...new Set(items.map(i => i.module).filter(Boolean))];
  
  
  return {cards, items, modules, anchors: (packs[0] || {}).anchors || [], gradingOf, combined: true, grading: null, syllabus: null,
          addendum: null, prep: null, mycode: null, degree: null, class: B.class || '', course: B.course || '',
          extras: packs.map(p => ({clsname: p.clsname || p.slug, addendum: p.addendum || null, prep: p.prep || null, mycode: p.mycode || null}))};
}

(async () => {
const DATA = await bookData();

window.__book = () => ({DATA, store, ui, Vault, entries, byKey, findSearch, markRow, markSet, transcriptSearch, go});   













const PRON = c => ({she:'the teacher', her:'the teacher’s', hers:'the teacher’s'});
const labelsFor = c => { const P = PRON(c); return {sheet:'the sheet — the whole lesson, raw',concepts:'concepts new',glossary:'glossary',python:'diff from python — or same',gotchas:'gotchas — what ' + P.she + ' stresses',use:'use — just code',art:'art',notes:'my notes',test:'the test, graded — ' + P.her + ' questions, your answers',lab:'the lab, translated — ' + P.her + ' steps, where it goes, the tools in order'}; };
const LABELS = labelsFor(null);   
const KEY = 'psu:' + DATA.slug;













const Vault = {
  road: location.protocol === 'notes:' ? null : false,     
  read(k){ try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch(_) { return null; } },
  mirror(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(_) {} },
  async ping(){ if (this.road !== null) return this.road; try { const r = await fetch('state/_ping', {cache: 'no-store'}); this.road = r.ok && (await r.text()) === 'ok'; } catch(_) { this.road = false; } return this.road; },
  async pull(k){ if (!(await this.ping())) return undefined; try { const r = await fetch('state/' + k, {cache: 'no-store'}); if (r.status === 404) return null; if (!r.ok) return undefined; return await r.json(); } catch(_) { return undefined; } },
  push(k, v){ this.mirror(k, v); if (!this.road) return; fetch('state/' + k, {method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(v)}).catch(() => {}); },
  merge(file, local){ const out = Object.assign({}, local || {}); for (const k in (file || {})) out[k] = file[k]; return out; },
  boxes: {},
  box(k){ if (!this.boxes[k]) this.boxes[k] = this.read(k) || {}; return this.boxes[k]; },
  async settle(render){
    if (!(await this.ping())) return;
    let changed = false;
    for (const k of Object.keys(this.boxes)) {
      const mine = this.boxes[k], file = await this.pull(k);
      if (file === undefined) continue;                                             
      if (file === null) { if (Object.keys(mine).length) this.push(k, mine); continue; }   
      const merged = this.merge(file, mine);
      if (JSON.stringify(merged) !== JSON.stringify(mine)) { for (const x of Object.keys(mine)) delete mine[x]; Object.assign(mine, merged); this.mirror(k, mine); changed = true; }
      if (JSON.stringify(merged) !== JSON.stringify(file)) this.push(k, merged);   
    }
    if (changed && render) render();
  }
};

function routed(suffix){
  if (!DATA.combined) return Vault.box(KEY + suffix);
  const sub = k => Vault.box('psu:' + ((byKey[k] || {}).cls || DATA.slug) + suffix);
  return new Proxy({}, { get: (_, k) => typeof k === 'string' ? sub(k)[k] : undefined,
                         set: (_, k, v) => { sub(k)[k] = v; return true; },
                         has: (_, k) => typeof k === 'string' && k in sub(k),
                         deleteProperty: (_, k) => { delete sub(k)[k]; return true; } });
}
const persist = suffix => () => { for (const k of Object.keys(Vault.boxes)) { const sfx = (k.match(/:(notes|clock)$/) || [''])[0]; if (sfx === suffix) Vault.push(k, Vault.boxes[k]); } };
let store = routed(''); const save = persist('');




const st = k => store[k] || {status:'open', score:'', of:''};

let ui = {tab:'all', sel:null, x:{'syllabus':1,'g:module':1}, dopen:{}, nav:1};
try { const u = JSON.parse(localStorage.getItem(KEY + ':ui') || 'null'); if (u && u.x) ui = Object.assign(ui, u); } catch(_) {}
const saveUi = () => { try { localStorage.setItem(KEY + ':ui', JSON.stringify(ui)); } catch(_){} };




let notesLocal = routed(':notes'); const saveNotes = persist(':notes');   

const esc = s => String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');





























const NOTE_TAIL = /^(?:\s*(?:\/\*(?:(?!\*\/)[\s\S])*\*\/|<!--(?:(?!-->)[\s\S])*-->))+\s*(?:\/\/.*)?$/;   
const scanLine = ln => {
  let q = '', depth = 0, cut = -1; const tag = /^\s*</.test(ln);
  for (let i = 0; i < ln.length; i++) {
    const ch = ln[i];
    if (q) { if (ch === '\\') i++; else if (ch === q) q = ''; continue; }
    if (ch === '\\') { i++; continue; }
    if (ch === '"' || ch === '`') { q = ch; continue; }
    if (ch === "'") { if (tag ? /=\s*$/.test(ln.slice(0, i)) : !(/\w/.test(ln[i - 1] || '') && /\w/.test(ln[i + 1] || ''))) q = ch; continue; }
    const two = ln.slice(i, i + 2), four = ln.slice(i, i + 4), lead = ln.slice(0, i);
    if (!lead.trim()) {   
      if (two === '//') return {cut: -1, depth};
      if (two === '/*' || four === '<!--') { const e = ln.indexOf(two === '/*' ? '*/' : '-->', i + (two === '/*' ? 2 : 4)); if (e < 0) return {cut: -1, depth}; i = e + (two === '/*' ? 1 : 2); continue; }
    }
    if (two === '//') {
      if (ln[i - 1] === '/' || (ln[i - 1] === ':' && /[A-Za-z]$/.test(lead.slice(0, -1)) && /\S/.test(ln[i + 2] || '')) || /url\(\s*$/i.test(lead)) { i++; continue; }   
      cut = i; break;
    }
    if ((two === '/*' || four === '<!--') && NOTE_TAIL.test(ln.slice(i))) { cut = i; break; }
    if (two === '/*') { const e = ln.indexOf('*/', i + 2); if (e >= 0) { i = e + 1; continue; } }   
    if (ch === '{') depth++; else if (ch === '}') depth--;
  }
  return {cut, depth};
};
const trailCut = ln => scanLine(ln).cut;
const liftLine = ln => {
  ln = String(ln == null ? '' : ln); const k = trailCut(ln); if (k < 0) return esc(ln);
  const ind = (ln.match(/^\s*/) || [''])[0];
  return `<span class="lift">${esc(ind + ln.slice(k).trim())}</span>\n${esc(ln.slice(0, k).replace(/\s+$/, ''))}`;
};
const codeHtml = s => String(s == null ? '' : s).split('\n').map(liftLine).join('\n');









const notesOf = t => String(t).replace(/^\s*(\/\*+|\*+\/|\*(?!\/)|\/\/+|<!--)\s?/, '').replace(/\s*(\*+\/|-->)\s*$/, '')
  .replace(/\s*(\*+\/|-->)\s*(\/\*+|<!--|\/\/+)\s*/g, ' · ').replace(/\s*[─━═=-]{4,}\s*$/, '').trim();   






































const DOC = /^\/\*\*(?![*\/])/;   
function splitPieces(src){
  const L = String(src == null ? '' : src).split('\n');
  const out = []; let cur = {before: [], code: [], after: []}, block = '', bind = '', doc = false, tb = false, depth = 0;
  const push = () => { while (cur.code.length && !cur.code[cur.code.length - 1].t.trim()) cur.code.pop(); if (cur.before.length || cur.code.length || cur.after.length) out.push(cur); cur = {before: [], code: [], after: []}; };
  const odd3 = ln => (ln.match(/"{3}/g) || []).length % 2 === 1;   
  const code = (i, ln) => { const s = scanLine(ln); depth += s.depth; run = null;
    if (s.cut >= 0) { cur.code.push({i, t: ln.slice(0, s.cut).replace(/\s+$/, '')}); cur.after.push({i, line: ln.slice(0, s.cut).trim(), t: notesOf(ln.slice(s.cut))}); }
    else cur.code.push({i, t: ln}); };
  let run = null;   
  const opens = i => { const c = cur.code[cur.code.length - 1]; return !!c && c.i === i - 1 && /\{\s*$/.test(c.t); };
  const closes = i => { for (let j = i + 1; j < L.length; j++) { const x = L[j].trim(); if (!x || /^(\/\/|\/\*|\*|<!--)/.test(x)) continue; return x[0] === '}'; } return false; };
  const note = (i, ln, shared) => {
    if (run == null) run = depth > 0 && (opens(i) || closes(i)) ? 'keep' : 'cut';
    if (run === 'keep') { cur.code.push({i, t: ln}); return; }
    if (cur.code.some(c => c.t.trim())) push(); const n = notesOf(ln); if (n) cur.before.push({i, t: n, shared}); };
  let bare = true, open = '';
  for (const ln of L) { const t = ln.trim(); if (!t) continue;
    if (open) { const e = t.indexOf(open); if (e < 0) continue; const rest = t.slice(e + open.length).trim(); open = ''; if (!rest || rest.startsWith('//') || NOTE_TAIL.test(rest)) continue; bare = false; break; }
    if (t.startsWith('//') || NOTE_TAIL.test(t)) continue;
    if (t.startsWith('/*') && !t.includes('*/', 2)) { open = '*/'; continue; }
    if (t.startsWith('<!--') && !t.includes('-->', 4)) { open = '-->'; continue; }
    bare = false; break; }
  if (bare) { L.forEach((ln, i) => { if (ln.trim() || cur.code.length) code(i, ln); }); push(); return out; }
  L.forEach((ln, i) => {
    if (tb) { run = null; cur.code.push({i, t: ln}); if (odd3(ln)) tb = false; return; }
    if (doc) { run = null; cur.code.push({i, t: ln}); if (ln.includes('*/')) doc = false; return; }
    let t = ln.trim();
    if (block) { const e = ln.indexOf(block); if (e < 0) return note(i, ln);
      const end = e + block.length; block = ''; const rest = ln.slice(end); if (run === 'keep') return code(i, ln);   
      note(i, ln.slice(0, end), !!rest.trim()); if (!rest.trim()) return;
      ln = bind + rest.trim(); t = ln.trim(); }   
    else if (DOC.test(t)) { if (!t.includes('*/', 3)) { doc = true; run = null; cur.code.push({i, t: ln}); return; } }   
    else if (t.startsWith('//') || NOTE_TAIL.test(t)) return note(i, ln);
    else if (t.startsWith('/*') && !t.includes('*/', 2)) { block = '*/'; bind = ln.match(/^\s*/)[0]; return note(i, ln); }
    else if (t.startsWith('<!--') && !t.includes('-->', 4)) { block = '-->'; bind = ln.match(/^\s*/)[0]; return note(i, ln); }
    if (!t) { run = null; if (cur.code.length) cur.code.push({i, t: ''}); return; }
    code(i, ln); if (odd3(ln)) tb = true;
  });
  if (!cur.code.length && cur.before.length && out.length) { const p = out[out.length - 1]; cur.before.forEach(n => p.after.push({i: n.i, line: '', t: n.t, own: true})); cur = {before: [], code: [], after: []}; }
  push(); return out;
}










const STEP = /\[step \d+\]/;

function piecesHtml(src, idOf, cls){
  const id = i => { const v = idOf ? idOf(i) : ''; return v ? ` id="${esc(v)}"` : ''; };
  const P = splitPieces(src), nb = P.filter(p => p.code.length).length; let k = 0;
  return `<div class="pieces${cls ? ' ' + cls : ''}">` + P.map(p => {
    const live = p.code.filter(c => c.t.trim()); const cut = live.length ? Math.min(...live.map(c => c.t.match(/^\s*/)[0].length)) : 0;
    const lit = new Set(p.after.filter(n => !n.own && STEP.test(n.t)).map(n => n.i)), one = live.length === 1;
    const cols = w => [...w].reduce((n, ch) => ch === '\t' ? n + 4 - n % 4 : n + 1, 0);   
    const line = c => { const s = c.t.slice(cut), ind = s.match(/^\s*/)[0]; return `<span class="ln${lit.has(c.i) ? ' lstep' : ''}" style="--i:${cols(ind)}"${id(c.i)}>${ind ? `<span class="hgi">${ind}</span>` : ''}<span class="hgc">${esc(s.slice(ind.length))}</span></span>`; };
    const head = live.find(c => !/^\s*(package |import |\/\*|\*|@\w+\s*$)/.test(c.t)) || live[0];   
    const label = () => esc(`copy ${nb > 1 ? `box ${++k} of ${nb}` : 'the box'}: ${clip(head ? head.t.trim() : '', 40)}`).replace(/"/g, '&quot;');
    return `<div class="piece${p.before.some(n => STEP.test(n.t)) ? ' lstep' : ''}">` + p.before.map(n => `<div class="pn ln"${n.shared ? '' : id(n.i)}>${esc(n.t)}</div>`).join('')
      + (p.code.length ? `<div class="pbox"><pre>${p.code.map(line).join('\n')}</pre><div class="pbar"><button class="pcopy" data-pcopy aria-label="${label()}">copy the box</button></div></div>` : '')
      + (p.after.length ? `<ul class="pafter">${p.after.map(n => n.own ? `<li class="own ln"${id(n.i)}>${esc(n.t)}</li>` : `<li>${one ? '' : `<code>${esc(clip(n.line, 32))}</code> — `}${esc(n.t)}</li>`).join('')}</ul>` : '') + '</div>';
  }).join('') + '</div>';
}




const cleanCode = src => splitPieces(src).filter(p => p.code.length).map(p => p.code.map(c => c.t).join('\n')).join('\n\n');   

const today = new Date().toISOString().slice(0,10);
const CHEV = '<svg class="chev" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const TICK = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 6.5l3 3 5-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CAL = '<svg viewBox="0 0 18 18" aria-hidden="true"><rect x="1.5" y="3" width="15" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M1.5 7h15M6 1.5v3M12 1.5v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><rect x="4" y="9" width="3" height="2.5" fill="currentColor"/><rect x="8" y="9" width="3" height="2.5" fill="currentColor"/><rect x="12" y="9" width="2.5" height="2.5" fill="currentColor"/></svg>';
const CLOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 1.5h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path class="hand" d="M8 9V5.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';



const cardById = Object.fromEntries(DATA.cards.map(c => [c.id, c]));
const entries = DATA.items.map((it, i) => { const card = it.card ? cardById[it.card] : null; return {...it, i, card, key: card ? card.id : 'item:' + it.title}; });
const byKey = Object.fromEntries(entries.map(e => [e.key, e]));
const sylCard = DATA.syllabus ? cardById[DATA.syllabus] : null;
const inTab = e => ui.tab==='all' ? true : ui.tab==='open' ? st(e.key).status==='open' : st(e.key).status!=='open';


const TYPES = ['quizzes', 'labs & practice', 'assignments', 'tests', 'discussions & surveys'];
function typeOf(e){
  const t = e.title;
  if (/\b(exam|final\b|midterm|test)\b/i.test(t) && !/prep quiz|summary quiz|module \d quiz/i.test(t)) return 'tests';
  if (e.type === 'Discussion' || /survey|discussion|pair up|pair-up|reflection|jamboree|who are we|this is me|extra credit/i.test(t)) return 'discussions & surveys';
  if (e.kind === 'lab') return 'labs & practice';
  if (e.kind === 'assignment') return 'assignments';
  return 'quizzes';
}


const when = e => e.do_by || e.due || '9999';
const byDue = (a, b) => when(a).localeCompare(when(b)) || a.i - b.i;


const modBlocks  = DATA.modules.map(m => ({key:'mod:'+m, title:m, rows: entries.filter(e => e.module === m)}));
const typeBlocks = TYPES.map(t => ({key:'type:'+t, title:t, rows: entries.filter(e => typeOf(e) === t).slice().sort(byDue)})).filter(b => b.rows.length);
const runRows    = entries.slice().sort(byDue);
const SYL_ROUTES = [['raw','the syllabus, raw'],['tldr','tl;dr'],['gotchas','gotchas'],['grade','what makes your grade'],['map','the map'],['marks','marks — import / export']];

const late = e => e.due && e.due < today && st(e.key).status === 'open';
const mmss = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s/60); return m + ':' + String(s%60).padStart(2,'0'); };
const badge = e => { const s=st(e.key);
  if(s.status==='done') return '<span class="st badge-done">'+TICK+' '+(s.score!==''?esc(s.score)+(s.of!==''?'/'+esc(s.of):''):'done')+(s.secs?' · '+mmss(s.secs):'')+'</span>';
  if(s.status==='turned') return '<span class="st badge-turned">⇡ in</span>';
  return '<button class="qd" data-qd="'+esc(e.key)+'" title="done — then enter your score">'+TICK+'</button>'; };
const leafHtml = (e, d, n) => `<div class="nr leaf ${e.key===ui.sel?'on':''} ${e.card?'':'dim'} ${late(e)?'late':''}" style="--d:${d}" data-sel="${esc(e.key)}">${n!=null?`<span class="num">${n}</span>`:'<span class="spacer"></span>'}<span class="t" title="${esc(e.title).replace(/"/g, '&quot;')}">${esc(e.title)}<span class="kindtag">${e.kind}</span></span><span class="due">${e.due?esc(e.due.slice(5)):''}</span>${badge(e)}</div>`;
const isX = k => !!ui.x[k];
const nodeHtml = (key, title, count, d, selKey) => `<div class="nr node ${isX(key)?'open':''} ${selKey===ui.sel?'on':''}" style="--d:${d}" data-x="${esc(key)}" data-sel="${esc(selKey)}">${CHEV}<span class="t">${esc(title)}</span><span class="n">${count}</span></div>`;
function renderNav(){
  const n = t => t==='all'?entries.length : entries.filter(e => t==='open' ? st(e.key).status==='open' : st(e.key).status!=='open').length;
  document.getElementById('chips').innerHTML = ['all','open','done'].map(t => `<button class="btn ${ui.tab===t?'on':''}" data-tab="${t}">${t}<span class="n">${n(t)}</span></button>`).join('')
    
    ;
  
  { const cb = document.querySelector('#navbar [data-cal]'); if (cb) { cb.classList.toggle('on', ui.sel === 'calendar'); cb.setAttribute('aria-pressed', ui.sel === 'calendar' ? 'true' : 'false'); } }
  let h = '';
  if (!DATA.combined) h += `<div class="nr node ${isX('syllabus')?'open':''} ${ui.sel==='syllabus'?'on':''}" style="--d:0" data-x="syllabus" data-sel="syllabus">${CHEV}<span class="t">syllabus</span><span class="n">${sylCard?'':'not pasted yet'}</span></div>`;   
  if (isX('syllabus') && !DATA.combined) h += SYL_ROUTES.filter(([k]) => sylCard || k === 'map' || k === 'marks').map(([k,t]) => `<div class="nr leaf" style="--d:1" data-sel="syllabus" data-drawer="${k}"><span class="spacer"></span><span class="t">${esc(t)}</span></div>`).join('');
  if (DATA.addendum) {   
    h += `<div class="nr node ${isX('addendum')?'open':''} ${ui.sel==='addendum'?'on':''}" style="--d:0" data-x="addendum" data-sel="addendum">${CHEV}<span class="t">${esc(DATA.addendum.name)}</span><span class="n">${DATA.addendum.sections.length} files${DATA.addendum.glossary ? ' + glossary' : ''}</span></div>`;
    if (isX('addendum')) {
      h += DATA.addendum.sections.map(sec => `<div class="nr leaf" style="--d:1" data-sel="addendum" data-adview="files" data-drawer="${esc(sec.key)}"><span class="spacer"></span><span class="t">${esc(sec.title)}</span></div>`).join('');
      if (DATA.addendum.glossary) h += AD_VIEWS.slice(1).map(([k, t]) => `<div class="nr leaf" style="--d:1" data-sel="addendum" data-adview="${k}"><span class="spacer"></span><span class="t">glossary · ${t}</span></div>`).join('');
    }
  }
  if (DATA.mycode) h += `<div class="nr node ${ui.sel==='mycode'?'on':''}" style="--d:0" data-sel="mycode"><span class="spacer"></span><span class="t">${esc(DATA.mycode.name)}</span><span class="n">${DATA.mycode.files.length} files</span></div>`;
  if (DATA.prep) h += `<div class="nr node ${ui.sel==='prep'?'on':''}" style="--d:0" data-sel="prep"><span class="spacer"></span><span class="t">${esc(DATA.prep.name)}</span><span class="n">${DATA.prep.topics.length} topics</span></div>`;
  if (DATA.transcripts) h += `<div class="nr node ${ui.sel==='transcripts'?'on':''}" style="--d:0" data-sel="transcripts"><span class="spacer"></span><span class="t">transcripts</span><span class="n">${DATA.transcripts.list.length}</span></div>`;   
  h += `<div class="nr node ${ui.sel==='find'?'on':''}" style="--d:0" data-sel="find"><span class="spacer"></span><span class="t">find · the whole semester</span><span class="n">press /</span></div>`;
  
  const blocks = (list, groupKey, label) => {
    const shown = list.map(b => ({...b, rows: b.rows.filter(inTab)})).filter(b => b.rows.length);
    h += `<div class="nr grp ${isX(groupKey)?'open':''}" style="--d:0" data-x="${groupKey}">${CHEV}<span class="t">${label}</span><span class="n">${shown.length}</span></div>`;
    if (!isX(groupKey)) return;
    for (const b of shown) { h += nodeHtml(b.key, b.title, b.rows.length, 1, b.key); if (isX(b.key)) h += b.rows.map(e => leafHtml(e, 2)).join(''); }
  };
  blocks(modBlocks, 'g:module', 'by module');
  blocks(typeBlocks, 'g:type', 'by assignment');
  const run = runRows.filter(inTab);
  h += `<div class="nr grp ${isX('g:run')?'open':''}" style="--d:0" data-x="g:run">${CHEV}<span class="t">speed run</span><span class="n">${run.length}</span></div>`;
  if (isX('g:run')) h += run.map((e, i) => leafHtml(e, 1, i + 1)).join('');
  document.getElementById('tree').innerHTML = h;
  const on = document.querySelector('#tree .nr.on'); if (on) on.scrollIntoView({block:'nearest'});
}

function flat(){
  const out = ['syllabus'];
  const walk = (list, groupKey) => { if (!isX(groupKey)) return; for (const b of list) { const rows = b.rows.filter(inTab); if (rows.length) out.push(b.key); if (isX(b.key)) for (const e of rows) out.push(e.key); } };
  walk(modBlocks, 'g:module'); walk(typeBlocks, 'g:type');
  if (isX('g:run')) for (const e of runRows.filter(inTab)) out.push(e.key);
  if (out.length === 1) for (const e of runRows.filter(inTab)) out.push(e.key);
  return out;
}

function reveal(key){
  const e = byKey[key]; if (!e) return;
  if (!isX('g:module') && !isX('g:type') && !isX('g:run')) ui.x['g:module'] = 1;
  if (isX('g:module')) ui.x['mod:' + e.module] = 1;
  if (isX('g:type')) ui.x['type:' + typeOf(e)] = 1;
}
function drawer(name, label, html, count){ return `<details class="dr" data-dr="${esc(name)}" ${ui.dopen[name]?'open':''}><summary>${CHEV}<span>${esc(label)}</span><span class="n">${count!=null?esc(count):''}</span></summary><div class="body">${html}</div></details>`; }


const tag = from => from ? ` <span class="kindtag">${esc(from)}</span>` : '';
function listHtml(a){ return (a&&a.length)?'<ul>'+a.map(x=>`<li>${typeof x === 'string' ? esc(x) : esc(x.t) + tag(x.from)}</li>`).join('')+'</ul>':''; }
function pairsHtml(a){ return (a&&a.length)?'<table class="pairs"><tbody>'+a.filter(p=>p.length>=2).map(p=>`<tr><td class="k">${esc(p[0])}</td><td>${esc(p[1])}${tag(p[2])}</td></tr>`).join('')+'</tbody></table>':''; }












function filesOf(c){ const own = c ? (c.files && c.files.length ? c.files.filter(f => typeof f.code === 'string') : (c.file && c.file.code ? [c.file] : [])) : []; return own.length || !c || !c.file_from ? own : filesOf(cardById[c.file_from]); }
const assetsOf = c => (c && c.files ? c.files.filter(f => f.src) : []);   
function fileOf(c){ return filesOf(c)[0] || null; }
function pinOf(fs, at){ const hits = []; fs.forEach(f => String(f.code).split('\n').forEach((l, i) => { if (l.includes(at)) hits.push({f, n: i + 1}); })); return hits.length === 1 ? hits[0] : null; }
function stopAt(fs, st){ if (st.in) fs = fs.filter(f => f.name === st.in);   
  const a = st.at ? pinOf(fs, st.at) : null; if (!a) return null; const b = st.to ? pinOf(fs, st.to) : a; if (!b || b.f !== a.f || b.n < a.n) return null; return {f: a.f, r: [Math.max(1, a.n - (st.up || 0)), b.n]}; }
function fileLine(code, at){ const hits = String(code).split('\n').map((l, i) => l.includes(at) ? i + 1 : 0).filter(Boolean); return hits.length === 1 ? hits[0] : 0; }
function hangLines(lines, firstN){   
  const live = lines.filter(t => t.trim()), cutAt = live.length ? Math.min(...live.map(t => t.match(/^\s*/)[0].length)) : 0;
  const cols = w => [...w].reduce((n, ch) => ch === '\t' ? n + 4 - n % 4 : n + 1, 0);
  return lines.map((t0, i) => { const t = t0.slice(Math.min(cutAt, t0.match(/^\s*/)[0].length)), ind = t.match(/^\s*/)[0];
    return `<span class="ln"${firstN ? ` data-n="${firstN + i}"` : ''} style="--i:${cols(ind)}">${ind ? `<span class="hgi">${ind}</span>` : ''}<span class="hgc">${esc(t.slice(ind.length))}</span></span>`; }).join('\n');
}
function stopLines(code, st){ const a = st.at ? fileLine(code, st.at) : 0; if (!a) return null; const b = st.to ? fileLine(code, st.to) : a; const a2 = Math.max(1, a - (st.up || 0)); return b >= a ? [a2, b] : null; }
function walkHtml(c){
  
  const fs = filesOf(c); if (!fs.length) return ''; const f = fs[0];
  
  const shot = c.shot && c.shot.data ? `<figure class="labpic"><img src="${esc(c.shot.data)}" alt="${esc(c.shot.alt || '')}"><figcaption>what it looks like · played at build: ${esc((c.proof || {}).label || '')}</figcaption></figure>` : '';
  return shot + (c.stops || []).map(st => {
    const p = st.at ? stopAt(fs, st) : null, r = p ? p.r : null, L = p ? String(p.f.code).split('\n') : [];
    const head = `<div class="wkh">${r ? `<span class="wkref">${fs.length > 1 ? esc(p.f.name.split('/').pop()) + ' ' : ''}L${r[0]}${r[1] > r[0] ? '–' + r[1] : ''}</span>` : (st.at ? `<span class="wkref bad">no line: ${esc(st.at)}</span>` : '')}<b>${esc(st.k || '')}</b></div>`;
    const snip = r ? `<div class="pieces wf"><pre>${hangLines(L.slice(r[0] - 1, r[1]), r[0])}</pre></div>` : '';
    const use = st.use && st.use.code ? `<div class="wkuse"><div class="wkul">another use case · ${esc(st.use.label || '')}</div><div class="pieces wf"><pre>${hangLines(String(st.use.code).split('\n'), 0)}</pre></div></div>` : '';
    
    
    
    
    
    const outs = (st.out || []).map(o => `<div class="wkuse"><div class="wkul">${esc(o.label || '')}</div><div class="pieces wf"><pre>${hangLines(String(o.text || '').split('\n'), 0)}</pre></div></div>`).join('');
    const outsTwoCol = (st.out || []).map(o => { const marks = o.marks || [];   
      return `<div class="wkul">${esc(o.label || '')}</div><div class="wout">` + String(o.text || '').split('\n').map(line => {
        const m = marks.find(x => x.at && line.includes(x.at)), n = m && m.file_at ? fileLine(f.code, m.file_at) : 0;
        
        
        const ind = /^\s/.test(line), body = esc(line.trim()).replace(/([./(])/g, '$1<wbr>');
        return `<div class="wtr${m && m.skip ? ' skip' : ''}"><span class="wtk">${m ? esc(m.k || '') + (n ? ` <b>L${n}</b>` : '') : ''}</span><span class="wtl${ind ? ' ind' : ''}">${body}</span></div>`; }).join('') + `</div>`; }).join('');
    
    
    return `<div class="wk">${head}${snip}${st.t ? `<p>${esc(st.t)}</p>` : ''}${st.warn ? `<p class="wkw">⚠ ${esc(st.warn)}</p>` : ''}${use}${outs}</div>`;
  }).join('');
}

const fileWord = f => /\.(html?|css|js)$/i.test((f && f.name) || '') ? 'it runs: loaded and played at build' : 'it compiles';
function wholeFileHtml(c){
  const fs = filesOf(c); if (!fs.length) return '';
  
  const also = assetsOf(c).length ? `<div class="wfname">also in the folder, not shown: ${assetsOf(c).map(f => esc(f.name)).join(' · ')}</div>` : '';
  if (fs.length > 1) return also + fs.map(f => `<div class="wfname">${esc(f.name || '')}</div><div class="pieces wf"><div class="pbox"><pre>${hangLines(String(f.code).split('\n'), 1)}</pre><div class="pbar"><button class="pcopy" data-pcopy aria-label="copy the whole file ${esc(f.name || '')}">copy the box</button></div></div></div>`).join('');
  const f = fs[0];
  
  return also + `<div class="wfname">${esc(f.name || '')}${c.file_from ? ' · the same file as ' + esc(shortTitle((cardById[c.file_from] || {}).canvas || c.file_from)) : ''} · ${fileWord(f)}</div><div class="pieces wf"><div class="pbox"><pre>${hangLines(String(f.code).split('\n'), 1)}</pre><div class="pbar"><button class="pcopy" data-pcopy aria-label="copy the whole file ${esc(f.name || '')}">copy the box</button></div></div></div>`;
}
function useHtml(a){ return (a&&a.length)?a.map(u=>`<div class="use"><div class="uselabel">${esc(u.label)}${tag(u.from)}</div>${piecesHtml(u.code)}</div>`).join(''):''; }   









function labDoHtml(x) {
  const S = x => esc(String(x == null ? '' : x));   
  if (typeof x === 'string') return `<li>${S(x)}</li>`;
  const names = x.names ? `<table class="labnames"><tr><th>in the parallel</th><th>yours</th>${x.names.some(r => r[2]) ? '<th>what changes</th>' : ''}</tr>${x.names.map(([a, b, c]) => `<tr><td><code>${S(a)}</code></td><td><code>${S(b)}</code></td>${x.names.some(r => r[2]) ? `<td>${S(c || '')}</td>` : ''}</tr>`).join('')}</table>` : '';   
  return `<li class="labdo">${S(x.t)}${names}${x.code ? piecesHtml(x.code) : ''}${x.from ? `<div class="labfrom">${S(x.from)}</div>` : ''}</li>`;
}
function labHtml(l, W){
  if (!l || !l.steps || !l.steps.length) return '';
  W = W || PRON(null);   
  const S = x => esc(String(x == null ? '' : x)); const z = l.zip || {};
  let h = `<div class="tmeta">${S(l.note)}${l.built ? ' · built ' + S(l.built) : ''}</div>`;
  h += `<div class="labzip">${z.url ? `<a href="${S(z.url)}" target="_blank" rel="noopener">⬇ ${S(z.name || 'the starter zip')}</a>` : S(z.name)}${z.page ? ` · <a href="${S(z.page)}" target="_blank" rel="noopener">${W.her} page ↗</a>` : ''}${z.local ? ` · on disk: <code>${S(z.local)}</code>${z.on_disk ? ' ✓' : ' (not yet)'}` : ''}</div>`;
  
  
  
  
  
  if (l.uml && l.uml.art) h += `<details class="fsec" open><summary>${S(l.uml.title)}<span class="n">${S(l.uml.rows)} lines</span></summary><div class="in">${l.uml.note ? `<div class="labkv">${S(l.uml.note)}</div>` : ''}${artHtml([l.uml.art])}</div></details>`;
  
  
  const herPicTop = l.her_picture ? `<figure class="labpic"><img src="${S(l.her_picture.data)}" alt="${S(l.her_picture.alt)}"><figcaption>${S(l.her_picture.note || '')}</figcaption></figure><pre class="art" style="--cols:70;white-space:pre-wrap">${S(l.her_picture.alt)}</pre>` : '';
  
  
  
  
  
  
  
  
  const labDoLean = x => typeof x === 'string' ? (/parallel/i.test(x) ? '' : labDoHtml(x)) : ((x.names || (x.from && /parallel/i.test(x.from))) ? '' : labDoHtml(x));
  const labShort = st => { const f = String(st.her || '').split('. ')[0].trim().replace(/\.$/, ''); return f.length <= 110 ? f : f.slice(0, 107).replace(/\s+\S*$/, '') + ' …'; };
  h += `<details class="fsec" open><summary>${l.steps_label ? S(l.steps_label) : W.her + ' steps: a line each, open the one you are on'}<span class="n">${l.steps.length}</span></summary><div class="in">${herPicTop}` + l.steps.map(st => `<details class="labtodo"><summary><b>${S(st.n)}</b>${S(labShort(st))}</summary><div class="labstep"><div class="labher">${S(st.her)}</div><ul>${(st.do || []).map(labDoLean).join('')}</ul>${st.where ? `<div class="labkv"><b>where</b> ${S(st.where)}</div>` : ''}${st.why ? `<div class="labkv"><b>why</b> ${S(st.why)}</div>` : ''}</div></details>`).join('') + `</div></details>`;
  if (l.starters && l.starters.length) h += `<details class="fsec"><summary>${W.her} starters — what each file is, what you touch<span class="n">${l.starters.length}</span></summary><div class="in"><table class="pairs"><tbody>${l.starters.map(f => `<tr><td class="k">${S(f.file)}</td><td>${S(f.what)}<br><b>you:</b> ${S(f.you)}</td></tr>`).join('')}</tbody></table></div></details>`;
  
  
  if (l.topics && l.topics.steps && l.topics.steps.length) h += `<details class="fsec"><summary>${S(l.topics.label || 'topics')}<span class="n">${l.topics.steps.length}</span></summary><div class="in">` + l.topics.steps.map(st => `<div class="labstep"><div class="labh">${S(l.topics.word || 'topic')} ${S(st.n)}</div><div class="labher">${S(st.her)}</div><ul>${(st.do || []).map(labDoHtml).join('')}</ul>${st.where ? `<div class="labkv"><b>where</b> ${S(st.where)}</div>` : ''}${st.why ? `<div class="labkv"><b>why</b> ${S(st.why)}</div>` : ''}</div>`).join('') + `</div></details>`;
  
  
  
  if (l.prep && l.prep.length && DATA.prep) {
    const pts = l.prep.map(n => (DATA.prep.topics || []).find(t => t.title === n)).filter(Boolean);
    const n = pts.reduce((a, t) => a + (t.blocks || []).length, 0);
    if (pts.length) h += `<details class="fsec"><summary>${W.her} own review of these topics — ${W.her} final prep, deduped<span class="n">${pts.length} topics · ${n} blocks</span></summary><div class="in">${pts.map(t => `<h3 class="ptop">${S(t.title)}</h3>` + prepBlocksHtml(t)).join('')}</div></details>`;
  }
  
  
  const P = l.parallel; const hLean = h; h = '';   
  if (P && P.files && P.files.length) {
    const fileHtml = f => `<details class="fsec labfile" open id="labfile-${S(f.name)}"><summary>${S(f.name)}${f.test ? ' <span class="kindtag">JUnit · green at build</span>' : ''}${f.marks && f.marks.length ? ` <span class="kindtag">step${[...new Set(f.marks.map(m => m.step))].length > 1 ? 's' : ''} ${[...new Set(f.marks.map(m => m.step))].join(', ')}</span>` : ''}</summary><div class="in">${piecesHtml(f.code, i => 'labln-' + f.name + '-' + (i + 1), 'labcode')}</div></details>`;
    
    
    const cols = t => Math.max(0, ...String(t || '').split('\n').map(x => x.length));
    
    
    
    const pics = (P.pictures || []).map(x => `<figure class="labpic"><img src="${S(x.data)}" width="${S(x.w)}" alt="${S('the parallel window, ' + x.name + ': painted by the program itself at build; the map below says what is in it')}"><figcaption>${S(x.name)}</figcaption></figure>`).join('');
    const herPic = P.her_picture ? `<div style="--cols:40"><div class="labh">what ${W.hers} looks like — the picture on ${W.her} page</div><figure class="labpic"><img src="${S(P.her_picture.data)}" alt="${S(P.her_picture.alt || (W.her + ' sample window'))}"><figcaption>${S(P.her_picture.alt || '')}</figcaption></figure>${P.her_picture.note ? `<div class="labkv">${S(P.her_picture.note)}</div>` : ''}</div>` : '';
    h += `<details class="fsec" open><summary>the whole thing, in another domain — every file, complete, in ${W.her} order<span class="n">${P.files.length} files</span></summary><div class="in">${P.note ? `<div class="labkv">${S(P.note)}</div>` : ''}${P.files.map(fileHtml).join('')}${(P.data || []).map(x => `<details class="fsec labfile" open><summary>${S(x.name)} <span class="kindtag">data: the file it reads · ␣ marks a blank at the end of a line</span></summary><div class="in"><pre>${S(String(x.text).replace(/ +$/gm, m => '␣'.repeat(m.length)))}</pre></div></details>`).join('')}<div class="labout">${P.no_run ? `<div style="--cols:60"><div class="labh">no printed output</div><div class="labkv">${S(P.no_run)}</div>${P.tests_run ? `<div class="labkv">${S(P.tests_run)}</div>` : ''}</div>` : ''}<div style="--cols:${Math.max(cols(P.output), cols(P.wrote && P.wrote.text))}${P.no_run ? ';display:none' : ''}"><div class="labh">${!P.output && P.wrote ? 'it prints nothing on the screen (compiled and run at build): its output is the file below' : pics ? 'what it shows — built at build and never opened on screen; under the picture, the map of it: every setting, spelled the way the code spells it' : /^[✓✗]/.test(P.output || '') ? W.her + ' rubric, counted on it at build' : 'what it prints (compiled and run at build)'}</div>${pics}${!P.output && P.wrote ? '' : `<pre>${S(P.output)}</pre>`}${P.stderr ? `<div class="labh">what it printed to System.err (red in Eclipse's console)</div><pre>${S(P.stderr)}</pre>` : ''}${P.wrote ? `<div class="labh">the file it wrote: ${S(P.wrote.path)}</div><pre>${S(P.wrote.text)}</pre>` : ''}${P.tests_run ? `<div class="labkv">${S(P.tests_run)}</div>` : ''}</div>${P.her_output ? `<div style="--cols:${cols(P.her_output)}"><div class="labh">what ${W.hers} prints — ${W.her} Expected Output</div><pre>${S(P.her_output)}</pre>${P.her_output_note ? `<div class="labkv">${S(P.her_output_note)}</div>` : ''}</div>` : ''}${herPic}</div></div></details>`;
  }
  h += `<details class="fsec" ${P ? '' : 'open'}><summary>the tools, in order — ${P ? 'the index into the whole thing, each a proven example out of the codex' : 'parallel examples, compiled and proven at build'}<span class="n">${(l.tools || []).length}</span></summary><div class="in">` + (l.tools || []).map(t => `<div class="use"><div class="uselabel">${S(t.n)}. ${S(t.label)}${t.step ? ` <span class="kindtag">${S(l.step_word || 'step')} ${S(t.step)}</span>` : ''}${t.in ? ` <a class="labgo" href="#labln-${S(t.in.file)}-${S(t.in.line)}" data-labfile="${S(t.in.file)}" data-labline="${S(t.in.line)}">in the whole thing: ${S(t.in.file)} line ${S(t.in.line)} ↑</a>` : ''}</div>${t.same_as ? `<div class="labkv">same section as tool ${S(t.same_as)} above</div>` : piecesHtml(t.code)}<div class="labfrom">codex ${S(t.from)}${t.rules && t.rules.length ? ' · ' + t.rules.map(S).join(' · ') : ''}</div></div>`).join('') + `</div></details>`;
  
  
  { const arch = h; h = hLean;
    if (P && P.her_output) h += `<details class="fsec"><summary>${W.her} expected output<span class="n">${String(P.her_output).split('\n').length} lines</span></summary><div class="in"><pre>${S(P.her_output)}</pre>${P.her_output_note ? `<div class="labkv">${S(P.her_output_note)}</div>` : ''}</div></details>`;
    if (l.check && l.check.how) h += `<div class="labkv"><b>check</b> ${S(l.check.how)}</div>`;
    if (l.submit) h += `<div class="labkv"><b>submit</b> ${S(l.submit)}</div>`;
    if (arch) h += `<details class="fsec labarch"><summary>archive: the old notes (the same lab in another domain, and the tools)<span class="n">not needed to do the lab</span></summary><div class="in">${arch}</div></details>`; }
  
  
  return h;
}
function artHtml(a){ return (a&&a.length)?a.map(x=>`<div class="artw"><pre class="art" style="--cols:${Math.max(1, ...String(x).split('\n').map(l => l.length))}">${esc(x)}</pre></div>`).join(''):''; }   





function sheetHtml(a){ return (a&&a.length)?a.map(b=>`${b.h?`<h5 class="sh">${esc(b.h)}</h5>`:''}${b.text?`<div class="shtext">${esc(b.text)}</div>`:''}${b.code?piecesHtml(b.code):''}`).join(''):''; }
const cnt = a => (a && a.length) ? a.length : 0;
const stamp = () => { const d = new Date(); return d.getDate() + ' ' + MON[d.getMonth()]; };
function notesHtml(c){
  const mine = notesLocal[c.id] || [];
  return (c.notes && c.notes.length ? '<ul>' + c.notes.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '')
    + (mine.length ? '<ul class="mine">' + mine.map((n, i) => `<li><span class="ntext" contenteditable="true" spellcheck="false" data-ni="${i}" data-nid="${esc(c.id)}">${esc(n.t)}</span><span class="nat">${esc(n.at)}</span><button class="nx" data-nx="${i}" data-nid="${esc(c.id)}" title="remove this note">×</button></li>`).join('') + '</ul>' : '')
    + `<div class="nadd"><input id="nnew" data-nid="${esc(c.id)}" placeholder="add a note — Enter saves · yours stay in this browser" autocomplete="off"></div>`;
}
const notesCount = c => cnt(c.notes) + (notesLocal[c.id] || []).length;


function testHtml(t){
  if (!t || !t.questions || !t.questions.length) return '';
  const head = `<div class="tmeta">${t.covers ? esc(t.covers) + ' graded prep quizzes folded in · ' : ''}${t.score != null ? `score ${esc(t.score)} / ${esc(t.of)}` : ''}${t.submitted ? ` · submitted ${esc(t.submitted)}` : ''} · ${t.questions.length} questions · ${t.questions.filter(q => q.verdict !== 'Correct answer').length} to learn from</div>`;
  return head + t.questions.map(q => `<div class="tq ${q.verdict === 'Correct answer' ? 'ok' : 'miss'}"><div class="tqh"><span class="tv">${q.verdict === 'Correct answer' ? '✓' : '✗'}</span> Q${esc(q.n)}${tag(q.from)} <span class="tp">${q.pts != null ? esc(q.pts) + ' / ' + esc(q.of) : ''}</span></div><div class="tqt">${esc(q.q)}</div><ul class="topts">${(q.options || []).map(o => `<li class="${(q.picked || []).includes(o) ? 'picked' : ''} ${(q.right || []).includes(o) ? 'right' : ''}"><span class="tm">${(q.picked || []).includes(o) ? '●' : '○'}${(q.right || []).includes(o) ? ' ✔' : ''}</span> ${esc(o)}</li>`).join('')}</ul></div>`).join('');
}







const shortTitle = t => String(t || '').replace(/^\d{4} · /, '').replace(/\s*\(Lecture Prep Quiz\)\s*/, ' ').replace(/\s*\(\/[\d.]+\)\s*$/, '')
  .replace(/^Module \d+: Lecture #(\d+) - /, 'L$1 · ').replace(/^\d+ · /, '').replace(/\s*\(Module \d+, Lecture #\d+\)\s*$/, '')
  
  
  
  
  .replace(/^Video & Quiz\s*[:\-–]\s*/i, '').replace(/^Quiz\s+(?=\S)/, '').replace(/_PLO-CS-\d+\s*$/, '').trim();
function merged(c){
  if (!c || !c.covers || !c.covers.length) return c;
  const src = c.covers.map(id => cardById[id] || cardById[id + '-' + (c.cls || '')]).filter(Boolean);   
  if (!src.length) return c;
  const m = Object.assign({}, c), F = x => shortTitle(x.canvas || x.title);
  m.sheet = (c.sheet || []).concat(...src.map(x => (x.sheet && x.sheet.length) ? [{h: '◆ ' + F(x), text: '', code: ''}].concat(x.sheet) : []));
  for (const k of ['concepts', 'gotchas']) m[k] = (c[k] || []).concat(...src.map(x => (x[k] || []).map(t => ({t, from: F(x)}))));
  m.notes = (c.notes || []).concat(...src.map(x => (x.notes || []).map(t => t + ' — ' + F(x))));
  for (const k of ['glossary', 'python']) m[k] = (c[k] || []).concat(...src.map(x => (x[k] || []).filter(p => p.length >= 2).map(p => [p[0], p[1], F(x)])));
  m.use = (c.use || []).concat(...src.map(x => (x.use || []).map(u => Object.assign({}, u, {from: F(x)}))));
  m.art = (c.art || []).concat(...src.map(x => x.art || []));
  const tests = src.filter(x => x.test && x.test.questions && x.test.questions.length);
  if (tests.length) {   
    const own = (c.test && c.test.questions) || []; let score = 0, of = 0, scored = false; const qs = [];
    tests.forEach(x => { x.test.questions.forEach(q => qs.push(Object.assign({}, q, {from: F(x)}))); if (x.test.score != null) { score += x.test.score; of += x.test.of || 0; scored = true; } });
    m.test = {score: c.test && c.test.score != null ? c.test.score : (scored ? score : null), of: c.test && c.test.of != null ? c.test.of : (scored ? of : null),
              submitted: (c.test && c.test.submitted) || '', covers: tests.length, questions: own.concat(qs)};
  }
  return m;
}
















const GLOSS_TRY = null;
const glossOn = c => !GLOSS_TRY || !!(c.due && c.due >= GLOSS_TRY[0] && c.due <= GLOSS_TRY[1]);
const gNorm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();




const gAZKey = s => String(s || '').toLowerCase().replace(/^[^a-z0-9]+/, '').replace(/\s+/g, ' ').trim();
const gAZ = (rows, keyOf = r => r[0]) => rows.slice().sort((a, b) => gAZKey(keyOf(a)).localeCompare(gAZKey(keyOf(b))) || String(keyOf(a)).localeCompare(String(keyOf(b))));
const gAtoms = k => String(k || '').split(/\s+·\s+|\s+\/\s+/).map(s => s.trim()).filter(s => s.length >= 2 && s.indexOf('…') < 0 && /[A-Za-z]/.test(s));   
const gStr = x => typeof x === 'string' ? x : (x && x.t) || '';
const gText = c => [].concat(c.concepts || [], c.gotchas || [], (c.use || []).map(u => (u.label || '') + '\n' + (u.code || '')), (c.glossary || []).map(p => p[1] || '')).map(gStr).join('\n');
const gRe = a => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function gMatch(a){   
  if (/^[A-Za-z][A-Za-z0-9 \-]*[A-Za-z0-9]$/.test(a)) {
    if (a.length < 3) return null;
    
    const re = new RegExp('(^|[^A-Za-z0-9_:.#@-])' + gRe(a).replace(/ +/g, '\\s+') + '(?=$|[^A-Za-z0-9_(-])', 'gi');
    
    
    const need = /[ -]/.test(a) ? 1 : 2, re1 = new RegExp(re.source, 'i');
    const f = s => (s.match(re) || []).length >= need;
    f.once = s => re1.test(s);   
    return f;
  }
  const f = s => s.indexOf(a) >= 0; f.once = f; return f;
}
let _gIdx = null;
function glossIndex(){   
  if (_gIdx) return _gIdx;
  const order = entries.filter(e => e.card).slice().sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const home = new Map();
  
  
  const course = e => e.card.kind === 'syllabus' || /orientation/i.test(e.module || '');
  order.filter(e => !course(e)).forEach(e => (e.card.glossary || []).forEach(p => { if (p.length < 2) return;
    gAtoms(p[0]).forEach(a => { const k = gNorm(a); if (!home.has(k)) home.set(k, {atom: a, key: p[0], def: p[1], card: e.card, due: e.due || '', n: 0}); home.get(k).n++; }); }));
  const texts = order.map(e => gText(e.card)), cap = Math.max(3, texts.length / 4), atoms = [];
  home.forEach(h => { const m = gMatch(h.atom); if (!m) return; let df = 0; texts.forEach(t => { if (m(t)) df++; }); if (df <= cap) atoms.push(Object.assign(h, {m, df})); });
  return (_gIdx = {atoms});
}
function relatedRows(c){
  const own = new Set((c.glossary || []).flatMap(p => gAtoms(p[0]).map(gNorm))), cov = new Set(c.covers || []);
  const text = gText(c), seen = new Set(), rows = [];
  
  glossIndex().atoms.filter(h => h.card.id !== c.id && (h.card.cls || '') === (c.cls || '') && !cov.has(h.card.id) && !own.has(gNorm(h.atom)) && h.m(text))
    .sort((a, b) => ((c.due && a.due > c.due) - (c.due && b.due > c.due)) || a.df - b.df || a.atom.localeCompare(b.atom))   
    .forEach(h => { const k = gNorm(h.key) + '|' + h.card.id; if (seen.has(k)) return; seen.add(k);
      const con = (h.card.concepts || []).map(gStr).find(x => h.m.once(x)) || (h.card.gotchas || []).map(gStr).find(x => h.m.once(x)) || '';
      rows.push({key: h.key, def: h.def, card: h.card, n: h.n, ahead: !!(c.due && h.due && h.due > c.due), concept: con}); });
  return rows;
}
function moduleRows(c){
  const me = entries.find(e => e.card && e.card.id === c.id);
  if (!me || !me.module) return {mod: '', cards: 0, rows: []};
  
  
  const met = entries.filter(e => e.card && e.module === me.module && e.due && (!c.due || e.due <= c.due))
    .sort((a, b) => a.due.localeCompare(b.due));
  const byKey = new Map();
  met.forEach(e => (e.card.glossary || []).forEach(p => { if (p.length < 2) return; const k = gNorm(p[0]);
    if (!byKey.has(k)) byKey.set(k, {key: p[0], def: p[1], card: e.card, n: 0}); byKey.get(k).n++; }));
  
  
  return {mod: me.module, cards: met.length, rows: gAZ([...byKey.values()], r => r.key)};
}
const gName = card => shortTitle(card.canvas || card.title);
const gSrc = r => `<button type="button" class="kindtag glink" data-go="${esc(r.card.id)}" aria-label="open the card it came from: ${esc(gName(r.card))}">${esc(gName(r.card))}${r.n > 1 ? ' +' + (r.n - 1) : ''}</button>`;
const gRowsHtml = (rows, withConcept) => '<table class="pairs gb"><tbody>' + rows.map(r => `<tr><td class="k">${esc(r.key)}</td><td>${esc(r.def)} ${gSrc(r)}${r.ahead ? ' <span class="kindtag">coming up</span>' : ''}${withConcept && r.concept ? `<div class="gcon">${esc(r.concept)}</div>` : ''}</td></tr>`).join('') + '</tbody></table>';
function cardDrawers(c0){
  const c = merged(c0), L = labelsFor(c0), P = PRON(c0);   
  const rows = [['notes', notesHtml(c), notesCount(c)], ['test', testHtml(c.test), c.test && c.test.questions ? c.test.questions.length + ' q' : 0], ['lab', labHtml(c.lab, P), c.lab && c.lab.tools ? (c.lab.parallel && c.lab.parallel.files ? c.lab.parallel.files.length + ' files · ' : '') + c.lab.tools.length + ' tools' : 0], ['sheet', sheetHtml(c.sheet), cnt(c.sheet) + ' blocks'], ['concepts', listHtml(c.concepts), cnt(c.concepts)], ['glossary', pairsHtml(gAZ(c.glossary || [])), cnt(c.glossary)],   
    ...(false ? [['python', pairsHtml(c.python), cnt(c.python)]] : []), ['gotchas', listHtml(c.gotchas), cnt(c.gotchas)], ['use', useHtml(c.use), cnt(c.use)], ['art', artHtml(c.art), cnt(c.art)]];
  
  if (glossOn(c0)) {
    
    
    const rel = relatedRows(c0), mg = moduleRows(c0), gi = rows.findIndex(r => r[0] === 'glossary');
    L.related = 'related terms and concepts — borrowed from the card that taught them';
    L.modgloss = 'module glossary — met so far' + (mg.mod ? ' in ' + mg.mod : '');
    rows.splice(gi < 0 ? rows.length : gi + 1, 0,
      
      
      ['related', rel.length ? gRowsHtml(gAZ(rel.slice(0, 12), r => r.key), true) + (rel.length > 12 ? `<div class="gmore">${rel.length - 12} more; these are the rarest twelve; every term is also in find</div>` : '') : '', rel.length > 12 ? '12 of ' + rel.length : rel.length],
      ['modgloss', mg.rows.length ? gRowsHtml(mg.rows, false) : '', mg.rows.length + ' terms · ' + mg.cards + (mg.cards === 1 ? ' card' : ' cards')]);
  }
  
  if (fileOf(c0)) {   
    
    for (let i = rows.length - 1; i >= 0; i--) if (['concepts', 'gotchas', 'use'].includes(rows[i][0]) && !(rows[i][0] === 'use' && c0.lab)) rows.splice(i, 1);
    rows.unshift(['walk', walkHtml(c0), (c0.stops || []).length + ' stops']);
    
    rows.splice(1, 0, ['file', wholeFileHtml(c0), filesOf(c0).length > 1 ? filesOf(c0).length + ' files' : fileOf(c0).name || '']);   
    L.walk = 'the lesson, walked through the code';
    L.file = filesOf(c0).length > 1 ? (c0.lab ? 'the whole parallel — every file, in its package; ' : 'the whole project — every file where the lecture\'s folder puts it; ') + fileWord(fileOf(c0)) : 'the whole file — copy it, ' + fileWord(fileOf(c0));
    if (ui.dopen.walk === undefined) ui.dopen.walk = 1;
  }
  
  
  
  const tin = turnedInRows(c0);
  if (tin.length) { rows.push(['turnedin', turnedInHtml(tin), tin.length]); L.turnedin = 'turned in'; }
  
  
  const hid = k => CARD_HIDE.includes(k) && (!CARD_HIDE_WALKED_ONLY.includes(k) || !!fileOf(c0));   
  return rows.filter(r => r[1] && !hid(r[0])).map(r => drawer(r[0], L[r[0]], r[1], r[2])).join('');
}




const CARD_HIDE = [
  'sheet',      
  'concepts',   
  'related',    
  'python',     
  'gotchas',    
  'art',        
];



const CARD_HIDE_WALKED_ONLY = ['concepts', 'gotchas'];
function turnedInRows(c0){
  if (window.parent === window) return [];
  let door; try { door = window.parent.CUBBY_WORK_FOR; } catch (_) { return []; }   
  if (typeof door !== 'function') return [];
  const me = entries.find(e => e.card && e.card.id === c0.id);
  if (!me || me.kind !== 'assignment') return [];
  try { const got = door(c0.id, c0.title); return Array.isArray(got) ? got.filter(x => x && typeof x === 'object') : []; } catch (_) { return []; }
}
const turnedInHtml = rows => '<table class="pairs"><tbody>' + rows.map(x => {
  const live = /^https?:\/\//i.test(x.url || '') ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.url)} ↗</a>` : esc(x.url || '');
  return `<tr><td class="k">${esc(x.path || '')}</td><td>${live}${x.mark ? ` <span class="kindtag">${esc(x.mark)}</span>` : ''}${x.note ? `<div class="gcon">${esc(x.note)}</div>` : ''}</td></tr>`;
}).join('') + '</tbody></table>';
const mapLine = e => `<div class="mi" data-go="${esc(e.key)}"><span class="t">${esc(e.title)}<span class="kindtag">${e.kind}</span>${e.card?'':' <span class="kindtag">no card yet</span>'}</span><span class="d">${e.due?esc(e.due):''}${e.pts?' · '+esc(e.pts)+' pts':''}</span></div>`;
function mapHtml(mods){ return '<div class="map">' + mods.map(m => `<h3>${esc(m)}</h3>` + entries.filter(e => e.module === m).map(mapLine).join('')).join('') + '</div>'; }
const navHtml = () => `<span class="navbtns"><button class="btn" id="prev">‹ prev</button><button class="btn" id="next">next ›</button></span>`;
function syllabusPage(){
  const c = sylCard;
  const gradeRows = c ? (c.glossary||[]).filter(p => /grade|exam|late|scale|weight|quiz|assignment/i.test(p[0])) : [];
  const tldr = c ? listHtml(c.concepts) + pairsHtml(gAZ(c.glossary || [])) : '';   
  return `<h2>${esc(c ? c.title.replace(/^0000 · /,'') : DATA.course + ' — the whole class')}</h2>
    <div class="dmeta"><span>${DATA.modules.length} modules · ${entries.length} graded things</span>${c&&c.quiz?` <a href="${esc(c.quiz)}" target="_blank" rel="noopener">syllabus in Canvas ↗</a>`:''}${navHtml()}</div>
    ${c ? '' : `<div class="nocard">${DATA.desc ? `<b>${esc(DATA.code || '')} · ${esc(DATA.term || '')}</b><br>${esc(DATA.desc)}<br><small>prerequisite ${esc(DATA.prereq || '')}</small><br><br>` : ''}no syllabus on this page: each class keeps its own (paste it when you add the class, or ask Sakha to read it off Canvas). The map below grows as cards are added.</div>`}
    ${c ? drawer('notes', LABELS.notes, notesHtml(c), notesCount(c)) : ''}
    ${c ? drawer('raw', 'the syllabus, raw — ' + PRON(null).her + ' words', sheetHtml(c.sheet), cnt(c.sheet) + ' blocks') : ''}
    ${c ? drawer('tldr', 'tl;dr', tldr, cnt(c.concepts) + cnt(c.glossary)) : ''}
    ${c ? drawer('gotchas', 'gotchas', listHtml(c.gotchas), cnt(c.gotchas)) : ''}
    ${c ? drawer('grade', 'what makes your grade in this class', pairsHtml(gradeRows) + useHtml(c.use), gradeRows.length + cnt(c.use)) : ''}
    ${drawer('map', 'the map — every graded thing, by module', mapHtml(DATA.modules), entries.length)}
    ${drawer('marks', 'marks — import from Canvas / export', marksHtml(), entries.filter(e => st(e.key).status === 'done').length + ' done')}`;
}





const normT = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();



const bareT = n => n.replace(/_plo-[a-z]+-\d+$/, '');
let _titleIdx = null;
function rowKeyOf(title){
  if (!_titleIdx) {
    _titleIdx = {}; entries.forEach(e => { _titleIdx[normT(e.title)] = e.key; });
    
    
    
    entries.forEach(e => { const bare = bareT(normT(e.title)); if (!(bare in _titleIdx)) _titleIdx[bare] = e.key; });
  }
  const n = normT(title); return _titleIdx[n] || _titleIdx[bareT(n)] || '';
}



const marksFeeds = () => DATA.combined ? Object.keys(DATA.gradingOf || {}) : [DATA.slug];
async function markRow(title){
  try {
    const files = await Promise.all(marksFeeds().map(s => fetch('marks-' + s + '.json', {cache: 'no-store'}).then(r => r.ok ? r.json() : null).catch(() => null).then(o => [s, o])));
    for (const [s, o] of files) if (o && typeof o[title] === 'object' && o[title]) return Object.assign({}, o[title], {_title: title, _cls: s});
    const want = rowKeyOf(title); if (!want) return null;
    for (const [s, o] of files) { if (!o) continue;
      const t = Object.keys(o).find(k => k.charAt(0) !== '_' && rowKeyOf(k) === want);
      if (t) return Object.assign({}, o[t], {_title: t, _cls: s}); }
  } catch (_) {}
  return null;
}





function markSet(title, m){
  try {
    const key = rowKeyOf(title); if (!key || !m || typeof m !== 'object') return null;
    const v = Object.assign({}, st(key)), num = x => x != null && x !== '' && isFinite(Number(x));
    if (num(m.score)) { v.score = String(m.score); v.status = 'done'; }
    if (num(m.of)) v.of = String(m.of);
    if (m.done === true && v.status !== 'done') v.status = 'done';
    if (m.done === false) v.status = 'open';
    if (typeof m.submitted === 'string' && m.submitted.trim()) v.submitted = m.submitted.trim().slice(0, 60);
    store[key] = v; save(); renderAll();
    return Object.assign({}, v, {_key: key});
  } catch (_) { return null; }
}
function importMarks(obj){
  
  let hit = 0, scored = 0; const miss = [];
  Object.entries(obj || {}).forEach(([title, m]) => {
    if (title.charAt(0) === '_') return;   
    
    const key = rowKeyOf(title); if (!key) { miss.push(title); return; }
    const v = st(key);
    if (m && m.group) v.group = m.group;   
    if (m && m.score != null && m.score !== '') { v.score = String(m.score); if (m.of != null && m.of !== '') v.of = String(m.of); v.status = 'done'; scored++; }
    else if (m && (m.done || m.status === 'done')) v.status = 'done';
    store[key] = v; hit++;
  });
  save();
  return hit + ' rows matched, ' + scored + ' with a score' + (miss.length ? ' · no row in this class for: ' + miss.slice(0, 6).join(' · ') + (miss.length > 6 ? ' … (' + miss.length + ')' : '') : '');
}
function marksHtml(){
  return `<p class="mkp">Your marks live in this browser only. Import them from a Canvas grades page${DATA.share ? '' : ' (the file <code>marks-' + esc(DATA.slug) + '.json</code> beside the book, written by <code>marks-in.py</code> off the wire)'}, or paste that JSON below. Export fills the box with everything you have marked, to keep or to carry to another browser.</p>
    <div class="mkrow">${DATA.share ? '' : `<button class="btn" id="mk-file">import marks-${esc(DATA.slug)}.json</button>`}<button class="btn" id="mk-paste">import pasted</button><button class="btn" id="mk-export">export my marks</button></div>
    <textarea id="mk-text" rows="5" spellcheck="false" placeholder='paste the marks JSON here (the shape export makes) — or press export to fill this'></textarea>
    <div class="mks" id="mk-status"></div>`;
}









function adLines(sec){ return sec.src.split('\n').map((line, i) => { const t = trailCut(line); const cut = /^\s*\/\//.test(line) ? line.indexOf('//') : (t >= 0 && line.slice(t, t + 2) === '//' ? t : -1); return {i, code: cut >= 0 ? line.slice(0, cut).replace(/\s+$/, '') : line, note: cut >= 0 ? line.slice(cut + 2).trim() : '', ind: (line.match(/^\s*/) || [''])[0]}; }); }
function adSectionHtml(sec){
  const lines = adLines(sec);
  return `<div class="adhead"><span>${esc(sec.file)} · compiles and runs · reference syntax, not assignment code</span><button class="btn" data-adcopy="${esc(sec.key)}">copy the file</button></div>
    ${piecesHtml(sec.src, i => 'ad-' + sec.key + '-' + i)}`;   
}
let adIndex = null;
function adBuildIndex(){
  if (adIndex) return adIndex; adIndex = [];
  (DATA.addendum ? DATA.addendum.sections : []).forEach(sec => adLines(sec).forEach(l => { if (l.code.trim() || l.note) adIndex.push({kind: 'line', sec: sec.key, id: `ad-${sec.key}-${l.i}`, show: l.code.trim() + (l.note ? '   // ' + l.note : ''), hay: (l.code + ' ' + l.note + ' ' + sec.title).toLowerCase()}); }));
  DATA.cards.forEach(c => (c.glossary || []).forEach(pr => { if (pr.length >= 2) adIndex.push({kind: 'gloss', card: c.id, show: pr[0] + ' — ' + pr[1], from: c.title, hay: (pr[0] + ' ' + pr[1] + ' ' + c.title).toLowerCase()}); }));
  const G = DATA.addendum && DATA.addendum.glossary;
  if (G) {
    (G.terms || []).forEach(t => adIndex.push({kind: 'term', view: 'use', anchor: 'g-' + slugOf(t.t), show: t.t + ' — ' + t.d, from: t.g, hay: (t.t + ' ' + t.d + ' ' + t.g + ' ' + (t.miss || '')).toLowerCase()}));
    (G.clusters || []).forEach((c, i) => adIndex.push({kind: 'term', view: 'near', anchor: 'c-' + i, show: c.h, from: c.axis, hay: (c.h + ' ' + c.axis + ' ' + (c.note || '') + ' ' + (c.rows || []).map(r => r.join(' ')).join(' ')).toLowerCase()}));
  }
  return adIndex;
}
function adSearch(q){
  const toks = String(q || '').toLowerCase().split(/[\s,;:?]+/).filter(t => t.length >= 2 && !['the','that','what','with','and','for','you','how'].includes(t));
  if (!toks.length) return [];
  const need = Math.max(1, Math.ceil(toks.length / 2));
  return adBuildIndex().map(r => ({r, s: toks.filter(t => r.hay.includes(t)).length + (r.kind === 'line' ? 0.1 : 0)})).filter(x => x.s >= need).sort((a, b) => b.s - a.s).slice(0, 15).map(x => x.r);
}
function adHitsHtml(hits, q){
  if (!q) return '';
  if (!hits.length) return '<div class="adnone">nothing yet — say it the way you would out loud: reads what I type · chops the decimal · one line if · glue two strings</div>';
  return hits.map(h => h.kind === 'line' ? `<div class="adhit" data-adgo="${esc(h.sec)}" data-adline="${esc(h.id)}"><span class="tag">${esc(h.sec)}</span><code>${esc(h.show)}</code></div>`
    : h.kind === 'term' ? `<div class="adhit" data-adview="${esc(h.view)}" data-adanchor="${esc(h.anchor)}"><span class="tag">${h.view === 'near' ? 'by confusion' : esc(h.from)}</span>${esc(h.show)}</div>`
    : `<div class="adhit" data-adcard="${esc(h.card)}"><span class="tag">her words · ${esc(h.from)}</span>${esc(h.show)}</div>`).join('');
}
const slugOf = t => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';





function gTermHtml(t, showGroup){
  return `<div class="gt" id="g-${esc(slugOf(t.t))}"><b>${esc(t.t)}</b>${showGroup && t.g ? `<span class="gg">${esc(t.g)}</span>` : ''}<span class="gd">${esc(t.d)}</span>${t.miss ? `<span class="gm">${esc(t.miss)}</span>` : ''}</div>`;
}
function glossaryAZ(G){
  
  const all = gAZ(G.terms || [], t => t.t);
  const bucket = t => { const c = t.t.replace(/^[^a-z0-9]+/i, '').charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; };
  const letters = [...new Set(all.map(bucket))];
  let h = `<div class="gjump">` + letters.map(L => `<a href="#az-${L === '#' ? 'sym' : L}">${L}</a>`).join('') + `</div>`;
  letters.forEach(L => { h += `<div class="gletter" id="az-${L === '#' ? 'sym' : L}">${L}</div><div class="gaz">`
    + all.filter(t => bucket(t) === L).map(t => gTermHtml(t, true)).join('') + `</div>`; });
  return h;
}
function glossaryUse(G){
  return (G.groups || []).map(name => {
    const rows = gAZ((G.terms || []).filter(t => t.g === name), t => t.t);   
    return drawer('g:' + slugOf(name), name, `<div class="gaz">${rows.map(t => gTermHtml(t, false)).join('')}</div>`, rows.length);
  }).join('');
}
function glossaryNear(G){
  return (G.clusters || []).map((c, i) => `<div class="cl" id="c-${i}"><div class="clh">${esc(c.h)}</div><div class="claxis">${esc(c.axis)}</div>
    <table>${(c.rows || []).map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table>
    ${c.note ? `<div class="clnote">${esc(c.note)}</div>` : ''}</div>`).join('');
}
function glossaryCards(G){
  return `<div class="gaz">` + gAZ(G.cards || [], e => e.t).map(e =>   
 `<div class="gt"><b>${esc(e.t)}</b><span class="gd">${esc(e.d)}</span><span class="gg" data-adcard="${esc(e.card)}" style="cursor:pointer">${esc(e.from)}</span></div>`).join('') + `</div>`;
}
const AD_VIEWS = [['files', 'the files'], ['az', 'A–Z'], ['use', 'by use'], ['near', 'by confusion'], ['cards', 'her words']];
function addendumPage(){
  const A = DATA.addendum, G = A.glossary, view = (G && ui.adview) || 'files';
  const tabs = G ? `<div class="adtabs">` + AD_VIEWS.map(([k, t]) => `<button class="adtab ${view === k ? 'on' : ''}" data-adview="${k}">${t}</button>`).join('') + `</div>` : '';
  const counts = G ? `${A.sections.length} files · ${G.counts.terms} terms · ${G.counts.clusters} clusters · ${G.counts.cards} off your cards` : `${A.sections.length} files`;
  let body;
  if (view === 'az') body = glossaryAZ(G);
  else if (view === 'use') body = glossaryUse(G);
  else if (view === 'near') body = glossaryNear(G);
  else if (view === 'cards') body = `<div class="dmeta"><span>every glossary pair already on a card — her words, and the card it came off</span></div>` + glossaryCards(G);
  else body = A.sections.map(sec => drawer(sec.key, sec.title, adSectionHtml(sec), adLines(sec).filter(l => l.code.trim()).length + ' lines')).join('');
  return `<h2>${esc(A.name)}</h2>
    <div class="dmeta"><span>${esc(counts)}</span>${navHtml()}</div>
    <div class="adsearch"><input id="adq" placeholder="describe it: the thing that reads what I type · chops the decimal · one line if" autocomplete="off" spellcheck="false" value="${esc(ui.adq || '')}"><div class="adhits" id="adhits">${adHitsHtml(adSearch(ui.adq || ''), ui.adq || '')}</div></div>
    ${tabs}${body}`;
}

function degreePage(){
  const D = DATA.degree;
  const li = a => '<ul>' + (a || []).map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';
  const next = (D.next || []).map(c => `<div class="tq"><div class="tqh">${esc(c.code)} · ${esc(c.title)}<span class="tp">${esc(c.credits)} credits · ${esc(c.term)}</span></div>
      <div class="tqt">${esc(c.desc)}</div><div class="tmeta">prerequisite ${esc(c.prereq)} · offered ${esc(c.offered)}${c.why ? ' · ' + esc(c.why) : ''}</div></div>`).join('');
  return `<h2>${esc(D.program)}</h2>
    <div class="dmeta"><span>${esc(D.school)} · GPA ${esc(D.gpa)} · prior degree ${esc(D.prior)} · read off ${esc(D.read)}</span>${navHtml()}</div>
    ${D.degrees ? drawer('held', 'degrees already held', li(D.degrees), (D.degrees || []).length) : ''}
    ${D.eligible ? drawer('eligible', 'eligible to apply for', li(D.eligible), (D.eligible || []).length) : ''}
    ${D.money ? drawer('money', 'the money', li(D.money), (D.money || []).length) : ''}
    ${drawer('still', 'still needed after this semester', li(D.still), (D.still || []).length)}
    ${drawer('coming', 'coming soon — Spring 2027', next, (D.next || []).length + ' classes')}
    ${drawer('counting', 'what already counts', li(D.counting), (D.counting || []).length)}
    ${drawer('plan', 'the plan', li(D.plan), (D.plan || []).length)}
    ${D.uofu ? drawer('uofu', 'the U · six semesters (' + D.uofu.program.split(' ·')[0] + ')', uofuHtml(D.uofu), (D.uofu.semesters || []).length + ' semesters') : ''}
    ${D.pass ? drawer('pass', 'the PASS · the 3-year budget', passHtml(D.pass), (D.pass.lines || []).length + ' lines') : ''}`;
}





function uofuHtml(U){
  const li = a => '<ul>' + (a || []).map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';
  const sems = (U.semesters || []).map(s => `<div class="tq"><div class="tqh">${esc(s.term)}<span class="tp">${(s.classes || []).reduce((n, c) => n + (+c.credits || 0), 0)} credits</span></div>
      ${(s.classes || []).map(c => `<div class="tqt"><b>${esc(c.code)}</b> · ${esc(c.title)} (${esc(c.credits)})<br><span class="tmeta">counts for ${esc(c.counts)}${c.gate ? ' · gate: ' + esc(c.gate) : ''}</span></div>`).join('')}
      ${s.note ? `<div class="tmeta">${esc(s.note)}</div>` : ''}</div>`).join('');
  return `<div class="tmeta">${esc(U.start)} · ${esc(U.pace)}</div><div class="tmeta">${esc(U.credits)}</div>${sems}
    <h4>the tally</h4>${li(U.tally)}<h4>to check</h4>${li(U.checks)}<div class="tmeta">read off ${esc(U.read)}</div>`;
}
function passHtml(P){
  const rows = (P.lines || []).map(l => `<tr><td><b>${esc(l.item)}</b></td><td>${esc(l.when)}</td><td>${esc(l.amount)}</td><td>${esc(l.why)}</td></tr>`).join('');
  return `<div class="tmeta">${esc(P.setaside)}</div><table class="passt"><tr><th>line</th><th>when</th><th>amount</th><th>why SSA approves it</th></tr>${rows}</table>
    <p>${esc(P.total)}</p><p>${esc(P.split)}</p>${passRest(P)}<div class="tmeta">read off ${esc(P.read)}</div>`;
}



function passRest(P){
  const known = new Set(['lines', 'setaside', 'total', 'split', 'read']);
  const one = v => Array.isArray(v) ? '<ul>' + v.map(x => `<li>${esc(String(x))}</li>`).join('') + '</ul>'
    : (v && typeof v === 'object') ? '<ul>' + Object.keys(v).map(k => `<li><b>${esc(k)}</b> · ${esc(String(v[k]))}</li>`).join('') + '</ul>'
    : `<p>${esc(String(v))}</p>`;
  return Object.keys(P).filter(k => !known.has(k)).map(k => `<h4>${esc(k)}</h4>${one(P[k])}`).join('');
}

let clocks = routed(':clock'); const saveClocks = persist(':clock');   

let clockTimer = null;
function clockHtml(key){ const s = st(key); const running = !!clocks[key]; const shown = running ? mmss((Date.now() - clocks[key]) / 1000) : (s.secs ? mmss(s.secs) : '0:00');
  return `<button class="clock ${running?'run':''}" id="clock" title="${running?'running — press to stop':'press when you open the card · mark done stops it'}">${CLOCK}<span id="clock-t">${shown}</span></button>`; }
function stopClock(key){ if (!clocks[key]) return 0; const secs = (Date.now() - clocks[key]) / 1000; delete clocks[key]; saveClocks(); return secs; }
function tickClock(){ const key = ui.sel; const el = document.getElementById('clock-t'); if (!el || !clocks[key]) return; el.textContent = mmss((Date.now() - clocks[key]) / 1000); }

const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const iso = d => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
function calendarPage(){
  const dated = entries.filter(e => e.due);
  if (!dated.length) return `<h2>Calendar</h2><div class="nocard">no due dates came through Canvas for this class.</div>`;
  const dues = dated.map(e => e.due).sort();
  const first = new Date(dues[0] + 'T12:00:00'), last = new Date(dues[dues.length-1] + 'T12:00:00');
  const start = new Date(first); start.setDate(start.getDate() - start.getDay());          
  const end = new Date(last); end.setDate(end.getDate() + (6 - end.getDay()));               
  const byDay = {}; for (const e of dated) (byDay[e.due] = byDay[e.due] || []).push(e);
  let h = `<h2>Calendar</h2><div class="dmeta"><span>${dues[0]} → ${dues[dues.length-1]} · ${dated.length} due dates</span>${navHtml()}</div>
    <div class="callegend"><span>■ due</span><span style="color:var(--done)">■ done</span><span style="color:var(--late)">■ past and open</span><span><b>bold</b> = a test</span><span>outline = today</span></div>
    <div class="cal">` + ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => `<div class="dh">${d}</div>`).join('');
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (d.getDay() === 0) { const wkEnd = new Date(d); wkEnd.setDate(wkEnd.getDate() + 6);
      const label = MON[d.getMonth()] + ' ' + d.getDate() + ' – ' + (wkEnd.getMonth() !== d.getMonth() ? MON[wkEnd.getMonth()] + ' ' : '') + wkEnd.getDate();
      h += `<div class="wk">week of ${label}</div>`; }
    const k = iso(d), items = (byDay[k] || []).slice().sort((a,b) => a.i - b.i);
    const cls = ['d', d.getMonth() % 2 ? 'alt' : '', k === today ? 'today' : '', k < today ? 'past' : ''].filter(Boolean).join(' ');
    h += `<div class="${cls}"><div class="dn">${d.getDate() === 1 || (k === iso(start)) ? MON[d.getMonth()] + ' ' : ''}${d.getDate()}</div>`
      + items.map(e => { const s = st(e.key); const c = s.status !== 'open' ? 'done' : (k < today ? 'late' : ''); const t = typeOf(e) === 'tests' ? ' test' : '';
          return `<span class="it ${c}${t}" data-go="${esc(e.key)}" title="${esc(e.title)}${e.pts ? ' · ' + esc(e.pts) + ' pts' : ''}">${esc(e.title.replace(/^Module \d+: /, ''))}</span>`; }).join('')
      + `</div>`;
  }
  return h + '</div>';
}


















const FIND_STOP = new Set(['the','a','an','and','or','of','to','in','on','is','it','that','what','how','do','does','my','me','for','with','this','when','can','use','using','java','i']);
const FIND_W = {term:1.35, gotcha:1.3, question:1.2, concept:1.1, python:1.05, slide:1.05, code:1, sheet:.95};
let _frows = null, _fcalls = null;
function findRows(){
  if (_frows) return _frows;
  const R = [], add = (kind, key, show, code, card, from, href) =>
    R.push({kind, key: key || '', show, code: code || '', card: card || '', from: from || '', href: href || '',
            hay: ((key || '') + ' ' + show + ' ' + (from || '')).toLowerCase()});
  
  const fromCards = (cards, tag, link) => (cards || []).forEach(c => {
    const card = link ? '' : c.id, from = tag + c.title, href = link ? link + '?go=' + encodeURIComponent(c.id) : '';
    (c.glossary || []).forEach(p => { if (p.length >= 2) add('term', p[0], p[0] + ' — ' + p[1], '', card, from, href); });
    (c.python   || []).forEach(p => { if (p.length >= 2) add('python', p[0], p[0] + ' — ' + p[1], '', card, from, href); });
    
    
    const walked = !!(c.file || c.file_from);
    if (!walked) (c.gotchas  || []).forEach(g => add('gotcha', '', String(g), '', card, from, href));
    if (!walked) (c.concepts || []).forEach(x => add('concept', '', String(x), '', card, from, href));
    if (!walked || c.lab) (c.use      || []).forEach(u => add('code', u.label || '', (u.label || '') + '\n' + (u.code || ''), u.code || '', card, from, href));
    
    
    (c.stops    || []).forEach(n => { add('concept', n.k || '', (n.k ? n.k + ' · ' : '') + String(n.t || ''), '', card, from, href); if (n.warn) add('gotcha', n.k || '', String(n.warn), '', card, from, href); if (n.use && n.use.code) add('code', n.use.label || '', (n.use.label || '') + '\n' + n.use.code, n.use.code, card, from, href); (n.out || []).forEach(o => add('code', o.label || '', (o.label || '') + '\n' + (o.text || ''), o.text || '', card, from, href)); });   
    if (c.file && c.file.code) add('code', c.file.name || '', (c.file.name || '') + '\n' + c.file.code, c.file.code, card, from, href);
    (c.files || []).forEach(f => add('code', f.name || '', (f.name || '') + '\n' + f.code, f.code, card, from, href));   
    (c.sheet    || []).forEach(b => add('sheet', b.h || '', [b.h, b.text, b.code].filter(Boolean).join('\n'), b.code || '', card, from, href));
  });
  fromCards(DATA.cards, '', '');
  (DATA.scopePacks || []).forEach(pk => fromCards(pk.cards, (pk.clsname || pk.slug) + ' · ', pk.slug + '.html'));
  
  
  const fromExtras = (x, tag, link) => {
    if (x.addendum) {
      
      
      (x.addendum.sections || []).forEach(sec => {
        if (!sec.src) return;
        const parts = sec.src.split(/^(?=[ \t]*\/\/ ── )/m).filter(c => c.trim());
        if (parts.length < 2) { add('code', sec.title, sec.title + '\n' + sec.src, sec.src, '', tag + 'addendum · ' + sec.title, link); return; }
        parts.forEach(chunk => { const hm = chunk.match(/\/\/ ── (.+?) ─+/); const job = hm ? hm[1].trim() : sec.title;
          const where = tag + 'codex · ' + (sec.file || sec.title);
          
          if (/^(FOR HUMANS|FOR AI|RESOURCES)$/i.test(job)) { const text = chunk.split('\n').map(l => l.replace(/^\s*\/\/ ?/, '')).filter(Boolean).slice(1).join('\n'); add(/RESOURCES/i.test(job) ? 'term' : 'concept', job, job + ' — ' + text, '', '', where, link); return; }
          add('code', job, job + '\n' + chunk, chunk, '', where, link); });
      });
      const G = x.addendum.glossary;
      if (G) (G.terms || []).forEach(t => add('term', t.t, t.t + ' — ' + t.d, '', '', tag + 'glossary · ' + (t.g || ''), link));
    }
    if (x.mycode) (x.mycode.files || []).forEach(f => {
      const where = tag + 'your code · ' + f.name + (f.kind === 'test' ? ' (the test)' : '');
      (f.methods || []).forEach(m => add('code', m.name, m.sig + '\n' + m.code, m.code, '', where, link));
      if (!(f.methods || []).length) add('code', f.name, f.src, f.src, '', where, link);
    });
    if (x.prep) (x.prep.topics || []).forEach(t => (t.blocks || []).forEach(b => {
      const body = (b.body || []).join('\n'), ans = (b.answer || []).join('\n');
      add(b.kind === 'qa' || b.kind === 'ask' ? 'question' : 'slide', b.title,
          [b.title, body, ans].filter(Boolean).join('\n'), b.code ? [body, ans].filter(Boolean).join('\n') : '',
          '', tag + 'her prep · ' + t.title, link);
    }));
  };
  if (DATA.extras) DATA.extras.forEach(x => fromExtras(x, x.clsname + ' · ', ''));
  else fromExtras(DATA, '', '');
  (DATA.scopePacks || []).forEach(pk => fromExtras(pk, (pk.clsname || pk.slug) + ' · ', pk.slug + '.html'));
  _frows = R; return R;
}
function findCalls(){
  if (_fcalls) return _fcalls;
  const byType = {}, byMeth = {};
  const DECL = /\b([A-Z][A-Za-z0-9_]*)\s*(?:<[^>\n]{0,60}>)?\s*(?:\[\s*\])?\s+([a-z_][A-Za-z0-9_]*)\s*(?=[=;,)])/g;
  const CALL = /\b([A-Za-z_][A-Za-z0-9_]*(?:\.[a-z_][A-Za-z0-9_]*)?)\s*\.\s*([a-z_][A-Za-z0-9_]*)\s*\(/g;
  for (const r of findRows()){
    const code = r.code; if (!code) continue;
    const decl = {}; let m;
    DECL.lastIndex = 0; while ((m = DECL.exec(code))) decl[m[2]] = m[1];
    CALL.lastIndex = 0;
    while ((m = CALL.exec(code))){
      const recv = m[1], meth = m[2];
      
      
      const T = decl[recv] || (/^[A-Z]/.test(recv) ? recv : '');
      if (!T || T === 'System') continue;
      (byType[T] = byType[T] || {})[meth] = ((byType[T] || {})[meth] || 0) + 1;
      (byMeth[meth] = byMeth[meth] || {})[T] = ((byMeth[meth] || {})[T] || 0) + 1;
    }
  }
  _fcalls = {byType, byMeth}; return _fcalls;
}
const rxq = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');






function subseq(t, s){
  if (t.length < 4 || s.length > 40) return false;
  let i = 0, first = -1;
  for (let j = 0; j < s.length && i < t.length; j++) if (s[j] === t[i]) { if (first < 0) first = j; i++; if (i === t.length) return (j - first + 1) <= t.length * 1.6; }
  return false;
}




function findToks(q){
  const out = [];
  String(q || '').toLowerCase().split(/[^a-z0-9_.<>=!+*/%-]+/).forEach(raw => {
    const t = raw.replace(/^\.+/, '').replace(/\.+$/, '');
    if (t.indexOf('.') > 0) t.split('.').forEach(x => { if (x.length >= 2 && !FIND_STOP.has(x)) out.push(x); });
    else if (t.length >= 2 && !FIND_STOP.has(t)) out.push(t);
  });
  return out;
}
const findPhrase = q => String(q || '').toLowerCase().replace(/^\.+/, '').trim();
function findSearch(q){
  const toks = findToks(q); if (!toks.length) return [];
  
  
  
  
  
  const need = toks.length, out = [], phrase = findPhrase(q);
  for (const r of findRows()){
    let s = 0, hit = 0; const key = r.key.toLowerCase();
    for (const t of toks){
      let v = 0;
      if (key === t) v += 12; else if (key.indexOf(t) === 0) v += 7; else if (key.indexOf(t) >= 0) v += 4;
      if (new RegExp('\\b' + rxq(t)).test(r.hay)) v += 3;
      else if (r.hay.indexOf(t) >= 0) v += 1.5;
      else if (key && subseq(t, key)) v += 1;          
      if (v) hit++;
      s += v;
    }
    if (hit < need) continue;
    if (phrase.length > 3 && r.hay.indexOf(phrase) >= 0) s += 8;   
    s *= (FIND_W[r.kind] || 1) * (1 + (hit - 1) * 0.4);   
    s /= 1 + Math.log(1 + r.show.length / 500);           
    out.push({r, s});
  }
  
  
  
  return out.sort((a, b) => b.s - a.s).slice(0, 400).map(x => x.r);
}





const CF_KIND = {term: 'term', python: 'python', gotcha: '⚠', concept: '·', code: 'code', sheet: 'her words', question: 'prep', slide: 'prep'};
function cardFindBar(){ return `<div class="cfind" role="search"><input id="cfq" type="search" autocomplete="off" spellcheck="false" placeholder="find: this lesson first, then this module, then the class   ( / )" aria-label="find, starting with this lesson, then this module, then the whole class"><div id="cfpeek" aria-live="polite"></div><div id="cfout"></div></div>`; }
function cfMark(text, toks){ let h = esc(text); toks.forEach(t => { if (t.length >= 2) h = h.replace(new RegExp('(' + rxq(esc(t)) + ')', 'ig'), '<mark>$1</mark>'); }); return h; }
function cfNorm(t){ return String(t || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
function cfJump(r){   
  const body = r.code ? (String(r.code).split('\n').map(x => x.trim()).find(x => x && !/^(import |package |\/\*\*?|\*)/.test(x)) || '') : (r.show.split(' · ').slice(-1)[0].split(' — ').slice(-1)[0]);
  const needles = [body.slice(0, 48), String(r.key || '')].map(cfNorm).filter(n => n.length >= 3);
  const els = [...document.querySelectorAll('#sheet .wk p, #sheet .wk .wkh, #sheet .wf pre .ln, #sheet details.dr tr, #sheet details.dr li, #sheet details.dr .ln, #sheet details.dr p')];
  for (const n of needles) { const el = els.find(x => cfNorm(x.textContent).includes(n)); if (!el) continue;
    for (let d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) { if (!d.open) { d.open = true; if (d.dataset.dr) { ui.dopen[d.dataset.dr] = 1; saveUi(); } } }
    el.scrollIntoView({block: 'center', behavior: 'smooth'}); el.classList.add('cfhit'); setTimeout(() => el.classList.remove('cfhit'), 2000); return true; }
  return false;
}
function wireCardFind(c, e){
  const inp = document.getElementById('cfq'), out = document.getElementById('cfout'), peek = document.getElementById('cfpeek'); if (!inp) return;
  const modOf = {}; entries.forEach(x => { if (x.card) modOf[x.card.id] = x.module; });
  let shown = [], open = {};
  const draw = () => {
    const q = inp.value.trim(); peek.innerHTML = ''; if (!q) { out.innerHTML = ''; shown = []; return; }
    const toks = findToks(q), rows = findSearch(q), use = rows.length ? rows : findLoose(q);
    const seen = new Set(), tiers = [[], [], []];
    use.forEach(r => { const k = r.kind + '|' + cfNorm(r.show); if (seen.has(k)) return; seen.add(k);
      tiers[r.card === c.id ? 0 : (r.card && modOf[r.card] === e.module ? 1 : 2)].push(r); });
    const names = ['this lesson', 'this module · ' + (e.module || ''), 'the whole class'], caps = [5, 8, 8];
    shown = []; let h = !rows.length && use.length ? `<div class="cft">nothing carries all of "${esc(q)}": the closest, a word at a time</div>` : '';
    tiers.forEach((list, ti) => {
      
      if (!list.length) return;
      const cap = open[ti] ? list.length : caps[ti];
      h += `<div class="cft">${esc(names[ti])} · ${list.length}</div>`;
      list.slice(0, cap).forEach(r => { const i = shown.push({r, ti}) - 1;
        h += `<div class="cfr" data-cfi="${i}" tabindex="0" role="button" aria-label="${ti ? 'peek at' : 'go to'}: ${esc(clip(r.show, 80))}"><span class="cfk ${r.kind === 'gotcha' ? 'gotcha' : ''}">${esc(CF_KIND[r.kind] || r.kind)}</span><span class="cfv">${cfMark(clip(r.show, 220), toks)}</span>${ti ? `<span class="cfsrc">${esc(shortTitle(r.from))}</span>` : ''}</div>`; });
      if (list.length > cap) h += `<button class="cfmore" data-cfmore="${ti}">more · ${list.length - cap}</button>`;
    });
    out.innerHTML = h;
  };
  const pick = i => { const s = shown[i]; if (!s) return; const toks = findToks(inp.value);
    out.querySelectorAll('.cfr.on').forEach(x => x.classList.remove('on')); const row = out.querySelector(`[data-cfi="${i}"]`); if (row) row.classList.add('on');
    if (s.ti === 0) { peek.innerHTML = ''; if (!cfJump(s.r)) peek.innerHTML = `<p>${cfMark(s.r.show, toks)}</p>`; return; }
    const code = s.r.code ? `<div class="pieces wf"><pre>${hangLines(String(s.r.code).split('\n'), 0)}</pre></div>` : '';
    peek.innerHTML = `<p>${cfMark(s.r.code ? (s.r.key || s.r.from) : s.r.show, toks)}</p>${code}<p style="font-size:13px;color:var(--muted)">from ${esc(s.r.from)}${s.r.card ? ` · <a data-adcard="${esc(s.r.card)}" style="cursor:pointer">open that card ↗</a>` : ''}</p>`; };
  inp.addEventListener('input', () => { open = {}; draw(); });
  inp.addEventListener('keydown', ev => { if (ev.key === 'Escape') { inp.value = ''; draw(); inp.blur(); } if (ev.key === 'Enter' && shown.length) pick(0); });
  out.addEventListener('click', ev => { const m = ev.target.closest('[data-cfmore]'); if (m) { open[m.dataset.cfmore] = 1; draw(); return; } const r = ev.target.closest('[data-cfi]'); if (r) pick(+r.dataset.cfi); });
  out.addEventListener('keydown', ev => { if (ev.key !== 'Enter') return; const r = ev.target.closest('[data-cfi]'); if (r) pick(+r.dataset.cfi); });
}
 
function findLoose(q){
  const toks = findToks(q); if (toks.length < 2) return [];
  const seen = new Set(), out = [];
  for (const t of toks) for (const r of findSearch(t)) { const k = r.kind + r.show; if (!seen.has(k)) { seen.add(k); out.push(r); } }
  return out.slice(0, 25);
}
const clip = (t, n) => t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + ' …' : t;
function findOut(q){
  const toks = findToks(q);
  if (!toks.length) return '<div class="adnone">a method · a class · a keyword · or say it out loud: chops the decimal · what is a raw type · when do I need hashCode</div>';
  







  const at = r => r.card ? ` data-adcard="${esc(r.card)}"` : (r.href ? ` data-fhref="${esc(r.href)}"` : '');
  const rows = findSearch(q);
  const loose = rows.length ? [] : findLoose(q);
  const use = rows.length ? rows : loose;
  const {byType, byMeth} = findCalls();
  const norm = t => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const is = (r, ...k) => k.includes(r.kind);
  const defs = use.filter(r => is(r, 'term', 'python'));
  
  const code = []; const codeSeen = new Map();
  use.filter(r => r.code).forEach(r => { const k = norm(r.code);
    if (codeSeen.has(k)) { const e = codeSeen.get(k); if (!e.from.includes(r.from)) e.from.push(r.from); return; }
    const e = {...r, from: [r.from]}; codeSeen.set(k, e); code.push(e); });
  const gotchas = use.filter(r => is(r, 'gotcha'));
  const ideas = use.filter(r => is(r, 'concept') || (is(r, 'sheet') && !r.code));
  const hers = use.filter(r => is(r, 'question', 'slide'));
  let h = '';
  if ((DATA.missing || []).length) h += `<div class="adnone">not beside this book, so not searched: ${esc(DATA.missing.join(', '))} — build that class once (⌘B in its book) and come back</div>`;
  if (!rows.length && loose.length) h += `<div class="adnone">nothing carries all of "${esc(q)}" — the closest rows, a word at a time</div>`;
  else if (!use.length) return '<div class="adnone">nothing on that yet — try the plain noun (array, cast, interface) or a piece of the code</div>';

  
  const chips = [];
  Object.keys(byType).filter(T => toks.some(t => T.toLowerCase() === t || T.toLowerCase().indexOf(t) === 0)).slice(0, 3)
    .forEach(T => Object.entries(byType[T]).sort((a, b) => b[1] - a[1]).forEach(([m, n]) => chips.push([`${T}.${m}()`, m, n])));
  Object.keys(byMeth).filter(m => toks.includes(m.toLowerCase())).slice(0, 2)
    .forEach(m => Object.entries(byMeth[m]).sort((a, b) => b[1] - a[1]).forEach(([T, n]) => chips.push([`${T}.${m}()`, T, n])));
  const narrower = [];
  defs.forEach(r => { const k = r.key.trim(); if (k && norm(k) !== norm(q) && !narrower.some(x => norm(x) === norm(k))) narrower.push(k); });
  
  
  const chipHtml = (chips.length || narrower.length)
    ? `<details class="fsec" open><summary>related terms<span class="n">${chips.length + narrower.length}</span></summary><div class="in"><div class="fchips">`
      + chips.slice(0, 16).map(([label, fq, n]) => `<code class="cc" data-fq="${esc(fq)}">${esc(label)}${n > 1 ? '<i> ×' + n + '</i>' : ''}</code>`).join('')
      + narrower.slice(0, 16).map(k => `<code class="cc t" data-fq="${esc(k)}">${esc(k)}</code>`).join('')
      + '</div></div></details>' : '';
  
  if (defs.length) {
    const seen = new Map();
    defs.forEach(r => { const parts = r.show.split(' — '); const k = norm(parts[0]) + '|' + norm(parts.slice(1).join(' — '));
      if (!seen.has(k)) seen.set(k, {k: parts[0], v: parts.slice(1).join(' — '), from: [], card: r.card, href: r.href});
      const e = seen.get(k); if (!e.from.includes(r.from)) e.from.push(r.from); });
    
    
    const all = [...seen.values()], list = all.slice(0, 15);
    h += `<details class="fsec" open><summary>glossary<span class="n">${all.length > 15 ? '15 of ' + all.length : all.length}</span></summary><div class="in">`
       + list.map(d => `<div class="fdef"><span class="k">${esc(d.k)}</span><span class="v">${esc(d.v)}</span>`
           + `<span class="src"${at(d)}>${esc(d.from[0])}${d.from.length > 1 ? ' +' + (d.from.length - 1) : ''}</span></div>`).join('')
       + '</div></details>';
  }
  h += chipHtml;
  if (gotchas.length || ideas.length) {
    const both = gotchas.map(r => ['gotcha', r]).concat(ideas.map(r => ['concept', r]));
    h += `<details class="fsec" open><summary>gotchas and concepts<span class="n">${both.length > 20 ? '20 of ' + both.length : both.length}</span></summary><div class="in">`
       + both.slice(0, 20).map(([kind, r]) => `<div class="fdef"><span class="k ${kind}">${kind === 'gotcha' ? '⚠' : '·'}</span><span class="v">${esc(clip(r.show, 320))}</span>`
           + `<span class="src"${at(r)}>${esc(r.from)}</span></div>`).join('')
       + '</div></details>';
  }
  if (code.length) {
    h += `<details class="fsec" open><summary>use — the code<span class="n">${code.length > 8 ? '8 of ' + code.length : code.length}</span></summary><div class="in">`
       + code.slice(0, 8).map(r => `<div class="fcode"><div class="lbl"${at(r)}>${esc(r.key || r.from[0])} <span>${esc(r.from.join(' · '))}</span></div><pre><code>${codeHtml(clip(r.code, 900))}</code></pre></div>`).join('')
       + '</div></details>';
  }
  
  if (hers.length) {
    h += `<details class="fsec"><summary>her final prep<span class="n">${hers.length > 12 ? '12 of ' + hers.length : hers.length}</span></summary><div class="in">`
       + hers.slice(0, 12).map(r => `<div class="fdef"><span class="v">${esc(clip(r.show, 320))}</span><span class="src">${esc(r.from.replace('her prep · ', ''))}</span></div>`).join('')
       + '</div></details>';
  }
  return h;
}

function findPage(){
  const q = ui.fq || '', n = findRows().length, c = findCalls();
  const reach = [...new Set([DATA.clsname || DATA.code || DATA.slug].concat((DATA.scopePacks || []).map(p => p.clsname || p.slug)))].join(' + ');
  return `<h2>find</h2>
    <div class="dmeta"><span>${n} things · reaches ${esc(reach)} · ${Object.keys(c.byType).length} types with their calls · her gotchas, every glossary pair, every code block, her prep deck</span>${navHtml()}</div>
    <div class="findbox"><input id="fq" placeholder="a method, a class, an operator — or say it out loud" autocomplete="off" spellcheck="false" value="${esc(q)}"></div>
    <div id="fout">${findOut(q)}</div>`;
}
function prepBlocksHtml(t){
  return (t.blocks || []).map(b => {
    const lines = (b.body || []).map(l => `<div class="pl">${esc(l)}</div>`).join('');
    const ans = (b.answer || []).length ? `<details class="pa"><summary>her answer</summary>${(b.answer || []).map(l => `<div class="pl">${esc(l)}</div>`).join('')}</details>` : '';
    return `<div class="pb ${esc(b.kind)}"><div class="ph">${esc(b.title)}</div>`
         + (b.code ? `<pre><code>${codeHtml((b.body || []).join('\n'))}</code></pre>` : lines) + ans + '</div>';
  }).join('');
}



function transcriptSearch(q, cap = 60){
  const T = (DATA.transcripts && DATA.transcripts.list) || [], toks = String(q || '').toLowerCase().split(/\s+/).filter(t => t.length >= 2), hits = [];
  if (!toks.length) return hits;
  T.forEach((t, i) => String(t.text || '').split('\n').forEach((line, j) => { if (hits.length < cap && toks.every(k => line.toLowerCase().includes(k)))
    hits.push({id: t.id, title: t.title, card: t.card || null, i, n: j + 1, line: line.trim()}); }));
  return hits;
}
const trHitsHtml = q => { if (!String(q || '').trim()) return ''; const h = transcriptSearch(q);
  if (!h.length) return '<div class="adnone">no line holds all of those words</div>';
  return h.map(x => `<div class="adhit" data-adgo="tr:${esc(x.id)}" data-adline="trl-${x.i}-${x.n}"><span class="tag">${esc(shortTitle(x.title))} · line ${x.n}</span>${esc(x.line)}</div>`).join('') + (h.length >= 60 ? '<div class="adnone">the first 60; add a word to narrow it</div>' : ''); };
function transcriptsPage(){
  const T = DATA.transcripts.list || [];
  const body = T.map((t, i) => { const c = t.card && byKey[t.card] ? byKey[t.card] : null; const lines = String(t.text || '').split('\n');
    return drawer('tr:' + t.id, t.title, (c ? `<div class="trcard"><button type="button" class="kindtag glink" data-go="${esc(t.card)}" aria-label="open its card: ${esc(c.title)}">its card ↗</button></div>` : '')
      + `<div class="trtext">${lines.map((l, j) => `<div class="trl" id="trl-${i}-${j + 1}">${esc(l) || '&nbsp;'}</div>`).join('')}</div>`, lines.length + ' lines'); }).join('');
  return `<h2>Transcripts</h2>
    <div class="dmeta"><span>${T.length} transcripts · ${T.filter(t => t.card).length} with their card · whole, as captioned · searched here and by Sakha, never from a card</span>${navHtml()}</div>
    <div class="adsearch"><input id="trq" type="search" placeholder="find in the transcripts: every word you type, on one line" aria-label="find in the transcripts" autocomplete="off" spellcheck="false" value="${esc(ui.trq || '')}"><div class="adhits" id="trhits">${trHitsHtml(ui.trq)}</div></div>${body}`;
}
function prepPage(){
  const P = DATA.prep, topics = P.topics || [];
  const blocks = topics.reduce((a, t) => a + (t.blocks || []).length, 0);
  const qs = topics.reduce((a, t) => a + (t.blocks || []).filter(b => b.kind === 'qa' || b.kind === 'ask').length, 0);
  const jump = topics.map((t, i) => `<button class="adtab" data-pjump="pt-${i}">${esc(t.title.toLowerCase())}</button>`).join('');
  
  
  
  const body = topics.map((t, i) => `<h3 class="ptop" id="pt-${i}">${esc(t.title)}</h3>` + prepBlocksHtml(t)).join('');
  return `<h2>${esc(P.name)}</h2>
    <div class="dmeta"><span>${P.slides} slides → ${blocks} blocks · ${qs} of them her questions, with her own answers behind a tap · ${esc(P.source)}</span>${navHtml()}</div>
    <div class="adtabs">${jump}</div>${body}`;
}











function renderPage(){
  if (ui.sel === 'calendar') { document.getElementById('sheet').innerHTML = calendarPage(); wire(); return; }
  const el = document.getElementById('sheet');
  
  
  
  
  if (ui.sel === 'syllabus' && DATA.slug === 'degree' && DATA.degree) { el.innerHTML = degreePage(); wire(); return; }
  if (ui.sel === 'syllabus') { el.innerHTML = syllabusPage(); wire(); return; }
  if (ui.sel === 'addendum' && DATA.addendum) { el.innerHTML = addendumPage(); wire(); return; }
  if (ui.sel === 'find') { el.innerHTML = findPage(); wire(); const i = document.getElementById('fq'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } return; }
  if (ui.sel === 'prep' && DATA.prep) { el.innerHTML = prepPage(); wire(); return; }
  if (ui.sel === 'transcripts' && DATA.transcripts) { el.innerHTML = transcriptsPage(); wire(); return; }   
  if (ui.sel === 'mycode' && DATA.mycode) { el.innerHTML = mycodePage(); wire(); return; }
  if (ui.sel === 'degree' && DATA.degree) { el.innerHTML = degreePage(); wire(); return; }
  if (ui.sel === 'syllabus' && DATA.slug === 'degree' && DATA.degree) { el.innerHTML = degreePage(); wire(); return; }   
  if (ui.sel && ui.sel.startsWith('mod:')) { const m = ui.sel.slice(4); el.innerHTML = `<div class="crumb">by module</div><h2>${esc(m)}</h2><div class="dmeta"><span>${entries.filter(e=>e.module===m).length} graded things</span>${navHtml()}</div>${mapHtml([m])}`; wire(); return; }
  if (ui.sel && ui.sel.startsWith('type:')) { const b = typeBlocks.find(b => b.key === ui.sel); el.innerHTML = `<div class="crumb">by assignment</div><h2>${esc(b?b.title:'')}</h2><div class="dmeta"><span>${b?b.rows.length:0} graded things · due order</span>${navHtml()}</div>` + (b ? '<div class="map">' + b.rows.map(mapLine).join('') + '</div>' : ''); wire(); return; }
  const e = byKey[ui.sel];
  if(!e){ el.innerHTML = '<div class="empty">Pick a row on the left.</div>'; return; }
  const c = e.card, s = st(e.key);
  const crumb = `<div class="crumb"><a data-go="mod:${esc(e.module)}">${esc(e.module)}</a> › <a data-go="type:${esc(typeOf(e))}">${esc(typeOf(e))}</a></div>`;
  const prog = `<div class="prog">
      ${clockHtml(e.key)}
      <label>my score</label><input id="sc" value="${esc(s.score)}" inputmode="decimal" placeholder="—"> <span>/</span> <input id="of" value="${esc(s.of!==''?s.of:e.pts)}" inputmode="decimal">
      <button class="btn gold" id="mdone">mark done</button>
      <button class="btn" id="mturn">turned in · not graded</button>
      <button class="btn" id="mreset">reset</button>
      <span class="pstate">${s.status==='done'?'done'+(s.secs?' · '+mmss(s.secs):''):s.status==='turned'?'turned in (not graded)':'open'}</span>
    </div>`;
  const links = [e.url?`<a href="${esc(e.url)}" target="_blank" rel="noopener">open in Canvas ↗</a>`:'', e.video?`<a href="${esc(e.video)}" target="_blank" rel="noopener">the video ↗</a>`:'',
    (c&&c.quiz&&c.quiz!==e.url)?`<a href="${esc(c.quiz)}" target="_blank" rel="noopener">the quiz ↗</a>`:''].filter(Boolean).join(' ');
  el.innerHTML = `${crumb}<h2>${esc(e.title)}</h2>
    <div class="dmeta">${e.due?`<span>due ${esc(e.due)}${e.time?' '+esc(e.time):''}</span>`:''}${e.pts?`<span>${esc(e.pts)} pts</span>`:''}${links}${navHtml()}</div>
    ${prog}
    ${c ? cardFindBar() : ''}
    ${c ? cardDrawers(c) : `<div class="nocard">no card yet — the sheet for this one comes from its transcript. It is on the map so the class is whole; mark it done when you have taken it.</div>`}`;
  if (c) wireCardFind(c, e);   
  const $sc=document.getElementById('sc'), $of=document.getElementById('of');
  const cur = () => { const o=st(e.key); return {status:o.status, score:$sc.value.trim(), of:$of.value.trim(), secs:o.secs||0}; };
  document.getElementById('mdone').onclick = ()=>{ const v=cur(); v.status='done'; const secs = stopClock(e.key); if (secs) v.secs = Math.round(secs); store[e.key]=v; save(); renderAll(); if (!v.score) { const i = document.getElementById('sc'); if (i) { i.focus(); i.placeholder = 'score?'; } } };
  document.getElementById('mturn').onclick = ()=>{ const v=cur(); v.status='turned'; store[e.key]=v; save(); renderAll(); };
  document.getElementById('mreset').onclick = ()=>{ delete store[e.key]; stopClock(e.key); save(); renderAll(); };
  document.getElementById('clock').onclick = ()=>{ if (clocks[e.key]) { const secs = stopClock(e.key); const v = st(e.key); v.secs = Math.round((v.secs||0) + secs); store[e.key] = v; save(); } else { clocks[e.key] = Date.now(); saveClocks(); } renderAll(); };
  const persist=()=>{ const v=cur(); store[e.key]=v; save(); renderGrade(); };
  $sc.oninput=persist; $of.oninput=persist;
  wire();
}
function go(key, drawerName){
  
  
  
  
  
  
  
  
  ui.sel = key; reveal(key); renderAll(); if (drawerName) { const d = document.querySelector(`details.dr[data-dr="${drawerName}"]`); if (d) { d.open = true; ui.dopen[drawerName] = 1; saveUi(); d.scrollIntoView({block:'start', behavior:'smooth'}); } } }
function step(d){ const f = flat(); if(!f.length) return; let i = f.indexOf(ui.sel); i = i < 0 ? 0 : Math.min(f.length-1, Math.max(0, i + d)); go(f[i]); }
function wire(){ const p=document.getElementById('prev'), n=document.getElementById('next'); if(p) p.onclick=()=>step(-1); if(n) n.onclick=()=>step(1);
  document.querySelectorAll('#sheet details.dr').forEach(d => d.addEventListener('toggle', () => { ui.dopen[d.dataset.dr] = d.open ? 1 : 0; saveUi(); }));
  if (clockTimer) clearInterval(clockTimer); clockTimer = setInterval(tickClock, 1000); }
function num(x){ const n=parseFloat(x); return isFinite(n)?n:null; }







const choose = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
function dropSet(items, n){
  if (n <= 0 || items.length <= n) return new Set();
  const E = items.reduce((a, x) => a + x.sc, 0), P = items.reduce((a, x) => a + x.of, 0);
  if (choose(items.length, n) > 30000) return new Set(items.map((_, i) => i).sort((a, b) => items[a].sc / items[a].of - items[b].sc / items[b].of).slice(0, n));
  let best = [], bestPct = -1;
  const walk = (start, chosen) => {
    if (chosen.length === n) { const e = chosen.reduce((a, i) => a + items[i].sc, 0), p = chosen.reduce((a, i) => a + items[i].of, 0); const pct = (P - p) > 0 ? (E - e) / (P - p) : -1; if (pct > bestPct) { bestPct = pct; best = chosen.slice(); } return; }
    for (let i = start; i < items.length; i++) { chosen.push(i); walk(i + 1, chosen); chosen.pop(); } };
  walk(0, []); return new Set(best);
}

function renderGrade(){ renderGradeLine(); const g = document.getElementById('grade'); if (g) g.title = [...g.childNodes].map(n => n.textContent.trim()).filter(Boolean).join(' '); }   
function renderGradeLine(){
  
  
  if (DATA.combined && DATA.gradingOf) {
    const el0 = document.getElementById('grade'); if (!el0) return;
    const out = Object.entries(DATA.gradingOf).map(([cls, G]) => {
      const rows = entries.filter(e => e.cls === cls), groups = {}; let scored = 0;
      for (const e of rows){ const s = st(e.key); const sc = num(s.score); if (sc === null) continue;
        const of = num(s.of) !== null ? num(s.of) : num(e.pts); if (of === null || of <= 0) continue;
        const g = s.group || (G && G.groupOf && G.groupOf[typeOf(e)]) || typeOf(e);
        (groups[g] = groups[g] || []).push({sc, of}); scored++; }
      if (!scored) return `<span class="cat">${esc((rows[0] || {}).clsname || cls)} — no scores yet</span>`;
      let wsum = 0, wden = 0, rawE = 0, rawP = 0;
      for (const [g, items] of Object.entries(groups)){
        const drop = dropSet(items, (G && G.drop && G.drop[g]) || 0);
        const kept = items.filter((_, i) => !drop.has(i));
        const e2 = kept.reduce((a, x) => a + x.sc, 0), p2 = kept.reduce((a, x) => a + x.of, 0);
        rawE += e2; rawP += p2; if (p2 <= 0) continue;
        const w = G && G.weights ? (G.weights[g] || 0) : 1; wsum += w * e2 / p2; wden += w; }
      const weighted = G && G.weights && wden > 0;
      const pct = weighted ? Math.round(wsum / wden * 1000) / 10 : Math.round(rawE / rawP * 1000) / 10;
      return `<b>${esc((rows[0] || {}).clsname || cls)} ${pct}%</b> <span class="cat">${scored} scored</span>`;
    });
    el0.innerHTML = out.join(' <span class="cat">·</span> ') + ' <span class="cat">weighted like Canvas, one class at a time</span>';
    return;
  }
  const G = DATA.grading || null; let secs = 0, scored = 0; const groups = {};
  for (const e of entries){ const s = st(e.key); if (s.secs) secs += s.secs; const sc = num(s.score); if (sc === null) continue;
    const of = num(s.of) !== null ? num(s.of) : num(e.pts); if (of === null || of <= 0) continue;
    const g = s.group || (G && G.groupOf && G.groupOf[typeOf(e)]) || typeOf(e);
    (groups[g] = groups[g] || []).push({sc, of}); scored++; }
  const el = document.getElementById('grade'); if (!el) return;
  if (!scored){ el.innerHTML = 'enter your scores → running total appears here' + (secs ? ` <span class="cat">⏱ ${mmss(secs)}</span>` : ''); return; }
  const round = n => Math.round(n * 100) / 100; let rawE = 0, rawP = 0, wsum = 0, wden = 0; const parts = [];
  for (const [g, items] of Object.entries(groups)){
    const drop = dropSet(items, (G && G.drop && G.drop[g]) || 0);
    const kept = items.filter((_, i) => !drop.has(i)); const e = kept.reduce((a, x) => a + x.sc, 0), p = kept.reduce((a, x) => a + x.of, 0);
    rawE += items.reduce((a, x) => a + x.sc, 0); rawP += items.reduce((a, x) => a + x.of, 0);
    if (p <= 0) continue;
    const w = G && G.weights ? (G.weights[g] || 0) : 1; wsum += w * e / p; wden += w;
    parts.push(`<span class="cat">${esc(g)} ${round(100 * e / p)}%${drop.size ? ` (−${drop.size} dropped)` : ''}${G && G.weights && !G.weights[g] ? ' (no weight in the syllabus)' : ''}</span>`);
  }
  const weighted = G && G.weights && wden > 0;
  const pct = weighted ? Math.round(wsum / wden * 1000) / 10 : Math.round(rawE / rawP * 1000) / 10;
  el.innerHTML = `<b>${pct}%</b> <span class="cat">${weighted ? 'weighted like Canvas' : 'raw points'} · ${scored} scored · ${round(rawE)}/${round(rawP)} points</span>${parts.join('')}${secs ? ` <span class="cat">⏱ ${mmss(secs)}</span>` : ''}`;
}



document.addEventListener('keydown', e => { if (e.key !== '/' || e.metaKey || e.ctrlKey) return; const t = document.activeElement; if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName)) return; e.preventDefault(); const cf = document.getElementById('cfq'); if (cf) { cf.focus(); cf.select(); return; } go('find'); });
try { const _g = new URLSearchParams(location.search).get('go'); if (_g) ui.sel = _g; } catch(_) {}   
function renderAll(){ if (!ui.sel) ui.sel = DATA.combined ? 'map' : 'syllabus'; renderNav(); renderPage(); renderGrade(); saveUi(); }
document.getElementById('chips').addEventListener('click', e => {
  if (e.target.closest('[data-cal]')) { ui.sel = 'calendar'; renderAll(); return; }
  if (e.target.closest('[data-navhide]')) { ui.nav = 0; applyNav(); saveUi(); return; }
  const b = e.target.closest('[data-tab]'); if (!b) return; ui.tab = b.dataset.tab; renderAll(); });









(() => { let B = document.getElementById('navbar');
  if (!B) { const N = document.querySelector('.nav'); if (!N) return;
    B = document.createElement('div'); B.className = 'navbar'; B.id = 'navbar';
    B.innerHTML = '<button type="button" class="btn ico" data-cal title="the calendar — week across, the semester down" aria-label="the calendar">' + CAL + '</button>'
      + '<button type="button" class="btn ico navtog" data-navhide title="hide the tree" aria-label="hide the tree">‹</button>';
    N.prepend(B); }
  B.addEventListener('click', e => {
    if (e.target.closest('[data-cal]')) { ui.sel = 'calendar'; renderAll(); return; }
    if (e.target.closest('[data-navhide]')) { ui.nav = ui.nav ? 0 : 1; applyNav(); saveUi(); return; }
    if (e.target.closest('[data-plan]')) { const F = document.getElementById('floors'); if (!F) return;
      if (!ui.nav) { ui.nav = 1; applyNav(); saveUi(); F.open = true; } else F.open = !F.open;
      if (F.open) { const N = B.closest('.nav'); if (N) N.scrollTop = 0; } }   
  });
  
  
  const F = document.getElementById('floors');
  if (F) F.addEventListener('toggle', planSync); planSync();
})();
function planSync(){ const F = document.getElementById('floors'), P = document.querySelector('#navbar [data-plan]'); if (!F || !P) return;
  const on = !!F.open && !!ui.nav; P.setAttribute('aria-expanded', on ? 'true' : 'false'); P.classList.toggle('on', on); }


function applyNav(){ document.querySelector('.app').classList.toggle('navhidden', !ui.nav);
  const t = document.querySelector('#navbar .navtog'); if (t) { const w = ui.nav ? 'hide the tree' : 'show the tree'; t.textContent = ui.nav ? '‹' : '›'; t.title = w; t.setAttribute('aria-label', w); } planSync(); }

{ const ns = document.getElementById('navshow'); if (ns) ns.addEventListener('click', () => { ui.nav = 1; applyNav(); saveUi(); }); }
applyNav();

(() => { const page = document.querySelector('.page'), app = document.querySelector('.app');
  page.addEventListener('scroll', () => { const t = page.scrollTop; if (t > 60) app.classList.add('hidebars'); else if (t < 10) app.classList.remove('hidebars'); }, {passive: true}); })();
document.getElementById('tree').addEventListener('click', e => {
  const q = e.target.closest('[data-qd]');
  if (q) { const k = q.dataset.qd; const v = st(k); v.status = 'done'; const secs = stopClock(k); if (secs) v.secs = Math.round(secs); store[k] = v; save(); go(k); const i = document.getElementById('sc'); if (i) { i.focus(); i.placeholder = 'score?'; } return; }
  const row = e.target.closest('.nr'); if (!row) return;
  if (e.target.closest('.chev') && row.dataset.x) { ui.x[row.dataset.x] = isX(row.dataset.x) ? 0 : 1; renderAll(); return; }
  if (row.dataset.sel) { if (row.dataset.x && !isX(row.dataset.x)) ui.x[row.dataset.x] = 1; if (row.dataset.adview) { ui.adview = row.dataset.adview; saveUi(); } go(row.dataset.sel, row.dataset.drawer); return; }
  if (row.dataset.x) { ui.x[row.dataset.x] = isX(row.dataset.x) ? 0 : 1; renderAll(); }
});
document.getElementById('sheet').addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go);
  
  
  const wr = e.target.closest('[data-wl]'); if (wr) { const el = document.getElementById(wr.dataset.wl); if (el) { el.scrollIntoView({block: 'center', behavior: 'smooth'}); el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 1800); } return; }
  const pc = e.target.closest('[data-pcopy]'); if (pc) { const pre = pc.closest('.pbox').querySelector('pre'); navigator.clipboard.writeText(pre.textContent).then(() => { pc.textContent = 'copied'; setTimeout(() => { pc.textContent = 'copy the box'; }, 1500); }, () => { pc.textContent = 'select it and ⌘C'; }); return; }
  
  const lg = e.target.closest('.labgo'); if (!lg) return; e.preventDefault();
  let d = document.getElementById('labfile-' + lg.dataset.labfile); while (d) { if (d.tagName === 'DETAILS') d.open = true; d = d.parentElement; }
  const ln = document.getElementById('labln-' + lg.dataset.labfile + '-' + lg.dataset.labline); if (!ln) return;
  document.querySelectorAll('.labcode .ln.hit').forEach(x => x.classList.remove('hit')); ln.classList.add('hit'); ln.scrollIntoView({ block: 'center', behavior: 'smooth' }); });



function autoMarks(){
  if (DATA.share) return;
  
  
  const feeds = DATA.combined ? Object.keys(DATA.gradingOf || {}) : [DATA.slug];
  feeds.forEach(fslug => {
  const fkey = 'psu:' + fslug;
  fetch('marks-' + fslug + '.json', {cache: 'no-store'}).then(r => r.ok ? r.json() : null).then(o => {
    if (!o || !o._at) return; const stampNow = o._at + '/' + (o._v || 1); let last = ''; try { last = localStorage.getItem(fkey + ':marksAt') || ''; } catch(_) {}
    if (stampNow === last) return;
    const msg = importMarks(o); try { localStorage.setItem(fkey + ':marksAt', stampNow); } catch(_) {}
    renderAll(); const st_ = document.getElementById('mk-status'); if (st_) st_.textContent = 'imported by itself from the marks file of ' + o._at.slice(0, 16).replace('T', ' ') + ' — ' + msg;
  }).catch(() => {});
  });
}
window.addEventListener('focus', autoMarks);

(() => { const sh = document.getElementById('sheet');
  const finish = msg => { ui.dopen.marks = 1; saveUi(); renderAll(); const s = document.getElementById('mk-status'); if (s) s.textContent = msg; };
  sh.addEventListener('click', e => {
    const b = e.target.closest('#mk-file,#mk-paste,#mk-export'); if (!b) return;
    if (b.id === 'mk-file') { fetch('marks-' + DATA.slug + '.json', {cache: 'no-store'}).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(o => finish(importMarks(o))).catch(err => finish('no marks file beside the book (' + err.message + ') — run marks-in.py ' + DATA.slug + ', or paste the JSON')); }
    else if (b.id === 'mk-paste') { const t = document.getElementById('mk-text'); let o; try { o = JSON.parse(t.value); } catch (err) { finish('that is not JSON: ' + err.message); return; } finish(importMarks(o)); }
    else if (b.id === 'mk-export') { const out = {}; entries.forEach(e => { if (store[e.key]) out[e.title] = store[e.key]; }); const t = document.getElementById('mk-text'); t.value = JSON.stringify(out, null, 1); t.focus(); t.select(); const s = document.getElementById('mk-status'); if (s) s.textContent = Object.keys(out).length + ' marks in the box — ⌘C to copy'; }
  }); })();

document.querySelector('header').addEventListener('click', e => { const b = e.target.closest('[data-deck]'); if (!b) return; if (b.dataset.deck === 'degree' && DATA.degree) { ui.x['degree'] = 1; go('degree', b.dataset.drawer || null); } });






(() => { const F = document.getElementById('floors'); if (!F) return;
  
  
  
  
  const K = F;
  try { if (localStorage.getItem('book_floors') === '1') K.open = true; } catch(_) {}
  K.addEventListener('toggle', () => { try { localStorage.setItem('book_floors', K.open ? '1' : '0'); } catch(_) {} });
  const up = () => { if (F.dataset.up) location.href = F.dataset.up; };
  
  const stops = () => [...F.querySelectorAll('.crumbs a, .crumbs button, .kids a')];
  const openKids = () => { K.open = true; const a = F.querySelector('.kids a'); if (a) a.focus(); };
  F.addEventListener('click', e => { if (e.target.closest('[data-floorkids]')) openKids(); });
  F.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key, t = e.target;
    
    if (k === 'Escape') { const P = document.querySelector('#navbar [data-plan]'); if (P) { e.preventDefault(); e.stopPropagation(); F.open = false; P.focus(); } return; }
    if (k === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); if (t.matches('.fl-sum') && K.open) K.open = false; else up(); return; }
    if (k === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); if (t.closest('.kids a')) t.click(); else if (t.matches('.fl-sum')) K.open = true; return; }
    if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); e.stopPropagation();
      if (k === 'ArrowDown' && t.matches('.fl-sum') && !K.open) { K.open = true; return; }
      const s = stops(), i = s.indexOf(t), n = s[Math.max(0, Math.min(s.length - 1, (i < 0 ? 0 : i) + (k === 'ArrowDown' ? 1 : -1)))]; if (n) n.focus(); }
  });
  document.addEventListener('keydown', e => { if ((e.key !== 'z' && e.key !== 'Z') || e.metaKey || e.ctrlKey || e.altKey) return; const t = e.target || {}; if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return; e.preventDefault(); up(); });
})();

(() => { const sh = document.getElementById('sheet');
  sh.addEventListener('input', e => { if (e.target.id !== 'fq') return; ui.fq = e.target.value; saveUi(); const box = document.getElementById('fout'); if (box) box.innerHTML = findOut(ui.fq); });
  sh.addEventListener('input', e => { if (e.target.id !== 'trq') return; ui.trq = e.target.value; saveUi(); const box = document.getElementById('trhits'); if (box) box.innerHTML = trHitsHtml(ui.trq); });   
  sh.addEventListener('input', e => { if (e.target.id !== 'adq') return; ui.adq = e.target.value; saveUi(); const box = document.getElementById('adhits'); if (box) box.innerHTML = adHitsHtml(adSearch(ui.adq), ui.adq); });
  sh.addEventListener('click', e => {
    const c = e.target.closest('[data-adcopy]'); if (c) { const sec = (DATA.addendum.sections || []).find(x => x.key === c.dataset.adcopy); if (!sec) return; navigator.clipboard.writeText(cleanCode(sec.src)).then(() => { c.textContent = 'copied, code only — paste it into Eclipse'; setTimeout(() => { c.textContent = 'copy the file'; }, 2000); }, () => { c.textContent = 'select it and ⌘C'; }); return; }
    const g = e.target.closest('[data-adgo]'); if (g) { ui.dopen[g.dataset.adgo] = 1; saveUi(); const dd = document.querySelector(`details.dr[data-dr="${g.dataset.adgo}"]`); if (dd) dd.open = true; const ln = document.getElementById(g.dataset.adline); if (ln) { ln.scrollIntoView({block: 'center', behavior: 'smooth'}); ln.classList.add('hit'); setTimeout(() => ln.classList.remove('hit'), 2500); } return; }
    const v = e.target.closest('[data-adview]'); if (v) { ui.adview = v.dataset.adview; saveUi(); renderAll(); const a = v.dataset.adanchor && document.getElementById(v.dataset.adanchor); if (a) { a.scrollIntoView({block: 'center', behavior: 'smooth'}); a.classList.add('hit'); setTimeout(() => a.classList.remove('hit'), 2500); } return; }
    const cc = e.target.closest('[data-fq]'); if (cc) { ui.fq = cc.dataset.fq; saveUi(); const i = document.getElementById('fq'); if (i) i.value = ui.fq; const box = document.getElementById('fout'); if (box) box.innerHTML = findOut(ui.fq); return; }
    const pj = e.target.closest('[data-pjump]'); if (pj) { const a = document.getElementById(pj.dataset.pjump); if (a) a.scrollIntoView({block: 'start', behavior: 'smooth'}); return; }
    const fh = e.target.closest('[data-fhref]'); if (fh) { location.href = fh.dataset.fhref; return; }   
    const k = e.target.closest('[data-adcard]'); if (k) go(k.dataset.adcard, 'glossary');
  }); })();

(() => { const sh = document.getElementById('sheet'); const rerender = () => { ui.dopen.notes = 1; saveUi(); renderPage(); };
  sh.addEventListener('keydown', e => {
    if (e.target.id === 'nnew' && e.key === 'Enter') { const t = e.target.value.trim(); if (!t) return; const id = e.target.dataset.nid; (notesLocal[id] = notesLocal[id] || []).push({t, at: stamp()}); saveNotes(); rerender(); const i = document.getElementById('nnew'); if (i) i.focus(); }
    else if (e.target.classList && e.target.classList.contains('ntext') && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
  sh.addEventListener('focusout', e => { const el = e.target; if (!(el.classList && el.classList.contains('ntext'))) return; const a = notesLocal[el.dataset.nid] || []; const n = a[+el.dataset.ni]; if (!n) return;
    const t = el.textContent.trim(); if (t === n.t) return; if (!t) a.splice(+el.dataset.ni, 1); else n.t = t; saveNotes(); rerender(); });
  sh.addEventListener('click', e => { const x = e.target.closest('[data-nx]'); if (!x) return; (notesLocal[x.dataset.nid] || []).splice(+x.dataset.nx, 1); saveNotes(); rerender(); }); })();
document.addEventListener('keydown', e => { if (/^(INPUT|TEXTAREA)$/.test((e.target||{}).tagName) || (e.target && e.target.isContentEditable)) return; if (e.key==='ArrowRight'||e.key==='j') step(1); else if (e.key==='ArrowLeft'||e.key==='k') step(-1); });
if (ui.sel && ui.sel !== 'syllabus' && ui.sel !== 'calendar' && !ui.sel.startsWith('mod:') && !ui.sel.startsWith('type:') && !byKey[ui.sel]) ui.sel = 'syllabus';
renderAll();
autoMarks();


(DATA.combined ? Object.keys(DATA.gradingOf || {}) : [DATA.slug]).forEach(c => ['', ':notes', ':clock'].forEach(sfx => Vault.box('psu:' + c + sfx)));
Vault.settle(renderAll);
})();
