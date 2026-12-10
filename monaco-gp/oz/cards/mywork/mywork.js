
















;(function () {
  'use strict'
  const FILE = 'cubby/my-work.json'
  
  
  
  const CLASSES = window.CUBBY_BOOK_MAKER ? window.CUBBY_BOOK_MAKER.live : [   
    { slug: 'web101', name: 'WEB-101', site: 'https://example.com/' },
    { slug: 'cs101',   name: 'CS-101',   site: '' },
  ]
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const core = () => (window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)) || null
  const inv = (cmd, args) => { const c = core(); if (!c || !c.invoke) return Promise.reject(new Error('this needs the app (no native hands in a browser)')); return c.invoke(cmd, args || {}) }
  const tidy = p => String(p || '').replace(/^\/Users\/[^/]+/, '~')
  const clsName = slug => (CLASSES.find(c => c.slug === slug) || {}).name || slug

  
  function pile () {
    try { const f = window.SANDBOX && window.SANDBOX[FILE]; const j = f && f.data ? JSON.parse(f.data) : null; return (j && Array.isArray(j.work)) ? j.work : [] } catch (_) { return [] }
  }
  function savePile (work) {
    const body = { _: 'Cubby\'s my-work pile (cards/mywork/mywork.js): links to their turned-in work, never copies. Written by their hand only. Scores live in the bear\'s marks.', work }
    window.SANDBOX[FILE] = { kind: 'text', ext: 'json', mime: 'application/json', data: JSON.stringify(body, null, 1) }
  }

  
  const bear = {}
  async function bearFor (slug) {
    if (bear[slug]) return bear[slug]
    const get = async n => { try { const r = await fetch('cards/bear/book/' + n, { cache: 'no-store' }); return r.ok ? r.json() : null } catch (_) { return null } }
    const [pack, marks] = await Promise.all([get('pack-' + slug + '.json'), get('marks-' + slug + '.json')])
    bear[slug] = { items: ((pack && pack.items) || []).filter(i => i.kind === 'assignment' || i.kind === 'lab'), marks: marks || {} }
    
    
    
    
    
    bear[slug].rows = {}
    try {
      const B = window.CUBBY_BEAR_BOOK && await window.CUBBY_BEAR_BOOK()
      if (B && typeof B.markRow === 'function') {
        const got = await Promise.all(bear[slug].items.map(i => B.markRow(i.title)))
        bear[slug].items.forEach((i, n) => { if (got[n]) bear[slug].rows[i.title] = got[n] })
      } else console.warn('my work: this book has no markRow on __book() (older than 0zdeck d63ca9f): take a fresh copy of the bear')
    } catch (e) { console.warn('my work: the bear\'s marks did not load: ' + (e && e.message)) }
    return bear[slug]
  }
  function markLine (slug, title) {
    
    const m = (bear[slug] && bear[slug].rows && bear[slug].rows[title]) || null
    if (!m) return ''
    return [m.score != null && m.of != null ? m.score + ' / ' + m.of : '', m.submitted ? 'turned in ' + m.submitted : (m.done ? 'done' : 'not turned in yet'), m.due ? 'due ' + m.due : ''].filter(Boolean).join(' · ')
  }

  
  async function kindOf (p) {
    try { await inv('fs_list', { path: p }); return 'folder' } catch (_) {}
    const dir = p.replace(/\/[^/]+\/?$/, ''), name = p.split('/').filter(Boolean).pop()
    try { const l = await inv('fs_list', { path: dir }); if ((l || []).some(e => e.name === name)) return 'file' } catch (_) {}
    return ''
  }
  
  const TEXT = /\.(html?|css|js|json|txt|svg|md|xml)$/i
  async function walk (root, rel, depth, out) {
    if (out.length >= 80 || depth > 4) return out
    let list = []; try { list = await inv('fs_list', { path: root + (rel ? '/' + rel : '') }) } catch (_) { return out }
    for (const e of list || []) {
      if (e.hidden || e.name === 'node_modules') continue
      const r = rel ? rel + '/' + e.name : e.name
      if (e.kind === 'dir') await walk(root, r, depth + 1, out)
      else out.push({ rel: r, text: TEXT.test(e.name) })
    }
    return out
  }
  
  
  
  const norm = t => String(t || '').replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').replace(/\s+$/, '')
  const looks404 = t => /<title>[^<]*(404|not found)[^<]*<\/title>/i.test(String(t || '')) || /^\s*(404|not found)\b/i.test(String(t || ''))
  async function liveCheck (w) {
    if (!w.url) return { line: 'no live address on this link: nothing to compare.' }
    const base = w.url.replace(/\/?$/, '/')
    const files = w.kind === 'folder' ? (await walk(w.path, '', 0, [])) : [{ rel: '', text: TEXT.test(w.path) }]
    const text = files.filter(f => f.text), pics = files.length - text.length
    if (!text.length) return { line: 'nothing to compare: no html, css or js in ' + tidy(w.path) + '.' }
    const same = [], diff = [], gone = []
    for (const f of text) {
      const local = norm((await inv('fs_read', { path: w.kind === 'folder' ? w.path + '/' + f.rel : w.path }).catch(() => ({}))).text)
      const url = w.kind === 'folder' ? base + f.rel.split('/').map(encodeURIComponent).join('/') : w.url
      let live = null; try { live = await inv('fetch_page', { url }) } catch (_) { live = null }
      
      if (live == null || (!norm(live) && local) || (looks404(live) && !looks404(local))) gone.push(f.rel || url)
      else if (norm(live) === local) same.push(f.rel || url)
      else diff.push(f.rel || url)
    }
    const dead = gone.length === text.length
    const line = dead ? '✗ dead link: none of the ' + text.length + ' files is live at ' + base + ' (a dead link is a zero)'
      : (!diff.length && !gone.length) ? '✓ live matches your folder (' + same.length + (same.length === 1 ? ' file' : ' files') + (pics ? '; ' + pics + ' pictures not compared' : '') + ')'
      : diff.length + gone.length + ' of ' + text.length + ' differ from your folder' + (pics ? ' (' + pics + ' pictures not compared)' : '')
    return { line, same, diff, gone, dead, base }
  }
  const checkText = r => r.line + (r.diff && r.diff.length ? '\nnot the same live: ' + r.diff.join(' · ') : '') + (r.gone && r.gone.length && !r.dead ? '\nnot live (404): ' + r.gone.join(' · ') : '')

  
  let card = null, view = 'all', nowSel = '', tick = null
  function row (w) {
    const title = w.item || 'the whole class'
    return '<div class="mw-row" data-id="' + esc(w.id) + '">' +
      '<div class="mw-what">' + esc(title) + '<span class="mw-chip">' + esc(clsName(w.cls)) + '</span></div>' +
      (w.item && markLine(w.cls, w.item) ? '<div class="mw-mark">' + esc(markLine(w.cls, w.item)) + '</div>' : '') +
      '<div class="mw-path">' + (w.kind === 'folder' ? '📁 ' : '📄 ') + esc(tidy(w.path)) + (w.url ? '<br>🌐 ' + esc(w.url) : '') + '</div>' +
      (w.note ? '<div class="mw-mark">' + esc(w.note) + '</div>' : '') +
      '<div class="mw-btns">' +
        '<button class="mw-act" data-do="open" aria-label="open ' + esc(title) + ' in its own app">open</button>' +
        '<button class="mw-act" data-do="finder" aria-label="show ' + esc(title) + ' in Finder">show in Finder</button>' +
        (w.kind === 'folder' ? '<button class="mw-act" data-do="list" aria-label="list what is in ' + esc(title) + '">what\'s in it</button>' : '') +
        (w.url ? '<button class="mw-act yes" data-do="check" aria-label="check ' + esc(title) + ' live against the folder">check live</button>' : '') +
        '<button class="mw-act" data-do="unlink" aria-label="unlink ' + esc(title) + ' (the files stay)">unlink</button>' +
      '</div><div class="mw-out" aria-live="polite"></div></div>'
  }
  const byDue = (a, b) => String(a.cls).localeCompare(String(b.cls)) || String((itemOf(a) || {}).due || '9999').localeCompare(String((itemOf(b) || {}).due || '9999'))
  function itemOf (w) { return ((bear[w.cls] && bear[w.cls].items) || []).find(i => i.title === w.item) || null }
  function selectedInBear () {
    try { const f = document.querySelector('.card[data-card="bear"] iframe.app-frame'); const b = f && f.contentWindow.__book && f.contentWindow.__book()
      const k = b && b.ui && b.ui.sel; const c = k && b.byKey && b.byKey[k] && b.byKey[k].card; return c ? { id: c.id, title: c.title } : null } catch (_) { return null } }
  function paint () {
    if (!card || !card.isConnected) return
    const host = card.querySelector('.mw-host'); if (!host) return
    const work = pile().slice().sort(byDue)
    let h = '<div class="mw-mode" role="group" aria-label="sort my work">' +
      '<button class="mw-pick" data-view="all" aria-pressed="' + (view === 'all') + '">all of it</button>' +
      '<button class="mw-pick" data-view="class" aria-pressed="' + (view === 'class') + '">by class</button></div>'
    const sel = selectedInBear()
    if (sel) {   
      const mine = work.filter(w => w.card === sel.id || w.item === sel.title)
      h += '<div class="mw-now"><div class="mw-lbl">open in the bear now</div><div class="mw-what">' + esc(sel.title) + '</div>' +
        (mine.length ? mine.map(row).join('') : '<div class="mw-empty">nothing linked to this one yet</div>') + '</div>'
    }
    if (!work.length) h += '<div class="mw-card"><div class="mw-empty">nothing linked yet. Link a folder or a file below: it stays where it lives.</div></div>'
    else if (view === 'all') h += '<h2>all of it · ' + work.length + '</h2><div class="mw-card">' + work.map(row).join('') + '</div>'
    else CLASSES.forEach(c => { const mine = work.filter(w => w.cls === c.slug)
      h += '<h2>' + esc(c.name) + ' · ' + mine.length + '</h2><div class="mw-card">' + (mine.length ? mine.map(row).join('') : '<div class="mw-empty">nothing linked for ' + esc(c.name) + ' yet</div>') + '</div>' })
    h += '<h2>link work</h2><div class="mw-card"><details class="mw-add"' + (work.length ? '' : ' open') + '><summary>＋ link a folder or a file</summary><div class="mw-form">' +
      '<label>class<select data-f="cls">' + CLASSES.map(c => '<option value="' + c.slug + '">' + esc(c.name) + '</option>').join('') + '</select></label>' +
      '<label>assignment<select data-f="item"></select></label>' +
      '<label>the folder or file<span class="mw-pathrow"><input data-f="path" placeholder="~/Documents/school/my-site" aria-label="the path of the folder or file"><button class="mw-act" data-do="pick" type="button">choose a folder…</button></span></label>' +
      '<label>live address (optional)<input data-f="url" placeholder="https://example.com/lotto/" aria-label="the live address, if it is on the web"></label>' +
      '<label>note (optional: what you submitted, the teacher\'s comment)<input data-f="note" aria-label="a note"></label>' +
      '<div class="mw-btns"><button class="mw-act yes" data-do="link" type="button">link it</button></div><div class="mw-out" aria-live="polite"></div></div></details></div>'
    
    const keep = {}; host.querySelectorAll('[data-f]').forEach(el => { keep[el.dataset.f] = el.value })
    const wasOpen = !!host.querySelector('details.mw-add[open]')
    host.innerHTML = h
    const f = n => host.querySelector('[data-f="' + n + '"]')
    if (keep.cls) f('cls').value = keep.cls
    fillItems(host, keep.item); ['path', 'url', 'note'].forEach(n => { if (keep[n]) f(n).value = keep[n] })
    if (wasOpen) host.querySelector('details.mw-add').open = true
  }
  function fillItems (host, want) {
    const cls = host.querySelector('[data-f="cls"]').value, sel = host.querySelector('[data-f="item"]')
    const items = (bear[cls] && bear[cls].items) || []
    sel.innerHTML = '<option value="">the whole class (its site, a project folder)</option>' + items.map(i => '<option value="' + esc(i.title) + '">' + esc(i.title) + '</option>').join('')
    if (want != null) sel.value = want
    const url = host.querySelector('[data-f="url"]'), c = CLASSES.find(x => x.slug === cls)
    if (url && !url.value && c && c.site) url.placeholder = c.site + '…'
  }
  async function onClick (e) {
    const b = e.target.closest('button'); if (!b || !card) return
    if (b.dataset.view) { view = b.dataset.view; paint(); return }
    const rowEl = b.closest('.mw-row'), out = (rowEl || b.closest('.mw-form') || card).querySelector('.mw-out')
    const say = (t, box) => { if (out) { out.textContent = t; out.classList.toggle('box', !!box) } }
    const w = rowEl ? pile().find(x => x.id === rowEl.dataset.id) : null
    try {
      if (b.dataset.do === 'open' && w) { await inv('fs_open_native', { path: w.path }); say('opened ' + tidy(w.path)) }
      if (b.dataset.do === 'finder' && w) { await inv('fs_reveal', { path: w.path }); say('shown in Finder') }
      if (b.dataset.do === 'list' && w) { const l = await inv('fs_list', { path: w.path }); say((l || []).filter(x => !x.hidden).map(x => (x.kind === 'dir' ? '📁 ' : '') + x.name).join('\n') || '(empty)', true) }
      if (b.dataset.do === 'check' && w) { say('checking live, file by file…'); say(checkText(await liveCheck(w)), true) }
      if (b.dataset.do === 'unlink' && w) {
        if (!window.confirm('Unlink "' + (w.item || 'the whole class') + '"?\n\nOnly the link goes. Your files stay where they are: ' + tidy(w.path))) return
        savePile(pile().filter(x => x.id !== w.id)); paint() }
      if (b.dataset.do === 'pick') { const p = await inv('fs_pick_folder', { prompt: 'the folder you turned in' }); if (p) { card.querySelector('[data-f="path"]').value = p; say('') } }
      if (b.dataset.do === 'link') {
        const v = n => (card.querySelector('[data-f="' + n + '"]').value || '').trim()
        let path = v('path'); if (!path) return say('first, the folder or file: choose it, or paste its path.')
        const kind = await kindOf(path); if (!kind) return say('nothing is at ' + path + '. Check the path (it must be inside your home folder).')
        const cls = v('cls'), item = v('item'), it = ((bear[cls] && bear[cls].items) || []).find(i => i.title === item)
        const url = v('url'); if (url && !/^https?:\/\//.test(url)) return say('the live address starts with https://')
        const rec = { id: 'w' + Date.now().toString(36), cls, item, card: it ? it.card || '' : '', path, kind, url, note: v('note'), at: new Date().toISOString() }
        savePile(pile().concat([rec]))
        ;['path', 'url', 'note'].forEach(n => { card.querySelector('[data-f="' + n + '"]').value = '' })
        paint()
      }
    } catch (err) { say('✗ ' + ((err && err.message) || err)) }
  }

  window.CARD_BUILDERS = window.CARD_BUILDERS || {}
  window.CARD_BUILDERS.mywork = function buildMyWork () {
    const body = document.createElement('div'); body.className = 'mw-host'; body.setAttribute('role', 'region'); body.setAttribute('aria-label', 'my work: what you turned in, linked where it lives')
    card = window.makeCard({ id: 'mywork', icon: '🎒', title: 'MY WORK', skin: 'p-mywork', body, bottom: false })
    body.addEventListener('click', onClick)
    body.addEventListener('change', e => { if (e.target.matches('[data-f="cls"]')) fillItems(body) })
    Promise.resolve(window.OZ_FS && window.OZ_FS.ready).then(() => Promise.all(CLASSES.map(c => bearFor(c.slug)))).then(paint)
    paint()
    
    
    
    if (!window.__mwBookHeard) { window.__mwBookHeard = true
      window.addEventListener('cubby-book', () => { Object.keys(bear).forEach(k => delete bear[k]); Promise.all(CLASSES.map(c => bearFor(c.slug))).then(() => { if (card && card.isConnected) paint() }) }) }
    clearInterval(tick); tick = setInterval(() => {   
      if (!card || !card.isConnected) return
      const s = selectedInBear(), k = s ? s.id : ''
      if (k !== nowSel && !card.querySelector('details.mw-add[open] input:focus, details.mw-add[open] select:focus')) { nowSel = k; paint() }
    }, 1000)
    return card
  }

  
  
  
  
  window.CUBBY_WORK_FOR = (cardId, title) => pile().filter(w => (cardId && w.card === cardId) || (title && w.item === title))
    .map(w => ({ path: tidy(w.path), kind: w.kind, url: w.url || '', note: w.note || '', mark: w.item ? markLine(w.cls, w.item) : '' }))

  
  const MT = window.makeTool; if (!MT) return
  const pileBack = () => 'the pile holds ' + pile().length + ' link(s) (sandbox ' + FILE + ', read only here)'
  const words = s => String(s || '').toLowerCase().split(/\s+/).filter(Boolean)
  const pickWork = q => { const ws = words(q); return pile().filter(w => { const t = (w.item + ' ' + clsName(w.cls) + ' ' + w.path + ' ' + w.url).toLowerCase(); return ws.every(x => t.indexOf(x) >= 0) }) }

  MT({ id: 'my_work_list', need: 'optional: cls', card: 'mywork', klass: 'read', readback: pileBack,
    blurb: 'list their turned-in work: every linked folder and file, its assignment, its score and turned-in date (from the bear\'s marks), its live address.',
    clue: `list what they linked as turned in (the my-work pile).
template: { "tool": "my_work_list" } · { "tool": "my_work_list", "cls": "web101" }
- "cls": optional, web101 or cs101. Left out, both.
- read only: it never links, unlinks or opens anything. Linking is their hand, on the MY WORK card.`,
    strike: async call => {
      await Promise.all(CLASSES.map(c => bearFor(c.slug)))
      const want = String((call && call.cls) || '').toLowerCase().replace(/[^a-z0-9]/g, '')
      const work = pile().filter(w => !want || w.cls === want).sort(byDue)
      if (!work.length) return 'my_work_list: nothing linked' + (want ? ' for ' + clsName(want) : '') + ' yet. They link work on the MY WORK card (＋ link a folder or a file).'
      return 'my_work_list: ' + work.length + ' link(s)\n' + work.map(w => '- ' + (w.item || 'the whole class') + ' · ' + clsName(w.cls) +
        (w.item && markLine(w.cls, w.item) ? ' · ' + markLine(w.cls, w.item) : '') + '\n  ' + w.kind + ': ' + tidy(w.path) + (w.url ? '\n  live: ' + w.url : '') + (w.note ? '\n  note: ' + w.note : '')).join('\n')
    } })

  MT({ id: 'live_check', need: 'required: work', card: 'mywork', klass: 'read', readback: pileBack,
    blurb: 'check a linked folder against its live site, file by file: "live matches your folder", or which files differ or are not live. reads both, changes nothing.',
    clue: `compare one linked folder (or file) with its live address, file by file.
template: { "tool": "live_check", "work": "lotto" }
- "work": words that pick ONE link from the pile (the assignment, the folder name). my_work_list names them.
- it only reads: the folder on disk and the live site. The upload stays their hand: nothing goes live without their word.`,
    strike: async call => {
      const hits = pickWork(call && (call.work || call.q))
      if (!hits.length) return 'live_check: no linked work matches "' + ((call && call.work) || '') + '". my_work_list names what is linked.'
      if (hits.length > 1) return 'live_check: "' + call.work + '" matches ' + hits.length + ': ' + hits.map(w => (w.item || 'the whole class') + ' (' + tidy(w.path) + ')').join(' · ') + '. Say which.'
      const w = hits[0]
      return 'live_check: ' + (w.item || 'the whole class') + ' · ' + tidy(w.path) + (w.url ? ' ↔ ' + w.url : '') + '\n' + checkText(await liveCheck(w))
    } })
})()
