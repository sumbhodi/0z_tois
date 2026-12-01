







(function () {
  const API = window.LEO_AT.assistant;   
  const T = window.__TAURI__ && window.__TAURI__.core, invoke = T && T.invoke, fileSrc = T && T.convertFileSrc;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const get = async p => (await fetch(API + p, { cache: 'no-store' })).json();
  const post = async (p, body) => (await fetch(API + p, { method: 'POST', body: JSON.stringify(body || {}) })).json();
  const urlOf = path => fileSrc ? fileSrc(path) : `${API}/media/file?path=${encodeURIComponent(path)}`;
  const mmss = s => { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const tip = (k, about, html) => window.LEO_TIP ? { i: window.LEO_TIP.i('read_' + k, about), box: window.LEO_TIP.box('read_' + k, html) } : { i: '', box: `<div class="cl-hint">${html}</div>` };
  const watching = () => { try { return localStorage.getItem('leo_watch') !== '0'; } catch (e) { return true; } };
  const tell = act => { if (watching()) fetch(API + '/watch', { method: 'POST', body: JSON.stringify({ on: true, act }) }).catch(() => {}); };   
  let root = null, plan = null, timer = null, queue = [], at = -1;
  const $ = s => root.querySelector(s), say = t => { $('.rd-status').textContent = t || ''; };
  const form = () => ({ voice: $('.rd-voice').value, speed: +$('.rd-speed').value || 1, style: $('.rd-style').value.trim(), skip: $('.rd-skip').value });

  async function voices() {
    let s; try { s = await get('/state'); } catch (e) { s = {}; }
    const og = (label, items) => items.length ? `<optgroup label="${esc(label)}">${items.map(v => `<option value="${esc(v.id)}">${esc(v.label)}</option>`).join('')}</optgroup>` : '';
    const cv = s.cloudvoices || [], kv = s.kvoices || [], mine = cv.filter(v => /\(yours\)/.test(v.label));
    const sel = $('.rd-voice'), was = sel.value || (() => { try { return localStorage.getItem('leo_read_voice') || ''; } catch (e) { return ''; } })();
    sel.innerHTML = og('Yours', mine) + og('Kokoro · on this Mac, free', [{ id: 'heart', label: 'Heart · American' }].concat(kv))
      + ['Chatterbox', 'Chatterbox emotion', 'Qwen3', 'CSM', 'Qwen3 preset'].map(g => og('Cloned · ' + g, (s.cvoices || []).filter(v => v.group === g))).join('')
      + ['Google', 'OpenAI', 'ElevenLabs'].map(g => og('Cloud · ' + g, cv.filter(v => v.group === 'Cloud · ' + g && !mine.includes(v)))).join('') + og('Mac · free', s.macvoices || []);
    if ([...sel.options].some(o => o.value === was)) sel.value = was;
  }
  async function readings(pick) {
    let r; try { r = await get('/read/list'); } catch (e) { r = { readings: [] }; }
    const sel = $('.rd-which');
    sel.innerHTML = '<option value="">New reading…</option>' + (r.readings || []).map(b => `<option value="${esc(b.slug)}">${esc(b.title)} · ${b.voiced} of ${b.scenes} voiced</option>`).join('');
    if (pick && [...sel.options].some(o => o.value === pick)) sel.value = pick;
  }
  async function open(slug) {
    stopPoll(); plan = null; paint();
    if (!slug) { $('.rd-title').value = ''; $('.rd-text').value = ''; say(''); return; }
    let r; try { r = await get('/read/status?text=1&slug=' + encodeURIComponent(slug)); } catch (e) { say("Leonardo's server did not answer"); return; }
    $('.rd-title').value = (r.book && r.book.title) || ''; $('.rd-text').value = r.text || '';
    
    
    if (r.book) { const sel = $('.rd-voice'); if (r.book.voice && ![...sel.options].some(o => o.value === r.book.voice)) sel.insertAdjacentHTML('afterbegin', `<option value="${esc(r.book.voice)}">${esc(r.book.voice)} (not in the list now)</option>`); if (r.book.voice) sel.value = r.book.voice; $('.rd-speed').value = r.book.speed || 1; $('.rd-style').value = r.book.style || ''; if (r.book.skip !== undefined) $('.rd-skip').value = r.book.skip; }
    await lay(slug, true);
  }
  
  async function lay(slug, quiet) {
    const text = $('.rd-text').value, f = form(); try { localStorage.setItem('leo_read_voice', f.voice); } catch (e) {}
    const body = Object.assign({ title: $('.rd-title').value.trim() }, f, slug ? { slug } : {}, text.trim() ? { text } : {});
    let r; try { r = await post('/read/plan', body); } catch (e) { r = { error: "Leonardo's server did not answer" }; }
    if (r.error) { say(r.error); return null; }
    plan = r; if (!$('.rd-title').value.trim()) $('.rd-title').value = r.title;
    if (!quiet) { say(''); tell({ act: 'read laid out', title: r.title, chapters: r.chapters.length, chars: r.chars }); }
    await readings(r.slug); paint(); if (r.job && r.job.state === 'running') poll();
    return r;
  }
  const left = sc => sc.takes - sc.cached;
  
  
  
  const vname = v => { const o = [...$('.rd-voice').options].find(o => o.value === v); return o ? o.textContent : v; };
  async function cast(title, voice) {
    const c = Object.assign({}, (plan && plan.cast) || {}); if (voice) c[title] = voice; else delete c[title];
    let r; try { r = await post('/read/plan', Object.assign({ slug: plan.slug, cast: c }, form())); } catch (e) { r = { error: "Leonardo's server did not answer" }; }
    if (r.error) { say(r.error); return; }
    plan = r; tell({ act: 'read cast', title: plan.title, chapter: title, voice: voice || 'as above' }); paint();
    say(voice ? `"${title}" and the chapters after it are read by ${vname(voice)}, until another chapter picks a voice.` : `"${title}" is read in the voice above it again.`);
  }
  function paint() {
    const main = $('.rd-tree'), head = $('.rd-head');
    if (!plan) { head.innerHTML = ''; main.innerHTML = '<div class="cl-hint">Paste a text or choose a file on the left, pick a voice, and press <b>Lay it out</b>. Chapters come from the text\'s headings (# Chapter One) and scenes from the headings under them or from a break line (***). Nothing is spoken until you press a Voice button.</div>'; $('.rd-foot').hidden = true; return; }
    const scenes = plan.chapters.flatMap(c => c.scenes), todo = scenes.filter(s => !s.file && !s.skip), chars = todo.reduce((n, s) => n + (left(s) ? Math.round(s.chars * left(s) / s.takes) : 0), 0), secs = scenes.reduce((n, s) => n + (s.seconds || 0), 0);
    
    const run = plan.job && plan.job.state === 'running', whose = s => (plan.chapters.find(c => s.id.startsWith(c.id)) || {}).voice || plan.voice, part = s => left(s) ? Math.round(s.chars * left(s) / s.takes) : 0;
    const paid = todo.filter(s => whose(s).startsWith('cloud:')).reduce((n, s) => n + part(s), 0), opts = $('.rd-voice').innerHTML;
    head.innerHTML = `<div class="rd-sum"><b>${esc(plan.title)}</b><span>${plan.chapters.length} chapter${plan.chapters.length === 1 ? '' : 's'} · ${scenes.length} scene${scenes.length === 1 ? '' : 's'} · ${plan.chars.toLocaleString()} characters · ${scenes.filter(s => s.file).length} voiced${secs ? ' (' + mmss(secs) + ')' : ''}</span></div>
      <div class="rd-go">${run ? `<button type="button" class="cl-btn rd-stop">■ Stop</button>` : `<button type="button" class="cl-go rd-all"${todo.length ? '' : ' disabled'}>Voice everything that is not voiced</button>`}
        <span class="rd-cost">${todo.length ? `${todo.length} scene${todo.length === 1 ? '' : 's'} to voice · about ${chars.toLocaleString()} characters${paid ? (paid < chars ? ', ' + paid.toLocaleString() + ' of them on your key' : ' on your key') : ', free on this Mac'}` : 'Everything is voiced.'}</span></div>
      <div class="rd-prog" ${run ? '' : 'hidden'}><progress max="${(plan.job && plan.job.total) || 1}" value="${(plan.job && plan.job.done) || 0}"></progress><span>${run ? esc(`${plan.job.done} of ${plan.job.total} takes · ${plan.job.now || ''}`) : ''}</span></div>`;
    main.innerHTML = plan.chapters.map(c => { const v = c.scenes.filter(s => s.file), need = c.scenes.filter(s => !s.file && !s.skip).length;
      return `<section class="rd-ch"><div class="rd-ch-head"><h3>${esc(c.title)}</h3>
          <span class="rd-by${c.own ? ' own' : ''}">${c.own ? '' : esc(vname(c.voice))}</span><select class="rd-cv" data-title="${esc(c.title)}" aria-label="The voice for the chapter ${esc(c.title)}" title="This chapter's voice. The chapters after it keep it until another chapter picks one."${run ? ' disabled' : ''}><option value="">↑ as above</option>${opts}</select>
          <span class="rd-len">${v.length ? mmss(v.reduce((n, s) => n + s.seconds, 0)) : ''}</span>${c.file ? `<span class="rd-one" title="This chapter is also one file, for downloading or a podcast app: ${esc(c.file)}">one file ✓</span>` : ''}
          ${v.length ? `<button type="button" class="cl-btn rd-play" data-c="${c.id}" aria-label="Play the chapter ${esc(c.title)}">▶ Chapter</button>` : ''}
          ${need && !run ? `<button type="button" class="cl-btn rd-make" data-ids="${c.scenes.filter(s => !s.file && !s.skip).map(s => s.id).join(',')}" aria-label="Voice the chapter ${esc(c.title)}">Voice ${need === c.scenes.length ? 'chapter' : need + ' left'}</button>` : ''}</div>
        <ol>${c.scenes.map((s, i) => `<li class="${s.file ? 'rd-done' : s.skip ? 'rd-skip' : s.stale ? 'rd-stale' : ''}"><button type="button" class="cl-btn rd-play" data-s="${s.id}" aria-pressed="false" aria-label="Play ${esc(s.title || 'scene ' + (i + 1))}"${s.file ? '' : ' disabled'}>▶</button>
          <span class="rd-what">${s.title ? `<b>${esc(s.title)}</b> ` : ''}<em>${esc(s.first)}…</em></span>
          <small>${s.file ? mmss(s.seconds) : s.skip ? 'left out' : s.stale ? 'changed since voiced' : s.cached ? s.cached + ' of ' + s.takes + ' takes kept' : s.chars.toLocaleString() + ' characters'}</small>
          ${run ? '' : `<button type="button" class="cl-btn rd-make" data-ids="${s.id}" aria-label="${s.file ? 'Voice again' : 'Voice'} ${esc(s.title || 'scene ' + (i + 1))}">${s.file ? 'again' : 'Voice'}</button>`}</li>`).join('')}</ol></section>`; }).join('');
    $('.rd-foot').hidden = false; $('.rd-folder').textContent = plan.folder;
    const all = $('.rd-all'); if (all) all.onclick = () => make(todo.map(s => s.id), todo.length + ' scenes');
    const st = $('.rd-stop'); if (st) st.onclick = async () => { await post('/read/stop', { slug: plan.slug }); say('Stopping after this take. What is voiced is kept.'); };
    main.querySelectorAll('.rd-cv').forEach(sel => { sel.value = (plan.cast || {})[sel.dataset.title] || ''; sel.onchange = () => cast(sel.dataset.title, sel.value); });
    main.querySelectorAll('.rd-make').forEach(b => b.onclick = () => make(b.dataset.ids.split(','), b.getAttribute('aria-label')));
    main.querySelectorAll('.rd-play').forEach(b => b.onclick = () => { const items = scenes.filter(s => s.file).map(s => ({ id: s.id, file: plan.folder + '/' + s.file, label: (plan.chapters.find(c => s.id.startsWith(c.id)) || {}).title + (s.title ? ' · ' + s.title : '') }));
      if (b.dataset.s) play(items, items.findIndex(x => x.id === b.dataset.s)); else play(items.filter(x => x.id.startsWith(b.dataset.c)), 0); });
  }
  
  function play(items, i) { queue = items; at = i; const s = queue[at], a = $('.rd-audio'); if (!s) return; a.src = urlOf(s.file); a.play().catch(() => {});
    $('.rd-now').textContent = s.label + (queue.length > 1 ? '  ·  ' + (at + 1) + ' of ' + queue.length : ''); root.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === s.id)); }
  async function make(ids, what) {
    const f = form(), fresh = await lay(plan.slug, true); if (!fresh) return;   
    let r; try { r = await post('/read/make', Object.assign({ slug: plan.slug, ids }, f)); } catch (e) { r = { error: "Leonardo's server did not answer" }; }
    if (r.error) { say(r.error); return; }
    say('Voicing: ' + what + '. You can leave this tab; it keeps going.'); tell({ act: 'read voice', title: plan.title, ids, voice: f.voice }); plan.job = { state: 'running', done: 0, total: r.total, now: '' }; paint(); poll();
  }
  function stopPoll() { clearTimeout(timer); timer = null; }
  async function poll() {
    stopPoll(); if (!plan) return;
    let r; try { r = await get('/read/status?slug=' + encodeURIComponent(plan.slug)); } catch (e) { timer = setTimeout(poll, 3000); return; }
    const j = r.job || {}, was = (plan.job && plan.job.state) || '';
    if (j.state === 'running') { plan.job = j; const p = $('.rd-prog'); if (p) { p.hidden = false; p.querySelector('progress').max = j.total || 1; p.querySelector('progress').value = j.done || 0; p.querySelector('span').textContent = `${j.done} of ${j.total} takes · ${j.now || ''}`; }
      if ((poll.n = (poll.n || 0) + 1) % 6 === 0) await lay(plan.slug, true); else timer = setTimeout(poll, 1500); return; }
    await lay(plan.slug, true);
    if (was === 'running') say(j.state === 'done' ? '✓ Voiced. Press ▶ on a scene or a chapter to hear it.' : j.state === 'stopped' ? 'Stopped. What was voiced is kept; Voice goes on from there.' : j.state === 'error' ? 'It stopped: ' + (j.error || 'no reason given') + ' What was voiced is kept.' : '');
  }

  function mount(pane) {
    if (!root) {
      root = pane; root.classList.add('cl', 'rd');
      const t = { text: tip('text', 'the text', 'Paste a scene, a chapter or a whole book, or choose a .md or .txt file. <b># Heading</b> starts a chapter, the heading level under it or a line of <b>***</b> starts a scene. With no headings, a line like <b>Chapter One</b> by itself starts a chapter. Italics and links are read as plain words.'),
        voice: tip('voice', 'the voice', 'The reading\'s voice: any of Leonardo\'s. A voice you copied or designed is under <b>Yours</b>. Kokoro and Mac voices are free and run on this Mac: use one to check the pacing before spending on a cloud voice. <b>Two narrators:</b> once the text is laid out, every chapter\'s line has its own voice pick. Pick the second narrator on the chapter where they take over; the chapters after it follow.'),
        style: tip('style', 'how it is said', 'For Google and OpenAI voices: a few words on the delivery. It is part of what a take is, so changing it voices the text again.'),
        skip: tip('skip', 'what to leave out', 'Words, with commas between. A scene or chapter whose <b>title</b> has one of them is shown but not voiced with the rest, and stays off the player page. You can still voice one by its own button.'),
        folder: tip('folder', 'the folder', 'Each scene is one small sound file. <b>index.html</b> is a player page with a play button on every scene, every chapter and the whole thing. When a chapter is all voiced it also gets <b>one file of its own</b> (free: it is joined from the same takes), offered on the player page as a download. To post it, put the folder on your site as it is; you can leave out <b>takes/</b> (the raw takes, kept so nothing is voiced twice) and <b>source.md</b>.') };
      root.innerHTML = `<div class="cl-side">
          <div class="cl-field"><span class="cl-label">Reading</span><select class="rd-which" aria-label="Which reading"></select></div>
          <div class="cl-field"><span class="cl-label">Title</span><input type="text" class="rd-title" placeholder="from the text's first heading"></div>
          <div class="cl-field"><span class="cl-label">Text${t.text.i}</span>${t.text.box}<textarea class="rd-text" rows="12" placeholder="# Chapter One&#10;&#10;The shop smelled of cedar…&#10;&#10;***&#10;&#10;Later, the light went gold."></textarea>
            <span class="rd-pick"><button type="button" class="cl-btn rd-file">Choose a file…</button><button type="button" class="cl-btn rd-dir" title="A folder of chapter files (.md or .txt), read in name order: a tip tap type manuscript folder">Choose a folder of chapters…</button></span></div>
          <div class="cl-field"><span class="cl-label">Voice${t.voice.i}</span>${t.voice.box}<select class="rd-voice" aria-label="Voice"></select></div>
          <div class="cl-field"><span class="cl-label">How it is said${t.style.i}</span>${t.style.box}<input type="text" class="rd-style" placeholder="a calm, unhurried audiobook narrator"></div>
          <div class="cl-field"><span class="cl-label">Leave out${t.skip.i}</span>${t.skip.box}<input type="text" class="rd-skip" value="author's notes"></div>
          <div class="cl-field"><span class="cl-label">Speed (Kokoro and cloned voices)</span><input type="number" class="rd-speed" min="0.7" max="1.3" step="0.05" value="1"></div>
          <button type="button" class="cl-go rd-lay">Lay it out</button>
          <div class="cl-status rd-status" aria-live="polite"></div>
        </div>
        <div class="cl-main rd-main">
          <div class="rd-head"></div>
          <div class="rd-tree"></div>
          <div class="rd-foot" hidden>
            <div class="rd-now" aria-live="polite"></div><audio class="rd-audio" controls preload="none" aria-label="The reading"></audio>
            <div class="cl-actions"><span class="cl-file-name rd-folder"></span>${t.folder.i}<span class="cl-grow"></span><button type="button" class="cl-btn rd-page" title="Open the player page in your browser, as a visitor would see it">Open the player page</button><button type="button" class="cl-btn rd-reveal">Show in Finder</button><button type="button" class="cl-btn rd-bible" title="Make (or refresh) a Bible from this reading: the story's characters and world from the folder beside its chapters, and every scene under the same id the audiobook uses — for the picture book and the movie">→ Bible</button><button type="button" class="cl-btn cl-del rd-del" title="Move this reading and its sound files to the Trash">delete</button></div>${t.folder.box}
          </div>
        </div>`;
      if (window.LEO_TIP) window.LEO_TIP.wire(root);
      $('.rd-which').onchange = e => open(e.target.value);
      $('.rd-lay').onclick = () => lay(plan && $('.rd-which').value ? plan.slug : '');
      $('.rd-voice').onchange = () => { if (plan) lay(plan.slug, true); };
      $('.rd-file').onclick = async () => { if (!invoke) { say('Choosing a file needs the desktop app'); return; } const p = await invoke('pick_input', { accept: 'text' }); if (!p || !p[0]) return;
        let r; try { r = await post('/read/plan', Object.assign({ path: p[0] }, form())); } catch (e) { r = { error: "Leonardo's server did not answer" }; } if (r.error) { say(r.error); return; } await readings(r.slug); await open(r.slug); };
      $('.rd-dir').onclick = async () => { if (!invoke) { say('Choosing a folder needs the desktop app'); return; } const p = await invoke('pick_folder'); if (!p) return;
        let r; try { r = await post('/read/plan', Object.assign({ path: p }, form())); } catch (e) { r = { error: "Leonardo's server did not answer" }; } if (r.error) { say(r.error); return; } await readings(r.slug); await open(r.slug); };
      $('.rd-skip').onchange = () => { if (plan) lay(plan.slug, true); };
      $('.rd-audio').addEventListener('ended', () => { if (at + 1 < queue.length) play(queue, at + 1); else { $('.rd-now').textContent = 'The end of that part.'; root.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', false)); } });
      $('.rd-page').onclick = () => invoke ? invoke('reveal', { path: plan.folder + '/index.html' }) : say('Opening it needs the desktop app');
      $('.rd-reveal').onclick = () => invoke ? invoke('reveal', { path: plan.folder }) : say('Finder needs the desktop app');
      
      $('.rd-bible').onclick = async () => { if (!plan) return; say('Making the Bible…'); let r; try { r = await post('/bible/import', { slug: plan.slug }); } catch (e) { r = { error: "Leonardo's server did not answer" }; }
        if (r.error) { say(r.error); return; } tell({ act: 'read bible', title: plan.title, scenes: r.scenes, characters: r.characters });
        say(`✓ Bible "${r.b}": ${r.scenes} scenes${r.characters.length ? ', ' + r.characters.length + ' characters (' + r.characters.slice(0, 5).join(', ') + (r.characters.length > 5 ? '…' : '') + ')' : ''}${r.world ? ', the world' : ''}. It is in the Bible tab.`); };
      
      let delT = null; const del = $('.rd-del');
      del.onclick = async () => { if (!plan) return;
        if (!del.classList.contains('armed')) { del.classList.add('armed'); del.textContent = 'move to Trash?'; clearTimeout(delT); delT = setTimeout(() => { del.classList.remove('armed'); del.textContent = 'delete'; }, 2600); return; }
        clearTimeout(delT); del.classList.remove('armed'); del.textContent = 'delete'; if (!invoke) { say('Deleting needs the desktop app'); return; }
        if (plan.job && plan.job.state === 'running') { say('Stop the voicing first.'); return; }
        try { await invoke('trash_file', { path: plan.folder }); } catch (e) { say('delete failed: ' + e); return; }
        tell({ act: 'read trashed', title: plan.title }); const was = plan.title; $('.rd-audio').removeAttribute('src'); await readings(''); await open(''); say('✓ moved to the Trash: ' + was); };
    }
    
    voices().then(() => readings($('.rd-which').value)).then(() => { if (arrived) { const s = arrived; arrived = ''; if ([...$('.rd-which').options].some(o => o.value === s)) { $('.rd-which').value = s; open(s).then(() => say('Sent from another app. Nothing is voiced yet: pick the voice and press a Voice button.')); } } });
    if (plan && plan.job && plan.job.state === 'running') poll();
  }
  
  
  let arrived = '';
  setInterval(async () => { if (document.visibilityState !== 'visible') return; let r; try { r = await get('/read/open'); } catch (e) { return; } if (!r || !r.slug) return;
    arrived = r.slug; const tab = document.querySelector('.tab[data-tab="read"]'); if (tab) tab.click(); }, 4000);
  window.LEO_READ = { mount };
})();
