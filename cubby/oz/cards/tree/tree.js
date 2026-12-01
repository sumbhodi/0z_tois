
























;(function () {
  'use strict'
  const HOME = '~'
  const BOTS = [   
    { id: 'squiggy',  name: 'Squiggy',  face: 'agents/squiggy/squiggy.png', role: 'your code, in Monaco', card: 'monaco', cardName: 'Monaco', bot: true },
    { id: 'tutor',    name: 'Tutor',    face: 'agents/tutor/gradcap.png',   role: 'plans and guides',      card: 'plan',   cardName: 'Plan',   bot: true },
    { id: 'sakha',    name: 'Sakha',    face: 'agents/sakha/sakha.png',     role: 'your class buddy, the bear', card: 'bear', cardName: 'the bear', bot: true },
    
    
    { id: 'leonardo', name: 'Leonardo', face: 'cards/tree/faces/leonardo.png', role: 'your films, and every bot\'s album', app: '/Applications/0z Leonardo.app', cardName: '0z Leonardo', bot: true },
    { id: 'baird',    name: 'Baird',    face: 'agents/baird/baird.png',     role: 'your writing',          card: 'tiptap', cardName: 'Tip Tap Type', bot: true },
    { id: 'william',  name: 'William',  face: 'cards/tree/faces/william.svg', role: 'your room and your day', app: '/Applications/0z Aim.app', cardName: '0z Aim' },
  ]
  const W = 1200, H = 720, TRUNK = { x: 600, y: 700 }, FORK = { x: 600, y: 470 }
  
  const TIP = BOTS.map((b, i) => { const a = Math.PI * (0.92 - 0.84 * i / (BOTS.length - 1)); return { x: Math.round(600 + 470 * Math.cos(a)), y: Math.round(440 - 250 * Math.sin(a)) } })
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const core = () => (window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)) || null
  const inv = (cmd, args) => { const c = core(); if (!c || !c.invoke) return Promise.reject(new Error('this needs the app')); return c.invoke(cmd, args || {}) }
  const seat = () => !!window.ozSeat
  let card = null, host = null, svg = null

  
  
  const newest = async (dir, keep, n) => {
    let l; try { l = await inv('fs_list', { path: dir }) } catch (_) { return [] }
    return ((l && l.entries) || []).filter(e => !e.hidden && keep(e)).sort((a, b) => b.mtime - a.mtime).slice(0, n || 4).map(e => Object.assign({ dir: l.path }, e))
  }
  const ago = t => { const s = Date.now() / 1000 - t; return s < 3600 ? Math.max(1, Math.round(s / 60)) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' d ago' }
  const IMG = /\.(png|jpe?g|gif|webp)$/i, FILM = /\.(mp4|mov|m4v)$/i
  async function thumbOf (p) { try { const f = await inv('thumb_path', { path: p, size: 240 }); return f && window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.convertFileSrc ? window.__TAURI__.core.convertFileSrc(f) : '' } catch (_) { return '' } }
  const openCard = id => { try { window.toggleCard && window.toggleCard(id, true) } catch (_) {} }
  const openApp = p => inv('fs_open_native', { path: p }).catch(e => say('could not open ' + p + ': ' + (e && e.message)))

  
  
  
  
  
  
  
  
  
  
  
  const waitFor = async (get, ms) => { for (let t = 0; t < (ms || 8000); t += 150) { const v = get(); if (v) return v; await new Promise(r => setTimeout(r, 150)) } return null }
  let SBDIR = ''
  const sbDir = async () => SBDIR || (SBDIR = await inv('sandbox_dir').catch(() => ''))
  const openSandbox = async name => { openCard('monaco'); const f = await waitFor(() => window.mcOpenSandbox); if (f) f(name); else say('Monaco did not load in time to open ' + name) }
  const openPlan = name => { if (window.planOpen) window.planOpen(name); else openCard('plan') }
  async function openBear (slug, key, mod) {
    openCard('bear')
    const fr = await waitFor(() => document.querySelector('iframe.app-frame[src*="cards/bear/book/"]')); if (!fr) return say('the bear did not open')
    const page = slug + '.html', on = () => { try { return String(fr.contentWindow.location.pathname).endsWith('/' + page) } catch (_) { return false } }
    if (!on()) { fr.setAttribute('src', 'cards/bear/book/' + page); await new Promise(r => fr.addEventListener('load', r, { once: true })) }
    
    
    
    
    
    
    
    
    const bookGo = await waitFor(() => { try { const B = fr.contentWindow.__book && fr.contentWindow.__book(); return B && typeof B.go === 'function' && B.byKey && Object.keys(B.byKey).length ? B : null } catch (_) { return null } }, 6000)
    if (bookGo) { try { if (!bookGo.byKey[key]) return say('the bear has no card ' + key + ' in ' + slug); bookGo.go(key); return } catch (e) { return say('the bear could not open that card: ' + (e && e.message)) } }
    say('this book is older than 0zdeck 0c659e3 (no __book().go): pressing its row instead')
    const doc = await waitFor(() => { try { const d = fr.contentWindow.document; return d.querySelector('.nr[data-sel]') ? d : null } catch (_) { return null } })
    if (!doc) return say('the bear\'s page did not draw its list')
    const rowOf = () => doc.querySelector('.nr[data-sel="' + CSS.escape(key) + '"]')
    
    const press = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: fr.contentWindow }))
    if (!rowOf() && mod) { const n = doc.querySelector('.nr.node[data-x="' + CSS.escape('mod:' + mod) + '"]'); const c = n && !n.classList.contains('open') && n.querySelector('.chev'); if (c) { press(c); await waitFor(rowOf, 2000) } }
    const row = rowOf()
    if (row) press(row); else say('the bear has no row for that card here: opened the class instead')
  }
  const STORIES = HOME + '/Documents/mywei/ttt/stories', TEXT = /\.(md|txt|html?)$/i
  async function storyFile (dir) {   
    let f = (await newest(dir, e => e.kind === 'file' && TEXT.test(e.name), 1))[0]
    if (!f) for (const d of await newest(dir, e => e.kind === 'dir', 6)) { f = (await newest(d.dir + '/' + d.name, e => e.kind === 'file' && TEXT.test(e.name), 1))[0]; if (f) break }
    return f || null
  }
  async function openStory (dir) {   
    const f = await storyFile(dir)
    openCard('tiptap')
    if (!f) return say('no text file in ' + dir.split('/').pop() + ' yet')
    const open = await waitFor(() => window.tiptapOpenFile); if (!open) return say('Tip Tap did not load in time')
    try { const r = await inv('fs_read', { path: f.dir + '/' + f.name, max: 500 * 1024 }); if (r.kind !== 'text') return
      const real = r.path || (f.dir + '/' + f.name), root = f.dir.slice(0, f.dir.indexOf('/ttt/stories') + 12)
      open(real.startsWith(root + '/') ? real.slice(root.length + 1) : real.split('/').slice(-2).join('/'), r.text, real) } catch (e) { say('could not read the story: ' + (e && e.message)) }
  }
  const today = () => new Date().toISOString().slice(0, 10)
  
  
  
  
  
  
  const AIM_DOOR = 'http://127.0.0.1:8793'   
  async function williamSay (said, dry) {
    let key = ''; try { const r = await inv('fs_read', { path: HOME + '/totoII/aim/knob.key', max: 4096 }); key = String((r && r.text) || '').trim() } catch (_) {}
    if (!key) return { error: 'Aim\'s key is not on this Mac (~/totoII/aim/knob.key): open 0z Aim once' }
    let t = ''; try { t = await inv('fetch_post', { url: AIM_DOOR + '/william', body: JSON.stringify({ key, say: String(said || ''), dry: !!dry }) }) } catch (e) { return { error: 'Aim did not answer: ' + ((e && e.message) || e) } } finally { key = '' }
    try { return JSON.parse(t) } catch (_) { return { error: 'Aim answered something that is not JSON' } }
  }
  function voiceWilliam (el) {
    el.innerHTML = '<div class="mm-note">say it the way you would say it to William: he plans first, and nothing switches until you press the green key</div>' +
      '<form class="mm-say"><label class="mm-sr" for="mm-will">your words to William</label><input id="mm-will" class="mm-in" autocomplete="off" placeholder="lamp on · tv volume 12 · what is my day" aria-label="your words to William">' +
      '<button class="mm-key" type="submit">ask William</button></form><div class="mm-will-out" aria-live="polite"></div>'
    const f = el.querySelector('form'), out = el.querySelector('.mm-will-out')
    let ex = null   
    inv('fetch_page', { url: AIM_DOOR + '/william' }).then(t => { try { ex = JSON.parse(t).examples } catch (_) {} if (Array.isArray(ex) && ex.length) { const i = el.querySelector('.mm-in'); i.placeholder = ex.slice(0, 3).map(String).join(' · ') } }).catch(() => {})
    f.addEventListener('submit', async e => {
      e.preventDefault(); const said = el.querySelector('.mm-in').value.trim(); if (!said) return
      light('human', 'william', 'you', '🌱 you → William: ' + said.slice(0, 60))
      out.innerHTML = '<p class="mm-plain">…</p>'
      const r = await williamSay(said, true)
      if (r.error) { out.innerHTML = '<p class="mm-plain">✗ ' + escT(r.error) + '</p>'; return }
      const steps = Array.isArray(r.steps) ? r.steps : []
      out.innerHTML = '<p class="mm-plain">💬 ' + escT(r.reply || '') + '</p>' + (steps.length ? (seat()
        ? '<p class="mm-plain">(a test seat never switches your room: the green key is off here)</p>'
        : '<button class="mm-key mm-yes" data-do="1" aria-label="do it: William does what he just said">✅ do it</button>') : '')
      light('william', 'human', 'back', '↩ William: ' + String(r.reply || '').slice(0, 80))
      const go = out.querySelector('[data-do]')
      if (go) go.addEventListener('click', async () => {
        go.disabled = true; go.textContent = '…'
        const d = await williamSay(said, false)
        out.insertAdjacentHTML('beforeend', '<p class="mm-plain">' + (d.error ? '✗ ' + escT(d.error) : '✓ ' + escT(d.reply || 'done')) + '</p>')
        go.remove(); light('william', 'human', d.error ? 'err' : 'back', (d.error ? '✗ ' : '✓ ') + 'William: ' + String(d.reply || d.error || '').slice(0, 80))
      }, { once: true })
    })
  }
  
  
  
  
  
  
  const escT = t => String(t == null ? '' : t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  const textOf = (name, t) => /\.html?$/i.test(name) ? (() => { try { return new DOMParser().parseFromString(String(t), 'text/html').body.innerText || '' } catch (_) { return String(t) } })() : String(t || '')
  
  
  function showText (el, name, t, note) {
    if (/\.html?$/i.test(name) && t) { el.innerHTML = (note ? '<div class="mm-note">' + escT(note) + '</div>' : '') + '<iframe class="mm-frame" sandbox="" title="' + escT(name) + ', the page, scripts off"></iframe>'; el.querySelector('iframe').srcdoc = String(t); return }
    return showPlain(el, name, t, note)
  }
  function showPlain (el, name, t, note) { el.innerHTML = (note ? '<div class="mm-note">' + escT(note) + '</div>' : '') + '<pre class="mm-text" tabindex="0" aria-label="' + escT(name) + ', read only">' + escT(textOf(name, t).slice(0, 40000) || '(empty)') + '</pre>' }
  const showSandbox = (el, key) => { const f = window.SANDBOX && window.SANDBOX[key]; showText(el, key, f && f.kind !== 'binary' ? f.data : '(not text: open it in its card)') }
  async function showStory (el, dir) {
    const f = await storyFile(dir); if (!f) return showText(el, dir, '', 'no text file in this story yet')
    try { const r = await inv('fs_read', { path: f.dir + '/' + f.name, max: 500 * 1024 }); showText(el, f.name, r.kind === 'text' ? r.text : '(not text)', f.name) } catch (e) { showText(el, f.name, '', 'could not read it: ' + (e && e.message)) }
  }
  async function showPic (el, p, film) {
    el.innerHTML = '<div class="mm-note">' + escT(p.split('/').pop()) + (film ? ' · a film: ▶ plays in Leonardo or the Mac\'s viewer' : '') + '</div><div class="mm-pic"><span class="mm-none">…</span></div>'
    let u = ''; try { const f = await inv('thumb_path', { path: p, size: 1600 }); u = window.__TAURI__.core.convertFileSrc(f) } catch (_) {}
    el.querySelector('.mm-pic').innerHTML = u ? '<img src="' + escT(u) + '" alt="' + escT((film ? 'a frame of the film ' : 'the picture ') + p.split('/').pop()) + '">' : '<span class="mm-none">no picture (the thumbs bolt did not answer)</span>'
  }
  function showBear (el, slug, key) {   
    el.innerHTML = '<iframe class="mm-frame" title="the bear: this assignment, in place" src="cards/bear/book/' + escT(slug) + '.html"></iframe>'
    const fr = el.querySelector('iframe')
    fr.addEventListener('load', async () => { const B = await waitFor(() => { try { const b = fr.contentWindow.__book && fr.contentWindow.__book(); return b && b.go && b.byKey && Object.keys(b.byKey).length ? b : null } catch (_) { return null } }, 6000)
      try { if (B && B.byKey[key]) B.go(key) } catch (_) {} }, { once: true })
  }
  
  
  
  
  
  
  const LEO_DOOR = () => 'http://127.0.0.1:' + (seat() ? 8898 : 8798)
  let leoCan = null, leoAt = 0
  async function leoHasDoor () {
    if (leoCan !== null && Date.now() - leoAt < 300000) return leoCan
    try { const r = await fetch(LEO_DOOR() + '/app/gallery.js', { cache: 'no-store' }); leoCan = r.ok && (await r.text()).indexOf('window.OZ_PORT_IN') >= 0 } catch (_) { leoCan = false }
    leoAt = Date.now(); return leoCan
  }
  async function openLeo (p) {
    if (await leoHasDoor()) {
      try { const r = await fetch(LEO_DOOR() + '/port', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ open: p }) })
        if (r.ok) { say('🎬 Leonardo opens ' + p.split('/').pop()); return } } catch (_) {}
    }
    openApp(p)   
  }
  window.TOIS_TREE_LEO = { hasDoor: leoHasDoor, open: openLeo }   

  const READ = {
    squiggy: async () => { const d = await sbDir(); if (!d) return []
      return (await newest(d, e => e.kind === 'file' && !!(window.SANDBOX && window.SANDBOX[e.name]))).map(e => ({
        label: e.name, sub: ago(e.mtime), emoji: '📄', open: () => openSandbox(e.name), show: el => showSandbox(el, e.name) })) },
    tutor: async () => { const d = await sbDir(); if (!d) return []
      return (await newest(d + '/plans', e => e.kind === 'file')).map(e => ({
        label: e.name.replace(/\.(md|html|json)$/, ''), sub: ago(e.mtime), emoji: '🗺', open: () => openPlan('plans/' + e.name), show: el => showSandbox(el, 'plans/' + e.name) })) },
    
    
    
    sakha: async () => {
      const all = []
      for (const slug of (window.CUBBY_BOOK_MAKER ? window.CUBBY_BOOK_MAKER.classes().map(c => c.slug) : [])) {
        try { const r = await fetch('cards/bear/book/pack-' + slug + '.json', { cache: 'no-store' }); const j = r.ok ? await r.json() : null
          ;((j && j.items) || []).filter(i => (i.kind === 'assignment' || i.kind === 'lab') && i.due && i.due >= today()).forEach(i => all.push(Object.assign({ slug }, i))) } catch (_) {}
      }
      all.sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0)
      let B = null; try { B = window.CUBBY_BEAR_BOOK && await window.CUBBY_BEAR_BOOK() } catch (_) {}
      const out = []
      for (const i of all) {
        if (out.length >= 4) break
        if (B && typeof B.markRow === 'function') { try { const m = await B.markRow(i.title); if (m && (m.submitted || m.done)) continue } catch (_) {} }
        out.push({ label: i.title, sub: i.slug + ' · due ' + i.due.slice(5), emoji: '📘', open: () => openBear(i.slug, i.card, i.module), show: el => showBear(el, i.slug, i.card) })
      }
      return out
    },
    leonardo: async () => {
      const lib = HOME + '/Library/Application Support/0z Leo/generated'
      const got = (await newest(lib + '/moves', e => FILM.test(e.name), 2)).concat(await newest(lib + '/stills', e => IMG.test(e.name), 2))
      return Promise.all(got.map(async e => ({ label: e.name, sub: ago(e.mtime), emoji: FILM.test(e.name) ? '🎬' : '🖼', thumb: await thumbOf(e.dir + '/' + e.name), where: 'Leonardo\'s viewer, or the Mac\'s', open: () => openLeo(e.dir + '/' + e.name), show: el => showPic(el, e.dir + '/' + e.name, FILM.test(e.name)) })))
    },
    baird: async () => (await newest(STORIES, e => e.kind === 'dir')).map(e => ({
      label: e.name, sub: ago(e.mtime), emoji: '📜', open: () => openStory(e.dir + '/' + e.name), show: el => showStory(el, e.dir + '/' + e.name) })),
    william: async () => {
      const b = BOTS.find(x => x.id === 'william'), out = []
      try { const j = JSON.parse(await inv('fetch_page', { url: 'http://127.0.0.1:8793/last' })); const t = j && (j.words || j.text || j.say || j.last)
        if (t) out.push({ label: String(t).slice(0, 60), sub: 'the last thing', emoji: '💡', open: () => openApp(b.app) }) } catch (_) {}
      try { const j = JSON.parse(await inv('fetch_page', { url: 'http://127.0.0.1:8793/day' })); const rows = (j && (j.today || j.items || j.day)) || []
        ;(Array.isArray(rows) ? rows : []).slice(0, 3).forEach(r => out.push({ label: String((r && (r.title || r.what || r.name)) || r).slice(0, 60), sub: String((r && (r.at || r.time)) || 'today'), emoji: '📅', open: () => openApp(b.app) })) } catch (_) {}
      return out
    },
  }

  
  
  
  const READ_BASE = Object.assign({}, READ)
  Object.keys(READ_BASE).forEach(id => { READ[id] = async () => {
    let al = []; try { al = window.TOIS_ALBUM ? (await window.TOIS_ALBUM.list(id)).slice(0, 2) : [] } catch (_) {}
    const pics = await Promise.all(al.map(async a => ({ label: a.name.replace(/\.png$/, ''), sub: 'album · ' + ago(a.mtime), emoji: '🖼', thumb: await thumbOf(a.path), where: 'the Mac\'s own viewer', album: true,
      open: () => openApp(a.path), show: el => showPic(el, a.path, false) })))
    let own = []; try { own = await READ_BASE[id]() } catch (_) {}
    return pics.concat(own)
  } })
  
  async function faceOf (id) { try { const p = window.TOIS_ALBUM && await window.TOIS_ALBUM.avatar(id); return p ? await thumbOf(p) : '' } catch (_) { return '' } }
  
  
  function leoPage (el) {
    const door = 'http://127.0.0.1:' + (seat() ? 8898 : 8798)
    el.innerHTML = '<p class="mm-plain">…</p>'
    fetch(door + '/app/index.html', { cache: 'no-store' }).then(r => {
      if (!r.ok) throw new Error(r.status)
      el.innerHTML = '<div class="mm-note">0z Leonardo\'s own page, from his app (his library, his engine). Ask Leonardo in his bar for an album picture or an avatar for any bot.</div><iframe class="mm-frame" title="0z Leonardo, his own page" src="' + door + '/app/"></iframe>'
    }).catch(() => { el.innerHTML = '<p class="mm-plain">0z Leonardo is not open, so his page is not here. Open it with "open in 0z Leonardo ↗"; tois never starts a second engine. Ask Leonardo in his bar (💬) for an album picture or an avatar: he answers here either way.</p>' })
  }

  
  const curve = (a, b) => 'M' + a.x + ',' + a.y + ' C' + a.x + ',' + (a.y - 120) + ' ' + b.x + ',' + (b.y + 140) + ' ' + b.x + ',' + b.y
  function paint () {
    const branches = BOTS.map((b, i) => '<path class="tr-branch" data-b="' + b.id + '" d="' + curve(FORK, TIP[i]) + '"/>').join('')
    host.innerHTML = VIEW_BAR + '<div class="tr-world">' +
      '<svg class="tr-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
        '<path class="tr-trunk" d="M' + TRUNK.x + ',' + TRUNK.y + ' L' + FORK.x + ',' + FORK.y + '"/>' + branches + '<g class="tr-beads"></g></svg>' +
      '<div class="tr-you" style="left:' + (TRUNK.x / W * 100) + '%;top:' + ((TRUNK.y - 40) / H * 100) + '%"><span aria-hidden="true">🌱</span> you</div>' +
      BOTS.map((b, i) => '<section class="tr-tip" data-b="' + b.id + '" style="left:' + (TIP[i].x / W * 100) + '%;top:' + (TIP[i].y / H * 100) + '%" aria-label="' + esc(b.name + ', ' + b.role) + '">' +
        '<button class="tr-face" data-talk="' + b.id + '" aria-label="' + esc((b.bot ? 'talk to ' : 'open ') + b.name) + '" title="' + esc((b.bot ? 'talk to ' : 'open ') + b.name) + '"><img src="' + esc(b.face) + '" alt=""></button>' +
        '<div class="tr-name">' + esc(b.name) + '</div>' +
        '<button class="tr-card" data-open="' + b.id + '" aria-label="' + esc('open ' + b.cardName) + '">' + esc(b.cardName) + '</button>' +
        '<div class="tr-leaves" role="list" aria-label="' + esc(b.name + '\'s recent work') + '"><span class="tr-wait">…</span></div>' +
      '</section>').join('') + '</div>' +
      '<div class="tr-flow" role="log" aria-live="polite" aria-label="signal flow: who asked whom"></div>'
    svg = host.querySelector('svg')
    applyView()
    BOTS.forEach(b => leaves(b))
  }
  async function leaves (b) {
    const box = host.querySelector('.tr-tip[data-b="' + b.id + '"] .tr-leaves'); if (!box) return
    let got = []; try { got = await READ[b.id]() } catch (_) {}
    box._leaves = got
    box.innerHTML = got.length ? got.map((l, n) => '<button class="tr-leaf" role="listitem" data-leaf="' + n + '" aria-label="' + esc(l.label + ', ' + l.sub + ', opens in ' + (l.where || b.cardName)) + '" title="' + esc(l.label) + '">' +
      (l.thumb ? '<img src="' + esc(l.thumb) + '" alt="">' : '<span class="tr-emoji" aria-hidden="true">' + l.emoji + '</span>') +
      '<span class="tr-leaf-t">' + esc(l.label) + '</span></button>').join('') : '<span class="tr-none">nothing yet</span>'
  }
  function say (t) { const f = host && host.querySelector('.tr-flow'); if (!f) return; const d = document.createElement('div'); d.textContent = t; f.prepend(d); while (f.children.length > 4) f.lastChild.remove() }

  function onClick (e) {
    const t = e.target.closest('button'); if (!t) return
    if (t.dataset.view) { viewBy(t.dataset.view, +t.dataset.n); return }
    if (t.dataset.talk) return talk(t.dataset.talk)
    if (t.dataset.open) return openOf(t.dataset.open)
    if (t.dataset.leaf != null) { const box = t.closest('.tr-leaves'), l = box && box._leaves && box._leaves[+t.dataset.leaf]; if (l && l.open) l.open() }
  }

  
  
  
  
  
  const VIEW_KEY = 'tois_tree_view', HOMEV = { rot: 0, zoom: 1, x: 0, y: 0 }
  let V = Object.assign({}, HOMEV); try { const j = JSON.parse(localStorage.getItem(VIEW_KEY) || 'null'); if (j && isFinite(j.rot) && isFinite(j.zoom)) V = Object.assign({}, HOMEV, j) } catch (_) {}
  const VIEW_BAR = '<div class="tr-view" role="toolbar" aria-label="turn and zoom the tree">' +
    [['turn', -15, '⟲', 'turn the tree left'], ['turn', 15, '⟳', 'turn the tree right'], ['zoom', 1.2, '＋', 'zoom in'], ['zoom', 1 / 1.2, '－', 'zoom out'], ['home', 0, '⌂', 'the tree back home: upright, whole']]
      .map(([v, n, g, l]) => '<button class="tr-vb" data-view="' + v + '" data-n="' + n + '" aria-label="' + l + '" title="' + l + '">' + g + '</button>').join('') + '</div>'
  function applyView () {
    const w = host && host.querySelector('.tr-world'); if (!w) return
    V.zoom = Math.min(3, Math.max(0.5, V.zoom)); V.rot = ((V.rot % 360) + 540) % 360 - 180
    w.style.setProperty('--rot', V.rot + 'deg')
    w.style.transform = 'translate(' + V.x + 'px,' + V.y + 'px) rotate(' + V.rot + 'deg) scale(' + V.zoom + ')'
    try { localStorage.setItem(VIEW_KEY, JSON.stringify(V)) } catch (_) {}
  }
  function viewBy (v, n) { if (v === 'turn') V.rot += n; else if (v === 'zoom') V.zoom *= n; else if (v === 'move') { V.x += n[0]; V.y += n[1] } else V = Object.assign({}, HOMEV); applyView() }
  function wireView () {
    let drag = null
    host.addEventListener('pointerdown', e => { if (e.button !== 0 || e.target.closest('button')) return; drag = { x: e.clientX, y: e.clientY, moved: false, shift: e.shiftKey }; host.setPointerCapture(e.pointerId) })
    host.addEventListener('pointermove', e => {
      if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return
      drag.moved = true; drag.x = e.clientX; drag.y = e.clientY
      if (drag.shift) viewBy('move', [dx, dy]); else viewBy('turn', dx * 0.3)
    })
    host.addEventListener('pointerup', () => { drag = null })
    host.addEventListener('wheel', e => { e.preventDefault(); viewBy('zoom', Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))) }, { passive: false })
    host.addEventListener('keydown', e => {
      if (e.target.closest('input, textarea')) return
      const k = e.key, m = e.shiftKey ? 40 : 0
      if (k === 'ArrowLeft') viewBy(m ? 'move' : 'turn', m ? [-m, 0] : -10); else if (k === 'ArrowRight') viewBy(m ? 'move' : 'turn', m ? [m, 0] : 10)
      else if (k === 'ArrowUp' && m) viewBy('move', [0, -m]); else if (k === 'ArrowDown' && m) viewBy('move', [0, m])
      else if (k === '+' || k === '=') viewBy('zoom', 1.2); else if (k === '-' || k === '_') viewBy('zoom', 1 / 1.2); else if (k === '0') viewBy('home'); else return
      e.preventDefault()
    })
  }

  
  const pathOf = id => svg && svg.querySelector('.tr-branch[data-b="' + id + '"]')
  const trunkPath = () => svg && svg.querySelector('.tr-trunk')
  function legs (from, to) {   
    const L = []
    if (from === 'human') L.push([trunkPath(), false]); else if (pathOf(from)) L.push([pathOf(from), true])
    if (to === 'human') L.push([trunkPath(), true]); else if (pathOf(to)) L.push([pathOf(to), false])
    return L.filter(l => l[0])
  }
  function bead (from, to, kind) {
    if (!svg || !card || !card.isConnected) return
    const g = svg.querySelector('.tr-beads'), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
    c.setAttribute('r', '13'); c.setAttribute('class', 'tr-bead ' + (kind || '')); g.appendChild(c)
    const L = legs(from, to); let i = 0, t0 = performance.now(); const MS = 700
    ;[from, to].forEach(id => { const tip = host.querySelector('.tr-tip[data-b="' + id + '"]'); if (tip) { tip.classList.add('lit'); setTimeout(() => tip.classList.remove('lit'), 2400) } })
    const step = now => {
      if (i >= L.length) { c.remove(); return }
      const [p, rev] = L[i], len = p.getTotalLength(), k = Math.min(1, (now - t0) / MS), pt = p.getPointAtLength((rev ? 1 - k : k) * len)
      c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y)
      if (k >= 1) { i++; t0 = now }
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }
  const nameOf = id => id === 'human' ? 'you' : ((BOTS.find(b => b.id === id) || {}).name || id)
  
  
  
  const FLOW = [], WANTS = []
  function light (from, to, kind, text) {
    if (host && !host.hidden) { bead(from, to, kind); if (text) say(text) }
    FLOW.forEach(f => { try { f({ from, to, kind, text }) } catch (_) {} })
  }
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  function watch () {
    if (window.__toisTreeWatch) return
    const listens = (() => { try { return typeof ozConferRing === 'function' } catch (_) { return false } })()   
    if (listens) {
      window.addEventListener('oz-confer', e => { const d = (e && e.detail) || {}; try {
        if (d.phase === 'ask') light(d.from, d.to, 'ask', '🤝 ' + nameOf(d.from) + ' asks ' + nameOf(d.to))
        else if (d.phase === 'answer') light(d.to, d.from, 'back', '↩ ' + nameOf(d.to) + ' answers ' + nameOf(d.from))
        else if (d.phase === 'fail') light(d.to, d.from, 'err', '✗ ' + nameOf(d.to) + ' could not answer ' + nameOf(d.from) + (d.error ? ': ' + String(d.error).slice(0, 80) : ''))
      } catch (_) {} })
    } else if (typeof window.confer === 'function') {   
      const orig = window.confer
      window.confer = async function (fromId, toId) {
        try { light(fromId, toId, 'ask', '🤝 ' + nameOf(fromId) + ' asks ' + nameOf(toId)) } catch (_) {}
        const r = await orig.apply(this, arguments)
        try { light(toId, fromId, (r && r.error) ? 'err' : 'back', (r && r.error ? '✗ ' : '↩ ') + nameOf(toId) + ' answers ' + nameOf(fromId)) } catch (_) {}
        return r
      }
    }
    
    
    const turns = !!(window.OZ_DOCK && typeof window.OZ_DOCK.into === 'function')
    if (turns) window.addEventListener('oz-turn', e => { const d = (e && e.detail) || {}; try { if (d.bot) light('human', d.bot, 'you', '🌱 you → ' + nameOf(d.bot)) } catch (_) {} })
    else if (typeof window.conduct === 'function') {
      const origC = window.conduct
      window.conduct = function (agentId, text, ui, signal, src) {
        try { if (!src || src === 'human') light('human', agentId, 'you', '🌱 you → ' + nameOf(agentId)) } catch (_) {}
        return origC.apply(this, arguments)
      }
    }
    
    window.addEventListener('oz-wants', e => { const d = (e && e.detail) || {}; PAGE_WANT = { n: Number(d.wants) || 0, who: String(d.who || ''), why: String(d.why || '') }; wants(false) })
    window.__toisTreeWatch = (listens ? 'events' : 'wrap') + (turns ? '+turns' : '')
  }
  window.TOIS_TREE = { bead, say, bots: () => BOTS.map(b => b.id), view: () => Object.assign({}, V), viewBy, light }
  
  const talk = id => { const b = BOTS.find(x => x.id === id); if (!b) return; if (b.bot) { try { window.TOIS_APPS && window.TOIS_APPS.allow && window.TOIS_APPS.allow(b.id) } catch (_) {} try { window.toggleAgent && window.toggleAgent(b.id, true) } catch (_) {} } else openApp(b.app) }
  const openOf = id => { const b = BOTS.find(x => x.id === id); if (!b) return; if (b.card) openCard(b.card); else openApp(b.app) }
  window.TOIS_LEAVES = { BOTS, READ, nameOf, talk, openOf, light, faceOf, voice: { william: voiceWilliam, leonardo: leoPage }, onFlow: f => FLOW.push(f), onWants: f => WANTS.push(f) }   

  
  let tick = null
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let PAGE_WANT = { n: 0, who: '', why: '' }, AIM = null
  async function wants (fromTick) {
    if (!card || !card.isConnected) return
    if (fromTick !== false) { try { const j = JSON.parse(await inv('fetch_page', { url: 'http://127.0.0.1:8793/attention' })); AIM = j && j.on ? j : null } catch (_) { AIM = null } }
    const by = w => BOTS.find(x => x.id === String(w || '').toLowerCase() || x.name.toLowerCase() === String(w || '').toLowerCase())
    let b = null, words = ''
    if (PAGE_WANT.n > 0 && by(PAGE_WANT.who)) { b = by(PAGE_WANT.who); words = b.name + (PAGE_WANT.why === 'done' ? ' finished something for you' : ' needs your OK') + (PAGE_WANT.n > 1 ? ' (' + PAGE_WANT.n + ' waiting)' : '') }
    else if (AIM) { b = by(AIM.who) || BOTS.find(x => x.id === 'william'); words = AIM.words || (b.name + ' wants you') }
    host.querySelectorAll('.tr-tip').forEach(t => { t.classList.remove('wants'); t.removeAttribute('title') })
    if (b) { const tip = host.querySelector('.tr-tip[data-b="' + b.id + '"]'); if (tip) { tip.classList.add('wants'); tip.setAttribute('title', words) } }
    WANTS.forEach(f => { try { f(b ? b.id : null, words) } catch (_) {} })
  }


  window.CARD_BUILDERS = window.CARD_BUILDERS || {}
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const HOME_KEY = 'tois_home_view'
  window.CARD_BUILDERS.tree = function buildTree () {
    const body = document.createElement('div'); body.className = 'ts-home'
    body.innerHTML = '<div class="ts-switch" role="group" aria-label="the home view"><button class="ts-key" data-home="lounge" aria-pressed="false">🛋 lounge</button><button class="ts-key" data-home="tree" aria-pressed="false">🌳 tree</button></div>' +
      '<button class="ts-key ts-done" data-done="1" hidden aria-label="done: back to the lounge (Esc)">◀ the lounge</button>'
    host = document.createElement('div'); host.className = 'tr-host'; host.setAttribute('role', 'region'); host.setAttribute('aria-label', 'the tree: your six bots and their recent work')
    const mapEl = document.createElement('div'); mapEl.className = 'mm-host'; mapEl.setAttribute('role', 'region'); mapEl.setAttribute('aria-label', 'the map: you, your six bots, the routes between them, and their recent work')
    const lgEl = document.createElement('div'); lgEl.className = 'lg-host'; lgEl.setAttribute('role', 'region'); lgEl.setAttribute('aria-label', 'the lounge: your bots, the fire, and the coffee table with the mind map')
    body.appendChild(host); body.appendChild(lgEl); body.appendChild(mapEl)
    card = window.makeCard({ id: 'tree', icon: '🛋', title: 'TOIS', skin: 'p-tree', body, bottom: false })
    host.tabIndex = 0   
    host.addEventListener('click', onClick)
    paint(); wireView(); watch()
    if (window.TOIS_MAP) window.TOIS_MAP.mount(mapEl); else mapEl.textContent = 'the map did not load (cards/tree/map.js)'
    const done = body.querySelector('.ts-done')
    const hud = (open, closerOn) => {   
      body.classList.toggle('hud', !!open); done.hidden = !open
      if (open) { if (window.TOIS_MAP) { window.TOIS_MAP.repaint(); if (closerOn) setTimeout(() => window.TOIS_MAP.closer(closerOn), 60) } setTimeout(() => { try { mapEl.focus({ preventScroll: true }) } catch (_) {} }, 80) }
      else if (window.TOIS_MAP && window.TOIS_MAP.near()) window.TOIS_MAP.back()   
    }
    if (window.TOIS_LOUNGE) window.TOIS_LOUNGE.mount(lgEl, hud); else lgEl.textContent = 'the lounge did not load (cards/tree/lounge.js)'
    const show = v => { const t = v === 'tree'
      if (t && window.TOIS_LOUNGE && window.TOIS_LOUNGE.isOpen()) window.TOIS_LOUNGE.close()
      body.classList.toggle('lounge', !t); host.hidden = !t; lgEl.hidden = t; mapEl.hidden = t
      body.querySelectorAll('.ts-switch .ts-key').forEach(k => k.setAttribute('aria-pressed', String(k.dataset.home === (t ? 'tree' : 'lounge'))))
      try { localStorage.setItem(HOME_KEY, t ? 'tree' : 'lounge') } catch (_) {} }
    body.querySelector('.ts-switch').addEventListener('click', e => { const k = e.target.closest('[data-home]'); if (k) show(k.dataset.home) })
    done.addEventListener('click', () => window.TOIS_LOUNGE && window.TOIS_LOUNGE.close())
    
    body.addEventListener('click', e => { const h = e.target.closest('.mm-vb[data-view="home"]'); if (h && body.classList.contains('hud') && window.TOIS_MAP && !window.TOIS_MAP.near()) { e.stopPropagation(); window.TOIS_LOUNGE.close() } }, true)
    body.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && body.classList.contains('hud') && window.TOIS_MAP && !window.TOIS_MAP.near()) { e.preventDefault(); window.TOIS_LOUNGE.close() } })
    let v0 = 'lounge'; try { v0 = localStorage.getItem(HOME_KEY) || 'lounge' } catch (_) {}
    show(v0 === 'tree' ? 'tree' : 'lounge')
    clearInterval(tick); tick = setInterval(wants, 20000); wants()
    return card
  }
})()
