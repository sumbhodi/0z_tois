



















;(function () {
  'use strict'
  const MT = window.makeTool; if (!MT) return

  
  
  
  
  
  
  const HOME = () => String(window.CUBBY_BOOK_HOME || 'fall26')
  const BOOK_EDIT = a => (window.CUBBY_BOOK_MAKER ? window.CUBBY_BOOK_MAKER.bookEdit(a) : inv('book_edit', a))
  let book = null
  function loadBook () {
    if (book) return book
    book = new Promise((resolve, reject) => {
      const f = document.createElement('iframe')
      
      f.src = 'cards/bear/book/' + HOME() + '.html'; f.title = 'the bear, read by Sakha'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1
      f.style.cssText = 'position:absolute;width:1px;height:1px;left:-9999px;border:0'
      let tries = 0
      const look = () => {
        let B = null; try { B = f.contentWindow && f.contentWindow.__book && f.contentWindow.__book() } catch (_) {}
        
        
        
        
        if (B && B.DATA && typeof B.findSearch !== 'function') { book = null; f.remove(); return reject(new Error('this book has no findSearch on __book() (older than 0zdeck d4689ab): take a fresh one-time copy of the bear')) }
        if (B && B.DATA) return resolve({ B, F: bearFind(B.findSearch) })
        if (++tries > 100) { book = null; f.remove(); return reject(new Error(window.CUBBY_BOOK_MAKER && !window.CUBBY_BOOK_MAKER.count() ? 'there are no classes in the book yet: the student adds one with "add a class" in the bear card' : 'the book did not load (cards/bear/book/' + HOME() + '.html): is this Cubby, packed with its book?')) }
        setTimeout(look, 100)
      }
      f.addEventListener('load', look); f.addEventListener('error', () => { book = null; reject(new Error('no book at cards/bear/book/')) })
      document.body.appendChild(f)
    })
    return book
  }
  
  window.CUBBY_BEAR_BOOK = () => loadBook().then(o => o.B)
  
  window.addEventListener('cubby-book', () => { book = null; packs = null; document.querySelectorAll('iframe[title="the bear, read by Sakha"]').forEach(f => f.remove()) })
  
  
  
  
  const classBooks = {}
  function loadClassBook (slug) {
    if (!/^[a-z0-9]+$/.test(String(slug || ''))) return Promise.reject(new Error('no class "' + slug + '"'))
    if (classBooks[slug]) return classBooks[slug]
    classBooks[slug] = new Promise((resolve, reject) => {
      const f = document.createElement('iframe')
      f.src = 'cards/bear/book/' + slug + '.html'; f.title = 'the bear, read by Sakha'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1
      f.style.cssText = 'position:absolute;width:1px;height:1px;left:-9999px;border:0'
      let tries = 0
      const look = () => {
        let B = null; try { B = f.contentWindow && f.contentWindow.__book && f.contentWindow.__book() } catch (_) {}
        if (B && B.DATA) return resolve(B)
        if (++tries > 100) { delete classBooks[slug]; f.remove(); return reject(new Error('the ' + slug + ' book did not load')) }
        setTimeout(look, 100)
      }
      f.addEventListener('load', look); f.addEventListener('error', () => { delete classBooks[slug]; reject(new Error('no ' + slug + ' book')) })
      document.body.appendChild(f)
    })
    return classBooks[slug]
  }
  window.addEventListener('cubby-book', () => { Object.keys(classBooks).forEach(k => delete classBooks[k]) })
  const TCAP = 30000   
  const pageLines = (text, from0) => {
    const lines = String(text || '').split('\n'), from = Math.max(0, Math.min(lines.length, parseInt(from0 || 0, 10) || 0))
    let n = from, used = 0; while (n < lines.length && used + lines[n].length + 1 <= TCAP) { used += lines[n].length + 1; n++ }
    return (from ? '(from line ' + from + ' of ' + lines.length + ')\n' : '') + lines.slice(from, n).join('\n') +
      (n < lines.length ? '\n… CUT at line ' + n + ' of ' + lines.length + ': call again with "from": ' + n + ' for the rest.' : '')
  }
  
  
  
  
  
  
  
  const CARRY = 'cubby/bear-app-marks.json', RECEIPT = 'cubby/bear-app-marks.receipt.txt'
  async function carryOnce () {
    try {
      await Promise.resolve(window.OZ_FS && window.OZ_FS.ready)
      const S = window.SANDBOX || {}
      if (!S[CARRY] || S[RECEIPT]) return
      const j = JSON.parse(S[CARRY].data || '{}'), rows = Array.isArray(j.rows) ? j.rows : []
      const { B } = await loadBook()
      if (typeof B.markSet !== 'function') return
      const say = v => v ? (v.status || 'open') + (v.score !== undefined && String(v.score) !== '' ? ' ' + v.score + (v.of ? '/' + v.of : '') : '') : 'open'
      const L = [], n = { set: 0, kept: 0, skip: 0 }
      for (const r of rows) {
        const e = B.byKey[r.key]
        if (!e) { n.skip++; L.push('- no row in Cubby\'s book: ' + r.cls + ' ' + r.key); continue }
        const cur = B.store[r.key]
        if (cur && (cur.status === 'done' || cur.status === 'turned')) { n.kept++; continue }
        if (B.entries.filter(x => x.title === e.title).length > 1) { n.skip++; L.push('- skipped, two rows share the title "' + e.title + '": ' + r.key); continue }
        const m = { done: true }
        if (String(r.score || '').trim()) { m.score = r.score; if (String(r.of || '').trim()) m.of = r.of }
        const before = say(cur), got = B.markSet(e.title, m)
        if (!got) { n.skip++; L.push('- markSet found no row for "' + e.title + '" (' + r.key + ')'); continue }
        n.set++; L.push('- ' + r.cls + ' · ' + e.title + ': ' + before + ' → ' + say(got) + (r.status === 'turned' ? '  (the app said "turned in, not graded"; markSet marks it done)' : ''))
      }
      const data = 'THE CARRY, ' + new Date().toISOString() + ' (cards/bear/bear-tools.js carryOnce): the bear app\'s marks into Cubby, once.\n' +
        rows.length + ' rows in the app (done or turned) · ' + n.set + ' set in Cubby · ' + n.kept + ' Cubby already had done (left as Cubby had them) · ' + n.skip + ' skipped\n\n' + L.join('\n') + '\n'
      window.SANDBOX[RECEIPT] = { kind: 'text', ext: 'txt', mime: 'text/plain', data }
      if (n.set) { const f = document.querySelector('.card[data-card="bear"] iframe.app-frame'); try { f && f.contentWindow.location.reload() } catch (_) {} }
    } catch (e) { try { console.warn('the carry did not run: ' + ((e && e.message) || e)) } catch (_) {} }
  }
  setTimeout(carryOnce, 8000)   
  
  
  
  
  function bearFind (findSearch) {
    const CF_KIND = {term: 'term', python: 'python', gotcha: '⚠', concept: '·', code: 'code', sheet: 'their words', question: 'prep', slide: 'prep'};
    const clip = (t, n) => t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + ' …' : t;
    const shortTitle = t => String(t || '').replace(/^\d{4} · /, '').replace(/\s*\(Lecture Prep Quiz\)\s*/, ' ').replace(/\s*\(\/[\d.]+\)\s*$/, '')
    const findLoose = q => { const ws = String(q || '').split(/\s+/).filter(Boolean); if (ws.length < 2) return []
      const seen = new Set(), out = []; for (const t of ws) for (const r of findSearch(t)) { const k = r.kind + r.show; if (!seen.has(k)) { seen.add(k); out.push(r) } }
      return out.slice(0, 25) }
    return { findSearch, findLoose, CF_KIND, clip, shortTitle }
  }
  
  function openKey () {
    try { const f = document.querySelector('.card[data-card="bear"] iframe.app-frame'); const b = f && f.contentWindow.__book && f.contentWindow.__book(); return (b && b.ui && b.ui.sel) || '' } catch (_) { return '' }
  }
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim()
  
  function pick (D, want) {
    const w = norm(want); if (!w) return { hits: [] }
    const byId = D.cards.filter(c => norm(c.id) === w); if (byId.length) return { hits: byId }
    const ws = w.split(' ').filter(Boolean)
    return { hits: D.cards.filter(c => { const t = norm(c.title + ' ' + (c.clsname || '')); return ws.every(x => t.indexOf(x) >= 0) }) }
  }
  const bookBack = () => book ? 'the book is loaded (cards/bear/book/' + HOME() + '.html, read only)' : 'the book is not loaded yet'
  
  
  
  
  let packs = null
  function classPacks () {
    if (packs) return packs
    packs = (async () => {
      const out = [], B = 'cards/bear/book/', slugs = new Set()
      if (typeof fetch !== 'function') return out
      
      for (const idx of [HOME() + '.html', 'degree.html']) { try { const t = await (await fetch(B + idx)).text(); (t.match(/href="([a-z0-9]+)\.html/g) || []).forEach(h => slugs.add(h.slice(6, -5))) } catch (_) {} }
      for (const slug of slugs) { if (slug === 'fall26' || slug === HOME() || slug === 'degree') continue; try { out.push(Object.assign({ slug }, await (await fetch(B + 'pack-' + slug + '.json')).json())) } catch (_) {} }
      return out
    })()
    return packs
  }
  async function canvasLinkFor (c) {
    const t = String((c && c.canvas) || '').trim(); if (!t) return ''
    for (const p of await classPacks()) { const it = (p.items || []).find(i => String(i.title || '').trim() === t && i.url); if (it) return it.url }
    return ''
  }
  window.CUBBY_CANVAS_LINK = canvasLinkFor   

  MT({ id: 'find_in_notes', need: 'required: q · optional: card', card: 'bear', klass: 'read',
    readback: (call, out) => bookBack() + (/^find_in_notes: \d+ /.test(String(out || '')) ? ' · the rows above are the bear\'s own find, unedited' : ''),
    blurb: 'find in THEIR class notes, the bear\'s own find: this lesson first, then this module, then the whole class. every row names the card it came from.',
    clue: `search their notes, both classes, the way the bear's own find bar does.
template: { "tool": "find_in_notes", "q": "finally" }
- "q": their words, or theirs. Typos are fine (arraylst finds ArrayList). Every word has to land; if none carries all of them you get the closest, a word at a time, and it says so.
- "card": optional, the card id to call "this lesson". Left out, it is the card open in the bear card.
- answer FROM these rows and name the card ("from: …"). If no row says it, tell them their notes do not have it before you say anything else.`,
    strike: async call => {
      const q = String((call && (call.q || call.query)) || '').trim()
      if (!q) return 'find_in_notes: pass "q", the words to find.'
      const { B, F } = await loadBook()
      const rows = F.findSearch(q), use = rows.length ? rows : F.findLoose(q)
      if (!use.length) return 'find_in_notes: 0 rows for "' + q + '". Their notes do not have it (both classes searched). Say so plainly.'
      
      const modOf = {}; (B.entries || []).forEach(x => { if (x.card) modOf[x.card.id] = x.module })
      const here = String((call && call.card) || openKey() || ''), mod = modOf[here] || ''
      const seen = new Set(), tiers = [[], [], []]
      use.forEach(r => { const k = r.kind + '|' + norm(r.show); if (seen.has(k)) return; seen.add(k)
        tiers[here && r.card === here ? 0 : (here && r.card && modOf[r.card] === mod ? 1 : 2)].push(r) })
      const names = ['this lesson', 'this module · ' + mod, 'the whole class'], caps = [5, 8, 8]
      let s = 'find_in_notes: ' + use.length + ' rows for "' + q + '"' + (rows.length ? '' : ' (nothing carries every word: the closest, a word at a time)') + '\n'
      tiers.forEach((list, ti) => { if (!list.length) return
        s += '\n' + names[ti] + ' · ' + list.length + (list.length > caps[ti] ? ' (first ' + caps[ti] + ')' : '') + '\n'
        list.slice(0, caps[ti]).forEach(r => { s += '- [' + (F.CF_KIND[r.kind] || r.kind) + '] ' + F.clip(String(r.show).replace(/\s+/g, ' '), 260) + '\n  from: ' + F.shortTitle(r.from || '?') + (r.card ? ' (card ' + r.card + ')' : '') + '\n' }) })
      return s.trim()
    } })

  
  MT({ id: 'read_card', need: 'required: card · optional: part, q, from', card: 'bear', klass: 'read',
    readback: (call, out) => bookBack() + (/^read_card: /.test(String(out || '')) && !/not one card|no card/.test(String(out)) ? ' · read straight off the card, nothing changed' : ''),
    blurb: 'read one card of their notes: its walk (each stop: the keyword, the lesson, their ⚠), its whole file, or their sheet. by card id or words of its title.',
    clue: `read one card from their notes (both classes).
template: { "tool": "read_card", "card": "exception 2" }
- "card": the card id (find_in_notes names it: "card 1116-exception-2"), or words of the title. Several matches → you get the list; pick one and call again.
- "part": optional. "walk" (the default: the stops), "file" (the whole program, numbered), "sheet" (their words, raw), "notes" (theirs; and a card filed with file_card keeps their words there, under a dated line).
- "part": "marks" with "card": "math1050": the bear's own marks for the whole class, open and done. Read it before mark_done.
- "part": "transcript": the lecture transcript linked to that card (their own words, timestamps and all); "card" may also be a transcript id. Long ones are cut with a line number; "from" reads on.
- "part": "transcripts" with "card": "math1050": every transcript of the class; add "q" to search them all ("q": "checked exception": each line holding every word). Their words for re-explaining, when the notes did not land.
- their homework: AI is their tool, never the author. They read every line and make it their own, so help fully from the card.`,
    
    
    strike: async call => {
      const want = String((call && (call.card || call.id || call.title)) || '').trim()
      if (!want) return 'read_card: pass "card", an id or words of the title.'
      const { B } = await loadBook(), D = B.DATA
      
      
      const tpart = String((call && call.part) || '').toLowerCase()
      if (tpart === 'transcripts') {
        const cls = want.toLowerCase().replace(/[^a-z0-9]/g, '')
        let C; try { C = await loadClassBook(cls) } catch (e) { return 'read_card: transcripts are read by class: "card": "math1050" (' + e.message + ').' }
        const list = (C.DATA.transcripts && C.DATA.transcripts.list) || []
        if (!list.length) return 'read_card: no transcripts in the ' + cls + ' book (this copy may be older than 0zdeck 8e15bb5: press the bear card\'s ↻).'
        const q = String((call && call.q) || '').trim()
        if (!q) return 'read_card: ' + list.length + ' transcripts in ' + cls + ' (read one with "part": "transcript" and its card or id):\n' +
          list.map(t => '- ' + t.id + ' · ' + t.title + (t.card ? ' · card ' + t.card : ' · no card')).join('\n')
        if (typeof C.transcriptSearch !== 'function') return 'read_card: this book has no transcriptSearch (older than 0zdeck 8e15bb5): press the bear card\'s ↻.'
        const hits = C.transcriptSearch(q, 60) || []
        if (!hits.length) return 'read_card: no transcript line in ' + cls + ' holds every word of "' + q + '". Try fewer words.'
        return 'read_card: ' + hits.length + ' line(s) in ' + cls + '\'s transcripts hold "' + q + '" (read the whole one with "part": "transcript", "card": <id>):\n' +
          hits.map(h => '- ' + h.id + ' (' + (h.card || 'no card') + ') · line ' + h.n + ': ' + String(h.line || '').trim()).join('\n')
      }
      if (tpart === 'transcript') {
        const wantId = want.trim()
        for (const cls of (window.CUBBY_BOOK_MAKER ? window.CUBBY_BOOK_MAKER.classes().map(c => c.slug) : [])) {   
          let C; try { C = await loadClassBook(cls) } catch (_) { continue }
          const t = ((C.DATA.transcripts && C.DATA.transcripts.list) || []).find(x => x.id === wantId)
          if (t) return 'read_card: transcript ' + t.id + ' · ' + t.title + (t.card ? ' · card ' + t.card : '') + '\n' + pageLines(t.text, call && call.from)
        }
        const th = pick(D, want).hits
        if (!th.length) return 'read_card: no card or transcript id matches "' + want + '". "part": "transcripts" with the class lists them.'
        if (th.length > 1) return 'read_card: "' + want + '" is ' + th.length + ' cards: ' + th.slice(0, 12).map(c => c.id).join(' · ') + '. Call again with one id.'
        const c = th[0]; let C
        try { C = await loadClassBook(c.cls) } catch (e) { return 'read_card: the ' + c.cls + ' book did not load (' + e.message + ').' }
        const ts = ((C.DATA.transcripts && C.DATA.transcripts.list) || []).filter(x => x.card === c.id)
        if (!ts.length) return 'read_card: no transcript is linked to ' + c.title + ' (card ' + c.id + '). "part": "transcripts", "card": "' + c.cls + '", with "q", searches them all.'
        if (ts.length > 1) return 'read_card: ' + ts.length + ' transcripts on ' + c.title + ' (one per video). Call again with "card": one id:\n' + ts.map(x => '- ' + x.id + ' · ' + x.title).join('\n')
        return 'read_card: transcript ' + ts[0].id + ' · ' + ts[0].title + ' · card ' + c.id + '\n' + pageLines(ts[0].text, call && call.from)
      }
      
      
      if (String((call && call.part) || '').toLowerCase() === 'marks') {
        const cls = want.toLowerCase().replace(/[^a-z0-9]/g, '')
        const rows = (B.entries || []).filter(e => (e.cls || (B.byKey[e.key] || {}).cls) === cls)
        if (!rows.length) return 'read_card: marks are read by class: "card": "math1050".'
        const m = e => { const v = B.store[e.key]; return v || { status: 'open' } }
        const done = rows.filter(e => m(e).status === 'done'), open = rows.filter(e => m(e).status !== 'done')
        const sc = v => (v.score !== undefined && v.score !== '' ? ' · ' + v.score + (v.of ? ' / ' + v.of : '') : '')
        
        
        
        
        return 'read_card: the bear\'s marks for ' + cls + ', as the bear shows them now: ' + done.length + ' done · ' + open.length + ' open\n' +
          'OPEN (' + open.length + '), not done yet:\n' + open.map(e => '- OPEN · ' + e.title + (e.due ? ' · due ' + e.due : ' · no due date')).join('\n') +
          '\nDONE (' + done.length + '), finished:\n' + done.map(e => '- DONE · ' + e.title + (sc(m(e)) || ' · turned in, no score yet')).join('\n')
      }
      const { hits } = pick(D, want)
      if (!hits.length) return 'read_card: no card matches "' + want + '". find_in_notes first: every row names its card.'
      if (hits.length > 1) return 'read_card: "' + want + '" is not one card, it is ' + hits.length + ': ' + hits.slice(0, 12).map(c => c.id + ' (' + c.title + ')').join(' · ') + (hits.length > 12 ? ' …' : '') + '. Call again with one id.'
      const c = hits[0], part = String((call && call.part) || 'walk').toLowerCase()
      if (window.CUBBY_BEAR_GO) window.CUBBY_BEAR_GO(c.id, { cls: c.cls }).catch(() => {})   
      
      let link = ''; try { link = await canvasLinkFor(c) } catch (_) {}
      const head = 'read_card: ' + c.title + ' · ' + (c.clsname || c.cls || '') + (c.due ? ' · due ' + c.due : '') + ' · card ' + c.id + '\n' +
        (link ? 'canvas: ' + link + '  (open it with canvas_go "url")\n' : '')
      const fileOf = () => c.file || ((D.cards.find(x => x.id === c.file_from) || {}).file) || null
      if (part === 'file') { const f = fileOf(); if (!f || !f.code) return head + 'this card has no file.'
        return head + f.name + ' — ' + f.code.split('\n').length + ' lines:\n' + f.code.split('\n').map((l, i) => (i + 1) + '\t' + l).join('\n') }
      if (part === 'sheet') return head + ((c.sheet || []).map(b => [b.h, b.text, b.code].filter(Boolean).join('\n')).join('\n\n') || 'no sheet on this card.')
      if (part === 'notes') return head + (Array.isArray(c.notes) ? c.notes.join('\n') : (c.notes || 'no notes of theirs on this card.'))
      const stops = c.stops || []
      if (!stops.length) {   
        const L = []; (c.concepts || []).forEach(x => L.push('· ' + x)); (c.gotchas || []).forEach(x => L.push('⚠ ' + x)); (c.glossary || []).forEach(p => L.push(p[0] + ' — ' + p[1]))
        return head + (L.length ? '(not walked yet: its concepts, gotchas, terms)\n' + L.join('\n') : 'this card has no walk and no notes yet.')
      }
      const f = fileOf()
      return head + (f ? 'the file: ' + f.name + ' (part "file" reads it whole)\n' : '') + '\n' + stops.map((n, i) => {
        let t = (i + 1) + '. ' + (n.k || '') + (n.at ? '  [at: ' + n.at + ']' : '') + '\n   ' + String(n.t || '')
        if (n.warn) t += '\n   ⚠ ' + n.warn
        if (n.use && n.use.code) t += '\n   another use case, ' + (n.use.label || '') + ':\n' + n.use.code.split('\n').map(l => '      ' + l).join('\n')
        ;(n.out || []).forEach(o => { t += '\n   what it prints, ' + (o.label || '') + ':\n' + String(o.text || '').split('\n').map(l => '      ' + l).join('\n') })
        return t }).join('\n\n')
    } })

  
  
  
  
  
  
  const bearCardFrame = () => document.querySelector('.card[data-card="bear"] iframe.app-frame')
  MT({ id: 'mark_done', need: 'required: rows', card: 'bear', klass: 'write',
    
    readback: (call, out) => /^mark_done: [1-9]\d* marked/.test(String(out || '')) ? 'the bear\'s marks changed as listed above, in this app; the bear card reloaded with them' : 'the bear\'s marks are as they were',
    blurb: 'mark rows done in the bear (score, out of, turned in), from their Canvas grades page. Changes the bear\'s marks; waits for their press.',
    clue: `mark assignments done in the bear, with the score Canvas shows. Only after canvas_read (their grades page) and read_card part "marks" (what the bear shows), and only the rows done on Canvas but not in the bear.
template: { "tool": "mark_done", "rows": [{ "title": "Exception #2", "score": 4, "of": 5 }] }
- "rows": each { "title" (as Canvas or the bear prints it), "score"?, "of"?, "submitted"? (Canvas's date text), "done"? (false reopens it) }. A score marks it done.
- it changes the bear's marks only: never their notes, the deck, or Canvas. It says each row's before and after; a title with no row is named.`,
    strike: async call => {
      let list = call && Array.isArray(call.rows) ? call.rows : (call && call.title ? [call] : [])
      list = list.filter(r => r && String(r.title || '').trim())
      if (!list.length) return 'mark_done: pass "rows": [{ "title": …, "score": …, "of": … }], from their Canvas grades page.'
      if (list.length > 60) return 'mark_done: ' + list.length + ' rows is more than one grades page; send 60 at most.'
      const { B } = await loadBook()
      if (typeof B.markSet !== 'function') return 'mark_done: this book has no markSet (older than 0zdeck 7b87385). Press the bear card\'s ↻ for the newest book, then try again.'
      let snap = {}; try { snap = JSON.parse(JSON.stringify((B.Vault && B.Vault.boxes) || {})) } catch (_) {}
      const was = k => { for (const [n, box] of Object.entries(snap)) if (!/:(notes|clock)$/.test(n) && box && box[k]) return box[k]; return null }
      const say = v => v ? (v.status || 'open') + (v.score !== undefined && v.score !== '' ? ' ' + v.score + (v.of ? '/' + v.of : '') : '') : 'open'
      const changed = [], same = [], none = [], touched = []
      for (const r of list) {
        const t = String(r.title).trim(), m = {}
        if (r.score !== undefined && r.score !== null && r.score !== '') m.score = r.score
        if (r.of !== undefined && r.of !== null && r.of !== '') m.of = r.of
        if (typeof r.submitted === 'string') m.submitted = r.submitted
        m.done = r.done === false ? false : true
        const got = B.markSet(t, m)
        if (!got) { none.push(t); continue }
        touched.push(got._key)   
        const w = was(got._key), a = say(w), b = say(got)
        ;(a === b ? same : changed).push(t + ': ' + a + ' → ' + b)
      }
      
      
      const since = window.CUBBY_BEAR_FRAME_DOC ? window.CUBBY_BEAR_FRAME_DOC() : null
      if (changed.length) { const f = bearCardFrame(); try { f && f.contentWindow.location.reload() } catch (_) {} }
      if (touched.length && window.CUBBY_BEAR_GO) { try { await window.CUBBY_BEAR_GO(touched[0], { since: changed.length ? since : null }) } catch (_) {} }
      return 'mark_done: ' + changed.length + ' marked' + (changed.length ? '\n' + changed.map(x => '- ' + x).join('\n') : '') +
        (same.length ? '\nalready so, unchanged (' + same.length + '):\n' + same.map(x => '- ' + x).join('\n') : '') +
        (none.length ? '\nno row in the bear for (' + none.length + '): ' + none.join(' · ') : '')
    } })

  
  
  
  
  
  const inv = (cmd, a) => { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); return (c && c.invoke) ? c.invoke(cmd, a || {}) : Promise.reject(new Error('this needs the Cubby app')) }
  MT({ id: 'tweak_lesson', need: 'required: cls, card, patch', card: 'bear', klass: 'write',
    readback: (call, out) => /^tweak_lesson: done/.test(String(out || '')) ? 'the bear\'s own script built and committed it; the bear card shows the new book' : 'the card is as it was',
    blurb: 'edit one card\'s lesson words or their notes in the bear, through the bear\'s own checked build. Only when they ask; waits for their press.',
    clue: `change one card's lesson words (a stop's text, keyword, ⚠, use case, output) or their notes. ONLY when they ask you to.
template: { "tool": "tweak_lesson", "cls": "math1050", "card": "1116-exception-2", "patch": { "stops": [{ "n": 3, "t": "the lesson, rewritten" }] } }
- "cls": the class slug (its page name). "card": the card id (read_card names it). "patch": stops numbered the way read_card numbers them; each may carry "at" (that stop's pin text, as a guard), "t", "k", "warn" (null takes the ⚠ off), "use", "out"; or "notes" (the whole list) / "notes_add" (lines added).
- never the program, the pins, ids, titles or dues: the bear's script refuses those. Read the card first; change only what they asked.
- a refused or failed edit leaves the card exactly as it was, and you say why in their words.`,
    strike: async call => {
      const cls = String((call && call.cls) || '').toLowerCase().replace(/[^a-z0-9]/g, ''), card = String((call && (call.card || call.id)) || '').trim()
      const patch = call && call.patch
      if (!cls || !card || !patch || typeof patch !== 'object') return 'tweak_lesson: pass "cls", "card" (its id) and "patch" ({ "stops": [...] } or "notes_add"). read_card first.'
      let r
      try { r = await BOOK_EDIT({ cls, cardId: card, patch: JSON.stringify(patch) }) } catch (e) { return 'tweak_lesson: not run (' + ((e && e.message) || e) + '). The card is as it was.' }
      const line = String((r && r.receipt) || '').trim().split('\n').pop() || String((r && r.err) || '').trim().split('\n').pop() || ''
      if (r && r.code === 0) {
        
        
        const since = window.CUBBY_BEAR_FRAME_DOC ? window.CUBBY_BEAR_FRAME_DOC() : null
        let fr = null; try { fr = window.CUBBY_BOOK_REFRESH ? await window.CUBBY_BOOK_REFRESH() : null } catch (_) {}
        if (window.CUBBY_BEAR_GO) { try { await window.CUBBY_BEAR_GO(card, { cls, since: fr && fr.ok ? since : null }) } catch (_) {} }
        return 'tweak_lesson: done. ' + line + (fr && fr.ok ? '\nthe bear card now shows the new book' + (fr.hash ? ' (' + fr.hash + ')' : '') + '.' : '\nthe book did not refresh by itself: press the bear card\'s ↻.')
      }
      if (r && r.code === 1) return 'tweak_lesson: the build failed, so the bear put the card back exactly as it was. ' + line
      if (r && r.code === 2) return 'tweak_lesson: refused by the bear\'s script, nothing written. ' + line
      return 'tweak_lesson: it stopped (code ' + (r && r.code) + '), nothing kept. ' + line
    } })

  
  
  
  
  
  
  
  
  
  
  
  let staged = null   
  
  
  
  const oldDoor = r => { const t = String((r && r.receipt) || '') + String((r && r.err) || ''); return /(^|\n)\s*[✗✓]? ?edit-card:/.test(t) && !/new-card:/.test(t) }
  const lastLine = r => String((r && r.receipt) || '').trim().split('\n').pop() || String((r && r.err) || '').trim().split('\n').pop() || ''
  
  
  
  
  MT({ id: 'stage_card', need: 'required: cls, canvas · optional: url, due, due_time, pts, type, module, her', card: 'bear', klass: 'stage',
    readback: (call, out) => /^stage_card: staged/.test(String(out || '')) ? 'the bear\'s script staged it and printed it; their deck is untouched until their press files it' : 'nothing was staged',
    blurb: 'make a NEW bear card from a Canvas assignment page: staged and shown, not filed. Their deck is untouched until they press file_card.',
    clue: `stage a NEW card in their bear from a Canvas page you just read (canvas_go to the assignment, then canvas_read). Nothing is filed: it prints the card for them to see.
template: { "tool": "stage_card", "cls": "math1050", "canvas": "Lab 7: Generics", "url": "https://yourschool.instructure.com/courses/123456/assignments/501", "due": "2027-01-20", "due_time": "23:59", "pts": "10", "type": "Assignment", "module": "Module 01: Intro", "her": ["one line from the page", "another"] }
- "canvas": the EXACT title as Canvas shows it. "url": that page's address. "due": YYYY-MM-DD, "due_time": HH:MM (24 h), "pts": the points, "type": Assignment, Discussion or Quiz, "module": its module's name.
- "her": the TEACHER's own words from the page that matter (what to do, what to turn in), one short line each, copied, not rewritten. ("her" is the bear's word for the teacher's words, as on its lab cards.)
- if the title already has a card, it is refused: change that one with tweak_lesson instead.
- after it stages, SHOW them the printed card in your reply and ask if they want it filed. file_card files it, on their press.`,
    strike: async call => {
      call = call || {}
      const cls = String(call.cls || '').toLowerCase().replace(/[^a-z0-9]/g, '')
      if (!cls || !call.canvas) return 'stage_card: pass "cls" and "canvas" (the exact Canvas title), plus what the page says: url, due, due_time, pts, type, module, her.'
      const body = {}; ['canvas', 'url', 'due', 'due_time', 'pts', 'type', 'module', 'her'].forEach(k => { if (call[k] !== undefined && call[k] !== null && call[k] !== '') body[k] = k === 'pts' ? String(call[k]) : call[k] })
      if (body.her !== undefined && !Array.isArray(body.her)) body.her = [String(body.her)]
      let r
      try { r = await BOOK_EDIT({ script: 'new', cls, cardId: 'new', patch: JSON.stringify(body) }) } catch (e) { return 'stage_card: not run (' + ((e && e.message) || e) + '). Nothing staged.' }
      if (oldDoor(r)) return 'stage_card: this Cubby cannot make new cards yet (its door to the bear runs only the lesson editor; the new-card door is asked of the app). Nothing staged.'
      const line = lastLine(r)
      if (r && r.code === 0) {
        const m = /staged (\S+) · hash ([0-9a-f]+)/.exec(line)
        if (m) staged = { cls, id: m[1], hash: m[2] }
        return 'stage_card: staged, NOT filed. Show them this card; file_card files it on their press.\n' + String(r.receipt || '').trim()
      }
      if (r && r.code === 2) return 'stage_card: refused by the bear\'s script, nothing staged. ' + line
      return 'stage_card: it stopped (code ' + (r && r.code) + '), nothing staged. ' + line
    } })
  MT({ id: 'file_card', need: 'optional: cls, id, hash (the last staged card by default)', card: 'bear', klass: 'write',
    readback: (call, out) => /^file_card: filed/.test(String(out || '')) ? 'the bear\'s own script built and committed the new card; the bear card shows the new book' : 'their deck is as it was',
    blurb: 'file the card stage_card staged into their bear, exactly as it was shown. Waits for their press.',
    clue: `file the NEW card you staged with stage_card, after they have seen it and said yes. It waits for their press.
template: { "tool": "file_card" } · { "tool": "file_card", "cls": "math1050", "id": "0120-lab-7-generics", "hash": "732ec7662116" }
- no arguments: the last card staged in this chat. Otherwise the id and hash stage_card printed.
- it files exactly what was staged; if anything changed since, it is refused: stage it again.`,
    strike: async call => {
      call = call || {}
      const cls = String(call.cls || (staged && staged.cls) || '').toLowerCase().replace(/[^a-z0-9]/g, '')
      const id = String(call.id || call.card || (staged && staged.id) || '').trim(), hash = String(call.hash || (staged && staged.hash) || '').trim()
      if (!cls || !id || !hash) return 'file_card: nothing staged in this chat. stage_card first, show them the card, then file it.'
      let r
      try { r = await BOOK_EDIT({ script: 'new', cls, cardId: id, patch: JSON.stringify({ file: hash }) }) } catch (e) { return 'file_card: not run (' + ((e && e.message) || e) + '). Their deck is as it was.' }
      if (oldDoor(r)) return 'file_card: this Cubby cannot file new cards yet (its door to the bear runs only the lesson editor). Their deck is as it was.'
      const line = lastLine(r)
      if (r && r.code === 0) {
        if (staged && staged.id === id) staged = null
        let fr = null; try { fr = window.CUBBY_BOOK_REFRESH ? await window.CUBBY_BOOK_REFRESH() : null } catch (_) {}
        
        
        
        
        return 'file_card: filed. ' + line + (fr && fr.ok ? '\nthe bear card now shows the new book' + (fr.hash ? ' (' + fr.hash + ')' : '') + '.' : '\nthe book did not refresh by itself: press the bear card\'s ↻.') +
          '\nher words, as staged, are in the card\'s NOTES (read_card with "part": "notes"), not its sheet: notes are kept on this Mac and scrubbed from any shared build.'
      }
      if (r && r.code === 1) return 'file_card: the build failed, so the bear put their deck back exactly as it was. ' + line
      if (r && r.code === 2) return 'file_card: refused by the bear\'s script, nothing filed. ' + line
      return 'file_card: it stopped (code ' + (r && r.code) + '), nothing kept. ' + line
    } })
})()
