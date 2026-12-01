









(function () {
  'use strict';
  const g = id => document.getElementById(id);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = (k, v) => { try { if (v === undefined) return localStorage[k]; localStorage[k] = v; } catch (e) { } return undefined; };

  
  
  
  
  let MODELS = [], DEFAULT = 'LTX-2.3';
  const NONE = { id: '', engine: 'ltx', road: 'distilled', pack: '', cfg: false, label: '', ready: false };
  const fullId = id => id && !id.includes('|') ? DEFAULT + '|' + id : id;
  async function vidModels() {
    try {
      const r = await (await fetch(API + '/video/models')).json();
      MODELS = r.models || []; DEFAULT = r.default || DEFAULT;
      const sel = g('vidModel'), want = fullId(sel.value || store('leo_vid_model') || 'distilled');
      sel.innerHTML = MODELS.length ? MODELS.map(m => `<option value="${esc(m.id)}">${esc(m.label)}</option>`).join('')
        : '<option value="">— no video model yet: load one in ⚙ —</option>';
      if (sel.dataset.tip == null) sel.dataset.tip = sel.title;
      sel.title = MODELS.length ? sel.dataset.tip : (r.empty || '');
      const ok = MODELS.find(m => m.id === want) || MODELS.find(m => m.id === DEFAULT + '|distilled') || MODELS[0];
      if (ok) sel.value = ok.id;
      paintEngine();
      return r;
    } catch (e) { return null; }
  }
  function curModel() {
    const id = g('vidModel').value;
    return MODELS.find(m => m.id === id) || NONE;
  }
  
  function paintEngine() {
    const m = curModel(), dev = !!m.cfg;
    document.body.classList.toggle('devroad', dev);
    const note = g('vidNegNote');
    if (note) note.textContent = dev ? '· read on the dev road' : '· not read on the distilled road';
    const hq = m.road === 'dev-hq', st = g('vidSteps');
    if (st && !st.dataset.touched) st.value = hq ? 15 : 30;   
    try { paintVidFolds(); } catch (e) { }
  }

  
  
  
  
  
  
  const SHOTS = {
    simple: { label: 'Simple', add: '', note: 'one prompt, and the picture on the stage (if any) as the start — the clapboard as it was.' },
    director: { label: 'Director', add: '＋ moment', note: 'moments on a timeline: each can hold a DIFFERENT picture (where the clip should be at that moment) and a line (what happens from there, for its seconds). Not one picture pinned everywhere. Pictures after the first are hints on the distilled road, firmer on the dev road.' },
    storyboard: { label: 'Storyboard', add: '＋ shot', note: 'shots in order: a reference picture and a line per shot, for its seconds — with the Multi-Ref Storyboard LoRA, which cuts the clip into shots and holds your references (its author\'s own recipe).' },
    multiref: { label: 'Multi-ref', add: '＋ reference', note: 'up to four reference pictures of your characters, held across ONE scene at a gentle strength, with the same LoRA. Experimental: the references are spread evenly through the clip; the prompt says what happens.' },
  };
  let SHOT = 'simple', ROWS = [];
  const blank = () => ({ img: null, text: '', sec: 2, str: SHOT === 'multiref' ? 0.6 : 0.9 });
  function setShot(s) {
    if (!SHOTS[s]) s = 'simple';
    SHOT = s; store('leo_vid_shot', s);
    document.querySelectorAll('#vidShots button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.shot === s)));
    g('vidShotNote').textContent = SHOTS[s].note;
    g('vidTL').hidden = s === 'simple';
    if (s !== 'simple' && !ROWS.length) ROWS = s === 'director' ? [blank(), blank()] : s === 'storyboard' ? [blank(), blank(), blank()] : [blank(), blank()];
    g('vidTLAdd').textContent = SHOTS[s].add || '＋';
    renderRows();
    try { paintVidFolds(); } catch (e) { }
  }
  function totalSec() { return SHOT === 'multiref' ? (+g('vidSec').value || 4) : ROWS.reduce((t, r) => t + (+r.sec || 0), 0); }
  function renderRows() {
    const box = g('vidTLRows'); if (!box) return;
    box.innerHTML = '';
    let t = 0;
    ROWS.forEach((r, i) => {
      const row = document.createElement('div'); row.className = 'tl-row';
      const noun = SHOT === 'storyboard' ? 'shot' : SHOT === 'multiref' ? 'reference' : 'moment';
      const when = SHOT === 'multiref' ? '' : `<span class="tl-at" title="when this ${noun} starts">${t.toFixed(1)} s</span>`;
      row.innerHTML = `<div class="tl-pic">${r.img ? `<img alt="the picture for ${noun} ${i + 1}" src="${esc(r.img)}">` : '<span class="tl-none">no picture</span>'}
          <div class="tl-pic-keys"><button type="button" data-k="stage" title="the picture on the stage">⬚ stage</button><button type="button" data-k="file" title="a picture from a file">📁</button>${r.img ? '<button type="button" data-k="clear" title="no picture for this one" aria-label="clear the picture">✕</button>' : ''}</div></div>
        <div class="tl-body"><div class="tl-head"><b>${noun} ${i + 1}</b>${when}<button type="button" class="tl-x" data-k="del" title="remove this ${noun}" aria-label="remove ${noun} ${i + 1}">✕</button></div>
          ${SHOT === 'multiref' ? '' : `<input class="tl-text" type="text" value="${esc(r.text)}" placeholder="what happens — e.g. she turns to the window" aria-label="the line for ${noun} ${i + 1}">`}
          <div class="tl-nums">${SHOT === 'multiref' ? '' : `<label class="mini">for <input class="tl-sec" type="number" min="0.5" max="20" step="0.5" value="${r.sec}" aria-label="seconds for ${noun} ${i + 1}"> s</label>`}
            <label class="mini" title="how hard the picture holds: 1 = exactly this picture · lower = a gentle pull">hold <input class="tl-str" type="number" min="0.1" max="1" step="0.05" value="${r.str}" aria-label="how hard the picture holds for ${noun} ${i + 1}"></label></div></div>`;
      row.querySelector('[data-k="stage"]').onclick = () => { if (typeof outURL !== 'undefined' && outURL) { r.img = outURL; renderRows(); } else toast('nothing on the stage — make or pick a picture first'); };
      row.querySelector('[data-k="file"]').onclick = async () => {
        if (!invoke) return; let p; try { p = await invoke('pick_image'); } catch (e) { return; } if (!p) return;
        try { r.img = await invoke('read_b64', { path: p }); renderRows(); } catch (e) { toast('could not read that picture: ' + e); }
      };
      const cl = row.querySelector('[data-k="clear"]'); if (cl) cl.onclick = () => { r.img = null; renderRows(); };
      row.querySelector('[data-k="del"]').onclick = () => { ROWS.splice(i, 1); renderRows(); };
      const tx = row.querySelector('.tl-text'); if (tx) tx.oninput = () => { r.text = tx.value; };
      const sc = row.querySelector('.tl-sec'); if (sc) sc.onchange = () => { r.sec = Math.max(0.5, +sc.value || 2); renderRows(); };
      const sr = row.querySelector('.tl-str'); sr.onchange = () => { r.str = Math.max(0.1, Math.min(1, +sr.value || 0.9)); };
      box.appendChild(row); t += (+r.sec || 0);
    });
    const fps = +g('vidFps').value || 24, T = totalSec(), f = Math.max(9, Math.round(T * fps / 8) * 8 + 1);
    g('vidTLSum').textContent = ROWS.length ? `clip: ${T.toFixed(1)} s · ${f} frames at ${fps} fps${SHOT === 'multiref' ? ' (the length control sets it)' : ' (the shots set it)'}` : 'no ' + (SHOT === 'storyboard' ? 'shots' : SHOT === 'multiref' ? 'references' : 'moments') + ' yet';
    g('vidTLAdd').disabled = SHOT === 'multiref' && ROWS.length >= 4;
    try { paintVidFolds(); } catch (e) { }
  }
  const STORYBOARD_LORA = /multi.?ref|storyboard|多参/i;
  
  function decorate(body) {
    const m = curModel();
    body.road = m.road; body.pack = m.pack || '';
    if (m.cfg) { body.cfg = +g('vidCfg').value || 3; body.steps = +g('vidSteps').value || (m.road === 'dev-hq' ? 15 : 30); body.teacache = g('vidTeaCache').checked; }
    body.shot = SHOT;
    if (SHOT === 'simple') return body;
    const fps = body.fps || 24;
    delete body.image; delete body.loop;   
    if (SHOT === 'multiref') {
      const refs = ROWS.filter(r => r.img), T = (body.frames - 1) / fps;
      body.anchors = refs.map((r, i) => ({ image: r.img, sec: refs.length > 1 ? +(i * T / refs.length).toFixed(3) : 0, strength: r.str, label: 'reference ' + (i + 1) }));
    } else {
      let t = 0, last = body.prompt || '';
      body.anchors = []; body.segments = [];
      ROWS.forEach((r, i) => {
        if (r.img) body.anchors.push({ image: r.img, sec: +t.toFixed(3), strength: r.str, label: (SHOT === 'storyboard' ? 'shot ' : 'moment ') + (i + 1) });
        const line = (r.text || '').trim() || last;   
        body.segments.push({ text: line, sec: +r.sec || 2 }); last = line; t += (+r.sec || 2);
      });
      body.frames = Math.max(9, Math.round(t * fps / 8) * 8 + 1);
    }
    if (SHOT !== 'director') {
      const have = (body.loras || []).some(l => STORYBOARD_LORA.test(l.file));
      const opt = [...document.querySelectorAll('#vidLoras .vid-lora option')].map(o => o.value).find(v => v && STORYBOARD_LORA.test(v));
      if (!have && opt && (body.loras || []).length < 3) (body.loras = body.loras || []).push({ file: opt, strength: 1 });
      if (!have && !opt) toast('the Multi-Ref Storyboard LoRA is not in models/ltx-loras — add it with ＋ Add models (it rides without it, just less held)');
    }
    return body;
  }
  function summary() {
    const m = curModel();
    const bits = [(m.pack ? m.pack + ' · ' : '') + m.road];
    if (SHOT !== 'simple') bits.push(SHOTS[SHOT].label.toLowerCase() + ' · ' + ROWS.length + ' ' + (SHOT === 'storyboard' ? 'shots' : SHOT === 'multiref' ? 'refs' : 'moments'));
    return bits.join(' · ');
  }
  
  async function restore(rec) {
    rec = rec || {};
    await vidModels();
    const sel = g('vidModel');
    const id = (rec.pack || DEFAULT) + '|' + (rec.road || (rec.mode === 'two-stage' ? 'dev' : 'distilled'));
    if (MODELS.some(m => m.id === id)) { sel.value = id; store('leo_vid_model', id); }
    else if (rec.road || rec.engine) toast('the video model it used (' + id.replace('|', ' · ') + ') is not on disk now — the current pick stays');
    paintEngine();
    if (rec.cfg != null) g('vidCfg').value = rec.cfg;
    if (rec.steps != null) { g('vidSteps').value = rec.steps; g('vidSteps').dataset.touched = '1'; }
    g('vidTeaCache').checked = !!rec.teacache;
    const shot = SHOTS[rec.shot] ? rec.shot : 'simple';
    ROWS = [];
    if (shot !== 'simple') {
      const pics = [];
      for (const a of (rec.anchors || [])) {
        let img = null;
        try { const r = await (await fetch(API + '/video/anchor?name=' + encodeURIComponent(a.file))).json(); img = r.image || null; } catch (e) { }
        pics.push({ img, sec: +a.sec || 0, str: a.strength != null ? a.strength : 0.9 });
      }
      if (shot === 'multiref') ROWS = pics.map(p => ({ img: p.img, text: '', sec: 2, str: p.str }));
      else {
        let t = 0;
        ROWS = (rec.segments || []).map(sg => {
          const p = pics.find(x => Math.abs(x.sec - t) < 0.05) || null; const row = { img: p ? p.img : null, text: sg.text || '', sec: +sg.sec || 2, str: p ? p.str : 0.9 };
          t += row.sec; return row;
        });
        if (!ROWS.length) ROWS = pics.map(p => ({ img: p.img, text: '', sec: 2, str: p.str }));
      }
    }
    setShot(shot);
  }

  
  
  
  let DOOR = [];
  async function doorPick(folder) {
    if (!invoke) { toast('the one door works inside the app'); return; }
    let paths = [];
    try { paths = folder ? [await invoke('pick_folder')] : await invoke('pick_files'); } catch (e) { return; }
    paths = (paths || []).filter(Boolean);
    if (!paths.length) return;
    g('door').hidden = false; g('door-list').innerHTML = '<div class="door-note">reading what they are…</div>'; g('door-log').textContent = '';
    try {
      const r = await (await fetch(API + '/models/sniff', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ paths }) })).json();
      if (r.error) throw new Error(r.error);
      DOOR = (r.items || []).map(it => Object.assign(it, { on: !!it.dest && !it.exists }));
      paintDoor();
    } catch (e) { g('door-list').innerHTML = '<div class="door-note">⚠ ' + esc(e.message || e) + ' — is the image engine running (⚙ ▶)?</div>'; }   
  }
  
  
  
  const kreaSelect = (it, i, name) => {
    const cm = /move$/.test(it.mode) ? 'move' : 'copy', o = (v, t) => `<option value="${v}"${it.mode === v ? ' selected' : ''}>${t}</option>`;
    return `<select data-m="${i}" aria-label="which Krea 2 roads for ${esc(name)}">${o('both-' + cm, 'PyTorch + MLX (' + cm + ' · convert)')}${o('pytorch-' + cm, 'PyTorch only (' + cm + ')')}${o('mlx', 'MLX only (convert · the file stays)')}</select>`;
  };
  const rowSelect = (it, i, name) => it.kind === 'krea2' ? kreaSelect(it, i, name) : it.kind === 'ltx-checkpoint'
    ? `<select data-m="${i}" aria-label="which road to convert ${esc(name)} for"><option value="distilled"${it.mode === 'distilled' ? ' selected' : ''}>convert · distilled (fast)</option><option value="dev"${it.mode === 'dev' ? ' selected' : ''}>convert · dev (CFG)</option><option value="both"${it.mode === 'both' ? ' selected' : ''}>convert · dev + distilled (two packs)</option></select>`
    : `<select data-m="${i}" aria-label="copy or move ${esc(name)}"><option value="copy"${it.mode === 'copy' ? ' selected' : ''}>${it.dest === 'ollama' ? 'import · keep the file' : 'copy'}</option><option value="move"${it.mode === 'move' ? ' selected' : ''}>${it.dest === 'ollama' ? 'import · file to the Trash' : 'move'}</option></select>`;
  function paintDoor() {
    const lib = (typeof HOME !== 'undefined' && HOME && HOME.models) ? HOME.models.replace(/\/models$/, '') : '';
    g('door-list').innerHTML = DOOR.map((it, i) => {
      const name = it.path.split('/').filter(Boolean).pop();
      const dest = it.dest === 'ollama' ? "Ollama (Leonardo's brain picker)" : it.dest ? it.dest.replace(lib, '').replace(/^\//, '') : '';
      return `<div class="door-row${it.dest ? '' : ' door-no'}">
        <label class="door-on"><input type="checkbox" data-i="${i}"${it.on ? ' checked' : ''}${it.dest ? '' : ' disabled'} aria-label="file ${esc(name)}"></label>
        <div class="door-what"><b>${esc(name)}</b> <span class="door-gb">${it.gb} GB</span><div>${esc(it.what)}</div>
          ${dest ? `<div class="door-dest">→ ${esc(dest)}${it.exists ? ' <b>(already there — skipped)</b>' : ''}</div>` : ''}<div class="door-sub">${esc(it.note || '')}</div></div>
        ${it.dest ? rowSelect(it, i, name) : ''}
      </div>`;
    }).join('') || '<div class="door-note">nothing picked</div>';
    g('door-list').querySelectorAll('input[data-i]').forEach(c => c.onchange = () => { DOOR[+c.dataset.i].on = c.checked; });
    g('door-list').querySelectorAll('select[data-m]').forEach(s => s.onchange = () => { DOOR[+s.dataset.m].mode = s.value; });
    g('door-go').disabled = !DOOR.some(it => it.on);
  }
  async function doorGo() {
    const items = DOOR.filter(it => it.on && it.dest && !it.exists).map(it => ({ path: it.path, dest: it.dest, mode: it.mode, kind: it.kind }));
    if (!items.length) { toast('nothing ticked to file'); return; }
    g('door-go').disabled = true;
    try {
      const r = await (await fetch(API + '/models/place', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items }) })).json();
      if (r.error) throw new Error(r.error);
    } catch (e) { g('door-log').textContent = '⚠ ' + (e.message || e); g('door-go').disabled = false; return; }
    const poll = setInterval(async () => {
      let s; try { s = await (await fetch(API + '/models/place/status')).json(); } catch (e) { return; }
      g('door-log').textContent = (s.running ? `filing ${s.done + 1} of ${s.total}: ${s.now}…\n` : '') + (s.log || []).join('\n');
      if (!s.running) {
        clearInterval(poll); g('door-go').disabled = false;
        try { loadModels(); } catch (e) { } try { vidLoras(); } catch (e) { } vidModels(); try { vidEncoders(); } catch (e) { }
        toast('📥 filed — the pickers are fresh');
      }
    }, 1000);
  }

  
  function wire() {
    const sel = g('vidModel'); if (!sel) return;
    sel.onchange = () => { store('leo_vid_model', sel.value); paintEngine(); };
    sel.addEventListener('mouseenter', () => { if (document.activeElement !== sel) vidModels(); });   
    document.querySelectorAll('#vidShots button').forEach(b => b.onclick = () => setShot(b.dataset.shot));
    g('vidTLAdd').onclick = () => { if (SHOT === 'multiref' && ROWS.length >= 4) return; ROWS.push(blank()); renderRows(); };
    g('vidTLStage').onclick = () => { if (typeof outURL !== 'undefined' && outURL) { const r = blank(); r.img = outURL; ROWS.push(r); renderRows(); } else toast('nothing on the stage'); };
    g('vidTLClear').onclick = () => { ROWS = []; renderRows(); };
    g('vidSteps').addEventListener('change', () => { g('vidSteps').dataset.touched = '1'; });
    ['vidFps', 'vidSec'].forEach(id => { const el = g(id); if (el) el.addEventListener('change', renderRows); });
    g('add-models').onclick = () => doorPick(false);
    g('add-folder').onclick = () => doorPick(true);
    g('door-x').onclick = () => { g('door').hidden = true; };
    g('door').onmousedown = e => { if (e.target.id === 'door') g('door').hidden = true; };   
    g('door-go').onclick = doorGo;
    g('door-open').onclick = async () => { if (invoke && typeof HOME !== 'undefined' && HOME) { try { await invoke('reveal', { path: HOME.models }); } catch (e) { } } };
    setShot(store('leo_vid_shot') || 'simple');
  }
  window.VID = { models: vidModels, cur: curModel, decorate, summary, restore, setShot, paintEngine, wire };
  wire();
})();
