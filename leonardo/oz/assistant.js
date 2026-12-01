



(function () {
  const ASSISTANT = window.LEO_AT.assistant;   
  const $ = id => document.getElementById(id);
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('anai_') && localStorage.getItem('assistant_' + k.slice(5)) == null) localStorage.setItem('assistant_' + k.slice(5), localStorage.getItem(k)); } catch (e) {}   
  let NAME = 'Leonardo', busy = false, mounted = false, ME = { slug: 'leo' }, KVOICES = [];   
  
  
  
  
  
  let TURN = null;
  
  const LS = { voice: 'assistant_voice', model: 'assistant_model', open: 'assistant_open' };

  
  const BR = /\[\s*(?:selfie|picture|tool|adjust)\s*[:\-—–][^\]]*\]?\s*/gi;
  const TOOL = /\[\s*tool\s*[:\-—–]\s*([a-z0-9-]+)\s*\|\s*([^\]]+)\]/gi;   
  const GRIP = /^[ \t]*\[\s*grip\s*:\s*([a-z_]+)\s*\|\s*(\{.*\})\s*\][ \t]*$/gim;   
  const gripCards = (el, text) => { for (const m of (text || '').matchAll(GRIP)) { let p = {}; try { p = JSON.parse(m[2]); } catch (e) {} if (window.LEO_GRIP) window.LEO_GRIP.card(el, m[1], p); } };
  const ACT = /\[\s*adjust\s*[:\-—–][^\]]*\]/gi;
  
  
  const VTAG = /\[\s*voice\s*[:\-—–]([^\]]*)\]?\s*/gi;
  
  const EMO = /\[(?:advertisement|angry|chuckle|clear throat|cough|crying|dramatic|fear|gasp|groan|happy|laugh|narration|sarcastic|shush|sigh|sniff|surprised|whispering)\]\s*/gi;
  
  const strip = t => (t || '').replace(GRIP, '').replace(BR, '').replace(VTAG, '').replace(EMO, '').trim();
  
  
  
  const PARA = /^[\s\S]*?\S[\s\S]*?\n+/;
  const pieces = t => {   
    const out = []; let cur = '';
    for (const sn of String(t).match(/[^.!?…]+[.!?…]*["')\]]?\s*/g) || [t]) { if (cur && (cur + sn).length > 600) { out.push(cur); cur = '' } cur += sn }
    if (cur.trim()) out.push(cur); return out;
  };
  
  
  const STAMP_LINE = /^[ \t]*[\[(]?(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\w* \d{1,2} \w{3,9} \d{4}\b/m;
  const cutStamp = t => { const m = STAMP_LINE.exec(t || ''); return m && m.index > 0 ? t.slice(0, m.index).replace(/\s+$/, '') : t; };
  
  
  
  
  
  const CARDS = [];
  function nextCard() { let live = false; for (const k of CARDS) { if (k.decided || !k.ready) continue; k.go.disabled = k.no.disabled = live; k.wait.hidden = !live; live = true; } }
  
  
  
  const ENGINE_API = ASSISTANT;   
  function toolCard(el, id, prompt) {
    const c = document.createElement('div'); c.className = 'tool-card';
    c.innerHTML = '<div class="tool-card-head"></div><div class="tool-card-prompt"></div><div class="tool-card-row"><button type="button" class="tool-run">Run</button><button type="button" class="tool-open">Open in Cloud</button><span class="tool-status"></span></div><div class="tool-out"></div>';
    c.querySelector('.tool-card-head').textContent = id; c.querySelector('.tool-card-prompt').textContent = prompt; el.appendChild(c);
    fetch(ENGINE_API + '/cloud/tools').then(r => r.json()).then(d => { const tl = (d.tools || []).find(x => x.id === id); c.querySelector('.tool-card-head').textContent = tl ? tl.name : id + ' (not available)'; if (!tl || !tl.ready) c.querySelector('.tool-run').disabled = true; }).catch(() => {});
    const st = c.querySelector('.tool-status');
    c.querySelector('.tool-open').onclick = () => { if (window.showTab) window.showTab('cloud'); if (window.LEO_CLOUD && window.LEO_CLOUD.openTool) window.LEO_CLOUD.openTool(id, prompt); };
    c.querySelector('.tool-run').onclick = async e => {
      e.currentTarget.disabled = true; st.textContent = 'starting…';
      let r; try { r = await (await fetch(ENGINE_API + '/cloud/run', { method: 'POST', body: JSON.stringify({ tool: id, input: { prompt, text: prompt } }) })).json(); } catch (x) { r = { error: 'The engine did not answer' }; }
      if (r.error) { st.textContent = r.error; e.target.disabled = false; return; }
      for (;;) {
        await new Promise(res => setTimeout(res, 2500));
        let j; try { j = ((await (await fetch(ENGINE_API + '/cloud/status')).json()).jobs || []).find(x => x.id === r.id); } catch (x) { continue; }
        if (!j) { st.textContent = 'lost track of the job'; return; }
        if (j.state === 'running') { st.textContent = j.log; continue; }
        if (j.state === 'error') { st.textContent = j.error; e.target.disabled = false; return; }
        st.textContent = 'saved in your library'; const out = c.querySelector('.tool-out'), T = window.__TAURI__ && window.__TAURI__.core;
        for (const f of j.files) {
          const u = T && T.convertFileSrc ? T.convertFileSrc(f) : ENGINE_API + '/media/file?path=' + encodeURIComponent(f), ext = f.split('.').pop().toLowerCase();
          const m = document.createElement(/^(mp4|webm|mov)$/.test(ext) ? 'video' : /^(mp3|wav|flac|ogg)$/.test(ext) ? 'audio' : 'img');
          m.src = u; if (m.tagName !== 'IMG') m.controls = true; out.appendChild(m);
        }
        c.scrollIntoView({ block: 'end' }); return;
      }
    };
  }
  async function chip(el, line, row) {
    const c = document.createElement('div'); c.className = 'chip'; c.textContent = '…'; el.appendChild(c);
    const slot = { ready: false, decided: false }; CARDS.push(slot);
    let r; try { r = await door('/act', { line }); } catch (e) { r = { why: '' + e }; }
    if (r.quiet) { slot.decided = true; c.remove(); nextCard(); return; }   
    c.innerHTML = '';
    const b = document.createElement('b'); b.textContent = (r.card ? (ME.name || NAME) + ' ' + (r.ask || 'wants to ' + r.label) : (r.label || line)); c.appendChild(b);
    const decided = row && ((row.approved || []).includes(line) ? '✓ approved' : (row.declined || []).includes(line) ? 'declined' : '');
    if (r.card && decided) { slot.decided = true; c.classList.add('card', 'done'); const s = document.createElement('span'); s.className = 'why'; s.textContent = decided; c.appendChild(s); return; }
    if (r.why) { slot.decided = true; c.classList.add('bad'); const w = document.createElement('span'); w.className = 'why'; w.textContent = r.why; c.appendChild(w); nextCard(); return; }
    if (r.card) return drawCard(c, line, r, slot);
    slot.decided = true;   
    const go = document.createElement('button'); go.type = 'button'; go.textContent = 'do it'; c.appendChild(go);
    go.onclick = async () => {
      go.disabled = true; let d; try { d = await door('/act/do', { line }); } catch (e) { d = { error: '' + e }; }
      if (d.ok) { c.classList.remove('bad'); go.remove(); const ok = document.createElement('span'); ok.textContent = '✓ ' + d.receipt; c.appendChild(ok); state(); }
      else { c.classList.add('bad'); go.disabled = false; const w = document.createElement('span'); w.className = 'why'; w.textContent = d.error || 'did not go'; c.appendChild(w); }
    };
  }
  function drawCard(c, line, r, slot) {
    c.classList.add('card');
    const pv = r.preview || {}, box = document.createElement('div'); box.className = 'card-body';
    const put = (cls, text) => { const d = document.createElement('div'); d.className = cls; d.textContent = text; box.appendChild(d); return d; };
    if (pv.kind === 'append') put('card-new', '+ ' + pv.line);
    else if (pv.kind === 'fix') { put('card-old', pv.old); put('card-new', pv.new || '(these words go)'); }   
    else {
      put('card-new', pv.new || '');
      if (pv.current) { const det = document.createElement('details'); const sm = document.createElement('summary'); sm.textContent = 'the one it replaces'; det.appendChild(sm);
        const o = document.createElement('div'); o.className = 'card-old'; o.textContent = pv.current; det.appendChild(o); box.appendChild(det); }
    }
    c.appendChild(box);
    const keys = document.createElement('div'); keys.className = 'card-keys';
    const go = document.createElement('button'); go.type = 'button'; go.className = 'approve'; go.textContent = 'approve';
    const no = document.createElement('button'); no.type = 'button'; no.className = 'decline'; no.textContent = 'decline';
    const wait = document.createElement('span'); wait.className = 'why'; wait.textContent = 'waits for the card above'; wait.hidden = true;
    const note = document.createElement('span'); note.className = 'why';
    keys.append(go, no, wait, note); c.appendChild(keys);
    Object.assign(slot, { go, no, wait, ready: true }); nextCard();
    const finish = text => { slot.decided = true; go.remove(); no.remove(); wait.remove(); note.textContent = text; c.classList.add('done'); nextCard(); };
    go.onclick = async () => {
      go.disabled = no.disabled = true; note.textContent = 'approved · writing it…';
      let d; try { d = await door('/act/approve', { line }); } catch (e) { d = { error: '' + e }; }
      if (!d.ok) { go.disabled = no.disabled = false; note.textContent = '✗ ' + (d.error || 'did not go'); return; }
      finish('✓ ' + d.receipt);
      
      
      
      $('assistant-log').innerHTML = ''; CARDS.length = 0; await state();
      let full = '';
      if (d.follow) full = (await send('', { follow: true })) || '';
      if (d.follow && d.visual && !/\[(?:picture|selfie):/i.test(full) && !busy) $('assistant-snap').click();   
    };
    no.onclick = async () => {
      go.disabled = no.disabled = true;
      let d; try { d = await door('/act/decline', { line }); } catch (e) { d = { error: '' + e }; }
      if (!d.ok) { go.disabled = no.disabled = false; note.textContent = '✗ ' + (d.error || 'did not go'); return; }
      finish('declined');
    };
  }
  function add(kind, text) {
    const log = $('assistant-log'); const d = document.createElement('div'); d.className = 'amsg ' + kind; d.textContent = text || '';
    log.appendChild(d); d.scrollIntoView({ block: 'end' }); return d;
  }
  
  
  
  
  
  const TH = /\x02([^\x03]*)(?:\x03|$)/g;
  function splitThought(raw) { let th = ''; const words = raw.replace(TH, (m, t) => { th += t; return ''; }); return { words, thought: th }; }
  function thinkBlock(her, text, live, secs) {
    const prev = her.previousElementSibling;
    let b = prev && prev.classList.contains('athought') ? prev : null;
    if (!b) {
      b = document.createElement('div'); b.className = 'athought';
      b.innerHTML = '<button type="button" class="th-chip" aria-expanded="false"></button>'
        + '<div class="th-body" hidden><button type="button" class="th-fold" title="fold Leonardo\'s thoughts">▴ fold</button><div class="th-text"></div>'
        + '<button type="button" class="th-fold th-fold-end" title="fold Leonardo\'s thoughts — the reply stays where it is">▴ fold</button></div>';
      her.parentNode.insertBefore(b, her);
      const chipB = b.querySelector('.th-chip'), body = b.querySelector('.th-body');
      const open = on => { body.hidden = !on; chipB.setAttribute('aria-expanded', String(on)); b.classList.toggle('open', on); };
      chipB.onclick = () => open(body.hidden);
      b.querySelector('.th-fold').onclick = () => open(false);
      b.querySelector('.th-fold-end').onclick = () => { const log = $('assistant-log'), y = her.getBoundingClientRect().top; open(false); log.scrollTop += her.getBoundingClientRect().top - y; };
      b._t0 = Date.now();
    }
    b.querySelector('.th-text').textContent = text;
    if (!live && b._secs == null) b._secs = secs != null ? secs : Math.round((Date.now() - b._t0) / 1000);
    const s = live ? Math.round((Date.now() - b._t0) / 1000) : b._secs;
    b.querySelector('.th-chip').textContent = live ? '💭 thinking… ' + s + 's' : '💭 ' + (s ? 'thought for ' + s + 's' : 'Leonardo\'s thoughts');   
    b.classList.toggle('live', !!live);
    return b;
  }
  
  
  
  
  async function door(p, body) { return (await fetch(ASSISTANT + p, { method: 'POST', body: JSON.stringify(body) })).json(); }
  function tools(el, r, hist, i) {
    const bar = document.createElement('div'); bar.className = 'atools';
    const mk = (label, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.title = title; b.onclick = e => { e.stopPropagation(); fn(b); }; bar.appendChild(b); return b; };
    if (r.role === 'user') mk('↶', 'rewind to here — drop this and everything after, put my words back in the box', async () => {
      await door('/rewind', { t: r.t }); $('assistant-box').value = r.text || ''; $('assistant-box').focus(); state();
    });
    if (r.role === 'assistant') mk('↻', 'ask again — drop Leonardo\'s reply and everything after, send my last line again', async () => {   
      let u = null; for (let k = i - 1; k >= 0; k--) if (hist[k].role === 'user') { u = hist[k]; break; }
      
      
      
      await door('/rewind', { t: u && u.text ? u.t : r.t }); $('assistant-log').innerHTML = ''; await state(); if (u && u.text) send(u.text);
    });
    if (r.role === 'selfie') {
      
      
      
      if (r.file) mk('💾', 'save a copy…', async b => {
        const name = r.file.split('/').pop(), url = ASSISTANT + '/' + r.file;
        if (!invoke) { const l = document.createElement('a'); l.href = url; l.download = name; l.click(); return; }
        let dest; try { dest = await invoke('save_as', { defaultName: name }); } catch (e) { return; } if (!dest) return;
        try { const blob = await (await fetch(url)).blob(); const b64 = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(blob); });
          await invoke('write_b64', { path: dest, b64 }); b.textContent = '💾✓'; } catch (e) { add('sys', '💾 save failed: ' + e); }
      });
      if (r.file && !/\.(mp4|mov)$/i.test(r.file)) mk('🎬', 'a short video from this picture — directed, it lands in the chat and the album', () => {   
        if (busy) return; directVideo({ file: r.file }, r.text || '');
      }).classList.add('local-only');
      mk(r.hidden ? '▸' : '▾', 'minimize / show the picture', async b => { const h = !el.classList.contains('min'); el.classList.toggle('min', h); b.textContent = h ? '▸' : '▾'; await door('/mark', { t: r.t, hidden: h }); });
      mk('🗑', 'delete this picture — the row and its files go to the Trash (press twice)', async b => {
        if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = 'Trash?'; setTimeout(() => { b.classList.remove('armed'); b.textContent = '🗑'; }, 2600); return; }
        await door('/drop', { t: r.t }); el.remove(); if (window.MIRAI_REFRESH) try { window.MIRAI_REFRESH(); } catch (e) {}
      });
    }
    el.appendChild(bar);
  }
  function renderHistory(hist) {
    const log = $('assistant-log'); log.innerHTML = ''; CARDS.length = 0;   
    hist.forEach((r, i) => {
      let el = null;
      if (r.role === 'user') { el = add('me', r.text); if (r.image) addImage(el, r.image, ''); }
      else if (r.role === 'assistant') { el = add('her', strip(r.text)); if (strip(r.text)) playKey(el, r.text); if (r.thought) thinkBlock(el, r.thought, false, r.thought_secs || 0); for (const m of (r.text || '').matchAll(TOOL)) toolCard(el, m[1].toLowerCase(), m[2].trim()); gripCards(el, r.text); for (const l of (r.text || '').match(ACT) || []) chip(el, l, r); }   
      else if (r.role === 'selfie') { el = add('her', ''); el.classList.add('selfie'); if (r.hidden) el.classList.add('min');
        if (r.file) addImage(el, r.file, r.text);
        else { el.classList.add('cooking'); const c = document.createElement('div'); c.className = 'cap'; c.textContent = (r.video ? '🎬 ' + (r.name || NAME) + "'s video is in the Local tab · " : '📷 ' + (r.name || NAME) + "'s picture is in the Local tab · ") + (r.text || ''); el.appendChild(c); }   
      }
      else if (r.role === 'note') { if (r.kind === 'memory') return; el = add('sys', r.text); if (r.kind === 'failed' && r.keys) noBrain(el, r.text); }   
      else if (r.role === 'fold') { el = add('sys', '🪗 ' + (ME.name || NAME) + ' folded the older talk into memory · ' + (r.added || 0) + ' new · ' + (r.fixed || 0) + ' corrected'); }
      else if (r.role === 'guest') { el = add('her', strip(r.text)); el.classList.add('guest'); const tg = document.createElement('span'); tg.className = 'tag'; tg.textContent = r.name || r.who; el.prepend(tg);
        if (strip(r.text)) playKey(el, r.text); }   
      if (el && r.t) tools(el, r, hist, i);
    });
    
    if (!hist.length) add('sys', 'No messages yet.');   
    log.scrollTop = log.scrollHeight;
  }
  
  
  function zoomOne(img) { $('assistant-zoom-img').src = img.src; $('assistant-zoom').style.display = 'flex'; }
  function viewFrom(imgs, img, pathOf) {
    const G = window.MIRAI_GALLERY; if (!G || !G.view) return zoomOne(img);
    const list = imgs.map(i => ({ name: i.getAttribute('alt') || 'picture', url: i.src, path: pathOf ? pathOf(i) : null }));   
    G.view(list, Math.max(0, imgs.indexOf(img)));
  }
  
  
  
  
  
  
  function chatVideo(src) {
    const data = src.startsWith('data:'), url = data ? src : ASSISTANT + '/' + src, name = data ? 'video.mp4' : src.split('/').pop();
    const box = document.createElement('div'); box.className = 'avid';
    const v = document.createElement('video'); v.src = url; v.setAttribute('alt', name); v.preload = 'metadata'; v.playsInline = true; v.loop = true;
    if (!data) v.poster = ASSISTANT + '/' + src.replace(/\.(mp4|mov)$/i, '-start.png');
    const G = window.MIRAI_GALLERY; if (G && G.vidPrefs) G.vidPrefs(v); else v.muted = true;
    const btn = (cls, txt, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = txt; b.title = label; b.setAttribute('aria-label', label); return b; };
    const big = btn('avid-play', '▶', 'play it here, small'), pp = btn('avid-pp', '▶', 'play or pause'), snd = btn('avid-snd', '🔊', 'sound on or off');
    const seek = document.createElement('div'); seek.className = 'avid-seek'; seek.title = 'scrub'; seek.setAttribute('aria-label', 'scrub'); const fill = document.createElement('i'); seek.appendChild(fill);
    const tm = document.createElement('span'); tm.className = 'avid-t'; tm.textContent = '0:00';
    const bar = document.createElement('div'); bar.className = 'avid-bar'; bar.append(pp, seek, tm, snd);
    const fmt = t => { t = Math.max(0, t || 0); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };
    const paint = () => { const d = v.duration, ok = d && isFinite(d); box.classList.toggle('playing', !v.paused); pp.textContent = v.paused ? '▶' : '❚❚';
      snd.textContent = (v.muted || v.volume === 0) ? '🔇' : '🔊'; fill.style.width = ok ? (v.currentTime / d * 100) + '%' : '0'; tm.textContent = fmt(v.currentTime) + (ok ? ' / ' + fmt(d) : ''); };
    const toggle = () => { if (v.paused) { document.querySelectorAll('#assistant-log video').forEach(x => { if (x !== v) x.pause(); }); v.play().catch(() => {}); } else v.pause(); };
    big.onclick = pp.onclick = e => { e.stopPropagation(); toggle(); };
    snd.onclick = e => { e.stopPropagation(); v.muted = !v.muted; if (!v.muted && v.volume === 0) v.volume = 1; };
    seek.onclick = e => { e.stopPropagation(); const r = seek.getBoundingClientRect(), d = v.duration; if (d && isFinite(d) && r.width) v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * d; };
    v.onclick = () => { v.pause(); viewFrom([...$('assistant-log').querySelectorAll('img, video')], v); };   
    ['play', 'pause', 'timeupdate', 'loadedmetadata', 'volumechange', 'ended'].forEach(ev => v.addEventListener(ev, paint));
    box.append(v, big, bar); paint(); return box;
  }
  function addImage(el, src, cap) {
    
    
    if (/\.(mp4|mov)$/i.test(src) || src.startsWith('data:video')) {
      const box = chatVideo(src); el.appendChild(box);
      if (cap) { const c = document.createElement('div'); c.className = 'cap'; c.textContent = cap; el.appendChild(c); }
      box.scrollIntoView({ block: 'end' }); return;
    }
    const img = document.createElement('img'); img.src = src.startsWith('data:') ? src : ASSISTANT + '/' + src; img.setAttribute('alt', cap || 'picture');
    img.onclick = () => viewFrom([...$('assistant-log').querySelectorAll('img, video')], img);   
    el.appendChild(img);
    if (cap) { const c = document.createElement('div'); c.className = 'cap'; c.textContent = cap; el.appendChild(c); }
    img.scrollIntoView({ block: 'end' });
  }

  
  
  
  
  let wakeT = null;
  
  
  const SKINS = [['gold', 'gold'], ['sand', 'sand'], ['terracotta', 'terracotta'], ['forest', 'forest'], ['teal', 'teal'], ['navy', 'navy'], ['plum', 'plum'], ['graphite', 'graphite']];
  
  const skinOn = () => { try { return localStorage.leo_skin_on === '1'; } catch (e) { return false; } };
  const skinOf = p => { const k = p && p.skin; return SKINS.some(x => x[0] === k) ? k : 'gold'; };
  function applySkin() {
    const on = skinOn(), skin = skinOf(ME); $('assistant-side').dataset.skin = on ? skin : 'none';
    const row = $('skin-row'); if (!row) return;
    row.innerHTML = ''; row.classList.toggle('off', !on);
    let tg = $('skin-on');
    if (!tg) {
      const lab = document.createElement('label'); lab.className = 'skin-on'; lab.title = 'Colour the assistant panel. Off: neutral grey.';
      tg = document.createElement('input'); tg.type = 'checkbox'; tg.id = 'skin-on'; lab.appendChild(tg); lab.appendChild(document.createTextNode('colour'));
      row.parentNode.insertBefore(lab, row);
      tg.onchange = () => { try { localStorage.leo_skin_on = tg.checked ? '1' : '0'; } catch (e) {} applySkin(); };
    }
    tg.checked = on;
    for (const [name, label] of SKINS) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.skin = name; b.title = label;
      b.setAttribute('role', 'radio'); b.setAttribute('aria-label', label); b.setAttribute('aria-checked', String(name === skin)); b.classList.toggle('on', name === skin);
      b.onclick = async () => { ME.skin = name; applySkin(); try { await door('/settings', { skin: name }); } catch (e) {} };
      row.appendChild(b);
    }
  }
  let lastSlug = null;   
  
  
  
  
  
  
  
  
  
  const brainOptions = (s, want) => {
    const opt = (x, label) => `<option value="${h(x)}"${x === want ? ' selected' : ''}>${h(label || x)}</option>`;
    const mark = ' (not on this Mac)';   
    return (!want ? '<option value="" selected>(no brain — add a cloud key in Setup, or a local brain)</option>' : (s.models || []).includes(want) ? '' : opt(want, want + mark))   
      + (s.models || []).map(x => opt(x, (s.labels || {})[x])).join('');   
  };
  async function state() {
    let s; try { s = await (await fetch(ASSISTANT + '/state')).json(); } catch (e) { $('assistant-note').textContent = 'Leonardo is not running — ⚙ → ▶ start'; $('assistant-dBrain').className = 'adot'; clearTimeout(wakeT); wakeT = setTimeout(state, 3000); return null; }   
    clearTimeout(wakeT);
    NAME = s.name || 'Leonardo'; $('assistant-name').textContent = NAME;   
    if ($('gear-clock') && s.clock) $('gear-clock').textContent = '🕐 ' + s.clock.now + ' · ' + (s.clock.tz || s.clock.zone + ', the Mac\'s own');   
    ME = s.leo || { slug: 'leo' };   
    
    
    
    
    if (lastSlug !== null && lastSlug !== ME.slug) loadLessons();
    lastSlug = ME.slug;
    applySkin();   
    
    const wantM = ME.chat_model || s.model;
    
    $('assistant-model').innerHTML = brainOptions(s, wantM);   
    
    DELIVERY = {};   
    const wantV = (ME.voice === 'heart' || /^(kokoro|clone|cloud|mac):/.test(String(ME.voice || ''))) ? ME.voice : 'heart';   
    const KV = s.kvoices || []; KVOICES = KV;   
    
    { const vn = wantV === 'heart' ? 'Heart' : ((KV.find(v => v.id === wantV) || {}).label || wantV), bn = (s.labels || {})[wantM] || (wantM || '(no brain)').replace(/:latest$/, '');
      $('voice-sum').textContent = bn + ' · ' + vn; }   
    $('ref-use').checked = ME.use_ref !== false;
    $('ref-scale').value = ME.ref_scale ?? 0.6; $('ref-scale-val').textContent = (+$('ref-scale').value).toFixed(2);   
    $('ref-roll').checked = ME.roll_seed === true;   
    $('face-scale').value = ME.face_scale ?? 0.7; $('face-scale-val').textContent = (+$('face-scale').value).toFixed(2);   
    $('refs-all').checked = ME.refs_all !== false;   
    $('refs-use').checked = ME.use_refs !== false; paintRefs(ME.refs || []);   
    if ($('video-from')) $('video-from').value = ME.video_from || 'last';   
    if ($('pv-sec')) { const V = ME.video || {}; const set = (id, v, d) => { const el = $(id); if (!el) return; if (el.type === 'checkbox') el.checked = (v === undefined || v === null) ? d : !!v; else el.value = String((v === undefined || v === null) ? d : v); };   
      set('pv-sec', V.sec, 4); set('pv-fps', V.fps, 24); set('pv-size', V.size, 'auto'); set('pv-noaudio', V.no_audio, false); set('pv-speech', V.speech, true); set('pv-loop', V.loop, false);
      { const st = V.soundtrack || {}; set('pv-music', st.on, false); const tx = $('pv-music-text'); if (tx && document.activeElement !== tx) tx.value = st.text || ''; if ($('pv-music-box')) $('pv-music-box').hidden = !$('pv-music').checked; }   
      const list = Array.isArray(V.loras) ? V.loras : (V.lora ? [{ file: V.lora, strength: V.lora_w }] : []);   
      leoVidLoras(list); }
    fillFixed(); fillStills(); fillMoves();   
    const hasRef = !!ME.ref, refURL = ASSISTANT + '/ref.png?' + Date.now();
    $('ref-thumb').hidden = !hasRef; $('ref-big').hidden = !hasRef; $('ref-none').hidden = hasRef;
    if (hasRef) { $('ref-thumb').src = refURL; $('ref-big').src = refURL; } $('ref-sum').textContent = NAME + "'s picture";   
    { const ft = $('face-thumb'); if (ft) { ft.onclick = () => viewFrom([ft], ft); ft.hidden = !ME.face; $('face-none').hidden = !!ME.face; if (ME.face) ft.src = ASSISTANT + '/face.png?' + REF_V; } }   
    applyRefTop();   
    
    const og = (label, items) => items.length ? `<optgroup label="${label}">${items.join('')}</optgroup>` : '';
    const kopt = v => `<option value="${v.id}">${v.label}</option>`;
    const opts = og('Kokoro · women', ['<option value="heart">Heart · American</option>'].concat(KV.filter(v => v.group === 'women').map(kopt)))
      + og('Kokoro · men', KV.filter(v => v.group === 'men').map(kopt))   
      + ['Chatterbox', 'Chatterbox emotion', 'Qwen3', 'CSM'].map(g => og('Cloned · ' + g, (s.cvoices || []).filter(v => v.group === g).map(kopt))).join('')   
      + og('Qwen3 preset', (s.cvoices || []).filter(v => v.group === 'Qwen3 preset').map(kopt))
      + ['OpenAI', 'Google', 'ElevenLabs'].map(g => og('Cloud · ' + g, (s.cloudvoices || []).filter(v => v.group === 'Cloud · ' + g).map(kopt))).join('')
      + og('Mac · free', (s.macvoices || []).map(kopt));   
    if ($('voice-speed')) {   
      $('voice-speed').value = ME.voice_speed ?? 1.05; $('voice-speed-val').textContent = (+$('voice-speed').value).toFixed(2);
      $('voice-gain').value = ME.voice_gain ?? 1; $('voice-gain-val').textContent = (+$('voice-gain').value).toFixed(2);
      $('voice-vary').checked = ME.voice_vary !== false;
    }
    if ($('voice-emotion')) {   
      const pv = String(ME.voice || '');
      $('voice-emotion').value = ME.voice_emotion ?? 0.5; $('voice-emotion-val').textContent = (+$('voice-emotion').value).toFixed(2);
      $('voice-emotion-l').hidden = !pv.startsWith('clone:chatterbox-emo:');
      $('voice-tags').checked = ME.voice_tags !== false; $('voice-tags-l').hidden = !pv.startsWith('clone:chatterbox:');
    }
    
    const missing = wantV && !opts.includes(`value="${wantV}"`) ? `<option value="${wantV}">⚠ missing: ${wantV.replace(/^clone:[^:]+:/, '')} (speaks as Heart)</option>` : '';
    $('assistant-voice').innerHTML = missing + opts; $('assistant-voice').value = wantV;
    if ($('gear-voice')) { $('gear-voice').innerHTML = opts; $('gear-voice').value = wantV; }
    if ($('gear-model')) { $('gear-model').innerHTML = $('assistant-model').innerHTML; $('gear-model').value = wantM; }
    
    RENDERING = !!(s && s.rendering);   
    
    
    const local = s.local !== false;
    if ($('assistant-rest')) $('assistant-rest').hidden = !local;
    if ($('renderMode') && $('renderMode').closest('label')) $('renderMode').closest('label').hidden = !local;
    if ($('assistant-rest') && local) {
      const up = !!s.mlx; $('assistant-rest').textContent = RENDERING ? '🎬 resting' : (up ? '💤 rest' : '☀ wake'); $('assistant-rest').disabled = RENDERING;
      $('assistant-rest').title = RENDERING ? 'Resting while a video renders; Leonardo wakes when it is done' : (up ? "Rest: free Leonardo's memory (brain, eyes, voices, speech recognition)" : 'Wake: load the brain now so the next reply is quick');
      $('assistant-rest').onclick = async () => { $('assistant-rest').disabled = true; $('assistant-rest').textContent = up ? '💤 resting…' : '☀ waking…';
        try { await door(up ? '/rest' : '/wake', {}); } catch (e) {} setTimeout(state, up ? 1500 : 6000); };
    }
    $('assistant-dBrain').className = 'adot' + ((s.brain_door === 'cloud' || (s.brain_door === 'mlx' && s.mlx)) ? ' ok' : '');   
    
    $('assistant-dBrain').title = s.brain_door === 'mlx' ? (s.mlx ? 'the local brain is up' : 'the local brain is asleep — the first turn wakes it (⚙ shows it)') : '';   
    $('assistant-mic').hidden = !s.ear;
    
    if ($('gear-eyes-pick') && s.eyes && document.activeElement !== $('gear-eyes-pick')) {
      $('gear-eyes-pick').innerHTML = ''; s.eyes.forEach(e => $('gear-eyes-pick').appendChild(new Option(e.label, e.id))); $('gear-eyes-pick').value = s.eyes_model || '';
      $('gear-eyes-pick').onchange = () => door('/eyes', { model: $('gear-eyes-pick').value }).then(r => { if (r && r.error) alert(r.error); state(); });
    }
    if ($('gear-eyes')) $('gear-eyes').textContent = s.eyes_up ? '🟢 eyes' : '⚪ eyes';
    if ($('gear-eyes')) $('gear-eyes').title = s.eyes_up ? 'loaded: ' + s.eyes_up + ' (comes and goes with the brain)' : 'resting: the eyes load with the brain, on the first turn';
    if ($('gear-ear') && s.ears && document.activeElement !== $('gear-ear')) {   
      $('gear-ear').innerHTML = ''; s.ears.forEach(e => $('gear-ear').appendChild(new Option(e.label, e.id))); $('gear-ear').value = s.ear_model || '';
      $('gear-ear').onchange = () => door('/ear', { model: $('gear-ear').value }).then(r => { if (r && r.error) alert(r.error); state(); });
    }
    $('assistant-note').textContent = s.heart === 'missing' ? 'voice not installed — using a Mac voice (⚙ → install voice)' : (s.heart === 'unknown' ? 'voice warming…' : (s.ear ? '' : 'no ear yet (⚙ → install voice adds it)'));   
    
    
    
    
    
    
    if (!busy) renderHistory(s.history || []);
    
    else if (TURN && TURN.el && !TURN.el.isConnected) { renderHistory(s.history || []); $('assistant-log').appendChild(TURN.el); TURN.el.scrollIntoView({ block: 'end' }); }
    renderBudget(s.budget);   
    
    return s;
  }
  

  
  
  
  const CTX_STEPS = [4096, 8192, 12288, 16384, 24576, 32768, 49152, 65536, 98304, 131072];
  const kt = n => n >= 1024 ? Math.round(n / 1024) + 'k' : String(n);
  const ctxSteps = () => CTX_STEPS.filter(s => s <= ((BUDGET && BUDGET.model_max) || 131072));
  let BUDGET = null, foldPoll = null;
  function renderBudget(b) {
    if (!b || !$('ctx-meter')) return; BUDGET = b;
    const m = $('ctx-meter');
    m.textContent = b.folding ? '🪗 folding…' : '🧠 ' + b.pct + '%';
    m.className = 'ctx-meter ' + (b.folding ? 'fold' : b.pct < 50 ? 'ok' : b.pct < 80 ? 'warn' : 'hot');
    
    const tip = 'Leonardo\'s window: ' + b.tokens.toLocaleString() + ' of ' + b.ctx.toLocaleString() + ' tokens (' + b.pct + '%) · who Leonardo is and what Leonardo remembers ' + b.head_pct + '% · the warning at ' + b.warn_at + '% · compacts at ' + b.compact_at + '%';   
    m.title = tip; m.setAttribute('aria-label', tip);
    $('mem-sum').textContent = 'memory · ' + b.pct + '% of ' + kt(b.ctx);
    const self = Math.min(100, b.head_pct); $('mem-self').style.width = self + '%'; $('mem-talk').style.width = Math.max(0, Math.min(100, b.pct) - self) + '%';
    $('mem-warn').style.left = b.warn_at + '%'; $('mem-at').style.left = b.compact_at + '%';
    $('mem-read').textContent = kt(b.tokens) + ' of ' + kt(b.ctx) + ' · self and memory ' + b.head_pct + '% · talk ' + Math.max(0, b.pct - b.head_pct) + '%' + (b.brain_ctx > b.ctx ? ' · the brain holds ' + kt(b.brain_ctx) + '' : '');   
    const steps = ctxSteps(), ci = $('mem-ctx'); ci.max = steps.length - 1;
    if (document.activeElement !== ci) { const k = steps.findIndex(s => s >= b.ctx); ci.value = k < 0 ? steps.length - 1 : k; $('mem-ctx-val').textContent = kt(b.ctx); }
    if (document.activeElement !== $('mem-at-in')) { $('mem-at-in').value = b.compact_at; $('mem-at-val').textContent = b.compact_at + '%'; }
    clearTimeout(foldPoll); if (b.folding) foldPoll = setTimeout(pollFold, 2500);
    breakCard(b);
  }
  async function pollFold() {   
    let s; try { s = await (await fetch(ASSISTANT + '/state')).json(); } catch (e) { return; }
    if (s.budget && s.budget.folding) renderBudget(s.budget); else if (!busy) state();
  }
  
  
  function breakCard(b) {
    const old = $('break-card'), key = 'assistant_break_' + (ME.slug || 'leo') + '_' + b.cycle;
    let later = false; try { later = localStorage.getItem(key) === 'later'; } catch (e) {}
    const due = b.phase === 'warn' || (b.phase === 'fold' && !b.folding);
    if (!due || b.folding || busy || later) { if (old) old.remove(); return; }
    if (old) return;
    const c = document.createElement('div'); c.id = 'break-card'; c.className = 'chip card break-card';
    const h = document.createElement('b'); h.textContent = '🪗 ' + (ME.name || NAME) + "'s window is " + b.pct + '% full'; c.appendChild(h);   
    const p = document.createElement('div'); p.className = 'card-body';
    p.textContent = 'The older part of the conversation folds into memory, and the newest talk stays word for word. At ' + b.compact_at + '% it folds on its own.'; c.appendChild(p);   
    const keys = document.createElement('div'); keys.className = 'card-keys';
    const mk = (label, cls, fn) => { const k = document.createElement('button'); k.type = 'button'; k.className = cls; k.textContent = label; k.onclick = fn; keys.appendChild(k); return k; };
    const note = document.createElement('span'); note.className = 'why';
    mk('compact now', 'approve', () => { c.remove(); foldNow('break card'); });
    mk('let Leonardo wrap up', 'approve', async () => { c.remove(); await door('/fold/wrapup', {}); await send('', { follow: true }); foldNow('break'); });   
    mk('not yet', 'decline', () => { try { localStorage.setItem(key, 'later'); } catch (e) {} c.remove(); });
    keys.appendChild(note); c.appendChild(keys);
    const log = $('assistant-log'); log.appendChild(c); c.scrollIntoView({ block: 'end' });
  }
  async function foldNow(why) {
    const tell = t => { if ($('mem-status')) $('mem-status').textContent = t; if ($('hist-status')) $('hist-status').textContent = t; };
    tell('🪗 folding…'); $('ctx-meter').textContent = '🪗 folding…'; $('ctx-meter').className = 'ctx-meter fold';
    let r; try { r = await door('/compact', { model: $('assistant-model').value, why }); } catch (e) { r = { error: '' + e }; }
    
    tell(r.ok ? '🪗 folded ' + r.folded + ' rows · ' + r.added + ' new memories · ' + r.fixed + ' corrected' + (r.combined ? ' · ' + r.combined + ' combined' : '') + ' · ' + r.kept + ' rows stay word for word'
              : r.error === 'already folding' ? '🪗 Leonardo is already folding' : '✗ ' + (r.error || 'the fold did not go'));   
    await state(); return r;
  }

  
  const q = []; let playing = false, CUR = null;   
  
  
  
  const fetchSay = it => {
    const sv = it.voice || $('assistant-voice').value, emotion = +(speakerFor(sv).voice_emotion ?? 0.5);   
    return fetch(ASSISTANT + '/say', { method: 'POST', body: JSON.stringify({ text: it.text, voice: sv, speed: it.speed, gain: it.gain, emotion }) }).then(r => r.blob()).catch(e => { console.warn('say', e); return null; });
  };
  function prime() { let n = 0; for (const it of q) { if (it.pause) continue; if (!it.p) it.p = fetchSay(it); if (++n >= 2) break; } }
  async function pump() {
    if (playing || !q.length) return; playing = true;
    const it = q.shift(), { pause } = it;   
    if (pause) { await new Promise(res => setTimeout(res, pause)); playing = false; pump(); return; }
    try {
      const blob = await (it.p || fetchSay(it)); prime();   
      if (blob && blob.size > 200) { const a = new Audio(URL.createObjectURL(blob)); CUR = a; await a.play(); await new Promise(res => a.onended = res); }
    } catch (e) { console.warn('say', e); }
    CUR = null; playing = false; pump();
  }
  
  
  
  
  function replay(text, voice) {
    q.length = 0;
    if (CUR) { const a = CUR; a.pause(); if (a.onended) a.onended(); }
    const v = voice || ME.voice || $('assistant-voice').value, who = speakerFor(v);
    const base = { speed: +(who.voice_speed ?? 1.05), gain: +(who.voice_gain ?? 1) }, vary = who.voice_vary !== false;
    let d = base;
    for (const s of cutStamp(text || '').replace(BR, ' ').split(/\n+/)) {   
      const w = s.replace(VTAG, (_, cue) => { if (vary) d = cueToDelivery(cue, base); return ' '; }).replace(/\s+/g, ' ').trim();
      if (w.length > 1) for (const pc of pieces(w)) q.push({ text: pc.trim(), voice: v, speed: d.speed, gain: d.gain });
    }
    prime(); pump();
  }
  function playKey(el, text, voice) {   
    const b = document.createElement('button'); b.type = 'button'; b.className = 'aplay'; b.textContent = '▶';
    b.title = 'read it aloud again'; b.setAttribute('aria-label', 'read this reply aloud again');
    b.onclick = e => { e.stopPropagation(); replay(text, voice); };
    el.prepend(b);
  }
  
  
  let DELIVERY = {};
  const speakerFor = v => ME;   
  function cueToDelivery(cue, base) {   
    const w = (cue || '').toLowerCase();
    return { speed: +(base.speed * (/slow/.test(w) ? 0.82 : /fast|quick/.test(w) ? 1.18 : 1)).toFixed(2), gain: base.gain };
  }
  function say(text, voice) {
    if (!$('assistant-speak').checked) return;
    const v = voice || $('assistant-voice').value, who = speakerFor(v);
    const base = { speed: +(who.voice_speed ?? 1.05), gain: +(who.voice_gain ?? 1) }, vary = who.voice_vary !== false;
    let d = DELIVERY[v] || base;
    const words = (text || '').replace(VTAG, (_, cue) => { if (vary) d = cueToDelivery(cue, base); return ' '; }).replace(/\s+/g, ' ').trim();
    DELIVERY[v] = d;
    if (words) { for (const w of pieces(words)) q.push({ text: w.trim(), voice: v, speed: d.speed, gain: d.gain }); prime(); pump(); }
  }
  
  
  
  
  const voiceName = v => v === 'heart' ? 'Heart' : v.startsWith('clone:') ? (v.endsWith(':@built-in') ? 'Chatterbox' : v.replace(/^clone:[^:]+:/, '')) : v.startsWith('kokoro:') ? ((KVOICES.find(k => k.id === v) || {}).label || v.slice(10)).split(' · ')[0].replace(/^./, c => c.toUpperCase()) : v.replace(/\s*\(.*\)\s*$/, '');
  function testVoice() {
    const v = $('assistant-voice').value; q.length = 0;   
    
    
    const b = { speed: +($('voice-speed') ? $('voice-speed').value : (ME.voice_speed ?? 1.05)), gain: +($('voice-gain') ? $('voice-gain').value : (ME.voice_gain ?? 1)) };
    q.push({ text: 'Hi, my name is ' + voiceName(v) + '.', voice: v, speed: b.speed, gain: b.gain });
    q.push({ pause: 550 });
    q.push({ text: 'Is this… what you thought… I would sound like?', voice: v, speed: b.speed, gain: b.gain });
    pump();
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let rec = null, hearQ = Promise.resolve();
  const QUIET_MIN = 0.002, OVER_FLOOR = 2.5, PAUSE_MS = 700, LONG_MS = 12000, MIN_MS = 500, KEEP_MS = 30000;   
  function down16k(chunks, rate) {   
    const n = chunks.reduce((a, c) => a + c.length, 0), all = new Float32Array(n); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
    if (rate === 16000) return all;
    const step = rate / 16000, out = new Float32Array(Math.floor(n / step));
    for (let i = 0; i < out.length; i++) { const a = Math.floor(i * step), b = Math.min(n, Math.floor((i + 1) * step)); let sum = 0; for (let k = a; k < b; k++) sum += all[k]; out[i] = sum / Math.max(1, b - a); }
    return out;
  }
  function wavOf(chunks, rate) {   
    const f = down16k(chunks, rate), R = 16000;
    const pcm = new Int16Array(f.length); for (let i = 0; i < f.length; i++) pcm[i] = Math.max(-1, Math.min(1, f[i])) * 32767;
    const wav = new ArrayBuffer(44 + pcm.length * 2), v = new DataView(wav); const W = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); };
    W(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); W(8, 'WAVE'); W(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, R, true); v.setUint32(28, R * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); W(36, 'data'); v.setUint32(40, pcm.length * 2, true);
    new Int16Array(wav, 44).set(pcm);
    return wav;
  }
  
  function listenStep(r, d) {
    r.chunks.push(d);
    let sum = 0; for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
    const rms = Math.sqrt(sum / d.length), ms = d.length / r.rate * 1000;
    r.floor = r.floor == null ? rms : (rms < r.floor ? rms : r.floor + (rms - r.floor) * 0.02);   
    r.level = rms; r.run += ms; r.recorded += ms;
    if (rms > Math.max(r.floor * OVER_FLOOR, QUIET_MIN)) { r.talked += ms; r.quiet = 0; } else r.quiet += ms;
    if ((r.talked >= MIN_MS && r.quiet >= PAUSE_MS) || r.run >= LONG_MS) {
      const piece = r.chunks, talked = r.talked; r.chunks = []; r.talked = 0; r.quiet = 0; r.run = 0;
      if (talked >= MIN_MS) return piece;
      if (!r.sent) { r.keep = r.keep.concat(piece); let kms = 0; for (let i = r.keep.length - 1; i >= 0; i--) { kms += r.keep[i].length / r.rate * 1000; if (kms > KEEP_MS) { r.keep = r.keep.slice(i + 1); break; } } }
      return null;   
    }
    return null;
  }
  function hearPiece(chunks, rate) {   
    const wav = wavOf(chunks, rate);
    hearQ = hearQ.then(async () => {
      try {
        const j = await (await fetch(ASSISTANT + '/hear', { method: 'POST', headers: { 'content-type': 'audio/wav' }, body: wav })).json();
        if (j.error) { $('assistant-note').textContent = 'ear: ' + j.error; return; }
        const t = (j.text || '').trim(); if (!t) return;
        if (dictating) { typeInto(dictTarget, t); return; }   
        const box = $('assistant-box'); box.value = box.value.replace(/\s+$/, '') + (box.value.trim() ? ' ' : '') + t; box.scrollTop = box.scrollHeight;
      } catch (e) { $('assistant-note').textContent = 'ear: ' + e; }
    });
    return hearQ;
  }
  const bars = r => '▮'.repeat(Math.max(0, Math.min(5, Math.round(Math.log2(r.level / Math.max(r.floor || 0, 1e-4)))))).padEnd(5, '▯');   
  
  
  
  let dictating = false, dictTarget = null;
  const editable = el => el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|search|url|email|)$/.test(el.type)) || el.isContentEditable);
  document.addEventListener('focusin', e => { if (editable(e.target)) dictTarget = e.target; });
  function typeInto(el, t) {
    if (!el || !el.isConnected) el = $('assistant-box');
    if (el.isContentEditable) { el.focus(); document.execCommand('insertText', false, ' ' + t); return; }
    const a = el.selectionStart ?? el.value.length, b = el.selectionEnd ?? a, before = el.value.slice(0, a);
    const sp = before && !/\s$/.test(before) ? ' ' : '';
    el.setRangeText(sp + t, a, b, 'end'); el.dispatchEvent(new Event('input', { bubbles: true })); el.focus();
  }
  window.LEO_DICTATE = async btn => {
    if (dictating) { dictating = false; btn.classList.remove('live'); btn.setAttribute('aria-pressed', 'false'); await micStop(); return; }
    if (rec) await micStop();   
    dictating = true; btn.classList.add('live'); btn.setAttribute('aria-pressed', 'true'); btn.title = 'dictating into ' + (dictTarget ? (dictTarget.getAttribute('aria-label') || dictTarget.placeholder || dictTarget.id || 'the box you were in') : 'the chat box') + ' · press to stop';
    await micStart(); if (!rec) { dictating = false; btn.classList.remove('live'); }
  };
  async function micStart() {
    if (rec) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    let ctx; try { ctx = new AC({ sampleRate: 16000 }); } catch (e) { ctx = new AC(); }   
    const resumed = ctx.resume ? ctx.resume().catch(() => {}) : null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      await resumed;
      let src; try { src = ctx.createMediaStreamSource(stream); }
      catch (e) { try { await ctx.close(); } catch (_) {} ctx = new AC(); await ctx.resume().catch(() => {}); src = ctx.createMediaStreamSource(stream); }   
      const proc = ctx.createScriptProcessor(4096, 1, 1);
      const r = { stream, ctx, proc, chunks: [], keep: [], rate: ctx.sampleRate, talked: 0, quiet: 0, run: 0, recorded: 0, level: 0, floor: null, sent: 0, buffers: 0 };
      proc.onaudioprocess = e => {
        r.buffers++; const piece = listenStep(r, new Float32Array(e.inputBuffer.getChannelData(0)));
        if (piece) { r.sent++; r.keep = []; hearPiece(piece, r.rate); }
        if (rec === r) $('assistant-note').textContent = 'listening ' + bars(r) + (r.sent ? ' · heard ' + r.sent : '') + ' · words land in the box when you pause · 🎙 to stop';
      };
      src.connect(proc); proc.connect(ctx.destination);
      rec = r; $('assistant-mic').classList.add('live'); $('assistant-note').textContent = 'listening…';
      setTimeout(() => { if (rec === r && !r.buffers) $('assistant-note').textContent = 'the mic is on but no sound is reaching the page (audio ' + ctx.state + ') — 🎙 off and on again'; }, 2000);
    } catch (e) { try { ctx.close(); } catch (_) {} $('assistant-note').textContent = 'mic: ' + (e.message || e) + ' — macOS asks for the microphone once per build: System Settings → Privacy & Security → Microphone → 0z Leonardo, then 🎙 again'; }   
  }
  async function micStop() {
    if (!rec) return; const r = rec; rec = null; $('assistant-mic').classList.remove('live');
    r.proc.disconnect(); r.stream.getTracks().forEach(t => t.stop()); try { await r.ctx.close(); } catch (e) {}
    const last = r.talked >= 200 ? r.chunks : (!r.sent && r.recorded >= 600 ? r.keep.concat(r.chunks) : null);   
    if (last && last.length) { $('assistant-note').textContent = 'hearing the last of it…'; hearPiece(last, r.rate); }
    await hearQ;
    if (/^hearing the last|^listening/.test($('assistant-note').textContent)) $('assistant-note').textContent = '';
    const box = $('assistant-box'); box.focus(); box.setSelectionRange(box.value.length, box.value.length);   
  }

  
  let pendingImage = null;
  async function pickImage() {
    const inv = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke;
    try {
      if (inv) { const p = await inv('pick_image'); if (!p) return; pendingImage = await inv('read_b64', { path: p }); }
      else { const f = await new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => res(i.files[0]); i.click(); }); if (!f) return; pendingImage = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(f); }); }
      $('assistant-attach').classList.add('has'); $('assistant-note').textContent = 'picture attached — say something and send';
      $('assistant-box').focus();
    } catch (e) { $('assistant-note').textContent = 'picture: ' + e; }
  }

  
  
  
  
  
  
  
  
  
  
  
  
  function noBrain(el, text) {
    const c = el || add('sys', ''); c.textContent = '';
    const b = document.createElement('b'); b.textContent = text || 'No brain yet — add a cloud key, or load a local brain.'; c.appendChild(b);
    if (window.LEO_GEAR) { const go = document.createElement('button'); go.type = 'button'; go.textContent = 'open Cloud keys'; go.onclick = () => window.LEO_GEAR('keys'); c.appendChild(go); }
    else { const w = document.createElement('span'); w.className = 'why'; w.textContent = ' (⚙ Setup → Cloud keys)'; c.appendChild(w); }
    c.scrollIntoView({ block: 'end' }); return c;
  }
  const waitFor = async (ok, tries, ms) => { for (let i = 0; i < tries; i++) { if (await ok()) return true; await new Promise(r => setTimeout(r, ms)); } return false; };
  async function ensureAwake() {
    const door = typeof invoke === 'function';
    let s = await state();
    if (!s) {
      if (!door) { add('sys', '💤 the assistant is not running — ⚙ → ▶ start'); return false; }   
      add('sys', '⏳ starting the assistant…');   
      try { await invoke('run_engine', { which: 'assistant-start' }); } catch (e) { add('sys', '✗ could not start the assistant: ' + e); return false; }   
      if (!await waitFor(async () => !!(s = await state()), 30, 1000)) { add('sys', '✗ the assistant did not answer'); return false; }   
    }
    
    
    
    
    
    
    
    if (s.brain_door === 'none') { noBrain(); return false; }   
    
    return true;
  }
  let RENDERING = false;   
  async function send(text, opts = {}) {
    const follow = !!opts.follow;
    if (busy || (!follow && !text.trim() && !pendingImage)) return;
    
    if (RENDERING) { add('sys', '🎬 resting while the video renders — Leonardo is back the moment it is done (your message is still in the box)'); return; }
    
    busy = true; $('assistant-send').disabled = true;
    if (!await ensureAwake()) { busy = false; $('assistant-send').disabled = false; return; }   
    if (!follow) { const me = add('me', text); if (pendingImage) addImage(me, pendingImage, ''); $('assistant-box').value = ''; }
    const her = add('her', ''); let full = '', spoken = 0, raw = ''; const image = follow ? null : pendingImage;
    if (!follow) { pendingImage = null; $('assistant-attach').classList.remove('has'); }
    TURN = { el: her };   
    try {
      const r = await fetch(ASSISTANT + '/chat', { method: 'POST', body: JSON.stringify(follow ? { follow: true, model: $('assistant-model').value } : { text, model: $('assistant-model').value, image }) });
      if (!r.ok) {   
        let j = {}; try { j = await r.json(); } catch (e) {}
        if (j.keys) noBrain(her, j.error); else her.textContent = j.error || ('✗ ' + r.status);
        busy = false; TURN = null; $('assistant-send').disabled = false; return '';
      }
      const rd = r.body.getReader(), dec = new TextDecoder();
      while (true) {
        const { value, done } = await rd.read(); if (done) break;
        raw += dec.decode(value, { stream: true });
        const sp = splitThought(raw); full = sp.words;   
        if (sp.thought) thinkBlock(her, sp.thought, !full.trim());
        const g = cutStamp(full);   
        her.textContent = strip(g);
        const clean = g.replace(BR, ' ');
        const m = clean.slice(spoken).match(PARA);
        if (m && m[0].trim().length > 2) { say(m[0]); spoken += m[0].length; }
        her.scrollIntoView({ block: 'end' });
      }
      { const th = splitThought(raw).thought; if (th) thinkBlock(her, th, false); }
      full = cutStamp(full);   
      const rest = full.replace(GRIP, ' ').replace(BR, ' ').slice(spoken);   
      for (const l of full.match(ACT) || []) chip(her, l);   
      for (const m of full.matchAll(TOOL)) toolCard(her, m[1].toLowerCase(), m[2].trim());   
      gripCards(her, full);   
      const s = full.match(/\[(?:picture|selfie):\s*([^\]]+)\]/i); if (s) await selfie(s[1].trim(), her);   
    } catch (e) { her.textContent += '\n(' + e + ')'; }
    busy = false; TURN = null; $('assistant-send').disabled = false; $('assistant-box').focus(); state();
    return full;   
  }

  
  

  
  
  
  
  async function directVideo(pic, moment) {   
    if (!window.LEO_JOB) { add('sys', '🎬 a video needs the Local tab — open Leonardo\'s window'); return; }   
    const pname = NAME;
    busy = true; const awake = await ensureAwake(); busy = false; if (!awake) return;
    let plan; try { plan = await door('/video/form', { ...pic, moment: moment || '' }); } catch (e) { plan = { error: '' + e }; }
    if (plan.error || !plan.body) { add('sys', '🎬 ' + (plan.error || 'no motion was formed')); if (plan.t) try { await door('/video/keep', { t: plan.t, failed: plan.error || 'no motion' }); } catch (e) {} if (!busy) state(); return; }
    if (!busy) state();   
    const label = '🎬 ' + pname + ' · ' + ((plan.prompt || moment || '').length > 70 ? (plan.prompt || moment).slice(0, 67) + '…' : (plan.prompt || moment || ''));
    window.LEO_JOB({ kind: 'video', body: plan.body, label, title: label, stage: true, prompt: plan.body.prompt, icon: '🎬',
      done: async r => {
        const ok = !!(r && r.ok && r.name);
        let k = {}; try { k = await door('/video/keep', ok ? { t: plan.t, name: r.name, as } : { t: plan.t, failed: (r && (r.error || (r.cancelled && 'stopped'))) || 'no video', as }); } catch (e) { k = { error: '' + e }; }
        if (!busy) await state();   
        if (!ok) add('sys', '🎬 ' + (r && r.cancelled ? pname + "'s video was stopped" : 'video: ' + ((r && r.error) || 'no video')));
        else if (k.error) add('sys', '🎬 the video was made but not filed: ' + k.error);
        return null;
      } });
  }
  
  
  function lastPic() {
    const rows = [...$('assistant-log').children];
    for (let i = rows.length - 1; i >= 0; i--) { const el = rows[i]; if (el.classList.contains('cooking')) continue; const img = el.querySelector(':scope > img'); if (img) return { el, img }; }
    return null;
  }
  function picOf(img) { const src = img.currentSrc || img.src || ''; if (src.startsWith(ASSISTANT + '/')) return { file: decodeURIComponent(src.slice(ASSISTANT.length + 1)) }; return src.startsWith('data:') ? { image: src } : null; }
  function paintClap() { const k = $('assistant-clap'); if (k) k.hidden = false; }
  function readPV() { return { sec: +$('pv-sec').value || 4, fps: +$('pv-fps').value || 24, size: $('pv-size').value || 'auto', no_audio: $('pv-noaudio').checked, speech: $('pv-speech').checked, loop: !!($('pv-loop') && $('pv-loop').checked),
    loras: [...document.querySelectorAll('#pv-loras .pv-lora-row')].map(r => ({ file: r.querySelector('.pv-lora').value, strength: +r.querySelector('.pv-lora-w').value || 1 })).filter(l => l.file).slice(0, 3),
    soundtrack: { on: !!($('pv-music') && $('pv-music').checked), text: $('pv-music-text') ? $('pv-music-text').value.trim() : '' } }; }   
  async function leoVidLoras(list) {   
    const rows = [...document.querySelectorAll('#pv-loras .pv-lora-row')]; if (!rows.length) return; const still = (typeof API !== 'undefined' && API) ? API : window.LEO_AT.engine;   
    let opts = ''; try { const r = await (await fetch(still + '/video/loras')).json(); opts = (r.loras || []).map(l => '<option value="' + String(l.file).replace(/"/g, '&quot;') + '">' + String(l.name).replace(/[<>&]/g, '') + '</option>').join(''); } catch (e) {}
    rows.forEach((row, i) => { const sel = row.querySelector('.pv-lora'), w = row.querySelector('.pv-lora-w'), l = (list || [])[i]; const was = l ? l.file : sel.value;
      sel.innerHTML = '<option value="">none</option>' + opts;
      if ([...sel.options].some(o => o.value === was)) sel.value = was; else if (was) { const o = document.createElement('option'); o.value = was; o.textContent = was + ' (not in the folder)'; sel.appendChild(o); sel.value = was; }
      if (l && l.strength != null) w.value = l.strength; });
  }
  async function selfie(moment, into) {   
    
    
    
    const pname = NAME;
    
    
    let settings = null;   
    if (typeof window.currentGenBody === 'function') {
      try { const b = window.currentGenBody().body; for (const k of ['prompt', 'init_image', 'strength', 'control', 'control_scale', 'style_ref', 'style_scale', 'style_refs', 'face_ref', 'face_scale']) delete b[k]; settings = b; } catch (e) { settings = null; }   
    }
    
    
    
    
    
    
    if (window.LEO_JOB) {
      
      
      let plan; try { plan = await door('/selfie', { moment, settings, plan: true, defer: true }); } catch (e) { plan = { error: '' + e }; }   
      if (plan.error || !plan.t) { add('sys', '📷 camera: ' + (plan.error || 'no plan came back')); return; }
      if (!busy) state();   
      (async () => {
      let form; try { form = await door('/selfie/form', { moment, settings }); } catch (e) { form = { error: '' + e }; }
      if (form.error || !form.body) {   
        try { await door('/selfie/keep', { t: plan.t, failed: form.error || 'no picture was formed' }); } catch (e) {}
        add('sys', '📷 camera: ' + (form.error || 'no picture was formed')); if (!busy) state(); return;
      }
      plan.body = form.body;
      const label = '📷 ' + pname + ' · ' + (moment.length > 80 ? moment.slice(0, 77) + '…' : moment);   
      window.LEO_JOB({ body: plan.body, label, title: label, stage: true, save: false, prompt: plan.body.prompt,
        done: async r => {
          const ok = r && r.image && !r.error;
          let k = {}; try { k = await door('/selfie/keep', ok ? { t: plan.t, image: r.image, moment, prompt: plan.body.prompt } : { t: plan.t, failed: (r && r.error) || 'no picture' }); } catch (e) { k = { error: '' + e }; }   
          if (window.MIRAI_REFRESH) try { window.MIRAI_REFRESH(); } catch (e) {}   
          if (!busy) await state();   
          if (!ok) add('sys', '📷 ' + (r && r.cancelled ? pname + "'s picture was cancelled" : 'camera: ' + ((r && r.error) || 'no picture')));
          else if (k.error) add('sys', '📷 the picture was made but not filed: ' + k.error);
          return k.generated;   
        } });
      })();
      return;
    }
    const el = into || add('her', '');
    const w = document.createElement('div'); w.className = 'cap'; w.textContent = '📷 ' + pname + ' is taking a picture… (first one warms the model, ~1 min)'; el.appendChild(w);
    try {
      const r = await (await fetch(ASSISTANT + '/selfie', { method: 'POST', body: JSON.stringify({ moment, settings }) })).json();   
      w.remove();
      if (r.error) { const e = document.createElement('div'); e.className = 'cap'; e.textContent = 'camera: ' + r.error; el.appendChild(e); return; }
      addImage(el, r.file, moment + (r.meta && r.meta.model ? '  ·  ' + r.meta.model : ''));
      
      if (window.LEO_LAND) try { window.LEO_LAND(r.image, r.prompt, r.meta, r.generated); } catch (e) { console.warn('land', e); }   
      if (window.MIRAI_REFRESH) try { window.MIRAI_REFRESH(); } catch (e) {}   
    } catch (e) { w.textContent = 'camera: ' + e; }
  }

  
  
  const boxes = () => [...document.querySelectorAll('.lesson-box[data-f]')];   
  async function loadLessons() {
    for (const bx of boxes()) {
      const name = bx.dataset.f, st = bx.querySelector('.lesson-status');
      try { const r = await (await fetch(ASSISTANT + '/lesson?file=' + encodeURIComponent(name))).json(); bx.querySelector('textarea').value = r.text || ''; st.textContent = (r.text || '').length + ' chars'; st.title = ''; }
      catch (e) { st.textContent = 'could not read: ' + e; }
    }
  }
  
  
  
  
  
  
  
  function leoLoraRow(l) {
    const row = document.createElement('div'); row.className = 'leo-lora-row';
    const top = document.createElement('div'); top.className = 'lr-top';
    const onBox = document.createElement('input'); onBox.type = 'checkbox'; onBox.className = 'lr-on'; onBox.checked = l.on !== false; onBox.title = 'on / off — off stays here, not in Leonardo\'s pictures'; onBox.setAttribute('aria-label', 'this LoRA on');   
    onBox.onchange = () => row.classList.toggle('off', !onBox.checked); row.classList.toggle('off', !onBox.checked);
    const sel = document.createElement('select'); sel.setAttribute('aria-label', "Leonardo's LoRA, from the engine's list");   
    if (typeof fillLora === 'function') { try { fillLora(sel); } catch (e) {} }
    if (l.path && ![...sel.options].some(o => o.value === l.path)) { const o = document.createElement('option'); o.value = l.path; o.textContent = l.path.split('/').pop() + " (not in the engine's list yet)"; sel.appendChild(o); }
    sel.value = l.path || '';
    const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '✕'; x.title = 'remove this LoRA'; x.setAttribute('aria-label', 'remove this LoRA'); x.onclick = () => row.remove();
    top.append(onBox, sel, x);
    const wide = document.createElement('div'); wide.className = 'lr-wide';
    const w = document.createElement('input'); w.type = 'range'; w.min = -2; w.max = 2; w.step = 0.05; w.value = l.weight != null ? l.weight : 1; w.setAttribute('aria-label', 'weight, −2 to 2'); w.title = 'weight (−2 … 2) · slow drag = fine, fast drag = far, a press jumps';
    const wv = document.createElement('span'); wv.className = 'lora-w'; wv.textContent = (+w.value).toFixed(2); w.oninput = () => wv.textContent = (+w.value).toFixed(2);
    if (typeof speedSlider === 'function') speedSlider(w);
    wide.append(w, wv);
    const trig = document.createElement('input'); trig.type = 'text'; trig.className = 'lr-trigger'; trig.value = l.trigger || ''; trig.placeholder = 'trigger words for this LoRA · at the end of every prompt, after the outro';   
    row.append(top, wide, trig); return row;
  }
  const leoLoras = () => [...document.querySelectorAll('#leo-loras .leo-lora-row')].map(r => ({ path: r.querySelector('select').value, weight: +r.querySelector('input[type=range]').value, trigger: r.querySelector('.lr-trigger').value.trim(), on: r.querySelector('.lr-on').checked })).filter(l => l.path || l.trigger);
  function fillFixed() {
    const box = $('leo-loras'); if (!box) return; box.innerHTML = '';
    const rows = Array.isArray(ME.loras) && ME.loras.length ? ME.loras : (ME.lora || ME.trigger ? [{ path: ME.lora || '', weight: ME.lora_weight, trigger: ME.trigger || '' }] : []);   
    rows.forEach(l => box.appendChild(leoLoraRow(l)));
    const on = rows.filter(l => l.on !== false);
    $('fixed-status').textContent = rows.length ? (on.map(l => (l.trigger ? '“' + l.trigger + '” ' : '') + (l.path || '').split('/').pop()).join(' · ') || 'all off') + (rows.length - on.length ? ' · ' + (rows.length - on.length) + ' off' : '') : 'not set';
  }
  
  
  const val = id => ($(id) ? $(id).value.trim() : '');
  const keep = (id, v) => { const el = $(id); if (el && document.activeElement !== el) el.value = v == null ? '' : String(v); };
  function blkRow(b) {
    const row = document.createElement('div'); row.className = 'blk' + (b.on ? '' : ' off');
    const top = document.createElement('div'); top.className = 'blk-top';
    const fold = document.createElement('button'); fold.type = 'button'; fold.className = 'blk-fold'; fold.textContent = b.text ? '▸' : '▾'; fold.title = 'show / hide the words';
    const on = document.createElement('input'); on.type = 'checkbox'; on.className = 'blk-on'; on.checked = !!b.on; on.title = 'on: always in the prompt · off: hers to use by name'; on.setAttribute('aria-label', 'this block on');
    const name = document.createElement('input'); name.type = 'text'; name.className = 'blk-name'; name.value = b.name || ''; name.placeholder = 'name — Leonardo uses it by this'; name.setAttribute('aria-label', 'block name');   
    const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '✕'; x.title = 'delete this block'; x.setAttribute('aria-label', 'delete this block');
    const text = document.createElement('textarea'); text.className = 'blk-text'; text.rows = 2; text.spellcheck = false; text.value = b.text || ''; text.placeholder = 'the words, as the camera should read them'; text.hidden = !!b.text; text.setAttribute('aria-label', 'block words');
    fold.onclick = () => { text.hidden = !text.hidden; fold.textContent = text.hidden ? '▸' : '▾'; };
    on.onchange = () => row.classList.toggle('off', !on.checked);
    x.onclick = () => { const box = row.closest('.fixed-box'); row.remove(); box.dispatchEvent(new Event('change')); };
    top.append(fold, on, name, x); row.append(top, text); return row;
  }
  const readBlocks = part => [...document.querySelectorAll('.blk-list[data-part="' + part + '"]')].flatMap(list => [...list.querySelectorAll('.blk')].map(r => ({
    kind: list.dataset.kind, name: r.querySelector('.blk-name').value.trim(), text: r.querySelector('.blk-text').value.trim(), on: r.querySelector('.blk-on').checked }))).filter(b => b.name || b.text);
  const painted = {};
  function paintBlocks(part, blocks) {
    const sig = JSON.stringify(blocks || []); const box = $(part === 'stills' ? 'fixed-box' : 'moves-box');
    if (painted[part] === sig || (box && box.querySelector('.blk-list :focus'))) return; painted[part] = sig;
    document.querySelectorAll('.blk-list[data-part="' + part + '"]').forEach(list => {
      list.innerHTML = ''; (blocks || []).filter(b => b.kind === list.dataset.kind).forEach(b => list.appendChild(blkRow(b)));
      const sum = list.closest('.pp-sub').querySelector('summary'), all = (blocks || []).filter(b => b.kind === list.dataset.kind), n = all.filter(b => b.on).length;
      sum.textContent = list.dataset.kind + 's' + (all.length ? ' · ' + all.length + (n ? ', ' + n + ' on' : '') : '');
    });
  }
  function fillStills() {
    const S = ME.stills || {};
    const m = $('st-model'), src = $('model');
    if (m && src && document.activeElement !== m) { m.innerHTML = src.innerHTML; m.options[0].textContent = "the Local tab's model"; m.options[0].value = '';   
      if (S.model && ![...m.options].some(o => o.value === S.model)) m.appendChild(new Option(S.model.split('/').pop() + ' (not on disk)', S.model)); m.value = S.model || ''; }
    const sm = $('st-sampler'), ss = $('sampler');
    if (sm && ss && document.activeElement !== sm) { sm.innerHTML = '<option value="">the Local tab\'s sampler</option>' + ss.innerHTML; sm.value = S.sampler || ''; }   
    keep('st-steps', S.steps); keep('st-cfg', S.cfg); keep('st-intro', S.intro); keep('st-outro', S.outro); keep('st-neg', S.negative);
    paintBlocks('stills', S.blocks);
  }
  const readStills = () => ({ model: val('st-model'), sampler: val('st-sampler'), steps: val('st-steps'), cfg: val('st-cfg'),
    intro: val('st-intro'), outro: val('st-outro'), negative: val('st-neg'), blocks: readBlocks('stills') });
  async function fillMoves() {
    const M = ME.moves || {}, sel = $('mv-model'); if (!sel) return;
    keep('mv-intro', M.intro); keep('mv-outro', M.outro); keep('mv-neg', M.negative); paintBlocks('moves', M.blocks);
    const sig = JSON.stringify([M.keys || [], M.sound || {}]); if (sig !== mvSig) { mvSig = sig; MVK = { keys: JSON.parse(JSON.stringify(M.keys || [])), sound: JSON.parse(JSON.stringify(M.sound || {})) }; paintKeys(); }
    if (document.activeElement === sel) return;
    const want = M.pack || M.road ? (M.pack || '') + '|' + (M.road || 'distilled') : '';
    if (!sel.dataset.filled) { sel.dataset.filled = '1'; const still = (typeof API !== 'undefined' && API) ? API : window.LEO_AT.engine;   
      try { const r = await (await fetch(still + '/video/models')).json(); (r.models || []).forEach(o => sel.appendChild(new Option(o.label, o.pack + '|' + o.road))); } catch (e) { sel.dataset.filled = ''; } }
    if (want && ![...sel.options].some(o => o.value === want)) sel.appendChild(new Option(want.replace('|', ' · ') + ' (not on disk)', want));
    sel.value = want;
  }
  
  
  
  document.addEventListener('mouseover', async e => {
    const t = e.target.closest && e.target.closest('#st-model, #mv-model, #pv-loras'); if (!t) return
    const n = Date.now(); if (n - (t._fresh || 0) < 1500) return; t._fresh = n
    try {
      if (t.id === 'st-model') { if (typeof loadModels === 'function') await loadModels(); fillStills() }
      else if (t.id === 'mv-model') { t.dataset.filled = ''; [...t.options].slice(1).forEach(o => o.remove()); await fillMoves() }
      else await leoVidLoras()
    } catch (err) {}
  }, true);
  const readMoves = () => { const [pack, road] = (val('mv-model') || '|').split('|'); return { pack: pack || '', road: val('mv-model') ? (road || 'distilled') : '', intro: val('mv-intro'), outro: val('mv-outro'), negative: val('mv-neg'), blocks: readBlocks('moves'), keys: MVK.keys, sound: MVK.sound }; };
  
  
  let MVK = { keys: [], sound: {} }, mvSig = '', pickKey = null;
  const keyUrl = n => ASSISTANT + '/moves/' + encodeURIComponent(n);
  function slider(v, on) { const w = document.createElement('input'); w.type = 'range'; w.min = 0; w.max = 1; w.step = 0.05; w.value = v; w.title = 'strength'; w.setAttribute('aria-label', 'strength');
    const o = document.createElement('span'); o.className = 'voice-val'; o.textContent = (+v).toFixed(2); w.oninput = () => o.textContent = (+w.value).toFixed(2); w.onchange = () => on(+w.value); return [w, o]; }
  function paintKeys() {
    const box = $('mv-keys'); if (!box) return; box.innerHTML = '';
    const ensure = slot => MVK.keys.find(k => k.slot === slot);
    const row = (k, slot) => {
      const r = document.createElement('div'); r.className = 'mvk' + (k && !k.on ? ' off' : '');
      const lab = document.createElement('b'); lab.textContent = slot === 'mid' ? 'key' : slot; r.appendChild(lab);
      const th = document.createElement(k && (k.name || k.start) ? 'img' : 'span'); th.className = 'mvk-th';
      if (k && k.name) th.src = keyUrl(k.name); else if (k && k.start) { th.textContent = '↺'; th.title = 'Leonardo\'s picture — the clip ends where it began (loop)'; } else th.textContent = '—';   
      r.appendChild(th);
      const pick = document.createElement('button'); pick.type = 'button'; pick.textContent = k ? 'change' : 'load'; pick.onclick = () => keyPick(slot, k); r.appendChild(pick);
      if (slot === 'last') { const lp = document.createElement('button'); lp.type = 'button'; lp.textContent = '↺ Leonardo\'s picture'; lp.title = 'the clip ends on the picture it started from (the old 🔁 loop)';   
        lp.onclick = () => { MVK.keys = MVK.keys.filter(x => x.slot !== 'last'); MVK.keys.push({ slot: 'last', start: true, name: '', strength: 1, on: true, sec: 0 }); saveMovesNow(); }; r.appendChild(lp); }
      if (k) {
        if (slot === 'mid') { const at = document.createElement('input'); at.type = 'number'; at.min = 0; at.step = 0.25; at.value = k.sec; at.style.width = '4em'; at.title = 'at this second'; at.setAttribute('aria-label', 'at second');
          at.onchange = () => { k.sec = +at.value || 0; saveMovesNow(); }; const l = document.createElement('label'); l.append('at ', at, ' s'); r.appendChild(l); }
        const [w, o] = slider(k.strength, v => { k.strength = v; saveMovesNow(); }); r.append(w, o);
        const on = document.createElement('input'); on.type = 'checkbox'; on.checked = k.on; on.title = 'on · off keeps it loaded'; on.setAttribute('aria-label', slot + ' on');
        on.onchange = () => { k.on = on.checked; saveMovesNow(); }; r.appendChild(on);
        const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.title = 'unload'; x.onclick = () => { MVK.keys = MVK.keys.filter(y => y !== k); saveMovesNow(); }; r.appendChild(x);
      }
      box.appendChild(r);
    };
    row(ensure('first'), 'first');
    MVK.keys.filter(k => k.slot === 'mid').sort((a, b) => a.sec - b.sec).forEach(k => row(k, 'mid'));
    row(ensure('last'), 'last');
    const so = MVK.sound || {};
    $('mv-sound-name').textContent = so.name ? so.name.replace(/^\d{8}-\d{6}-/, '') : 'none';
    $('mv-sound-row').hidden = !so.name; $('mv-sound-play').hidden = !so.name;
    if (so.name) { $('mv-sound-on').checked = so.on !== false; if (document.activeElement !== $('mv-sound-start')) $('mv-sound-start').value = so.start || 0;
      const u = keyUrl(so.name); if (!$('mv-sound-play').src.endsWith(encodeURIComponent(so.name))) $('mv-sound-play').src = u; }
  }
  function keyPick(slot, k) {
    pickKey = { slot, k };
    openPicker({ title: 'the ' + (slot === 'mid' ? 'keyframe' : slot) + ' picture', onPick: async key => keyLanded(await door('/moves/file', key)),
      disk: async () => { const p = await invoke('pick_image'); return p ? { path: p } : null; } });
  }
  async function keyLanded(r) {
    if (!r || !r.ok) { $('moves-status').textContent = '✗ ' + ((r && r.error) || 'no'); return; }
    const { slot, k } = pickKey || {}; if (!slot) return;
    if (k) { k.name = r.name; k.start = false; }
    else if (slot === 'mid') MVK.keys.push({ slot: 'mid', name: r.name, sec: 2, strength: 0.6, on: true, start: false });
    else { MVK.keys = MVK.keys.filter(x => x.slot !== slot); MVK.keys.push({ slot, name: r.name, sec: 0, strength: 1, on: true, start: false }); }
    pickKey = null; saveMovesNow();
  }
  
  
  let PICK = null;
  function openPicker(o) {
    PICK = Object.assign({ video: false, src: (PICK && PICK.src) || 'album' }, o); const m = $('pick-modal'); if (m.parentElement !== document.body) document.body.appendChild(m); m.hidden = false;   
    $('pick-title').textContent = o.title || 'pick'; $('pick-disk').hidden = !(o.disk && invoke); $('pick-still').hidden = !!PICK.video; pickFill(PICK.src);
  }
  async function pickFill(src) {
    if (!PICK) return; PICK.src = src; const grid = $('pick-grid'); grid.innerHTML = ''; $('pick-hint').textContent = 'loading…';
    document.querySelectorAll('.pick-src').forEach(b => b.classList.toggle('on', b.dataset.src === src));
    let files = [];
    try { if (src === 'album') files = ((await (await fetch(ASSISTANT + '/album')).json()).files || []).map(f => ({ key: { file: f }, url: ASSISTANT + '/' + f, name: f.split('/').pop() }));
          else files = ((await (await fetch(ASSISTANT + '/stage/list')).json()).files || []).map(n => ({ key: { gen: n }, url: ASSISTANT + '/gen/' + encodeURIComponent(n), name: n })); }
    catch (e) { $('pick-hint').textContent = 'could not read: ' + e; return; }
    files = files.filter(f => /\.(mp4|mov)$/i.test(f.name) === !!PICK.video);
    $('pick-hint').textContent = files.length ? files.length + (PICK.video ? ' clips' : ' pictures') + ' · press one' : (src === 'album' ? 'nothing in Leonardo\'s album yet' : 'nothing on the stage yet — make something in the Local tab');   
    for (const f of files.slice(0, 300)) {
      const t = document.createElement('button'); t.type = 'button'; t.className = 'rp'; t.title = f.name;
      if (PICK.video) { const v = document.createElement('video'); v.src = f.url; v.muted = true; v.preload = 'metadata'; t.appendChild(v); const c = document.createElement('span'); c.textContent = f.name; t.appendChild(c); }
      else { const im = document.createElement('img'); im.src = f.url; im.loading = 'lazy'; im.alt = ''; t.appendChild(im); }
      t.onclick = () => pickDone(f.key, f.name, f.url); grid.appendChild(t);
    }
  }
  const asDataURL = async u => { if (!u || u.startsWith('data:')) return u; const b = await (await fetch(u)).blob(); return new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); };
  async function pickDone(key, name, url) { const o = PICK; $('pick-modal').hidden = true; if (!o || !o.onPick) return;
    if (o.asData) { try { url = await asDataURL(url || key.image); } catch (e) { url = null; } }   
    await o.onPick(key, name, url); }
  window.LEO_PICK = o => openPicker(Object.assign({ disk: async () => { const p = await invoke('pick_image'); return p ? { image: await invoke('read_b64', { path: p }) } : null; } }, o));   
  const stillNow = async () => { const u = window.LEO_STAGE && window.LEO_STAGE(); return u ? await asDataURL(u) : null; };   
  let TOOLCLIP = null;
  function wirePicker() {   
    document.querySelectorAll('.pick-src').forEach(b => b.onclick = () => pickFill(b.dataset.src));
    $('pick-x').onclick = () => { $('pick-modal').hidden = true; PICK = null; };
    $('pick-modal').addEventListener('mousedown', e => { if (e.target === $('pick-modal')) { $('pick-modal').hidden = true; PICK = null; } });
    $('pick-still').onclick = async () => { const d = await stillNow(); if (!d) { $('pick-hint').textContent = 'the stage is empty'; return; } pickDone({ image: d }, 'still', d); };   
    $('pick-disk').onclick = async () => { const o = PICK; if (!o || !o.disk) return; let k; try { k = await o.disk(); } catch (e) { return; } if (k) pickDone(k, k.path || ''); };
  }
  async function saveMovesNow() { paintKeys(); await saveMoves(); }
  
  async function saveMoves() {
    const st = $('moves-status');
    try { const r = await door('/settings', { moves: readMoves(), video: readPV() }); st.textContent = r && r.error ? '✗ ' + r.error : '✓ saved'; await state(); }
    catch (e) { st.textContent = '✗ ' + e; }
  }
  async function lessonsFill() {
    let r; try { r = await (await fetch(ASSISTANT + '/engine-lessons')).json(); } catch (e) { return; }
    document.querySelectorAll('.pp-lesson').forEach(t => { const e = t.dataset.engine; if (document.activeElement !== t) t.value = (r.mine || {})[e] || r.builtin[e] || ''; t.dataset.builtin = r.builtin[e] || '';
      const st = document.querySelector('.pp-lesson-status[data-engine="' + e + '"]'); if (st) st.textContent = (r.mine || {})[e] ? 'yours' : 'built-in'; });
  }
  async function lessonSave(e, text) {
    const t = document.querySelector('.pp-lesson[data-engine="' + e + '"]'), st = document.querySelector('.pp-lesson-status[data-engine="' + e + '"]');
    if (text === undefined) text = t.value.trim() === (t.dataset.builtin || '').trim() ? '' : t.value;   
    try { const r = await door('/engine-lessons', { engine: e, text }); st.textContent = r.ok ? '✓ saved' : '✗ ' + (r.error || ''); if (text === '') t.value = t.dataset.builtin; lessonsFill(); } catch (er) { st.textContent = '✗ ' + er; }
  }
  async function saveFixed() {
    const st = $('fixed-status');
    try { const r = await door('/settings', { loras: leoLoras(), stills: readStills() });   
      st.textContent = r && r.error ? '✗ ' + r.error : '✓ saved'; st.title = r && r.error ? st.textContent : 'saved — every picture Leonardo takes from now carries it'; await state(); }   
    catch (e) { st.textContent = '✗ ' + e; st.title = st.textContent; }
  }
  async function saveLesson(bx) {
    const name = bx.dataset.f, st = bx.querySelector('.lesson-status');
    try {
      const r = await (await fetch(ASSISTANT + '/lesson', { method: 'POST', body: JSON.stringify({ file: name, text: bx.querySelector('textarea').value }) })).json();
      
      
      
      st.textContent = r.ok ? '✓ saved' : ('✗ ' + (r.error || 'not saved'));
      st.title = r.ok ? 'saved — Leonardo reads it on the next reply' : st.textContent;   
    } catch (e) { st.textContent = '✗ ' + e; st.title = st.textContent; }
  }
  
  const invoke = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke;
  let HIST = [], ALBUM_DIR = '';
  
  
  const VIEW_BAR = { album: 'bar-album', assistant: 'bar-selfbox', convo: 'bar-story', mind: 'bar-memory', body: 'bar-voice' };
  function loadBar(id) { if (id === 'bar-album') loadAlbum(); else if (id === 'bar-selfbox' || id === 'bar-memory') loadLessons(); else if (id === 'bar-story') loadConvo(); }
  
  
  
  
  function view(name) {
    if (!name) { Object.values(VIEW_BAR).forEach(id => { const d = $(id); if (d && d.open && !d.hidden) loadBar(id); }); return; }
    const d = $(VIEW_BAR[name] || 'bar-album'); if (!d) return; gearPick(gearOf(d.id)); d.open = true; loadBar(d.id); d.scrollIntoView({ block: 'nearest' });
  }
  
  
  
  
  
  
  
  const GEAR_GROUPS = [
    
    
    
    
    { id: 'who',    ico: '👤', bars: ['bar-ref', 'bar-selfbox'],                          hint: 'picture · profile' },   
    { id: 'brain',  ico: '💡', bars: ['bar-voice'],                                       hint: 'model · voice · read aloud' },   
    { id: 'memory', ico: '📚', bars: ['bar-story', 'bar-memory', 'bar-album'],            hint: 'conversation · memory · her work' },
    { id: 'more',   ico: '⋯',  bars: ['bar-skin', 'bar-stills', 'bar-moves'],             hint: 'skin · images · video' },
  ];
  const gearOf = id => (GEAR_GROUPS.find(G => G.bars.indexOf(id) > -1) || {}).id || '';
  function gearPick(g) {
    const row = $('gear-btns'); if (!row) return;
    row.dataset.on = g || '';
    row.querySelectorAll('.gear-btn').forEach(b => b.setAttribute('aria-pressed', b.dataset.group === g ? 'true' : 'false'));
    const G = GEAR_GROUPS.find(x => x.id === g), mine = G ? G.bars.map($).filter(Boolean) : [];
    GEAR_GROUPS.forEach(x => x.bars.forEach(id => { const d = $(id); if (d) d.hidden = mine.indexOf(d) < 0; }));
    if (mine.length === 1) mine[0].open = true;
    mine.forEach(d => { if (d.open) loadBar(d.id); });   
  }
  function gearButtons() {
    const g = $('assistant-gear'); if (!g || $('gear-btns')) return;
    const row = document.createElement('div'); row.id = 'gear-btns'; row.className = 'gear-btns'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Leonardo’s settings: four groups');
    for (const G of GEAR_GROUPS) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gear-btn'; b.dataset.group = G.id;
      b.innerHTML = '<span class="gear-btn-ico" aria-hidden="true">' + G.ico + '</span><span class="gear-btn-word">' + G.id + '</span>';
      b.title = G.hint; b.setAttribute('aria-label', G.id + ': ' + G.hint); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', e => { e.preventDefault(); gearPick(row.dataset.on === G.id ? '' : G.id); });
      row.appendChild(b);
    }
    g.insertBefore(row, g.firstChild);
  }
  function gear(on) {
    const g = $('assistant-gear'); g.hidden = !on; $('assistant-side').classList.toggle('gear-open', on); $('assistant-gear-btn').classList.toggle('on', on);
    
    if (on) { gearButtons(); gearPick(''); } else { const log = $('assistant-log'); log.scrollTop = log.scrollHeight; }
  }
  
  async function loadAlbum() {
    const grid = $('album-grid'), st = $('album-status');
    let a; try { a = await (await fetch(ASSISTANT + '/album')).json(); } catch (e) { st.textContent = 'could not read the album: ' + e; return; }
    ALBUM_DIR = a.dir || ''; grid.innerHTML = ''; st.textContent = (a.files || []).length + ' pictures';
    for (const f of a.files || []) {
      const name = f.replace('selfies/', '');
      const t = document.createElement('div'); t.className = 'alb';
      
      const img = document.createElement(/\.(mp4|mov)$/i.test(name) ? 'video' : 'img'); img.src = ASSISTANT + '/' + f; img.alt = name; img.loading = 'lazy';
      if (img.tagName === 'VIDEO') { img.muted = true; img.preload = 'metadata'; img.playsInline = true; img.setAttribute('alt', name); img.poster = ASSISTANT + '/selfies/' + name.replace(/\.(mp4|mov)$/i, '-start.png'); t.classList.add('alb-video'); }   
      img.onclick = () => viewFrom([...grid.querySelectorAll('.alb > img, .alb > video')], img, i => (ALBUM_DIR ? ALBUM_DIR + '/' + (i.getAttribute('alt') || '') : null));   
      const bar = document.createElement('div'); bar.className = 'abar';
      const sv = document.createElement('button'); sv.type = 'button'; sv.textContent = '💾'; sv.title = 'save a copy…';
      sv.onclick = async () => {
        if (invoke && ALBUM_DIR) {
          let dest; try { dest = await invoke('save_as', { defaultName: name }); } catch (e) { st.textContent = 'save as failed: ' + e; return; }
          if (!dest) return;
          try { await invoke('copy_file', { src: ALBUM_DIR + '/' + name, dst: dest }); st.textContent = '✓ saved a copy: ' + dest.split('/').pop(); } catch (e) { st.textContent = 'save failed: ' + e; }
        } else { const l = document.createElement('a'); l.href = img.src; l.download = name; l.click(); }
      };
      const del = document.createElement('button'); del.type = 'button'; del.textContent = '🗑'; del.title = 'move to Trash (press twice)';
      del.onclick = async () => {
        if (!del.classList.contains('armed')) { del.classList.add('armed'); del.textContent = 'Trash?'; setTimeout(() => { del.classList.remove('armed'); del.textContent = '🗑'; }, 2600); return; }
        const r = await door('/album/trash', { file: f }); if (r.ok) { t.remove(); st.textContent = '✓ moved to Trash'; if (window.MIRAI_REFRESH) try { window.MIRAI_REFRESH(); } catch (e) {} } else st.textContent = '✗ ' + (r.error || 'not trashed');
      };
      const pin = document.createElement('button'); pin.type = 'button'; pin.textContent = '📌'; pin.title = 'add to Leonardo\'s references — Leonardo\'s camera looks at it for style';   
      pin.onclick = () => addRef(f, st);
      
      const vid = document.createElement('button'); vid.type = 'button'; vid.textContent = '🎬'; vid.title = NAME + ' directs a short video from this picture — it lands in the chat and here'; vid.classList.add('local-only');   
      vid.onclick = () => { st.textContent = '🎬 ' + NAME + ' is directing…'; directVideo({ file: f }, ''); };
      
      
      if (img.tagName === 'VIDEO') bar.append(sv, del); else bar.append(sv, vid, del);
      const cap = document.createElement('div'); cap.className = 'acap'; cap.textContent = name.replace('.png', '');
      if (img.tagName === 'VIDEO') { const play = document.createElement('div'); play.className = 'alb-play'; play.textContent = '▶'; t.append(img, play); } else t.append(img);   
      t.append(bar, cap); grid.appendChild(t);
    }
  }
  
  
  const when = t => t ? new Date(t * 1000).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
  const who = r => r.role === 'user' ? 'me' : (r.role === 'selfie' ? '📷' : (r.role === 'note' ? '●' : (r.role === 'fold' ? '🪗' : 'leo')));   
  async function loadConvo() {
    const st = $('hist-status');
    let r; try { r = await (await fetch(ASSISTANT + '/history')).json(); } catch (e) { st.textContent = 'could not read: ' + e; return; }
    
    HIST = r.rows || []; const firstIn = r.first != null ? r.first : Math.max(0, HIST.length - (r.window || 40));
    $('convo-text').value = HIST.map((row, i) => '#' + i + ' · ' + who(row) + ' · ' + when(row.t) + (i < firstIn ? ' · (folded into Leonardo\'s memory)' : '') + '\n' + (row.text || '')).join('\n\n');   
    st.textContent = HIST.length + ' rows · Leonardo carries the last ' + (HIST.length - firstIn)   
;
    $('hist-rb').innerHTML = '<option value="">⏪ rollbacks…</option>' + (r.rollbacks || []).map(n => `<option value="${n}">${n.replace('diary.jsonl.', '')}</option>`).join('');
    const ta = $('convo-text'); ta.scrollTop = ta.scrollHeight;
  }
  function parseConvo(text) {
    const rows = []; let cur = null; let tNew = Date.now() / 1000;
    for (const line of text.split('\n')) {
      let m;
      if ((m = line.match(/^#(\d+) · /))) { if (cur) rows.push(cur); const src = HIST[+m[1]]; cur = src ? { ...src, text: '' } : { t: tNew++, role: 'user', text: '' }; continue; }
      if ((m = line.match(/^(me|assistant) ·\s*(.*)$/i))) { if (cur) rows.push(cur); cur = { t: tNew++, role: m[1].toLowerCase() === 'me' ? 'user' : 'assistant', text: m[2] || '' }; continue; }
      if (!cur) { if (!line.trim()) continue; cur = { t: tNew++, role: 'user', text: '' }; }
      cur.text += (cur.text ? '\n' : '') + line;
    }
    if (cur) rows.push(cur);
    return rows.map(r => ({ ...r, text: r.text.trim() }));
  }
  async function saveConvo() {
    const rows = parseConvo($('convo-text').value);
    const r = await door('/history', { rows }); $('hist-status').textContent = r.ok ? '✓ saved ' + r.rows + ' rows (the old diary is a rollback away)' : '✗ ' + (r.error || 'not saved');
    loadConvo(); state();
  }
  async function trimHistory() {
    const r = await door('/trim', { n: +$('hist-n').value || 1, where: $('hist-where').value });
    $('hist-status').textContent = r.ok ? '✂️ dropped ' + r.dropped + ' rows · ' + r.kept + ' kept' : '✗ ' + (r.error || 'not trimmed');
    loadConvo(); state();
  }
  async function compactHistory() {   
    const b = $('hist-compact'); const o = b.textContent; b.disabled = true; b.textContent = '… folding';
    await foldNow('hand'); b.disabled = false; b.textContent = o; loadConvo();
  }
  async function rollbackHistory() {
    const name = $('hist-rb').value; if (!name) return;
    const r = await door('/rollback', { name }); $('hist-status').textContent = r.ok ? '⏪ restored · ' + r.rows + ' rows' : '✗ ' + (r.error || 'not restored');
    loadConvo(); state();
  }
  
  
  
  let REF_V = 0, refTopSrc = '', refChipSrc = '';
  const refTopKey = () => 'assistant_reftop_' + (ME.slug || 'leo');
  function refTopOn() { try { return localStorage.getItem(refTopKey()) === '1'; } catch (e) { return false; } }
  function applyRefTop() {
    const box = $('ref-top'); if (!box) return;
    const on = refTopOn(); box.hidden = !on; $('ref-top-img').hidden = !ME.ref; $('ref-top-none').hidden = !!ME.ref;
    const img = $('ref-top-img'); img.alt = (ME.name || NAME) + "'s reference picture";
    const want = ME.ref ? ASSISTANT + '/ref.png?v=' + REF_V : '';
    if (on && want && want !== refTopSrc) { img.src = want; refTopSrc = want; }
    
    const chip = $('ref-chip'); if (!chip) return;
    const name = ME.name || NAME, label = (on ? 'hide ' : 'show ') + name + "'s picture above the chat";
    chip.setAttribute('aria-pressed', String(on)); chip.setAttribute('aria-label', label); chip.title = label;
    $('ref-chip-img').hidden = !ME.ref; $('ref-chip-dot').hidden = !!ME.ref;
    if (want && want !== refChipSrc) { $('ref-chip-img').src = want; refChipSrc = want; }
  }
  function refTop(on) {
    try { localStorage.setItem(refTopKey(), on ? '1' : '0'); } catch (e) {}
    applyRefTop();   
  }
  function wireSettings() {   
    if ($('clock-set')) $('clock-set').onclick = async () => {
      const tz = (Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || '';
      let r; try { r = await door('/clock', { tz }); } catch (e) { r = { error: '' + e }; }
      $('gear-clock').textContent = r.ok ? '🕐 ' + r.now + ' · ' + r.zone + ' · set' : '✗ ' + (r.error || 'not set');
    };
  }
  
  
  function paintRefs(names) {
    const box = $('refs-strip'); box.hidden = !names.length; box.innerHTML = '';
    names.forEach(n => {
      const d = document.createElement('div'); d.className = 'rf';
      const im = document.createElement('img'); im.src = ASSISTANT + '/refs/' + encodeURIComponent(n) + '?' + REF_V; im.alt = n; im.title = n;
      im.onclick = () => viewFrom([...box.querySelectorAll('img')], im);
      const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.title = 'take this one out of Leonardo\'s references (kept in _prev)';   
      x.onclick = async e => { e.stopPropagation(); const r = await door('/refs/remove', { name: n }); $('ref-status').textContent = r.ok ? '✓ out of Leonardo\'s references' : '✗ ' + (r.error || 'no'); REF_V++; state(); };   
      
      const on = document.createElement('input'); on.type = 'checkbox'; on.className = 'rf-on'; on.checked = !(ME.refs_off || []).includes(n); on.title = 'on: Leonardo\'s camera uses it as style · four on at most'; on.setAttribute('aria-label', 'this reference on');   
      on.onchange = async () => { const r = await door('/refs/toggle', { name: n, on: on.checked }); if (r.error) { on.checked = !on.checked; $('ref-status').textContent = '✗ ' + r.error; } else state(); };
      d.classList.toggle('off', !on.checked); d.append(im, on, x); box.appendChild(d);
    });
  }
  
  window.LEO_REF_READY = () => !!(document.body.classList.contains('assistant-open') && ME && ME.slug);   
  
  
  window.LEO_WORDS = async (path, ear) => {
    let r; try { r = await door('/media/transcribe', { path, ear: ear || '' }); } catch (e) { return { error: 'Leonardo\'s server is not answering' }; }
    const tauri = window.__TAURI__ && window.__TAURI__.core;
    
    
    
    void tauri;
    return r;
  };
  window.LEO_TO_REF = async dataURL => { if (!window.LEO_REF_READY()) return { error: 'Leonardo is not open' }; const r = await door('/refs/add', { image: dataURL }); REF_V++; state(); return r; };
  async function addRef(file, where) {   
    const r = await door('/refs/add', { file }); const msg = r.ok ? '📌 ' + (r.name || file) + ' is in Leonardo\'s references' : '✗ ' + (r.error || 'no');   
    if (where) where.textContent = msg; $('ref-status').textContent = msg; REF_V++; state();
  }
  async function refData() { const b = await (await fetch(ASSISTANT + '/ref.png?' + Date.now())).blob(); return new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); }); }
  async function setRef(dataURL) { const r = await door('/ref', { image: dataURL }); $('ref-status').textContent = r.ok ? '✓ reference set — Leonardo\'s next picture uses it' : '✗ ' + (r.error || 'no'); REF_V++; state(); }   
  

  
  function open(on) {
    document.body.classList.toggle('assistant-open', on); localStorage.setItem(LS.open, on ? '1' : '0');
    if (on) { mount(); state(); }
    window.dispatchEvent(new Event('resize'));   
  }
  function mount() {
    if (mounted) return; mounted = true;
    $('assistant-send').onclick = () => send($('assistant-box').value);
    $('assistant-box').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send($('assistant-box').value); } });
    
    
    $('assistant-snap').onclick = async () => {
      if (busy) return;
      busy = true; const awake = await ensureAwake(); busy = false; if (!awake) return;   
      
      const hers = [...document.querySelectorAll('#assistant-log .amsg.her:not(.selfie)')].map(e => { const c = e.cloneNode(true); c.querySelectorAll('.atools, .chip, .cap, .tag').forEach(x => x.remove()); return c.textContent.trim(); }).filter(Boolean);
      const last = hers.length ? hers[hers.length - 1] : '';
      const moment = last ? last.replace(/\s+/g, ' ').slice(0, 220) : 'looking at the camera, soft smile, where Leonardo is right now';   
      selfie(moment);   
    };
    
    const clapKey = $('assistant-clap');
    if (clapKey) { clapKey.onclick = () => { if (busy) return;
      const from = ME.video_from || 'last';   
      if (from === 'album') { view('album'); const st = $('album-status'); if (st) st.textContent = '🎬 pick a picture: press its 🎬'; return; }
      if (from === 'ref') { directVideo({ file: 'ref' }, ''); return; }
      const lp = lastPic(); if (!lp) { add('sys', '🎬 no picture in the chat yet — 📷 first, or hand Leonardo one'); return; } const pic = picOf(lp.img); if (!pic) { add('sys', '🎬 that picture cannot be read'); return; }   
      const cap = (lp.el.querySelector(':scope > .cap') || {}).textContent || ''; directVideo(pic, cap.trim()); };
      paintClap(); }
    
    
    boxes().forEach(bx => {
      bx.querySelector('.lesson-save').onclick = e => { e.preventDefault(); saveLesson(bx); };
      const key = 'assistant_fold_' + bx.dataset.f; if (localStorage.getItem(key) === 'closed') bx.open = false;
      bx.addEventListener('toggle', () => localStorage.setItem(key, bx.open ? 'open' : 'closed'));
    });
    
    ['bar-album', 'bar-selfbox', 'bar-story', 'bar-memory'].forEach(id => { const d = $(id); if (d) d.addEventListener('toggle', () => { if (d.open) loadBar(id); }); });   
    $('hist-save').onclick = saveConvo; $('hist-trim').onclick = trimHistory; $('hist-compact').onclick = compactHistory; $('hist-rollback').onclick = rollbackHistory;
    $('assistant-zoom').onclick = () => $('assistant-zoom').style.display = 'none';
    $('assistant-mic').onclick = () => rec ? micStop() : micStart();
    $('assistant-attach').onclick = pickImage;
    $('voice-test').onclick = testVoice;   
    
    if ($('assistant-sync')) $('assistant-sync').onclick = async () => {
      const b = $('assistant-sync'); b.disabled = true; b.textContent = '…'
      let r; try { r = await door('/sync', {}); } catch (e) { r = { error: '' + e }; }
      b.disabled = false; b.textContent = '⇄'
      if (r.error) { alert('Sync: ' + r.error); return; }
      const files = [...(r.from_here || []), ...(r.from_there || [])].length
      alert('Synced with ' + r.other + ':\n' + r.rows_here + ' messages came here, ' + r.rows_there + ' went there' + (files ? '\n' + files + ' files brought up to date' : '') + (r.kept ? '\n(the replaced versions are kept in sync-history)' : ''))
      state();
    };
    const saveDelivery = () => door('/settings', { voice_speed: +$('voice-speed').value, voice_gain: +$('voice-gain').value, voice_vary: $('voice-vary').checked }).then(state);
    $('voice-speed').oninput = () => { $('voice-speed-val').textContent = (+$('voice-speed').value).toFixed(2); };
    $('voice-gain').oninput = () => { $('voice-gain-val').textContent = (+$('voice-gain').value).toFixed(2); };
    for (const id of ['voice-speed', 'voice-gain', 'voice-vary']) $(id).onchange = saveDelivery;
    $('voice-emotion').oninput = () => { $('voice-emotion-val').textContent = (+$('voice-emotion').value).toFixed(2); };   
    $('voice-emotion').onchange = () => door('/settings', { voice_emotion: +$('voice-emotion').value }).then(state);
    $('voice-tags').onchange = () => door('/settings', { voice_tags: $('voice-tags').checked }).then(state);
    $('assistant-voice').onchange = () => { door('/settings', { voice: $('assistant-voice').value }).then(state); if ($('gear-voice')) $('gear-voice').value = $('assistant-voice').value; };
    $('assistant-model').onchange = () => { door('/settings', { chat_model: $('assistant-model').value }).then(state); if ($('gear-model')) $('gear-model').value = $('assistant-model').value; };
    
    
    $('ref-use').onchange = () => door('/settings', { use_ref: $('ref-use').checked });
    
    $('ref-scale').oninput = () => { $('ref-scale-val').textContent = (+$('ref-scale').value).toFixed(2); };
    $('ref-scale').onchange = () => door('/settings', { ref_scale: +$('ref-scale').value }).then(state);
    $('face-scale').oninput = () => { $('face-scale-val').textContent = (+$('face-scale').value).toFixed(2); };   
    $('face-scale').onchange = () => door('/settings', { face_scale: +$('face-scale').value }).then(state);
    $('refs-use').onchange = () => door('/settings', { use_refs: $('refs-use').checked }).then(state);
    if ($('video-from')) $('video-from').onchange = () => door('/settings', { video_from: $('video-from').value }).then(state);   
    
    if ($('leo-video-row')) document.querySelectorAll('#leo-video-row select, #leo-video-row input, .pv-snd input, #pv-loras select, #pv-loras input, #pv-music-text').forEach(el => el.onchange = () => { if (el.id === 'pv-music' && $('pv-music-box')) $('pv-music-box').hidden = !el.checked; door('/settings', { video: readPV() }).then(state); });   
    $('ref-roll').onchange = () => door('/settings', { roll_seed: $('ref-roll').checked }).then(state);   
    $('fixed-save').onclick = e => { e.preventDefault(); saveFixed(); };   
    $('leo-add-lora').onclick = () => { $('leo-loras').appendChild(leoLoraRow({})); };   
    
    document.querySelectorAll('.blk-add').forEach(b => b.onclick = () => { const list = document.querySelector('.blk-list[data-part="' + b.dataset.part + '"][data-kind="' + b.dataset.kind + '"]'); const row = blkRow({ kind: b.dataset.kind, on: false }); list.appendChild(row); row.querySelector('.blk-name').focus(); });
    $('moves-save').onclick = e => { e.preventDefault(); saveMoves(); };
    let ppT = 0; const soon = f => { clearTimeout(ppT); ppT = setTimeout(f, 500); };
    $('fixed-box').addEventListener('change', e => { if (!e.target.closest('.pp-lesson, #leo-loras')) soon(saveFixed); });
    $('moves-box').addEventListener('change', e => { if (!e.target.closest('.pp-lesson, #leo-video-row, #pv-loras, #pv-music-box, #mv-keys-bar, #mv-sound-bar')) soon(saveMoves); });
    document.querySelectorAll('.pp-lesson-save').forEach(b => b.onclick = () => lessonSave(b.dataset.engine));
    document.querySelectorAll('.pp-lesson-reset').forEach(b => b.onclick = () => lessonSave(b.dataset.engine, ''));
    lessonsFill();
    
    $('mv-add-mid').onclick = () => keyPick('mid', null);
    
    wirePicker();   
    
    $('mv-sound-pick').onclick = async () => { if (!invoke) { $('moves-status').textContent = 'the sound picker works inside the app'; return; } let p; try { p = await invoke('pick_sound'); } catch (e) { return; } if (!p) return;
      const r = await door('/moves/file', { path: p }); if (!r.ok) { $('moves-status').textContent = '✗ ' + (r.error || 'no'); return; } MVK.sound = { name: r.name, start: 0, on: true }; saveMovesNow(); };
    $('mv-sound-on').onchange = () => { MVK.sound.on = $('mv-sound-on').checked; saveMovesNow(); };
    $('mv-sound-start').onchange = () => { MVK.sound.start = +$('mv-sound-start').value || 0; saveMovesNow(); };
    $('mv-sound-x').onclick = () => { MVK.sound = {}; $('mv-sound-play').removeAttribute('src'); saveMovesNow(); };
    { const fb = $('fixed-box'), key = 'assistant_fold_fixed'; if (localStorage.getItem(key) === 'closed') fb.open = false; fb.addEventListener('toggle', () => localStorage.setItem(key, fb.open ? 'open' : 'closed')); }
    
    
    $('ctx-meter').onclick = () => { gear(true); view('mind'); };   
    $('mem-ctx').oninput = () => { $('mem-ctx-val').textContent = kt(ctxSteps()[+$('mem-ctx').value] || CTX_STEPS[5]); };
    $('mem-ctx').onchange = () => door('/settings', { ctx: ctxSteps()[+$('mem-ctx').value] || CTX_STEPS[5] }).then(state);
    $('mem-at-in').oninput = () => { $('mem-at-val').textContent = $('mem-at-in').value + '%'; };
    $('mem-at-in').onchange = () => door('/settings', { compact_at: +$('mem-at-in').value }).then(state);
    $('mem-fold').onclick = () => foldNow('hand');
    $('ref-style').onclick = async () => { if (!ME.ref) return; const d = await refData(); if (window.setStyle) { window.setStyle(d); $('ref-status').textContent = '→ the Local tab has it as the style reference'; } };   
    $('ref-source').onclick = async () => { if (!ME.ref) return; const d = await refData(); if (window.setSource) { window.setSource(d); $('ref-status').textContent = '→ the Local tab has it as the image-to-image source'; } };   
    $('ref-stage').onclick = () => { const u = window.LEO_STAGE && window.LEO_STAGE(); if (!u) { $('ref-status').textContent = 'Nothing on the stage yet. Generate something first.'; return; } setRef(u); };
    
    const refSay = r => { const t = r && r.ok ? (r.off ? '✓ added, switched off: four are on' : '✓ done') : '✗ ' + ((r && r.error) || 'no'); $('ref-status').textContent = t; if ($('st-ref-status')) $('st-ref-status').textContent = t; REF_V++; state(); };   
    const diskImg = async () => { const p = await invoke('pick_image'); return p ? { image: await invoke('read_b64', { path: p }) } : null; };
    document.querySelectorAll('.skin-open').forEach(b => b.onclick = () => openPicker({ title: NAME + "'s picture (the chat shows it)", src: b.dataset.src, onPick: async key => refSay(key.image ? await door('/ref', key) : await door('/ref/from', key)), disk: diskImg }));
    document.querySelectorAll('.face-open').forEach(b => b.onclick = () => openPicker({ title: NAME + "'s face reference", src: b.dataset.src, onPick: async key => refSay(key.image ? await door('/face', key) : await door('/face/from', key)), disk: diskImg }));
    $('face-x').onclick = async () => refSay(await door('/face/clear', {}));
    
    $('face-still').onclick = async () => { const d = await stillNow(); if (!d) { $('ref-status').textContent = 'the stage is empty'; return; } refSay(await door('/face', { image: d })); };   
    $('face-disk').onclick = async () => { if (!invoke) return; const k = await diskImg(); if (k) refSay(await door('/face', k)); };
    $('refs-still').onclick = async () => { const d = await stillNow(); if (!d) { $('ref-status').textContent = 'the stage is empty'; return; } refSay(await door('/refs/add', { image: d })); };   
    $('ref-face').onclick = async () => { if (!ME.ref) return; const d = await refData(); if (window.setFace) { window.setFace(d); $('ref-status').textContent = '→ the Local tab has it as its face reference'; } };   
    document.querySelectorAll('.ref-open').forEach(b => b.onclick = () => openPicker({ title: 'a room · style picture', src: b.dataset.src, onPick: async key => refSay(await door('/refs/add', key)), disk: diskImg }));
    $('refs-all').onchange = () => door('/settings', { refs_all: $('refs-all').checked }).then(state);   
    $('refs-pick').onclick = async () => { if (!invoke) return; let p; try { p = await invoke('pick_image'); } catch (e) { return; } if (!p) return;
      try { const r = await door('/refs/add', { image: await invoke('read_b64', { path: p }) }); $('ref-status').textContent = r.ok ? (r.off ? '✓ added, switched off: four are on' : '✓ in Leonardo\'s style references') : '✗ ' + (r.error || 'no'); REF_V++; state(); } catch (e) { $('ref-status').textContent = '✗ ' + e; } };   
    $('ref-pick').onclick = async () => { if (!invoke) return; let p; try { p = await invoke('pick_image'); } catch (e) { return; } if (!p) return; try { setRef(await invoke('read_b64', { path: p })); } catch (e) { $('ref-status').textContent = 'load failed: ' + e; } };
    $('ref-clear').onclick = async () => { await door('/ref/clear', {}); $('ref-status').textContent = 'reference dropped (kept in _prev)'; REF_V++; state(); };
    $('ref-big').onclick = () => viewFrom([$('ref-big')], $('ref-big'));   
    $('ref-top-img').onclick = () => viewFrom([$('ref-top-img')], $('ref-top-img'));   
    $('ref-chip').onclick = () => refTop(!refTopOn());   
    
    
    $('assistant-close').onclick = () => open(false);
    
    $('assistant-clear').onclick = async () => {
      const b = $('assistant-clear');
      if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = 'start over?'; setTimeout(() => { b.classList.remove('armed'); b.textContent = '⟲'; }, 2600); return; }
      b.classList.remove('armed'); b.textContent = '⟲'; await door('/forget', {}); $('assistant-log').innerHTML = ''; add('sys', 'fresh start. the old conversation is kept as a .bak in the library.'); $('assistant-box').focus();   
    };
    $('assistant-gear-btn').onclick = () => gear($('assistant-gear').hidden);
    
    
    try { $('assistant-speak').checked = localStorage.getItem('leo_read_aloud') === '1'; } catch (_) { $('assistant-speak').checked = false; }
    $('assistant-speak').addEventListener('change', e => { try { localStorage.setItem('leo_read_aloud', e.target.checked ? '1' : '0'); } catch (_) {} });
    $('assistant-box').focus();
  }
  
  
  
  
  
  window.ASSISTANT = { mount, state, open };
  
  
  
  
  
  
  const pageKeys = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^(leo_|assistant_)/.test(k) && k !== 'assistant_start_seen') o[k] = localStorage.getItem(k); } return o; };
  const startLine = r => r && r.saved ? '↺ a factory reset comes back to your start, saved ' + r.saved.slice(0, 16).replace('T', ' ') + ' · ' + "Leonardo's files" : 'no start saved yet — a factory reset goes back to the factory';   
  async function startStatus() { const st = $('start-status'); if (!st) return; try { st.textContent = startLine(await (await fetch(ASSISTANT + '/start')).json()); } catch (e) { st.textContent = ''; } }
  function wireStart() {
    const b = $('start-save'); if (!b) return;
    b.onclick = async () => {
      const st = $('start-status'); st.textContent = 'saving…';
      try { const r = await door('/start/save', { page: pageKeys() });
        if (r.ok) { localStorage.setItem('assistant_start_seen', r.saved); st.textContent = '✓ saved as your start: ' + "Leonardo's files" + ", the universe, the Local tab's settings"; setTimeout(startStatus, 2500); }   
        else st.textContent = '✗ ' + (r.error || 'not saved'); }
      catch (e) { st.textContent = '✗ ' + e; }
    };
    startStatus();
    (async () => {   
      for (let i = 0; i < 40; i++) {
        try { const r = await (await fetch(ASSISTANT + '/start')).json();
          if (!r.saved || localStorage.getItem('assistant_start_seen') === r.saved) return;
          for (const [k, v] of Object.entries(r.page || {})) localStorage.setItem(k, v);
          localStorage.setItem('assistant_start_seen', r.saved); location.reload(); return; }
        catch (e) { await new Promise(res => setTimeout(res, 3000)); }   
      }
    })();
  }
  
  
  
  
  function wireShelf() {
    if (!$('shelf')) return;
    const tauri = window.__TAURI__ && window.__TAURI__.core, fsrc = p => tauri && tauri.convertFileSrc ? tauri.convertFileSrc(p) : p;
    const au = $('shelf-audio'), cv = $('shelf-wave');
    let PATH = '', DUR = 0, PEAKS = [], stopAt = null;
    const sel = () => { const st = Math.max(0, +$('shelf-start').value || 0), ln = Math.max(1, +$('shelf-len').value || 15); return { st: Math.min(st, Math.max(0, DUR - 1)), ln: Math.min(ln, Math.max(1, DUR - st)) }; };
    function draw() {
      if (!PEAKS.length) return;
      const w = cv.clientWidth || 560, h = cv.height; cv.width = w; const c = cv.getContext('2d'), cs = getComputedStyle(document.body);
      c.clearRect(0, 0, w, h);
      const { st, ln } = sel(), x0 = DUR ? st / DUR * w : 0, x1 = DUR ? (st + ln) / DUR * w : 0;
      c.fillStyle = cs.getPropertyValue('--accent-soft') || 'rgba(240,180,80,.18)'; c.fillRect(x0, 0, x1 - x0, h);
      c.fillStyle = cs.getPropertyValue('--soft') || '#bbb';
      for (let x = 0; x < w; x++) { const v = PEAKS[Math.floor(x / w * PEAKS.length)] || 0, bh = Math.max(1, v * (h - 6)); c.fillRect(x, (h - bh) / 2, 1, bh); }
      c.fillStyle = cs.getPropertyValue('--amber') || '#f0b450'; c.fillRect(x0, 0, 2, h); c.fillRect(Math.max(x0, x1 - 2), 0, 2, h);
      if (!au.paused && DUR) { c.fillRect(au.currentTime / DUR * w, 0, 1, h); }
    }
    const tick = () => { if (stopAt != null && au.currentTime >= stopAt) { au.pause(); stopAt = null; } draw(); if (!au.paused) requestAnimationFrame(tick); };
    function play(from, until) { if (!PATH) return; stopAt = until; au.currentTime = from; au.play().then(() => requestAnimationFrame(tick)).catch(e => $('shelf-status').textContent = '✗ cannot play this file here: ' + e.message); }
    
    let dragX = null;
    const secAt = e => { const r = cv.getBoundingClientRect(); return Math.max(0, Math.min(DUR, (e.clientX - r.left) / r.width * DUR)); };
    cv.onpointerdown = e => { if (!DUR) return; dragX = secAt(e); cv.setPointerCapture(e.pointerId); $('shelf-start').value = dragX.toFixed(1); draw(); };
    cv.onpointermove = e => { if (dragX == null) return; const t = secAt(e), a = Math.min(dragX, t), b = Math.max(dragX, t); $('shelf-start').value = a.toFixed(1); $('shelf-len').value = Math.max(1, b - a).toFixed(1); draw(); };
    cv.onpointerup = () => { dragX = null; };
    for (const id of ['shelf-start', 'shelf-len']) $(id).oninput = draw;
    $('shelf-play-sel').onclick = () => { const { st, ln } = sel(); play(st, st + ln); };
    $('shelf-play-all').onclick = () => play(0, null);
    $('shelf-stop').onclick = () => { au.pause(); stopAt = null; draw(); };
    $('shelf-pick').onclick = async () => {
      let ps = []; try { ps = await tauri.invoke('pick_media'); } catch (e) { return; }
      if (!ps || !ps.length) return;
      PATH = ps[0]; au.pause(); au.src = fsrc(PATH); $('shelf-file-row').hidden = false; $('shelf-file').textContent = PATH.split('/').pop() + ' · reading its sound…';
      $('shelf-status').textContent = '';
      const r = await door('/voices/peaks', { path: PATH }).catch(e => ({ error: '' + e }));
      if (r.error) { $('shelf-file').textContent = PATH.split('/').pop() + ' · ✗ ' + r.error; return; }
      DUR = r.seconds; PEAKS = r.peaks; $('shelf-file').textContent = PATH.split('/').pop() + ' · ' + DUR.toFixed(1) + ' s';
      $('shelf-start').value = 0; $('shelf-len').value = Math.min(15, Math.max(1, DUR)).toFixed(1);
      for (const id of ['shelf-wave', 'shelf-trim', 'shelf-go-row']) $(id).hidden = false;
      if (!$('shelf-name').value.trim()) $('shelf-name').value = PATH.split('/').pop().replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_-]+/g, '-').slice(0, 30);
      requestAnimationFrame(draw);
    };
    $('shelf-unload').onclick = () => {   
      au.pause(); au.removeAttribute('src'); PATH = ''; DUR = 0; PEAKS = []; stopAt = null; $('shelf-status').textContent = '';
      for (const id of ['shelf-file-row', 'shelf-wave', 'shelf-trim', 'shelf-go-row']) $(id).hidden = true; $('shelf-name').value = '';
    };
    $('shelf-clone').onclick = async () => {
      if (!PATH) return; const { st, ln } = sel();
      if (ln < 5) $('shelf-status').textContent = 'note: under 5 s — Chatterbox will not take it (Qwen3 and CSM will)';
      $('shelf-status').textContent = 'cutting and listening…'; au.pause();
      const r = await door('/voices/clone', { path: PATH, start: st, length: ln, name: $('shelf-name').value }).catch(e => ({ error: '' + e }));
      $('shelf-status').textContent = r.error ? '✗ ' + r.error : '✓ ' + r.name + ' is saved — it is in the voice list now; check the transcript below';
      paintShelf(); state();
    };
    $('shelf-design').onclick = async () => {
      const d = $('shelf-desc').value.trim(); if (!d) { $('shelf-dstatus').textContent = 'describe the voice first'; return; }
      $('shelf-dstatus').textContent = 'making it… (the first time loads the design pack)';
      const r = await door('/voices/design', { description: d, name: $('shelf-dname').value || d.split(/[ ,]+/).slice(0, 3).join('-') }).catch(e => ({ error: '' + e }));
      $('shelf-dstatus').textContent = r.error ? '✗ ' + r.error : '✓ ' + r.name + ' is saved — ▶ listen below; 🗑 if you don\'t want it';
      paintShelf(); state();
    };
    async function paintShelf() {
      let st = {}; try { st = await (await fetch(ASSISTANT + '/state')).json(); } catch (e) {}
      const box = $('shelf-list'); box.innerHTML = '';
      const list = st.shelf || [];
      if (!list.length) { box.innerHTML = '<div class="shelf-hint">nothing yet</div>'; return; }
      for (const v of list) {
        const it = document.createElement('div'); it.className = 'shelf-item';
        const row = document.createElement('div'); row.className = 'shelf-row';
        const nm = document.createElement('span'); nm.textContent = v.name + (v.seconds ? ' · ' + v.seconds + ' s' : '');
        const li = document.createElement('button'); li.type = 'button'; li.textContent = '▶ listen';
        li.onclick = () => { au.pause(); stopAt = null; au.src = fsrc(v.path) + '?' + Date.now(); au.currentTime = 0; au.play().catch(() => {}); };
        
        const off = document.createElement('button'); off.type = 'button'; off.textContent = '🗑 delete'; off.title = 'move this voice to the Trash';
        off.onclick = async () => { if (off.dataset.sure !== '1') { off.dataset.sure = '1'; off.textContent = '🗑 sure?'; return; }
          const r = await door('/voices/delete', { name: v.name }); if (r.error) alert(r.error); paintShelf(); state(); };
        row.append(nm, li, off);
        const tx = document.createElement('textarea'); tx.value = v.text; tx.placeholder = 'what the sample says (Qwen3 and CSM use it)'; tx.setAttribute('aria-label', 'what ' + v.name + ' says');
        tx.onchange = () => door('/voices/text', { name: v.name, text: tx.value });
        it.append(row, tx); box.appendChild(it);
      }
      if (PATH && !PEAKS.length) draw();
    }
    const close = () => { au.pause(); $('shelf').hidden = true; };
    $('voice-shelf-open').onclick = () => { $('shelf').hidden = false; paintShelf(); requestAnimationFrame(draw); };
    $('shelf-x').onclick = close;
    $('shelf-folder').onclick = async () => {   
      let st = {}; try { st = await (await fetch(ASSISTANT + '/state')).json(); } catch (e) {}
      const p = st.shelf_dir; if (p && tauri) { try { await tauri.invoke('reveal', { path: p }); } catch (e) {} } };
    $('shelf').onmousedown = e => { if (e.target.id === 'shelf') close(); };
  }
  
  
  document.addEventListener('DOMContentLoaded', () => { wireShelf(); });
  
  
  
  
  const stampOf = iso => iso ? String(iso).slice(0, 16).replace('T', ' ') : '';
  const h = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');   
  document.addEventListener('DOMContentLoaded', () => { wirePicker(); wireSettings(); wireStart(); if ($('leoBtn')) $('leoBtn').onclick = () => open(!document.body.classList.contains('assistant-open')); if (localStorage.getItem(LS.open) === '1') open(true); });
})();
