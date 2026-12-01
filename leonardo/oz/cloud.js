

(function () {
  
  const API = window.LEO_AT.assistant;   
  const T = window.__TAURI__ && window.__TAURI__.core;
  const invoke = T && T.invoke, fileSrc = T && T.convertFileSrc;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const get = async p => (await fetch(API + p, { cache: 'no-store' })).json();
  const urlOf = path => fileSrc ? fileSrc(path) : `${API}/media/file?path=${encodeURIComponent(path)}`;
  const base = p => String(p).split('/').pop();
  let root = null, TOOLS = [], KEYS = [], tool = null, schema = null, values = {}, timer = null, shown = '';
  
  
  
  
  
  let shownJob = null, schemaTok = 0, tellT = null, polls = 0, mute = false, pinTop = null;   
  const watching = () => { try { return localStorage.getItem('leo_watch') !== '0'; } catch (e) { return true; } };
  const post = body => fetch(API + '/watch', { method: 'POST', body: JSON.stringify(body) }).catch(() => {});
  const clip = v => typeof v === 'string' && v.length > 400 ? v.slice(0, 400) + '…' : v;
  const formNow = () => ({ tab: 'cloud', tool: tool && tool.id, tool_name: tool && tool.name, model: root && root.querySelector('.cl-model') ? root.querySelector('.cl-model').value : '', values });
  const tell = act => { if (!watching()) return; if (act && !mute) post({ on: true, act }); clearTimeout(tellT); tellT = setTimeout(() => post({ on: true, form: formNow() }), 500); };
  
  
  
  
  const TIPS = window.LEO_TIPS, tipShut = k => { try { return TIPS ? TIPS.dismissed(k) : localStorage.getItem('leo_tip_' + k) === '1'; } catch (e) { return false; } };
  const tipSet = (k, open) => { try { if (TIPS) (open ? TIPS.revive(k) : TIPS.dismiss(k)); else if (open) localStorage.removeItem('leo_tip_' + k); else localStorage.setItem('leo_tip_' + k, '1'); } catch (e) {} };
  const tipI = (k, about) => `<button type="button" class="tip-i" data-tip="${esc(k)}" title="about this — press to show or hide" aria-label="About ${esc(about)}" aria-expanded="${!tipShut(k)}">ⓘ</button>`;
  const tipBox = (k, html) => `<div class="leo-tip" data-tipbox="${esc(k)}"${tipShut(k) ? ' hidden' : ''}>${html}<button type="button" class="tip-x" data-tip-shut="${esc(k)}" title="got it — close" aria-label="Close this tip">✕</button></div>`;
  const tipWire = host => host.addEventListener('click', e => { const i = e.target.closest('.tip-i[data-tip]'), x = e.target.closest('[data-tip-shut]'), k = i ? i.dataset.tip : x ? x.dataset.tipShut : null; if (!k) return;
    const box = host.querySelector(`[data-tipbox="${k}"]`), btn = host.querySelector(`.tip-i[data-tip="${k}"]`); if (!box) return; const open = i ? box.hidden : false;
    box.hidden = !open; tipSet(k, open); if (btn) btn.setAttribute('aria-expanded', open); e.preventDefault(); });
  window.LEO_TIP = { i: tipI, box: tipBox, wire: tipWire };   
  const mem = { get: k => { try { return localStorage.getItem('leo_cloud_' + k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { localStorage.setItem('leo_cloud_' + k, v); } catch (e) {} } };

  async function refresh() {
    let d; try { d = await get('/cloud/tools'); } catch (e) { d = null; }
    const st = root.querySelector('.cl-status');
    
    if (!d) { st.textContent = "Leonardo's server is not answering yet — trying again…"; if ((refresh.tries = (refresh.tries || 0) + 1) < 40) setTimeout(refresh, 3000); return; }
    
    
    
    if (st && /server is not answering yet/.test(st.textContent)) st.textContent = ''; refresh.tries = 0;
    TOOLS = d.tools || []; KEYS = d.keys || [];
    const sel = root.querySelector('.cl-tool');
    sel.innerHTML = TOOLS.map(t => `<option value="${esc(t.id)}">${esc(t.name)}${t.ready ? '' : ' (add a key)'}</option>`).join('');
    const want = wantTool || mem.get('tool'); wantTool = null; if (TOOLS.some(t => t.id === want)) sel.value = want;
    pickTool();
  }
  function pickTool() {
    tool = TOOLS.find(t => t.id === root.querySelector('.cl-tool').value) || TOOLS[0]; if (!tool) return;
    mem.set('tool', tool.id); tell({ act: 'tool', tool: tool.id, name: tool.name });
    const ms = root.querySelector('.cl-model'), custom = root.querySelector('.cl-custom');
    const last = mem.get('model_' + tool.id);
    const list = [...new Set([...(tool.models || []), ...(tool.dynamic && last ? [last] : [])])];
    ms.innerHTML = list.map(m => `<option>${esc(m)}</option>`).join('') + (tool.dynamic ? '<option value="__other">Another model…</option>' : '');
    if (list.includes(last)) ms.value = last;
    custom.hidden = true;
    
    { const nk = 'cloud_' + tool.id + '__note', note = root.querySelector('.cl-note');   
      if (tool.ready && tool.note) { root.querySelector('.cl-note-i').innerHTML = tipI(nk, tool.name); note.innerHTML = tipBox(nk, esc(tool.note)); }
      else { root.querySelector('.cl-note-i').innerHTML = ''; note.textContent = tool.ready ? '' : `No ${tool.provider} key on file. Add one in Setup → Cloud keys.`; } }
    paintMade();
    pickModel();
  }
  async function pickModel() {
    const ms = root.querySelector('.cl-model'), custom = root.querySelector('.cl-custom');
    custom.hidden = ms.value !== '__other';
    if (ms.value === '__other') { root.querySelector('.cl-form').innerHTML = '<div class="cl-hint">Type a model as owner/name and press Load.</div>'; return; }
    await loadSchema(ms.value);
  }
  async function loadSchema(model) {
    const form = root.querySelector('.cl-form'); mem.set('model_' + tool.id, model); const tok = ++schemaTok;   
    root.querySelector('.cl-go').disabled = true;
    if (tool.dynamic) {
      if (!tool.ready) { form.innerHTML = ''; return; }
      form.innerHTML = '<div class="cl-hint">Reading this model\'s controls…</div>';
      let r; try { r = await get('/cloud/schema?model=' + encodeURIComponent(model)); } catch (e) { r = { error: "Leonardo's server did not answer" }; }
      if (tok !== schemaTok) return;
      if (r.error) { form.innerHTML = `<div class="cl-error">${esc(r.error)}</div>`; return; }
      schema = r.schema; root.querySelector('.cl-note').textContent = r.description || tool.note || '';
    } else schema = (tool.schemas && tool.schemas[model]) || tool.schema;
    draw(model); root.querySelector('.cl-go').disabled = !tool.ready; tell({ act: 'model', tool: tool.id, model });
  }

  
  const isFile = p => p.format === 'uri' || (p.type === 'array' && p.items && p.items.format === 'uri');
  const longText = (name, p) => p.format === 'textarea' || /prompt|lyrics|text|script/i.test(name);
  function draw(model) {
    const form = root.querySelector('.cl-form'), props = (schema && schema.properties) || {}, req = (schema && schema.required) || [];
    let saved = {}; try { saved = JSON.parse(mem.get('vals_' + tool.id + '_' + model) || '{}'); } catch (e) {}
    values = {};
    const names = Object.keys(props).sort((a, b) => (props[a]['x-order'] ?? 999) - (props[b]['x-order'] ?? 999));
    form.innerHTML = names.map(n => {
      
      const p = props[n], label = esc(p.title || n.replace(/_/g, ' ')), tk = 'cloud_' + tool.id + '_' + n, info = p.description ? tipI(tk, p.title || n) : '', hint = p.description ? tipBox(tk, esc(p.description)) : '';
      const v = saved[n] !== undefined && !isFile(p) ? saved[n] : (p.default !== undefined ? p.default : ''); if (v !== '' && !isFile(p)) values[n] = v;
      let ctl;
      
      
      if (p.enum) ctl = `<select data-n="${esc(n)}">${req.includes(n) || p.default !== undefined ? '' : '<option value="">default</option>'}${p.enum.map(o => `<option value="${esc(o)}"${String(o) === String(v) ? ' selected' : ''}>${esc((p['x-labels'] || {})[o] || o)}</option>`).join('')}</select>`;
      else if (p.type === 'boolean') ctl = `<span class="cl-checkrow"><label class="cl-check"><input type="checkbox" data-n="${esc(n)}"${v === true || v === 'true' ? ' checked' : ''}>${label}</label>${info}</span>`;
      
      else if (isFile(p)) ctl = `<div class="cl-file" data-file="${esc(n)}" data-accept="${esc(p.accept || '')}" data-many="${p.type === 'array' ? (p.maxItems || 16) : 1}"><button type="button" class="cl-btn cl-pick">${p.type === 'array' ? 'Add…' : 'Choose…'}</button>${p.accept === 'audio' ? '<button type="button" class="cl-btn cl-rec" data-idle="● Record" title="Record with this Mac\'s microphone; press again to stop">● Record</button>' : ''}${p['x-copy'] ? `<button type="button" class="cl-btn cl-copyline" data-copy="${esc(p['x-copy'])}" title="Copy the line to read">Copy the line</button>` : ''}<span class="cl-files">none</span></div>`;
      else if (p.type === 'integer' || p.type === 'number') ctl = `<input type="number" data-n="${esc(n)}" value="${esc(v)}"${p.minimum !== undefined ? ` min="${p.minimum}"` : ''}${p.maximum !== undefined ? ` max="${p.maximum}"` : ''} step="${p.type === 'integer' ? 1 : 'any'}">`;
      else if (longText(n, p)) ctl = `<textarea data-n="${esc(n)}" rows="${/^prompt$/i.test(n) ? 5 : 2}">${esc(v)}</textarea>`;
      
      else ctl = `<input type="text" data-n="${esc(n)}" value="${esc(v)}">` + (p['x-browse'] ? `<button type="button" class="cl-btn cl-browse-open" data-list="${esc(p['x-browse'])}" data-for="${esc(n)}">Browse voices…</button>` : '');   
      
      
      return p.type === 'boolean' ? `<div class="cl-field">${ctl}${hint}</div>` : `<div class="cl-field"><span class="cl-label">${label}${req.includes(n) ? ' *' : ''}${info}</span>${hint}${ctl}</div>`;
    }).join('') || '<div class="cl-hint">This tool has no controls.</div>';
    const store = () => mem.set('vals_' + tool.id + '_' + model, JSON.stringify(Object.fromEntries(Object.entries(values).filter(([k]) => !isFile(props[k] || {})))));
    form.querySelectorAll('[data-n]').forEach(el => { el.oninput = () => { values[el.dataset.n] = el.type === 'checkbox' ? el.checked : el.value; store(); }; el.onchange = () => { el.oninput(); tell({ act: 'set', field: el.dataset.n, value: clip(values[el.dataset.n]) }); }; });   
    form.querySelectorAll('.cl-browse-open').forEach(b => b.onclick = () => openBrowse(b.dataset.list, b.dataset.for));
    form.querySelectorAll('[data-file]').forEach(box => {
      
      
      const n = box.dataset.file, many = +box.dataset.many, out = box.querySelector('.cl-files'), show = () => paintFile(n);
      
      const rec = box.querySelector('.cl-rec'); if (rec) rec.onclick = () => { if (!window.MIRAI_VEDIT || !window.MIRAI_VEDIT.recordNew) { out.textContent = 'The recorder is not loaded'; return; } window.MIRAI_VEDIT.recordNew(rec, path => { values[n] = many > 1 ? [...new Set([...(values[n] || []), path])].slice(0, many) : path; show(); tell({ act: 'recorded', field: n, file: path }); }); };
      const cp = box.querySelector('.cl-copyline'); if (cp) cp.onclick = async () => { const st = root.querySelector('.cl-status'); try { await navigator.clipboard.writeText(cp.dataset.copy); st.textContent = '✓ copied the line to read'; } catch (e) { st.textContent = cp.dataset.copy; } };
      box.querySelector('.cl-pick').onclick = async () => {
        if (!invoke) { out.textContent = 'Choosing a file needs the desktop app'; return; }
        
        const picked = await invoke('pick_input', { accept: box.dataset.accept || null }); if (!picked || !picked.length) return;
        
        values[n] = many > 1 ? [...new Set([...(values[n] || []), ...picked])].slice(0, many) : picked[0]; show(); tell({ act: 'set', field: n, value: values[n] });   
      };
      
    });
    if (pending) prefill(pending.prompt, pending.files);
    
    else if (carry.length) prefill(values.prompt || values.text || '', carry);
  }
  
  
  
  const isPic = p => /\.(png|jpe?g|webp|gif)$/i.test(p), isClip = p => /\.(mp4|m4v|mov|webm)$/i.test(p), isSound = p => /\.(wav|mp3|m4a|aac|flac|ogg|aif|aiff|caf)$/i.test(p);
  function paintFile(n) {
    const box = root && root.querySelector(`.cl-form [data-file="${n}"]`); if (!box) return;
    const v = values[n], list = Array.isArray(v) ? v : (v ? [v] : []), out = box.querySelector('.cl-files'), many = +box.dataset.many;
    out.classList.toggle('cl-strip', !!list.length);
    out.innerHTML = list.length ? list.map((p, i) => `<span class="cl-thumb${isSound(p) ? ' cl-wide' : ''}" title="${esc(base(p))}">${isPic(p) ? `<img src="${esc(urlOf(p))}" alt="${esc(base(p))}" loading="lazy">` : isClip(p) ? `<video src="${esc(urlOf(p))}" muted preload="metadata" aria-label="${esc(base(p))}"></video>` : isSound(p) ? `<span class="cl-take"><em>${esc(base(p))}</em><audio src="${esc(urlOf(p))}" controls preload="metadata" aria-label="${esc(base(p))}"></audio></span>` : `<em>${esc(base(p))}</em>`}<button type="button" class="cl-tx" data-i="${i}" aria-label="Remove ${esc(base(p))}" title="Remove this one">✕</button></span>`).join('') + (many > 1 ? `<small class="cl-count">${list.length} of ${many}</small>` : '') : 'none';
    out.querySelectorAll('.cl-tx').forEach(b => b.onclick = () => dropFile(n, +b.dataset.i));
  }
  function dropFile(n, i) {
    const v = values[n], list = Array.isArray(v) ? v.slice() : (v ? [v] : []), gone = list.splice(i, 1)[0];
    carry = carry.filter(p => p !== gone);
    if (!list.length) delete values[n]; else values[n] = Array.isArray(v) ? list : list[0];
    paintFile(n); tell({ act: 'set', field: n, value: values[n] || null });
  }

  
  async function go() {
    const model = root.querySelector('.cl-model').value === '__other' ? root.querySelector('.cl-custom input').value.trim() : root.querySelector('.cl-model').value;
    const st = root.querySelector('.cl-status'); st.textContent = '';
    let r; try { r = await (await fetch(API + '/cloud/run', { method: 'POST', body: JSON.stringify({ tool: tool.id, model, input: values, by: 'you' }) })).json(); } catch (e) { r = { error: "Leonardo's server did not answer" }; }
    tell({ act: 'generate', tool: tool.id, model, input: Object.fromEntries(Object.entries(values).map(([k, v]) => [k, clip(v)])), job: r.id || null, error: r.error || null });
    if (r.error) { st.textContent = r.error; return; }
    if (landing) { landings[r.id] = landing; landing = null; }
    watch();
  }
  async function watch() {
    clearTimeout(timer);
    let d; try { d = await get('/cloud/status'); } catch (e) { return; }
    const jobs = d.jobs || [], list = root.querySelector('.cl-jobs');
    list.innerHTML = jobs.map(j => `<div class="cl-job cl-${j.state}" data-id="${esc(j.id)}"><b>${j.by && j.by !== 'you' ? `<em class="cl-by">${esc(j.by)}</em>` : ''}${esc(j.model)}</b><span>${j.state === 'running' ? esc(j.log) + ' · ' + Math.round(Date.now() / 1000 - j.started) + ' s' : j.state === 'error' ? esc(j.error) : esc(j.log)}</span><i>${esc(j.prompt || '')}</i></div>`).join('') || '<div class="cl-hint">Nothing made yet in this session.</div>';
    
    list.querySelectorAll('.cl-job').forEach(el => el.onclick = () => { const j = jobs.find(x => x.id === el.dataset.id); if (!j) return; root.querySelector('.cl-view').dataset.user = '1'; pinTop = jobs[0] ? jobs[0].id : null; if (j.files && j.files[0]) show(j.files[0], j); else pickJob(j); });   
    for (const j of jobs) if (j.state === 'done' && j.files.length && landings[j.id]) { if (window.LEO_BIBLE && window.LEO_BIBLE.landed) window.LEO_BIBLE.landed(landings[j.id], j.files[0]); delete landings[j.id]; }
    if (jobs[0] && jobs[0].id !== pinTop) delete root.querySelector('.cl-view').dataset.user;   
    const newest = jobs.find(j => j.state === 'done' && j.files.length);
    if (newest && newest.files[0] !== shown && !root.querySelector('.cl-view').dataset.user) show(newest.files[0], newest);
    dockTell(jobs);
    if (jobs.some(j => j.state === 'running')) timer = setTimeout(watch, 2000);
  }
  
  
  
  
  
  const dockRunning = new Set(); let dockDone = 0;
  function dockSay(n) { if (invoke) invoke('dock_state', { wants: n, who: 'Leonardo', why: 'done' }).catch(() => {}); }
  function dockTell(jobs) {
    let landed = 0;
    for (const j of jobs) { if (j.state === 'running') dockRunning.add(j.id); else if (dockRunning.delete(j.id) && j.state === 'done') landed++; }
    if (landed && !document.hasFocus()) { dockDone += landed; dockSay(dockDone); }
  }
  window.addEventListener('focus', () => { if (dockDone) { dockDone = 0; dockSay(0); } });
  
  
  
  
  
  
  let LIB = null;
  async function openBrowse(list, field) {
    const box = root.querySelector('.cl-browse'), view = root.querySelector('.cl-view'), st = root.querySelector('.cl-status');
    const close = () => { box.hidden = true; view.hidden = false; };
    box.hidden = false; view.hidden = true; box.innerHTML = '<div class="cl-hint">Asking Google for its voices…</div>';
    if (!LIB) { let r; try { r = await get('/cloud/browse?list=' + encodeURIComponent(list)); } catch (e) { r = { error: "Leonardo's server did not answer" }; } if (r.error) { box.innerHTML = `<div class="cl-error">${esc(r.error)}</div><button type="button" class="cl-btn cl-b-close">Close</button>`; box.querySelector('.cl-b-close').onclick = close; return; } LIB = r.items || []; }
    const uniq = k => [...new Set(LIB.map(v => v[k]).filter(Boolean))].sort(), langs = uniq('language_code'), f = { lang: langs.includes('en-US') ? 'en-US' : '', gender: '', pitch: '', q: '' };
    const opt = (list, cur, any) => `<option value="">${any}</option>` + list.map(o => `<option${o === cur ? ' selected' : ''}>${esc(o)}</option>`).join('');
    box.innerHTML = `<div class="cl-b-head"><b>Voices</b><input type="search" class="cl-b-q" placeholder="Search: narrator, warm, tutor, British…" aria-label="Search voices">
        <select class="cl-b-lang" aria-label="Language">${opt(langs, f.lang, 'any language')}</select><select class="cl-b-gender" aria-label="Gender">${opt(uniq('gender'), '', 'any gender')}</select><select class="cl-b-pitch" aria-label="Pitch">${opt(uniq('pitch'), '', 'any pitch')}</select>
        <span class="cl-b-n"></span><button type="button" class="cl-btn cl-b-close">Close</button></div><div class="cl-b-list"></div>`;
    box.querySelector('.cl-b-close').onclick = close;
    const paint = () => {
      const q = f.q.toLowerCase(), hits = LIB.filter(v => (!f.lang || v.language_code === f.lang) && (!f.gender || v.gender === f.gender) && (!f.pitch || v.pitch === f.pitch) && (!q || [v.name, v.persona, v.description, v.accent, v.id].join(' ').toLowerCase().includes(q)));
      box.querySelector('.cl-b-n').textContent = hits.length + ' of ' + LIB.length;
      box.querySelector('.cl-b-list').innerHTML = hits.slice(0, 80).map(v => `<div class="cl-b-row" data-id="${esc(v.id)}"><div class="cl-b-who"><b>${esc(v.name)}</b>${v.mine ? ' <em class="cl-by">yours</em>' : ''}<span>${esc([v.gender, v.pitch && v.pitch + ' pitch', v.accent, v.language_code].filter(Boolean).join(' · '))}</span><i>${esc(v.persona)}</i><p>${esc(v.description)}</p></div><div class="cl-b-do"><button type="button" class="cl-btn cl-b-use">Use</button><button type="button" class="cl-btn cl-b-hear" title="Makes one short take in this voice (a real run on your key)">Hear a line</button><span class="cl-b-play"></span></div></div>`).join('') + (hits.length > 80 ? `<div class="cl-hint">${hits.length - 80} more: narrow it down.</div>` : '') || '<div class="cl-hint">No voice fits. Loosen a filter.</div>';
      box.querySelectorAll('.cl-b-row').forEach(row => { const v = LIB.find(x => x.id === row.dataset.id);
        row.querySelector('.cl-b-use').onclick = () => { const el = root.querySelector(`.cl-form [data-n="${field}"]`); if (el) { el.value = v.id; el.dispatchEvent(new Event('input')); el.dispatchEvent(new Event('change')); } st.textContent = 'Voice set: ' + v.name; close(); };
        row.querySelector('.cl-b-hear').onclick = async () => { const slot = row.querySelector('.cl-b-play'), hear = row.querySelector('.cl-b-hear'); hear.disabled = true; slot.textContent = 'making a take…';
          const said = (values.text || '').trim().slice(0, 240) || `Hello. This is ${v.name}. Measure twice, cut once.`, model = root.querySelector('.cl-model').value;
          let r; try { r = await (await fetch(API + '/cloud/run', { method: 'POST', body: JSON.stringify({ tool: tool.id, model, input: { text: said, [field]: v.id }, by: 'you' }) })).json(); } catch (e) { r = { error: "Leonardo's server did not answer" }; }
          tell({ act: 'heard', voice: v.id, name: v.name, job: r.id || null });
          if (r.error) { slot.textContent = r.error; hear.disabled = false; return; }
          for (let i = 0; i < 60; i++) { await new Promise(x => setTimeout(x, 1500)); let d; try { d = await get('/cloud/status'); } catch (e) { continue; } const j = (d.jobs || []).find(x => x.id === r.id); if (!j || j.state === 'running') continue;
            if (j.state === 'done' && j.files[0]) slot.innerHTML = `<audio src="${esc(urlOf(j.files[0]))}" controls preload="metadata" aria-label="${esc(v.name)}, a take"></audio>`; else slot.textContent = j.error || 'no sound came back'; break; }
          hear.disabled = false; watch(); }; });
    };
    box.querySelector('.cl-b-q').oninput = e => { f.q = e.target.value; paint(); };
    for (const k of ['lang', 'gender', 'pitch']) box.querySelector('.cl-b-' + k).onchange = e => { f[k] = e.target.value; paint(); };
    paint(); box.querySelector('.cl-b-q').focus();
  }
  
  
  function paintMade() {
    const box = root.querySelector('.cl-made'), made = (tool && tool.made) || []; box.hidden = !made.length; if (!made.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<span class="cl-label">Yours, kept at ' + esc(tool.provider === 'gemini' ? 'Google' : tool.provider) + '</span>' + made.map(m => `<span class="cl-chip" title="${esc(m.id)}">${esc(m.name)}<button type="button" class="cl-tx cl-rm" data-id="${esc(m.id)}" data-name="${esc(m.name)}" aria-label="Remove ${esc(m.name)} for good">✕</button></span>`).join('');
    box.querySelectorAll('.cl-rm').forEach(b => { let t = null; b.onclick = async () => { const st = root.querySelector('.cl-status');
      if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = 'gone for good?'; clearTimeout(t); t = setTimeout(() => { b.classList.remove('armed'); b.textContent = '✕'; }, 3500); st.textContent = 'Press again to remove "' + b.dataset.name + '" from your account there. It cannot be brought back.'; return; }
      clearTimeout(t); b.disabled = true; let r; try { r = await (await fetch(API + '/cloud/remove', { method: 'POST', body: JSON.stringify({ tool: tool.id, id: b.dataset.id }) })).json(); } catch (e) { r = { error: "Leonardo's server did not answer" }; }
      st.textContent = r.error ? r.error : '✓ removed: ' + b.dataset.name; tell({ act: 'removed', tool: tool.id, id: b.dataset.id }); if (!r.error) refresh(); else b.disabled = false; }; });
  }
  
  function words(job) {
    const w = root.querySelector('.cl-words'), t = (job && job.text) || ''; w.hidden = !t; w.querySelector('pre').textContent = t;
    w.querySelector('.cl-copy').onclick = async () => { const st = root.querySelector('.cl-status'); try { await navigator.clipboard.writeText(t); st.textContent = '✓ copied'; } catch (e) { st.textContent = 'Copy did not work here: select the words and copy them.'; } };
  }
  function pickJob(job) {   
    shownJob = job; words(job); const bar = root.querySelector('.cl-actions'); bar.hidden = false; bar.dataset.path = '';
    root.querySelector('.cl-file-name').textContent = (job.by && job.by !== 'you' ? job.by + ' · ' : '') + job.model + ' · ' + job.state;
    bar.querySelectorAll('[data-a]').forEach(b => b.hidden = b.dataset.a !== 'load');
  }
  function show(path, job) {
    shown = path; shownJob = job || null; const v = root.querySelector('.cl-view'), u = urlOf(path), ext = path.split('.').pop().toLowerCase();
    v.innerHTML = /^(mp4|webm|mov)$/.test(ext) ? `<video src="${esc(u)}" controls muted playsinline></video>`   
      : /^(mp3|wav|flac|ogg)$/.test(ext) ? `<audio src="${esc(u)}" controls></audio>` : `<img src="${esc(u)}" alt="">`;
    root.querySelector('.cl-file-name').textContent = base(path) + (job && job.files.length > 1 ? ` · 1 of ${job.files.length}` : '');
    const bar = root.querySelector('.cl-actions'); bar.hidden = false; bar.dataset.path = path;
    words(job);
    bar.querySelectorAll('[data-a]').forEach(b => b.hidden = b.dataset.a === 'load' && !(job && job.input));
    if (job && job.by && job.by !== 'you') root.querySelector('.cl-file-name').textContent = job.by + ' · ' + root.querySelector('.cl-file-name').textContent;
  }
  
  
  async function loadJob(j) {
    if (!j || !j.tool) return; const st = root.querySelector('.cl-status'), sel = root.querySelector('.cl-tool');
    if (![...sel.options].some(o => o.value === j.tool)) { st.textContent = 'That tool is not on this list.'; return; }
    try {
    mute = true; sel.value = j.tool; pickTool();
    const ms = root.querySelector('.cl-model'); if (![...ms.options].some(o => o.value === j.model)) ms.insertAdjacentHTML('afterbegin', `<option>${esc(j.model)}</option>`); ms.value = j.model;
    root.querySelector('.cl-custom').hidden = true; await loadSchema(j.model);
    const props = (schema && schema.properties) || {}, missing = [];
    for (const [k, v] of Object.entries(j.input || {})) {
      if (!props[k]) continue;
      if (isFile(props[k])) {
        const list = [].concat(v).filter(x => typeof x === 'string' && x !== '(file)'); if (list.length < [].concat(v).length) missing.push(k); if (!list.length) continue;
        values[k] = props[k].type === 'array' ? list : list[0];
        
        paintFile(k);
      } else { values[k] = v; const el = root.querySelector(`.cl-form [data-n="${k}"]`); if (el) { if (el.type === 'checkbox') el.checked = v === true || v === 'true'; else el.value = v; } }
    }
    st.textContent = 'Settings loaded from ' + (j.by && j.by !== 'you' ? j.by + "'s" : 'that') + ' run' + (missing.length ? ' · a picture it was given as bytes is not here: ' + missing.join(', ') : '') + '. Change what you like and Generate.';
    } finally { mute = false; }
    tell({ act: 'loaded', job: j.id, by: j.by, tool: j.tool, model: j.model });
  }

  function mount(pane) {
    if (!root) {
      root = pane; root.classList.add('cl');
      root.innerHTML = `<div class="cl-side">
          <button type="button" class="cl-btn cl-watch" aria-pressed="true" title="Watch: while this is on, Leonardo and chat (the Leonardo tools in Claude) can read this form and what you do here. Their runs show in the list on the right either way.">👁 <span>watching</span></button>
          <button type="button" class="cl-btn cl-tips-all" title="Show every tip on this tool, or hide them all once you have read them. Each ⓘ also works by itself.">ⓘ <span>tips</span></button>
          <div class="cl-field"><span class="cl-label">Provider<span class="cl-note-i"></span></span><div class="cl-note"></div><select class="cl-tool"></select></div>
          <div class="cl-field"><span class="cl-label">Model</span><select class="cl-model"></select>
            <div class="cl-custom" hidden><input type="text" placeholder="owner/name"><button type="button" class="cl-btn">Load</button></div></div>
          <div class="cl-form"></div>
          <div class="cl-made" hidden></div>
          <button type="button" class="cl-go" disabled>Generate</button>
          <div class="cl-status" aria-live="polite"></div>
        </div>
        <div class="cl-main">
          <div class="cl-browse" hidden></div>
          <div class="cl-view"><div class="cl-hint">Results appear here and are saved in your library.</div></div>
          <div class="cl-words" hidden><button type="button" class="cl-btn cl-copy" title="Copy these words">Copy</button><pre tabindex="0" aria-label="What the model wrote with this result"></pre></div>
          <div class="cl-actions" hidden><span class="cl-file-name"></span><span class="cl-grow"></span><button type="button" class="cl-btn" data-a="input" title="Keep this result as the picture or clip input of the next run, on this tool or another (for example a picture as a video's first frame)">Use as input</button><button type="button" class="cl-btn" data-a="load" title="Put this run's tool, model and settings in the form on the left, to adjust and run again" hidden>Load settings</button><button type="button" class="cl-btn" data-a="edit">Open in Edit</button><button type="button" class="cl-btn" data-a="save" title="Save a copy of this file anywhere on this Mac">Save to disk…</button><button type="button" class="cl-btn" data-a="reveal">Show in Finder</button><button type="button" class="cl-btn cl-del" data-a="trash" title="Move this file to the Trash">delete</button></div>
          <div class="cl-jobs"></div>
        </div>`;
      root.querySelector('.cl-tool').onchange = pickTool;
      root.querySelector('.cl-model').onchange = pickModel;
      root.querySelector('.cl-custom .cl-btn').onclick = () => { const m = root.querySelector('.cl-custom input').value.trim(); if (/^[\w.-]+\/[\w.-]+(:\w+)?$/.test(m)) loadSchema(m); else root.querySelector('.cl-status').textContent = 'A model looks like owner/name'; };
      root.querySelector('.cl-go').onclick = go;
      
      
      root.querySelector('[data-a="input"]').onclick = () => { const p = root.querySelector('.cl-actions').dataset.path; if (!p) return; if (!carry.includes(p)) carry.push(p);
        const put = prefill(values.prompt || values.text || '', [p], undefined, true);
        root.querySelector('.cl-status').textContent = put === 'full' ? 'That field is full: take one off with its ✕ first.' : put === 'none' ? 'Kept. This tool has no place for it; pick a tool that takes a picture or a clip and it will be there.' : put === 'same' ? 'That one is already in the references.' : put === 'added' ? 'Added to the references. Take any one off with its ✕.' : 'Kept as the input. Pick a video tool to use it as the first frame, or an image tool to edit it.';
        tell({ act: 'use as input', file: p }); };
      root.querySelector('[data-a="reveal"]').onclick = () => invoke && invoke('reveal', { path: root.querySelector('.cl-actions').dataset.path });
      root.querySelector('[data-a="load"]').onclick = () => loadJob(shownJob);
      
      root.querySelector('.cl-tips-all').onclick = () => { const boxes = [...root.querySelectorAll('.cl-side [data-tipbox]')], open = boxes.some(b => b.hidden);
        boxes.forEach(b => { b.hidden = !open; tipSet(b.dataset.tipbox, open); const i = root.querySelector(`.tip-i[data-tip="${b.dataset.tipbox}"]`); if (i) i.setAttribute('aria-expanded', open); });
        root.querySelector('.cl-status').textContent = open ? 'Tips shown.' : 'Tips hidden. Any ⓘ brings its own back.'; };
      
      tipWire(root);
      
      let delT = null; const del = root.querySelector('[data-a="trash"]');
      del.onclick = async () => { const p = root.querySelector('.cl-actions').dataset.path, st = root.querySelector('.cl-status'); if (!p) return;
        if (!del.classList.contains('armed')) { del.classList.add('armed'); del.textContent = 'move to Trash?'; clearTimeout(delT); delT = setTimeout(() => { del.classList.remove('armed'); del.textContent = 'delete'; }, 2600); return; }
        clearTimeout(delT); del.classList.remove('armed'); del.textContent = 'delete';
        if (!invoke) { st.textContent = 'Deleting needs the desktop app'; return; }
        try { await invoke('trash_file', { path: p }); } catch (e) { st.textContent = 'delete failed: ' + e; return; }
        try { await invoke('trash_file', { path: p.replace(/\.[^./]+$/, '.json') }); } catch (e) {}
        carry = carry.filter(x => x !== p); for (const k of Object.keys(values)) { const v = values[k]; if (v === p) { delete values[k]; paintFile(k); } else if (Array.isArray(v) && v.includes(p)) { values[k] = v.filter(x => x !== p); if (!values[k].length) delete values[k]; paintFile(k); } }
        try { await fetch(API + '/cloud/forget', { method: 'POST', body: JSON.stringify({ id: shownJob && shownJob.id, path: p }) }); } catch (e) {}
        shown = ''; shownJob = null; root.querySelector('.cl-view').innerHTML = '<div class="cl-hint">Moved to the Trash.</div>'; root.querySelector('.cl-actions').hidden = true; words(null);
        st.textContent = '✓ moved to the Trash: ' + base(p); tell({ act: 'trashed', file: p }); watch(); };
      
      root.querySelector('[data-a="save"]').onclick = async () => { const p = root.querySelector('.cl-actions').dataset.path, st = root.querySelector('.cl-status'); if (!p) return; if (!invoke) { st.textContent = 'Saving to disk needs the desktop app'; return; }
        let dest; try { dest = await invoke('save_as', { defaultName: base(p) }); } catch (e) { st.textContent = 'save as failed: ' + e; return; } if (!dest) return;
        try { await invoke('copy_file', { src: p, dst: dest }); st.textContent = '✓ saved a copy: ' + base(dest); } catch (e) { st.textContent = 'save failed: ' + e; } };
      const wb = root.querySelector('.cl-watch'), paintWatch = () => { const on = watching(); wb.setAttribute('aria-pressed', on); wb.classList.toggle('on', on); wb.querySelector('span').textContent = on ? 'watching' : 'watch me'; };
      wb.onclick = () => { const on = !watching(); try { localStorage.setItem('leo_watch', on ? '1' : '0'); } catch (e) {} paintWatch(); post(on ? { on: true, form: formNow(), act: { act: 'watch on' } } : { on: false }); };
      paintWatch(); post({ on: watching() });
      setInterval(() => { if (!root.offsetParent) return; watch(); if (watching() && ++polls % 5 === 0) post({ on: true, form: formNow() }); }, 4000);   
      root.querySelector('[data-a="edit"]').onclick = () => { const p = root.querySelector('.cl-actions').dataset.path; if (window.MIRAI_OPEN_EDIT) window.MIRAI_OPEN_EDIT(p); };
      window.addEventListener('leo-keys', refresh);
    }
    refresh(); watch();
  }
  
  let pending = null;   
  let landing = null;   
  const landings = {}; 
  
  let carry = [];       
  function prefill(prompt, files, target, stack) {   
    let put = 'none';
    if (target !== undefined) landing = target;
    pending = { prompt, files };
    if (!root || !root.querySelector('.cl-form [data-n]')) return;
    pending = null;
    const props = (schema && schema.properties) || {}, set = (n, v) => { values[n] = v; const el = root.querySelector(`.cl-form [data-n="${n}"]`); if (el) el.value = v; };
    const pn = ['prompt', 'text'].find(n => props[n]); if (pn) set(pn, prompt);
    const isVid = f => /\.(mp4|mov|webm)$/i.test(f), order = Object.keys(props).sort((a, b) => (props[a]['x-order'] ?? 999) - (props[b]['x-order'] ?? 999));
    for (const kind of ['image', 'video']) {
      const mine = (files || []).filter(f => (kind === 'video') === isVid(f)); if (!mine.length) continue;
      const fn = order.find(n => isFile(props[n]) && (props[n].accept || 'image') === kind && (props[n].type === 'array' || mine.length === 1)) || order.find(n => isFile(props[n]) && (props[n].accept || 'image') === kind);
      if (!fn) continue;
      
      
      if (props[fn].type === 'array') {
        const max = props[fn].maxItems || 16, had = stack ? [].concat(values[fn] || []) : [], all = [...new Set([...had, ...mine])];
        put = all.length > max ? 'full' : stack && all.length === had.length ? 'same' : stack && had.length ? 'added' : 'set'; values[fn] = all.slice(0, max);
      } else { values[fn] = mine[0]; put = 'set'; }
      paintFile(fn);
    }
    return put;
  }
  
  let wantTool = null;
  function openTool(id, prompt) {
    wantTool = id; pending = { prompt, files: [] };
    const sel = root && root.querySelector('.cl-tool');
    if (sel && [...sel.options].some(o => o.value === id)) { sel.value = id; wantTool = null; pickTool(); }
  }
  window.LEO_CLOUD = { mount, prefill, openTool };
})();
