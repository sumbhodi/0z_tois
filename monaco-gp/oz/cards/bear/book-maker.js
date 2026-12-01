


















;(function () {
  'use strict'
  window.CUBBY_BOOK_HOME = 'semester'
  const inv = (cmd, a) => { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); return (c && c.invoke) ? c.invoke(cmd, a || {}) : Promise.reject(new Error('this needs the Cubby app')) }
  const BASE = 'cards/bear/book/'
  const SEM = 'My semester'
  const put = (name, v) => inv('sandbox_write', { name: 'book/' + name, content: typeof v === 'string' ? v : JSON.stringify(v) })
  const get = async n => { try { const r = await fetch(BASE + n, { cache: 'no-store' }); return r.ok ? await r.json() : null } catch (_) { return null } }
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  const json = o => JSON.stringify(o).replace(/<\//g, '<\\/')

  let list = { semester: SEM, classes: [] }   
  
  const ready = get('classes.json').then(o => { if (o && Array.isArray(o.classes)) { list.semester = o.semester || SEM; list.classes.splice(0, list.classes.length, ...o.classes) } return list })

  
  function floors (slug) {
    const a = (h, txt, label, cls) => '<a class="' + (cls || 'crumb') + '" href="' + h + '" aria-label="' + esc(label) + '">' + esc(txt) + '</a>'
    const now = (txt, cls) => '<span class="' + (cls || 'crumb') + ' now" aria-current="page">' + esc(txt) + '</span>'
    const SEP = '<span class="sep" aria-hidden="true">›</span>'
    const add = '<li>' + a('add.html', '＋ add a class', 'add a class to this semester', 'kid') + '</li>'
    let crumbs, kids, up = '', summ
    if (slug === 'semester') {
      crumbs = [now(list.semester)]
      kids = list.classes.map(c => '<li>' + a(c.slug + '.html', c.name, 'into ' + c.name + ', one class', 'kid') + '</li>')
    } else {
      crumbs = [a('semester.html', list.semester, 'up to ' + list.semester + ', the semester'), now(nameOf(slug))]; up = 'semester.html'
      kids = list.classes.map(c => '<li>' + (c.slug === slug ? now(c.name, 'kid') : a(c.slug + '.html', c.name, 'across to ' + c.name, 'kid')) + '</li>')
    }
    summ = list.semester + ' · ' + list.classes.length + (list.classes.length === 1 ? ' class' : ' classes')
    return '<div class="floors" id="floors" data-up="' + up + '">' +
      '<nav class="crumbs" aria-label="where you are: the semester, a class">' + crumbs.join(SEP) + '</nav>' +
      '<details class="kids" id="floorkids" open><summary aria-label="the floor below: ' + esc(summ) + '">' + esc(summ) + '</summary>' +
      '<ul aria-label="go down a floor">' + kids.join('') + add + '</ul></details></div>'
  }
  const nameOf = slug => { const c = list.classes.find(x => x.slug === slug); return c ? c.name : slug }
  const FOOT = 'Your own class notes, made in 0z Cubby on this Mac as you add things; made with AI. The score fields, the clock and your marks save only on this Mac.'
  function page (book) {
    return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n' +
      '<title>Open Notes · ' + esc(book.course) + '</title><link rel="stylesheet" href="bones.css"></head>\n<body><div class="app">\n' +
      '<header><div class="status" title="' + esc(book.course) + '"><b>OPEN NOTES</b> &nbsp;·&nbsp; <b>' + esc(book.course) + '</b></div><span class="grade" id="grade"></span></header>\n' +
      '<div class="main">\n  <nav class="nav" aria-label="the class">' + floors(book.slug) + '<div class="chips" id="chips"></div><div class="tree" id="tree"></div></nav>\n' +
      '  <button id="navshow" title="show the tree" aria-label="show the tree">›</button>\n  <div class="page"><div class="sheet" id="sheet"></div></div>\n</div>\n' +
      '<footer><span class="foot" title="' + esc(FOOT) + '">' + esc(FOOT) + '</span></footer>\n</div>\n' +
      '<script>window.BOOK = ' + json(book) + ';</script>\n<script src="bones.js"></script>\n</body></html>\n'
  }
  const bookOf = c => ({ slug: c.slug, own: [c.slug], scope: [c.slug], combined: false, share: false, strip: false, class: c.name, course: c.name, code: null, term: null, desc: null, sibling: null })
  const semBook = () => { const s = list.classes.map(c => c.slug); return { slug: 'semester', own: s, scope: s, combined: true, share: false, strip: false, class: list.semester, course: list.semester, code: null, term: null, desc: null, sibling: null } }   
  
  async function pages () {
    for (const c of list.classes) await put(c.slug + '.html', page(bookOf(c)))
    await put('semester.html', page(semBook()))
  }

  
  const slugify = t => String(t).replace(/\s*\(Lecture Prep Quiz\)\s*/g, ' ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  const nameRule = (canvas, due, pts) => {
    const mmdd = due ? due.slice(5, 7) + due.slice(8, 10) : '0000'
    pts = String(pts || ''); if (pts.includes('.')) pts = pts.replace(/0+$/, '').replace(/\.$/, '')
    return [mmdd + '-' + slugify(canvas), mmdd + ' · ' + canvas + (pts ? ' (/' + pts + ')' : '')]
  }
  const emptyCard = o => Object.assign({ id: '', title: '', canvas: '', cls: '', clsname: '', due: '', quiz: '', kind: 'assignment', pts: '',
    sheet: [], concepts: [], glossary: [], python: [], gotchas: [], use: [], art: [], file: null, file_from: '', lines: [], stops: [], files: [],
    proof: null, notes: [], covers: [], test: null, lab: null }, o)
  const sha = async o => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(o))); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12) }
  const COURSE = /^https:\/\/[a-z0-9.-]+\/courses\/\d+\/?$/i

  
  async function addClass ({ name, canvas, syllabus } = {}) {
    await ready
    name = String(name || '').trim(); canvas = String(canvas || '').trim().replace(/\/+$/, ''); syllabus = String(syllabus || '').trim()
    if (!name) throw new Error('the class needs a name, the way your school writes it (for example: MATH 1050 · College Algebra)')
    if (name.length > 80) throw new Error('that name is ' + name.length + ' characters; 80 at most')
    if (canvas && !COURSE.test(canvas)) throw new Error('the Canvas link is a course page, like https://yourschool.instructure.com/courses/123456 (leave it empty if you do not have it)')
    if (syllabus.length > 40000) throw new Error('the syllabus is ' + syllabus.length + ' characters; paste 40,000 at most, or its link')
    if (list.classes.some(c => c.name.toLowerCase() === name.toLowerCase())) throw new Error('"' + name + '" is already in your semester')
    let slug = slugify(name).replace(/-/g, '') || 'class'; if (/^\d/.test(slug)) slug = 'c' + slug
    slug = slug.slice(0, 24); const base = slug; for (let n = 2; list.classes.some(c => c.slug === slug) || ['semester', 'add', 'degree', 'bones'].includes(slug); n++) slug = base + n
    const isLink = /^https?:\/\/\S+$/i.test(syllabus)
    const sheet = []
    if (syllabus && !isLink) sheet.push({ h: name + ' · the syllabus, as you pasted it', text: syllabus })
    if (isLink) sheet.push({ h: name + ' · the syllabus', text: 'The syllabus page: ' + syllabus })
    if (canvas) sheet.push({ h: name + ' · on Canvas', text: 'The course on Canvas: ' + canvas })
    const syl = emptyCard({ id: '0000-syllabus', title: 'Syllabus — the whole class on one sheet', canvas: '__syllabus__', kind: 'syllabus',
      quiz: isLink ? syllabus : canvas, sheet, concepts: syllabus ? [] : ['No syllabus yet: paste it here later, or ask Sakha to read it off Canvas.'] })
    
    const pack = { slug, clsname: name, course: name, class: null, code: null, term: null, desc: null, prereq: null,
      cards: [syl], items: [], modules: [], anchors: ['Assignment', 'Discussion'], syllabus: '0000-syllabus', grading: null, canvas: canvas || null }
    const mine = { slug, cards: {}, addendum: null, prep: null, mycode: null, transcripts: null, degree: null }
    await put('pack-' + slug + '.json', pack); await put('mine-' + slug + '.json', mine)
    list.classes.push({ slug, name, canvas: canvas || null, added: new Date().toISOString().slice(0, 10) })
    await put('classes.json', list); await pages()
    window.dispatchEvent(new CustomEvent('cubby-book'))
    return { slug, page: slug + '.html' }
  }

  
  const staged = {}   
  const no = msg => ({ code: 2, receipt: '✗ new-card: ' + msg })
  async function bookEdit ({ script, cls, cardId, patch } = {}) {
    await ready
    if (String(script || 'edit') !== 'new') return { code: 2, receipt: '✗ book: changing a lesson\'s words is not in this beta yet. Your own lines go in the card\'s "my notes" drawer.' }
    cls = String(cls || ''); if (!list.classes.some(c => c.slug === cls)) return no('no class "' + cls + '" in this semester (add it with "add a class" first); classes: ' + (list.classes.map(c => c.slug).join(', ') || 'none yet'))
    let body; try { body = JSON.parse(String(patch || '')) } catch (e) { return no('the body is not JSON: ' + e.message) }
    const p = await get('pack-' + cls + '.json'); if (!p) return no('the book for "' + cls + '" did not load')
    if (body && 'file' in body) return fileCard(cls, String(cardId || ''), String(body.file || ''), p)
    return stageCard(cls, String(cardId || 'new'), body || {}, p)
  }
  const KEYS = ['canvas', 'url', 'due', 'due_time', 'pts', 'type', 'module', 'her'], TYPES = ['Assignment', 'Discussion', 'Quiz']
  async function stageCard (cls, argid, body, p) {
    const bad = Object.keys(body).filter(k => !KEYS.includes(k)); if (bad.length) return no('a new card takes only ' + KEYS.join(', ') + '; refused: ' + bad.join(', '))
    const canvas = String(body.canvas || '').trim(); if (!canvas || canvas.length > 300) return no('canvas must be the exact Canvas title (300 characters at most)')
    const hit = p.cards.find(c => String(c.canvas || '').trim() === canvas); if (hit) return no('"' + canvas + '" already has a card, ' + hit.id)
    const url = body.url == null ? '' : String(body.url).trim()
    if (url && p.canvas && !url.startsWith(p.canvas + '/')) return no('url must be a page of this class on Canvas, ' + p.canvas + '/…; got ' + url.slice(0, 120))
    if (url && !/^https:\/\/\S+$/.test(url)) return no('url must be an https address')
    const due = body.due == null ? '' : String(body.due).trim(); if (due && !/^\d{4}-\d\d-\d\d$/.test(due)) return no('due must be YYYY-MM-DD')
    const time = body.due_time == null ? '' : String(body.due_time).trim(); if (time && !/^\d\d:\d\d$/.test(time)) return no('due_time must be HH:MM, 24-hour')
    const pts = body.pts == null ? '' : String(body.pts).trim(); if (pts && !/^\d+(\.\d+)?$/.test(pts)) return no('pts must be a number, as Canvas shows it')
    const type = body.type == null ? 'Assignment' : String(body.type).trim(); if (!TYPES.includes(type)) return no('type must be one of ' + TYPES.join(', '))
    const module = String(body.module || '').trim()
    const her = Array.isArray(body.her) ? body.her.map(x => String(x).trim()).filter(Boolean).slice(0, 60) : []
    if (!due) return no('a new card needs its due date (due, YYYY-MM-DD): it is how the book orders the semester')
    const [id, title] = nameRule(canvas, due, pts)
    if (argid !== 'new' && argid !== id) return no('by the naming rule this card is ' + id + '; pass "new" or that id to stage it')
    if (p.cards.some(c => c.id === id)) return no('the book already has a card with the id ' + id)
    const today = new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short' })
    const notes = her.length ? [today + ' · the teacher\'s words, from the Canvas page (' + (url || 'no link') + '), read by Sakha:'].concat(her) : []
    const card = emptyCard({ id, title, canvas, due, quiz: url, pts, notes })
    const item = { title: canvas, cls: '', clsname: '', type, module, due, do_by: '', time, pts, url, video: '', kind: 'assignment', card: id }
    const hash = await sha({ card, item })
    staged[cls + '/' + id] = { hash, card, item }
    try { await put('staged/' + cls + '/' + id + '.json', { class: cls, id, hash, staged: new Date().toISOString(), card, item }) } catch (_) {}
    const out = ['STAGED, not filed. The book is untouched. What their press would file into ' + nameOf(cls) + ':',
      '   card   ' + id, '   title  ' + title, '   due    ' + due + (time ? ' ' + time : '') + '   pts ' + (pts || '(none)') + '   link ' + (url || '(none)'),
      '   item   NEW: ' + type + (module ? ' · ' + module : ''), '   notes  ' + notes.length + ' line(s)' + notes.slice(0, 8).map(n => '\n            ' + n.slice(0, 160)).join(''),
      '   lesson empty: sheet · concepts · glossary · use (filled later)',
      '✓ new-card: staged ' + id + ' · hash ' + hash + ' · to file it, on their press: {"file": "' + hash + '"} with the id ' + id]
    return { code: 0, receipt: out.join('\n') }
  }
  async function fileCard (cls, id, hash, p) {
    const st = staged[cls + '/' + id]
    if (!st) return no('nothing staged as ' + id + ' in ' + cls + ': stage it first')
    if (hash !== st.hash) return no('the hash ' + hash + ' is not what is staged as ' + id + ' (' + st.hash + '): it was restaged since; file the one they saw')
    if (p.cards.some(c => c.id === id || String(c.canvas || '').trim() === st.card.canvas)) return no('"' + st.card.canvas + '" got a card since this was staged: nothing written')
    p.cards.push(Object.assign({}, st.card, { filed: new Date().toISOString().slice(0, 16).replace('T', ' ') }))
    p.items.push(st.item); p.items.sort((a, b) => ((a.due || '9999') + (a.time || '23:59')).localeCompare((b.due || '9999') + (b.time || '23:59')))
    if (st.item.module && !p.modules.includes(st.item.module)) p.modules.push(st.item.module)
    await put('pack-' + cls + '.json', p)
    delete staged[cls + '/' + id]
    return { code: 0, receipt: '✓ new-card: filed ' + id + ' and its item, into ' + nameOf(cls) + ' (on this Mac, by Sakha, on their press)' }
  }

  window.CUBBY_BOOK_MAKER = { addClass, bookEdit, ready, live: list.classes, count: () => list.classes.length, classes: () => list.classes.slice() }

  
  
  
  
  const MT = window.makeTool
  if (MT) MT({ id: 'add_class', need: 'required: name · optional: canvas, syllabus', card: 'bear', klass: 'write',
    readback: (call, out) => /^add_class: added/.test(String(out || '')) ? 'a new empty book for that class is in their semester, and the bear card shows it' : 'their semester is as it was',
    blurb: 'add a class to their semester: a new, empty book for it in the bear (name, Canvas course link, syllabus). Waits for their press.',
    clue: `add a class to their semester, the same as the "add a class" page in the bear card. It waits for their press.
template: { "tool": "add_class", "name": "MATH 1050 · College Algebra", "canvas": "https://yourschool.instructure.com/courses/123456", "syllabus": "the syllabus page's link, or its text" }
- "name": the course the way their school writes it. "canvas" (optional): the course's address on Canvas. "syllabus" (optional): a link, or the text.
- a class already in the semester is refused. After it lands, the book for it is empty: cards come from stage_card and file_card.`,
    strike: async call => {
      call = call || {}
      let r; try { r = await addClass({ name: call.name, canvas: call.canvas, syllabus: call.syllabus }) } catch (e) { return 'add_class: not added. ' + ((e && e.message) || e) }
      try { const f = document.querySelector('.card[data-card="bear"] iframe.app-frame'); if (f && !(window.ozBotHandsOff && window.ozBotHandsOff())) f.setAttribute('src', BASE + r.page) } catch (_) {}
      return 'add_class: added "' + nameOf(r.slug) + '" (' + r.slug + '). Its book is empty: the syllabus card' + (list.classes.find(c => c.slug === r.slug).canvas ? ' and the Canvas link' : '') + '. Classes now: ' + list.classes.map(c => c.name).join(' · ') + '.'
    } })
})()
