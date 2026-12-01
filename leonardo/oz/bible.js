


(function () {
  const API = window.LEO_AT.assistant;   
  const invoke = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const post = async (p, body) => (await fetch(API + p, { method: 'POST', body: JSON.stringify(body || {}) })).json();
  let root = null, DATA = { bibles: [], models: [], voices: [], shapes: [] };
  const fileSrc = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.convertFileSrc;
  let SEL = load() || { kind: null };   
  let busy = false, stopFlag = false, audio = null;

  function load() { try { return JSON.parse(localStorage.leo_bible_sel || 'null'); } catch (e) { return null; } }
  function keep() { try { localStorage.leo_bible_sel = JSON.stringify(SEL); } catch (e) {} }
  const bibleOf = b => DATA.bibles.find(x => x.slug === b);
  const worldOf = (b, w) => { const B = bibleOf(b); return B && B.worlds.find(x => x.slug === w); };
  const charOf = (b, w, c) => { const W = worldOf(b, w); return W && W.characters.find(x => x.slug === c); };
  const sceneOf = (b, w, s) => { const W = worldOf(b, w); return W && W.scenes.find(x => x.slug === s); };
  const refURL = (b, w, c) => `${API}/bible/ref?b=${encodeURIComponent(b)}&w=${encodeURIComponent(w)}&c=${encodeURIComponent(c)}&t=${Date.now()}`;
  function say(msg) { const el = root && root.querySelector('.bb-status'); if (el) { el.textContent = msg || ''; if (msg) setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 4000); } }

  async function refresh() {
    try { DATA = await (await fetch(API + '/bible', { cache: 'no-store' })).json(); }
    catch (e) { DATA = { bibles: [], models: [], voices: [], down: true }; }
    paint();
  }
  function select(sel) { SEL = sel; keep(); paint(); }

  
  function toLocal(prompt, face) {
    const box = document.getElementById('prompt'); if (box) { box.value = prompt; box.dispatchEvent(new Event('input', { bubbles: true })); }
    if (face && window.setFace) fetch(face).then(r => r.blob()).then(bl => { const fr = new FileReader(); fr.onload = () => window.setFace(fr.result); fr.readAsDataURL(bl); }).catch(() => {});
    if (window.showTab) window.showTab('generate');
  }
  function toCloud(prompt, files, target) { if (window.showTab) window.showTab('cloud'); if (window.LEO_CLOUD && window.LEO_CLOUD.prefill) window.LEO_CLOUD.prefill(prompt, files || [], target || null); }
  const isClip = f => /\.(mp4|mov|webm)$/i.test(f || '');
  
  async function landed(target, path) {
    const S = target && sceneOf(target.b, target.w, target.slug); if (!S || !S.shots || !S.shots[target.i]) return;
    S.shots[target.i].image = path; await post('/bible/save', { kind: 'scene', b: target.b, w: target.w, slug: target.slug, shots: S.shots });
    say('The result is on shot ' + (target.i + 1)); if (SEL.kind === 'scene' && SEL.slug === target.slug) paint();
  }
  
  function picturePrompt(b, w, see, frame) {
    const B = bibleOf(b), W = worldOf(b, w), named = (W ? W.characters : []).filter(c => new RegExp('\\b' + c.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(see));
    const looks = named.filter(c => c.look.trim()).map(c => `${c.name}: ${c.look.trim()}`).join('. ');
    return { prompt: [frame ? frame + ' shot' : '', see, looks, (B && B.style || '').trim()].filter(Boolean).join('. ').replace(/\.\./g, '.'), named };
  }

  
  function paintTree() {
    const t = root.querySelector('.bb-tree'); let h = '';
    for (const B of DATA.bibles) {
      h += `<div class="bb-node bb-l0${SEL.kind === 'bible' && SEL.slug === B.slug ? ' on' : ''}" data-k="bible" data-s="${esc(B.slug)}">${esc(B.name)}</div>`;
      for (const W of B.worlds) {
        h += `<div class="bb-node bb-l1${SEL.kind === 'world' && SEL.b === B.slug && SEL.slug === W.slug ? ' on' : ''}" data-k="world" data-b="${esc(B.slug)}" data-s="${esc(W.slug)}">${esc(W.name)}</div>`;
        if (W.characters.length) h += `<div class="bb-group">Characters</div>`;
        for (const C of W.characters) h += `<div class="bb-node bb-l2${SEL.kind === 'character' && SEL.b === B.slug && SEL.w === W.slug && SEL.slug === C.slug ? ' on' : ''}" data-k="character" data-b="${esc(B.slug)}" data-w="${esc(W.slug)}" data-s="${esc(C.slug)}">${esc(C.name)}</div>`;
        if (W.scenes.length) h += `<div class="bb-group">Scenes</div>`;
        for (const S of W.scenes) h += `<div class="bb-node bb-l2${SEL.kind === 'scene' && SEL.b === B.slug && SEL.w === W.slug && SEL.slug === S.slug ? ' on' : ''}" data-k="scene" data-b="${esc(B.slug)}" data-w="${esc(W.slug)}" data-s="${esc(S.slug)}">${esc(S.name)}</div>`;
      }
    }
    if (!DATA.bibles.length) h = `<div class="bb-empty">${DATA.down ? 'The assistant server is not running. Start it in Setup.' : 'No bibles yet.'}</div>`;
    t.innerHTML = h;
    t.querySelectorAll('.bb-node').forEach(n => n.onclick = () => select({ kind: n.dataset.k, b: n.dataset.b, w: n.dataset.w, slug: n.dataset.s }));
  }

  
  const field = (label, html, hint) => `<label class="bb-field"><span class="bb-label">${label}${hint ? `<span class="bb-hint">${hint}</span>` : ''}</span>${html}</label>`;
  function paintCard() {
    const c = root.querySelector('.bb-card');
    if (SEL.kind === 'bible' && bibleOf(SEL.slug)) return cardBible(c, bibleOf(SEL.slug));
    if (SEL.kind === 'world' && worldOf(SEL.b, SEL.slug)) return cardWorld(c, worldOf(SEL.b, SEL.slug));
    if (SEL.kind === 'character' && charOf(SEL.b, SEL.w, SEL.slug)) return cardChar(c, charOf(SEL.b, SEL.w, SEL.slug));
    if (SEL.kind === 'scene' && sceneOf(SEL.b, SEL.w, SEL.slug)) return cardScene(c, sceneOf(SEL.b, SEL.w, SEL.slug));
    c.innerHTML = `<div class="bb-welcome"><h2>Story bible</h2>
      <p>A bible is everything a story needs to stay consistent: its worlds, the characters who live in them, and the scenes they play.</p>
      <p>Create a bible, add a world, then add characters. In a scene, each character writes its own lines.</p>
      <button class="bb-btn bb-primary" data-a="new-bible">New bible</button></div>`;
    c.querySelector('[data-a="new-bible"]').onclick = newBible;
  }
  async function newBible() { const r = await post('/bible/save', { kind: 'bible', name: 'Untitled bible' }); await refresh(); if (r.ok) select({ kind: 'bible', slug: r.b }); }
  
  function wire(c, base, after) {
    c.querySelectorAll('[data-f]').forEach(el => el.onchange = async () => {
      const r = await post('/bible/save', { ...base, [el.dataset.f]: el.value });
      say(r.ok ? 'Saved' : (r.error || 'Could not save'));
      if (el.dataset.f === 'name') await refresh(); else if (after) after(el);
    });
  }
  async function remove(kind, what, body, back) {
    const b = root.querySelector('[data-a="remove"]');
    if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = `Press again to move ${what} to the Trash`; setTimeout(() => { b.dataset.armed = ''; b.textContent = 'Remove'; }, 3000); return; }
    const r = await post('/bible/trash', { kind, ...body }); if (r.ok) { SEL = back; keep(); } await refresh(); say(r.ok ? 'Moved to the Trash' : (r.error || 'Could not remove'));
  }
  function cardBible(c, B) {
    c.innerHTML = `<div class="bb-crumb">Bible</div>
      ${field('Name', `<input data-f="name" value="${esc(B.name)}">`)}
      ${field('Story notes', `<textarea data-f="notes" rows="10" placeholder="Premise, tone, themes, the shape of the story. Every character reads this.">${esc(B.notes)}</textarea>`, 'shared by every world in this bible')}
      ${field('Visual style', `<textarea data-f="style" rows="2" placeholder="How every picture should look: medium, palette, light, lens. e.g. watercolour picture book, soft morning light">${esc(B.style)}</textarea>`, 'added to every picture prompt made from this bible')}
      <div class="bb-row"><button class="bb-btn bb-primary" data-a="add-world">Add world</button><span class="bb-sub">${B.worlds.length} world${B.worlds.length === 1 ? '' : 's'}</span><span class="bb-grow"></span><button class="bb-btn bb-danger" data-a="remove">Remove</button></div>
      <div class="bb-section">Outline</div>
      <div class="bb-row"><label class="bb-field" style="flex:0 1 260px"><span class="bb-label">Story shape</span><select class="bb-shape">${(DATA.shapes || []).map(x => `<option value="${esc(x.id)}"${x.id === (B.outline.shape || '') ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
        <button class="bb-btn bb-primary" data-a="draft" title="Leonardo fills in this shape's beats for your story, from the notes, worlds and characters">Draft outline</button><button class="bb-btn" data-a="blank" title="Start from this shape's empty beats">Empty beats</button><button class="bb-btn" data-a="add-beat">Add beat</button></div>
      <div class="bb-beats"></div>`;
    wire(c, { kind: 'bible', slug: B.slug }, el => { if (el.dataset.f === 'style') B.style = el.value; if (el.dataset.f === 'notes') B.notes = el.value; });
    const beatsEl = c.querySelector('.bb-beats'), saveOutline = () => post('/bible/save', { kind: 'bible', slug: B.slug, outline: B.outline });
    function beats() {
      const list = B.outline.beats || [];
      beatsEl.innerHTML = list.length ? '' : '<div class="bb-empty">No outline yet. Pick a shape and draft one, or start from empty beats.</div>';
      list.forEach((bt, i) => {
        const row = document.createElement('div'); row.className = 'bb-beat';
        row.innerHTML = `<span class="bb-num">${i + 1}</span><input class="bb-beat-title"><div class="bb-text" contenteditable="plaintext-only"></div><button class="bb-btn" data-a="scene" title="Make a scene from this beat">Scene</button><button class="bb-x" title="Remove this beat">✕</button>`;
        const ti = row.querySelector('.bb-beat-title'), tx = row.querySelector('.bb-text'); ti.value = bt.title || ''; tx.textContent = bt.text || '';
        ti.onchange = () => { bt.title = ti.value; saveOutline(); }; tx.onblur = () => { if (tx.textContent !== bt.text) { bt.text = tx.textContent; saveOutline(); } };
        row.querySelector('.bb-x').onclick = () => { list.splice(i, 1); saveOutline(); beats(); };
        row.querySelector('[data-a="scene"]').onclick = async () => {
          const W = B.worlds[0]; if (!W) return say('Add a world first: a scene lives in a world');
          const r = await post('/bible/save', { kind: 'scene', b: B.slug, w: W.slug, name: bt.title || 'Scene', setup: bt.text || '', cast: W.characters.map(x => x.slug) });
          await refresh(); if (r.ok) select({ kind: 'scene', b: B.slug, w: W.slug, slug: r.slug });
        };
        beatsEl.appendChild(row);
      });
    }
    c.querySelector('[data-a="draft"]').onclick = async e => {
      const bt = e.currentTarget; bt.disabled = true; bt.textContent = 'Drafting…';
      let r; try { r = await post('/bible/outline', { b: B.slug, shape: c.querySelector('.bb-shape').value }); } catch (x) { r = { error: 'The assistant server did not answer' }; }
      bt.disabled = false; bt.textContent = 'Draft outline';
      if (r.error) return say(r.error);
      B.outline = { shape: r.shape, beats: r.beats }; await saveOutline(); beats();
    };
    c.querySelector('[data-a="blank"]').onclick = () => { const sh = (DATA.shapes || []).find(x => x.id === c.querySelector('.bb-shape').value); if (!sh) return; B.outline = { shape: sh.id, beats: sh.beats.map(x => ({ title: x.title, text: '' })) }; saveOutline(); beats(); };
    c.querySelector('[data-a="add-beat"]').onclick = () => { B.outline.beats = B.outline.beats || []; B.outline.beats.push({ title: 'New beat', text: '' }); saveOutline(); beats(); };
    beats();
    c.querySelector('[data-a="add-world"]').onclick = async () => { const r = await post('/bible/save', { kind: 'world', b: B.slug, name: 'Untitled world' }); await refresh(); if (r.ok) select({ kind: 'world', b: B.slug, slug: r.w }); };
    c.querySelector('[data-a="remove"]').onclick = () => remove('bible', 'this bible and everything in it', { slug: B.slug }, { kind: null });
  }
  function cardWorld(c, W) {
    const b = SEL.b;
    c.innerHTML = `<div class="bb-crumb">${esc(bibleOf(b).name)} · World</div>
      ${field('Name', `<input data-f="name" value="${esc(W.name)}">`)}
      ${field('Rules of this world', `<textarea data-f="rules" rows="10" placeholder="Where and when it is, what is possible here and what is not, how people speak.">${esc(W.rules)}</textarea>`, 'every character in this world reads this')}
      <div class="bb-row"><button class="bb-btn bb-primary" data-a="add-char">Add character</button><button class="bb-btn" data-a="add-scene">Add scene</button><span class="bb-grow"></span><button class="bb-btn bb-danger" data-a="remove">Remove</button></div>`;
    wire(c, { kind: 'world', b, slug: W.slug });
    c.querySelector('[data-a="add-char"]').onclick = async () => { const r = await post('/bible/save', { kind: 'character', b, w: W.slug, name: 'New character' }); await refresh(); if (r.ok) select({ kind: 'character', b, w: W.slug, slug: r.slug }); };
    c.querySelector('[data-a="add-scene"]').onclick = async () => { const r = await post('/bible/save', { kind: 'scene', b, w: W.slug, name: 'New scene', cast: W.characters.map(x => x.slug) }); await refresh(); if (r.ok) select({ kind: 'scene', b, w: W.slug, slug: r.slug }); };
    c.querySelector('[data-a="remove"]').onclick = () => remove('world', 'this world, its characters and scenes', { b, slug: W.slug }, { kind: 'bible', slug: b });
  }
  const voiceOptions = v => `<option value="">Default voice</option>` + (DATA.voices || []).map(x => `<option value="${esc(x.id)}"${x.id === v ? ' selected' : ''}>${esc(x.label || x.id)}</option>`).join('');
  const modelOptions = m => `<option value="">Same as Leonardo</option>` + (DATA.models || []).map(x => `<option value="${esc(x)}"${x === m ? ' selected' : ''}>${esc(String(x).split('/').slice(-1)[0])}</option>`).join('');
  function cardChar(c, C) {
    const { b, w } = SEL, base = { kind: 'character', b, w, slug: C.slug };
    c.innerHTML = `<div class="bb-crumb">${esc(bibleOf(b).name)} · ${esc(worldOf(b, w).name)} · Character</div>
      <div class="bb-char">
        <div class="bb-pic">${C.ref ? `<img src="${refURL(b, w, C.slug)}" alt="">` : '<span>No picture</span>'}
          <div class="bb-row"><button class="bb-btn" data-a="pic">Choose picture</button>${C.ref && window.setFace ? '<button class="bb-btn" data-a="face" title="Use this picture as the face reference in Generate">Use as face</button>' : ''}</div></div>
        <div class="bb-char-main">
          ${field('Name', `<input data-f="name" value="${esc(C.name)}">`)}
          <div class="bb-row">${field('Language model', `<select data-f="model">${modelOptions(C.model)}</select>`)}${field('Voice', `<select data-f="voice">${voiceOptions(C.voice)}</select>`)}<button class="bb-btn" data-a="hear">Hear voice</button></div>
        </div>
      </div>
      ${field('Who they are', `<textarea data-f="persona" rows="9" placeholder="Background, what they want, how they talk, what they would never say.">${esc(C.persona)}</textarea>`, 'the character speaks from this')}
      ${field('How they look', `<textarea data-f="look" rows="3" placeholder="Appearance only: face, hair, build, usual clothes.">${esc(C.look)}</textarea>`, 'used when making pictures of them')}
      <div class="bb-row"><button class="bb-btn local-only" data-a="pic-local" title="Open the Local tab with this character's look as the prompt and their picture as the face reference">Picture in Local</button><button class="bb-btn" data-a="pic-cloud" title="Open the Cloud tab with this character's look as the prompt and their picture as a reference">Picture in Cloud</button><span class="bb-grow"></span><button class="bb-btn bb-danger" data-a="remove">Remove</button></div>`;
    wire(c, base, el => { C[el.dataset.f] = el.value; });
    const portrait = () => [`portrait of ${C.name}`, (c.querySelector('[data-f="look"]').value || '').trim(), (bibleOf(b).style || '').trim()].filter(Boolean).join('. ');
    c.querySelector('[data-a="pic-local"]').onclick = () => toLocal(portrait(), C.ref ? refURL(b, w, C.slug) : null);
    c.querySelector('[data-a="pic-cloud"]').onclick = () => toCloud(portrait(), C.ref_path ? [C.ref_path] : []);
    c.querySelector('[data-a="pic"]').onclick = async () => {
      if (!invoke) return say('Choosing a picture needs the desktop app');
      const path = await invoke('pick_image'); if (!path) return;
      const r = await post('/bible/save', { ...base, path }); await refresh(); say(r.ok ? 'Picture saved' : (r.error || 'Could not save'));
    };
    const face = c.querySelector('[data-a="face"]'); if (face) face.onclick = async () => {
      const blob = await (await fetch(refURL(b, w, C.slug))).blob(); const fr = new FileReader();
      fr.onload = () => { window.setFace(fr.result); say('Set as the face reference in Generate'); }; fr.readAsDataURL(blob);
    };
    c.querySelector('[data-a="hear"]').onclick = () => speak(`Hello. I am ${C.name}.`, c.querySelector('[data-f="voice"]').value);
    c.querySelector('[data-a="remove"]').onclick = () => remove('character', 'this character', { b, w, slug: C.slug }, { kind: 'world', b, slug: w });
  }

  
  async function speak(text, voice) {
    try {
      const r = await fetch(API + '/say', { method: 'POST', body: JSON.stringify({ text, voice: voice || 'heart' }) });
      const url = URL.createObjectURL(await r.blob()); if (audio) audio.pause();
      audio = new Audio(url); await audio.play(); await new Promise(res => { audio.onended = res; audio.onerror = res; });
    } catch (e) { say('Voice is not available'); }
  }
  function cardScene(c, S) {
    const { b, w } = SEL, W = worldOf(b, w), base = { kind: 'scene', b, w, slug: S.slug };
    const cast = () => W.characters.filter(x => (S.cast || []).includes(x.slug));
    const saveLines = () => post('/bible/save', { ...base, lines: S.lines });
    c.innerHTML = `<div class="bb-crumb">${esc(bibleOf(b).name)} · ${esc(W.name)} · Scene</div>
      ${field('Name', `<input data-f="name" value="${esc(S.name)}">`)}
      ${field('Setup', `<textarea data-f="setup" rows="3" placeholder="Where we are, who is here, what just happened, what each of them wants.">${esc(S.setup)}</textarea>`)}
      <div class="bb-field"><span class="bb-label">Cast</span><div class="bb-cast">${W.characters.map(x => `<label><input type="checkbox" data-cast="${esc(x.slug)}"${(S.cast || []).includes(x.slug) ? ' checked' : ''}>${esc(x.name)}</label>`).join('') || '<span class="bb-hint">This world has no characters yet.</span>'}</div></div>
      <div class="bb-lines"></div>
      <div class="bb-row bb-speak"></div>
      <div class="bb-row"><input class="bb-direction" placeholder="Direction for the next line (optional): e.g. she changes the subject">
        <button class="bb-btn" data-a="round" title="Each cast member speaks once, in order">Play a round</button><button class="bb-btn" data-a="stop" hidden>Stop</button></div>
      <div class="bb-row"><input class="bb-own-name" value="Narrator" title="Who says this line"><input class="bb-own" placeholder="Write a line yourself and press Enter"></div>
      <div class="bb-row"><button class="bb-btn" data-a="read">Read aloud</button><button class="bb-btn" data-a="copy">Copy as script</button><button class="bb-btn" data-a="clear">Clear lines</button><span class="bb-grow"></span><button class="bb-btn bb-danger" data-a="remove">Remove</button></div>
      <div class="bb-section">Storyboard</div>
      <div class="bb-row"><button class="bb-btn bb-primary" data-a="shots" title="Leonardo breaks this scene into camera shots">Draft storyboard</button><button class="bb-btn" data-a="add-shot">Add shot</button><button class="bb-btn" data-a="play" title="Play the storyboard: each shot's picture or clip for its seconds, with its line">Play</button><button class="bb-btn" data-a="to-edit" title="Open every shot that has a clip in the Edit tab, in order">Clips to Edit</button><button class="bb-btn" data-a="export" title="Save the storyboard as one video: pictures held for their seconds with their lines read aloud, clips played through">Export video</button><span class="bb-sub bb-shot-total"></span></div>
      <div class="bb-shots"></div>`;
    wire(c, base, el => { if (el.dataset.f === 'setup') S.setup = el.value; });
    c.querySelectorAll('[data-cast]').forEach(x => x.onchange = async () => {
      S.cast = [...c.querySelectorAll('[data-cast]')].filter(y => y.checked).map(y => y.dataset.cast); await post('/bible/save', { ...base, cast: S.cast }); speakers();
    });
    const linesEl = c.querySelector('.bb-lines');
    function lines() {
      linesEl.innerHTML = S.lines.length ? '' : '<div class="bb-empty">No lines yet. Pick who speaks first.</div>';
      S.lines.forEach((l, i) => {
        const row = document.createElement('div'); row.className = 'bb-line';
        row.innerHTML = `<b>${esc(l.name || l.who || '')}</b><div class="bb-text" contenteditable="plaintext-only"></div><button class="bb-x" title="Remove this line">✕</button>`;
        const tx = row.querySelector('.bb-text'); tx.textContent = l.text || '';
        tx.onblur = () => { if (tx.textContent !== l.text) { l.text = tx.textContent; saveLines(); } };
        row.querySelector('.bb-x').onclick = () => { S.lines.splice(i, 1); saveLines(); lines(); };
        linesEl.appendChild(row);
      });
      linesEl.scrollTop = linesEl.scrollHeight;
    }
    function speakers() {
      const el = c.querySelector('.bb-speak');
      el.innerHTML = cast().map(x => `<button class="bb-btn bb-primary" data-who="${esc(x.slug)}">${esc(x.name)} speaks</button>`).join('') || '<span class="bb-hint">Tick at least one cast member.</span>';
      el.querySelectorAll('[data-who]').forEach(x => x.onclick = () => turn(x.dataset.who));
    }
    async function turn(who) {
      if (busy) return; busy = true; c.classList.add('bb-busy');
      const ch = charOf(b, w, who), dir = c.querySelector('.bb-direction');
      const line = { who, name: ch.name, text: '' }; S.lines.push(line); lines();
      const tx = linesEl.lastElementChild.querySelector('.bb-text'); tx.textContent = '…';
      try {
        const r = await fetch(API + '/bible/turn', { method: 'POST', body: JSON.stringify({ b, w, who, cast: S.cast, setup: c.querySelector('[data-f="setup"]').value, lines: S.lines.slice(0, -1), direction: dir.value }) });
        const rd = r.body.getReader(), dec = new TextDecoder(); let full = '';
        for (;;) { const { done, value } = await rd.read(); if (done) break; full += dec.decode(value, { stream: true }); tx.textContent = clean(full, ch.name); linesEl.scrollTop = linesEl.scrollHeight; }
        line.text = clean(full, ch.name); tx.textContent = line.text; dir.value = '';
        if (!line.text) { S.lines.pop(); say('No reply from the language model'); lines(); }
      } catch (e) { S.lines.pop(); lines(); say('The assistant server did not answer'); }
      await saveLines(); busy = false; c.classList.remove('bb-busy');
    }
    
    const clean = (t, name) => t.trim().replace(new RegExp('^\\**' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\**\\s*[:：-]\\s*', 'i'), '').replace(/^"([\s\S]*)"$/, '$1').trim();
    c.querySelector('[data-a="round"]').onclick = async () => {
      const stop = c.querySelector('[data-a="stop"]'); stopFlag = false; stop.hidden = false;
      for (const x of cast()) { if (stopFlag) break; await turn(x.slug); }
      stop.hidden = true;
    };
    c.querySelector('[data-a="stop"]').onclick = () => { stopFlag = true; if (audio) audio.pause(); };
    const own = c.querySelector('.bb-own');
    own.onkeydown = e => { if (e.key === 'Enter' && own.value.trim()) { S.lines.push({ who: '', name: c.querySelector('.bb-own-name').value.trim() || 'Narrator', text: own.value.trim() }); own.value = ''; saveLines(); lines(); } };
    c.querySelector('[data-a="read"]').onclick = async () => {
      const stop = c.querySelector('[data-a="stop"]'); stopFlag = false; stop.hidden = false;
      for (const l of S.lines) { if (stopFlag) break; const ch = l.who && charOf(b, w, l.who); await speak(String(l.text || '').replace(/\([^)]*\)/g, ' '), ch && ch.voice); }
      stop.hidden = true;
    };
    c.querySelector('[data-a="copy"]').onclick = async () => {
      const text = `${S.name}\n\n${c.querySelector('[data-f="setup"]').value.trim()}\n\n` + S.lines.map(l => `${String(l.name || '').toUpperCase()}\n${l.text}\n`).join('\n');
      try { await navigator.clipboard.writeText(text); say('Script copied'); } catch (e) { say('Could not copy'); }
    };
    c.querySelector('[data-a="clear"]').onclick = e => {
      const bt = e.currentTarget; if (bt.dataset.armed !== '1') { bt.dataset.armed = '1'; bt.textContent = 'Press again to clear'; setTimeout(() => { bt.dataset.armed = ''; bt.textContent = 'Clear lines'; }, 3000); return; }
      S.lines = []; saveLines(); lines(); bt.dataset.armed = ''; bt.textContent = 'Clear lines';
    };
    c.querySelector('[data-a="remove"]').onclick = () => remove('scene', 'this scene', { b, w, slug: S.slug }, { kind: 'world', b, slug: w });
    const shotsEl = c.querySelector('.bb-shots'), saveShots = () => post('/bible/save', { ...base, shots: S.shots });
    function shots() {
      const list = S.shots || (S.shots = []);
      c.querySelector('.bb-shot-total').textContent = list.length ? `${list.length} shots · ${list.reduce((a, x) => a + (+x.secs || 0), 0)} s` : '';
      shotsEl.innerHTML = list.length ? '' : '<div class="bb-empty">No shots yet. Draft a storyboard from the lines above, or add shots by hand.</div>';
      list.forEach((sh, i) => {
        const row = document.createElement('div'); row.className = 'bb-shot';
        const src = sh.image && fileSrc ? fileSrc(sh.image) : '';
        row.innerHTML = `<div class="bb-shot-pic">${sh.image ? (isClip(sh.image) ? `<video src="${esc(src)}" muted loop playsinline preload="metadata" onmouseenter="this.play()" onmouseleave="this.pause()"></video>` : `<img src="${esc(src)}" alt="">`) : `<span>${i + 1}</span>`}</div>
          <div class="bb-shot-body"><div class="bb-row"><input class="bb-shot-frame" title="Framing" value="${esc(sh.frame || '')}"><input class="bb-shot-secs" type="number" min="1" max="60" title="Seconds" value="${esc(sh.secs || 4)}"><span class="bb-hint">s</span><span class="bb-grow"></span><button class="bb-x" title="Remove this shot">✕</button></div>
            <div class="bb-text bb-see" contenteditable="plaintext-only"></div><div class="bb-text bb-say" contenteditable="plaintext-only" data-ph="spoken line"></div>
            <div class="bb-row bb-shot-acts"><span class="bb-hint">Picture</span><button class="bb-btn local-only" data-a="local" title="Open the Local tab with this shot as the prompt">Local</button><button class="bb-btn" data-a="cloud" title="Open the Cloud tab with this shot as the prompt. The result comes back to this shot.">Cloud</button>
              <span class="bb-hint">Clip</span><button class="bb-btn" data-a="clip" title="Open the Cloud tab with this shot as a video prompt: its picture as the first frame, its line as dialogue. Pick a video tool there. The clip comes back to this shot.">Cloud video</button>
              <span class="bb-grow"></span><button class="bb-btn" data-a="latest" title="Attach the newest file in your library (what you just generated)">Latest</button><button class="bb-btn" data-a="attach" title="Attach a picture or clip from disk">Attach</button></div></div>`;
        const see = row.querySelector('.bb-see'), sy = row.querySelector('.bb-say'); see.textContent = sh.see || ''; sy.textContent = sh.say || '';
        see.onblur = () => { if (see.textContent !== sh.see) { sh.see = see.textContent; saveShots(); } };
        sy.onblur = () => { if (sy.textContent !== sh.say) { sh.say = sy.textContent; saveShots(); } };
        row.querySelector('.bb-shot-frame').onchange = e => { sh.frame = e.target.value; saveShots(); };
        row.querySelector('.bb-shot-secs').onchange = e => { sh.secs = +e.target.value || 4; saveShots(); shots(); };
        row.querySelector('.bb-x').onclick = () => { list.splice(i, 1); saveShots(); shots(); };
        row.querySelector('[data-a="local"]').onclick = () => { const pp = picturePrompt(b, w, sh.see || '', sh.frame); const one = pp.named.length === 1 && pp.named[0].ref ? refURL(b, w, pp.named[0].slug) : null; toLocal(pp.prompt, one); };
        const here = { b, w, slug: S.slug, i };
        row.querySelector('[data-a="cloud"]').onclick = () => { const pp = picturePrompt(b, w, sh.see || '', sh.frame); toCloud(pp.prompt, pp.named.filter(x => x.ref_path).map(x => x.ref_path), here); };
        row.querySelector('[data-a="clip"]').onclick = () => {
          const pp = picturePrompt(b, w, sh.see || '', sh.frame), line = (sh.say || '').replace(/^[^:"“]{1,30}:\s*/, '').replace(/^["“]|["”]$/g, '').trim();
          const prompt = pp.prompt + (line ? `. Spoken line: "${line}"` : '. No dialogue') + `. About ${sh.secs || 4} seconds.`;
          toCloud(prompt, sh.image && !isClip(sh.image) ? [sh.image] : pp.named.filter(x => x.ref_path).map(x => x.ref_path), here);
        };
        row.querySelector('[data-a="latest"]').onclick = async () => { let r; try { r = await (await fetch(API + '/bible/latest', { cache: 'no-store' })).json(); } catch (e) { r = {}; } if (!r.path) return say('Nothing generated yet'); sh.image = r.path; saveShots(); shots(); };
        
        row.querySelector('[data-a="attach"]').onclick = async () => { if (!invoke) return say('Attaching needs the desktop app'); const picked = await invoke('pick_input', { accept: 'image' }); if (picked && picked[0]) { sh.image = picked[0]; saveShots(); shots(); } };
        shotsEl.appendChild(row);
      });
    }
    c.querySelector('[data-a="shots"]').onclick = async e => {
      const bt = e.currentTarget; bt.disabled = true; bt.textContent = 'Drafting…'; await saveLines();
      let r; try { r = await post('/bible/shots', { b, w, slug: S.slug }); } catch (x) { r = { error: 'The assistant server did not answer' }; }
      bt.disabled = false; bt.textContent = 'Draft storyboard';
      if (r.error) return say(r.error);
      S.shots = r.shots; shots();
    };
    c.querySelector('[data-a="export"]').onclick = async e => {
      const bt = e.currentTarget; bt.disabled = true; bt.textContent = 'Exporting…'; await saveShots();
      let r; try { r = await post('/bible/export', { b, w, slug: S.slug }); } catch (x) { r = { error: 'The assistant server did not answer' }; }
      bt.disabled = false; bt.textContent = 'Export video';
      if (r.error) return say(r.error);
      say('Saved to your library: ' + r.path.split('/').pop());
      if (window.MIRAI_OPEN_EDIT) window.MIRAI_OPEN_EDIT(r.path);
    };
    c.querySelector('[data-a="to-edit"]').onclick = () => {
      const clips = (S.shots || []).map(x => x.image).filter(isClip);
      if (!clips.length) return say('No shot has a clip yet');
      if (window.showTab) window.showTab('edit'); if (window.MIRAI_VEDIT) window.MIRAI_VEDIT.open(clips);
    };
    c.querySelector('[data-a="play"]').onclick = () => {
      const list = (S.shots || []).filter(x => x.image || x.see); if (!list.length) return say('No shots to play');
      const ov = document.createElement('div'); ov.className = 'bb-player'; ov.innerHTML = '<div class="bb-player-stage"></div><div class="bb-player-line"></div><button class="bb-btn bb-player-x">Close</button>';
      document.body.appendChild(ov); let i = 0, tm = null;
      const close = () => { clearTimeout(tm); ov.remove(); }; ov.querySelector('.bb-player-x').onclick = close; ov.onclick = e => { if (e.target === ov) close(); };
      const step = () => {
        if (i >= list.length || !ov.isConnected) return close();
        const sh = list[i++], st = ov.querySelector('.bb-player-stage'), src = sh.image && fileSrc ? fileSrc(sh.image) : '';
        st.innerHTML = sh.image ? (isClip(sh.image) ? `<video src="${esc(src)}" autoplay playsinline></video>` : `<img src="${esc(src)}" alt="">`) : `<div class="bb-player-card">${esc(sh.see || '')}</div>`;
        ov.querySelector('.bb-player-line').textContent = sh.say || '';
        tm = setTimeout(step, Math.max(1, +sh.secs || 4) * 1000);
      };
      step();
    };
    c.querySelector('[data-a="add-shot"]').onclick = () => { (S.shots || (S.shots = [])).push({ frame: 'medium', see: '', say: '', secs: 4, image: '' }); saveShots(); shots(); };
    lines(); speakers(); shots();
  }

  function paint() { if (!root) return; paintTree(); paintCard(); }
  function mount(pane) {
    if (!root) {
      root = pane; root.classList.add('bb');
      root.innerHTML = `<div class="bb-side"><div class="bb-side-head"><b>Bibles</b><button class="bb-btn" data-a="new">New</button></div><div class="bb-tree"></div><div class="bb-status"></div></div><div class="bb-card"></div>`;
      root.querySelector('[data-a="new"]').onclick = newBible;
    }
    refresh();
  }
  window.LEO_BIBLE = { mount, landed };
})();
