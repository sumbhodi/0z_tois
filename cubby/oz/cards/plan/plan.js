








;(function () {
  const SB = () => window.SANDBOX || {}
  let card = null, want = '', file = '', shown = null, when = 0, timer = null
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  function node(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild }
  
  
  
  
  
  const isJsonPlan = n => /(^|\/)PLAN([.\-_ ][^/]*)?\.json$/i.test(n) && !/\.done\.json$/i.test(n)
  const isPlan = n => /\.(md|markdown|html?)$/i.test(n) || isJsonPlan(n)

  
  
  
  
  
  
  
  
  
  
  
  
  function readPlanJson(text) { try { const J = JSON.parse(text); return J && typeof J === 'object' && J.title && Array.isArray(J.steps) ? J : null } catch (_) { return null } }
  function planToMd(J) {
    const L = [], cell = x => String(x == null ? '' : x).replace(/\|/g, '/').replace(/\n/g, ' ')
    const table = (heads, rows) => { if (!rows.length) return; L.push('| ' + heads.join(' | ') + ' |', '|' + heads.map(() => '---').join('|') + '|'); rows.forEach(r => L.push('| ' + r.map(cell).join(' | ') + ' |')); L.push('') }
    const paras = a => (Array.isArray(a) ? a : a ? [a] : []).forEach(p => L.push(String(p), ''))
    L.push('# ' + J.title, ''); if (J.sub) L.push(String(J.sub), '')
    L.push('## For humans · what you are building', ''); paras(J.what)
    if (J.picture && J.picture.svg) L.push('[[picture]]', '', '*The picture, in words:* ' + (J.picture.alt || ''), '')
    if (Array.isArray(J.stack) && J.stack.length) { L.push('### The stack · which language for what', ''); table(['part', 'language', 'where it runs', 'what wraps it'], J.stack.map(x => [x.part, x.language, x.runs, x.wraps])) }
    if (Array.isArray(J.parts) && J.parts.length) { L.push('### Its parts', ''); table(['part', 'the tool', 'what it does'], J.parts.map(x => ['**' + cell(x.name) + '**', '`' + cell(x.tool) + '`', x.does])) }
    if (J.how) { L.push('### How they work together', ''); paras(J.how) }
    if (Array.isArray(J.start) && J.start.length) { L.push('### Start here', ''); J.start.forEach((x, i) => L.push((i + 1) + '. ' + x)); L.push('') }
    if (J.points) L.push(String(J.points), '')
    L.push('## For bots · the exact steps', '')
    if (Array.isArray(J.test) && J.test.length) { L.push('### The test: is it right?', ''); table(['check', 'how to see it'], J.test.map(x => [x.check, x.how])) }
    if (Array.isArray(J.rules) && J.rules.length) { L.push('### The rules', ''); J.rules.forEach(r => L.push('- ' + r)); L.push('') }
    J.steps.forEach((st, i) => {
      const t = String((st && st.title) || 'step ' + (i + 1)).trim()
      L.push('## ' + (STEP_RE.test(t) ? t : 'Step ' + (i + 1) + ' · ' + t), '', String((st && st.text) || '').trim(), '')
    })
    return L.join('\n')
  }
  function textOf(name) { const e = SB()[name]; return e && typeof e.data === 'string' ? e.data : null }
  function clock(ms) { return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) }

  
  function inlineSiblings(html, name) {
    const dir = name.includes('/') ? name.slice(0, name.lastIndexOf('/') + 1) : ''
    return html.replace(/(\s(?:src|href)\s*=\s*")([^"#:?]+)(")/gi, (all, a, rel, b) => {
      const e = SB()[dir + rel]
      if (!e || typeof e.data !== 'string') return all
      if (/^data:/.test(e.data)) return a + e.data + b
      if (/\.svg$/i.test(rel)) return a + 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(e.data) + b
      if (/\.css$/i.test(rel)) return a + 'data:text/css;charset=utf-8,' + encodeURIComponent(e.data) + b
      return all
    })
  }

  function paint(why) {
    if (!card) return
    const view = card.querySelector('.plan-view'), say = card.querySelector('.plan-say')
    const text = file ? textOf(file) : null
    if (!file) { view.innerHTML = '<p class="plan-empty">Pick a plan or a guide above, or right-click a .md or .html in Monaco\'s tree › open in the Plan card.</p>'; say.textContent = ''; return }
    if (text == null) { view.innerHTML = '<p class="plan-empty">' + esc(file) + ' is not in the sandbox.</p>'; say.textContent = ''; return }
    if (/\.html?$/i.test(file)) {
      const f = document.createElement('iframe')
      f.className = 'plan-frame'; f.setAttribute('sandbox', 'allow-scripts'); f.setAttribute('allow', 'clipboard-write')
      f.title = 'the page ' + file.split('/').pop()
      f.srcdoc = inlineSiblings(text, file)
      view.innerHTML = ''; view.appendChild(f)
    } else if (isJsonPlan(file)) {   
      const J = readPlanJson(text)
      if (!J) { view.innerHTML = '<p class="plan-empty">' + esc(file) + ' is not a plan yet: it needs a "title" and a list of "steps" (the shape is at the top of cards/plan/plan.js).</p>' }
      else {
        let h = window.ozMdToHtml ? window.ozMdToHtml(planToMd(J)) : '<pre>' + esc(planToMd(J)) + '</pre>'
        if (J.picture && J.picture.svg) h = h.replace('<p>[[picture]]</p>', '<figure class="plan-pic"><img alt="' + esc(J.picture.alt || 'the picture') + '" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(String(J.picture.svg)) + '"></figure>')
        view.innerHTML = '<article class="plan-md">' + h + '</article>'
      }
    } else {
      view.innerHTML = '<article class="plan-md">' + (window.ozMdToHtml ? window.ozMdToHtml(text) : '<pre>' + esc(text) + '</pre>') + '</article>'
    }
    addButtons()   
    const changed = why === 'changed'
    shown = text; when = Date.now()
    say.textContent = changed ? 'changed since you looked · ' + clock(when) : 'showing ' + file.split('/').pop() + ' · ' + clock(when)
    say.classList.toggle('on', changed)
  }

  function open(name) {
    file = String(name || '').trim(); shown = null
    if (card) { const inp = card.querySelector('.plan-file'); if (inp) inp.value = file }
    paint('open')
    return { ok: !!(file && textOf(file) != null), file }
  }

  function listFiles() {
    if (!card) return
    const dl = card.querySelector('#plan-files'); if (!dl) return
    dl.innerHTML = Object.keys(SB()).filter(n => isPlan(n) && !/^(_selftest|\.trash)\//.test(n)).sort().map(n => '<option value="' + esc(n) + '">').join('')
  }

  
  function watch() {
    clearInterval(timer)
    timer = setInterval(() => {
      if (!card || !card.isConnected) { clearInterval(timer); timer = null; return }
      if (file && shown != null) { const t = textOf(file); if (t != null && t !== shown) paint('changed') }
    }, 1500)
  }

  
  
  
  
  
  
  
  const STEP_RE = /^(?:Step\s+\d+\b|\d+\s*·|[A-Z]\s*·|Phase\s+\d+\b)/
  function stepsOfMd(md) {
    const steps = []; let cur = null, inFence = false
    
    
    for (const ln of (window.ozMdStrip ? window.ozMdStrip(md) : String(md).replace(/\r/g, '')).split('\n')) {
      if (/^\s*```/.test(ln)) inFence = !inFence
      const m = !inFence && /^(#{2,3})\s+(.*)$/.exec(ln)
      if (m) { if (cur) steps.push(cur); cur = STEP_RE.test(m[2].trim()) ? { title: m[2].trim(), text: ln } : null; continue }
      if (cur) cur.text += '\n' + ln
    }
    if (cur) steps.push(cur)
    return steps.map((s, i) => ({ n: i + 1, title: s.title, text: s.text.trim() }))
  }
  function stepsOfHtml(html) {   
    const doc = new DOMParser().parseFromString(String(html), 'text/html'); doc.querySelectorAll('script, style, button').forEach(x => x.remove())
    return [...doc.querySelectorAll('h2, h3')].filter(h => STEP_RE.test(h.textContent.trim())).map((h, i) => {
      let text = '## ' + h.textContent.trim(), x = h.nextElementSibling
      while (x && !/^H[23]$/.test(x.tagName)) { text += '\n' + x.textContent.replace(/\n{3,}/g, '\n\n').trim(); x = x.nextElementSibling }
      return { n: i + 1, title: h.textContent.trim(), text }
    })
  }
  function stepsNow() {
    const text = file ? textOf(file) : null; if (text == null) return []
    if (/\.html?$/i.test(file)) { const twin = textOf(file.replace(/\.html?$/i, '.md')); return twin != null ? stepsOfMd(twin) : stepsOfHtml(text) }
    if (isJsonPlan(file)) { const J = readPlanJson(text); return J ? stepsOfMd(planToMd(J)) : [] }   
    return stepsOfMd(text)
  }
  function stepAt(which, steps) {   
    if (which === '' || which == null) return null
    const k = parseInt(which, 10); if (String(which).trim() === String(k)) return steps[k - 1] || null
    const w = String(which).toLowerCase(); return steps.find(s => s.title.toLowerCase().includes(w)) || null
  }
  function sayBuild(text, bad) { const p = card && card.querySelector('.plan-build-say'); if (p) { p.textContent = text; p.classList.toggle('bad', !!bad) } }
  
  
  
  
  
  
  
  function screenOf(s) {
    const m = /^\s*(?:🔲\s*)?screen\s*:\s*(java|web)\b\s*([\w./ -]*)$/im.exec(s.text || '')
    if (m) return { target: m[1].toLowerCase(), name: m[2].trim() }
    return /```grid\b/.test(s.text || '') ? { target: '', name: '' } : null
  }
  function boardStep(s) {
    const sc = screenOf(s); if (!sc) return { ok: false, why: 'step ' + s.n + ' is not a screen' }
    try { if (window.MC_TOOL_CARDS && window.MC_TOOL_CARDS.open) window.MC_TOOL_CARDS.open('grid'); else if (window.toggleCard) window.toggleCard('builder', true) } catch (_) {}
    const G = window.MC_GRID; if (!G) return { ok: false, why: 'the Builder is not on deck: open Monaco' }
    try { if (G.step) G.step({ title: s.title, text: s.text, target: sc.target, name: sc.name }) } catch (_) {}
    sayBuild('🔲 step ' + s.n + ' is a screen: the Builder is open for it' + (sc.name ? ' (' + sc.target + ' · ' + sc.name + ')' : '') + '. Design it there; its write is your press.')
    return { ok: true, board: true, step: s.n }
  }
  
  
  function planCodeFor(text, target) {
    const m = /([A-Za-z_$][\w$]*)\.java$/.exec(String(target || '')); if (!m) return ''
    const blocks = [...String(text || '').matchAll(/```[ \t]*java[^\n]*\n([\s\S]*?)```/g)].map(x => x[1])
    const mine = blocks.filter(b => { const d = /\b(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/.exec(b); return d && d[1] === m[1] })
    return mine.sort((x, y) => y.length - x.length)[0] || ''
  }
  async function buildStep(which, opts) {
    opts = opts || {}
    const steps = stepsNow(), s = typeof which === 'object' && which ? which : stepAt(which, steps)
    if (!s) return { ok: false, why: file ? 'no step ' + which + ' in ' + file.split('/').pop() + ' (it has ' + steps.length + ')' : 'no plan is showing' }
    if (screenOf(s)) { const r = boardStep(s); return opts.walk ? { ok: false, why: 'step ' + s.n + ' is a screen: the Builder is open for it. Design it, write it, then press build it all again from the next step', board: true } : r }   
    const S = window.SQUIGGY_SKILLS
    if (!S || !S.draft) return { ok: false, why: 'the box is not on deck: open Monaco' }
    const target = opts.file || (S.state && S.state().file) || ''
    if (!target) return { ok: false, why: 'open the file this step goes in, then press build it' }
    if (target === file || target === file.replace(/\.html?$/i, '.md')) return { ok: false, why: 'the open file is the plan itself: open the file the step goes in' }
    
    
    
    
    
    const lifted = planCodeFor(s.text, target)
    if (lifted && S.offer) {
      let r; try { r = await S.offer(lifted, { file: target, who: 'the plan' }) } catch (e) { r = { ok: false, why: String((e && e.message) || e) } }
      if (r && r.ok) sayBuild('step ' + s.n + ' is in the box as the plan wrote it (no model) · ' + (r.lands || '') + ' · read it, then insert')
      else sayBuild('step ' + s.n + ': ' + ((r && r.why) || 'the plan\'s code did not reach the box'), true)
      return Object.assign({}, r, { step: s.n, title: s.title, target, lifted: true })
    }
    sayBuild('step ' + s.n + ' · drafting for ' + target.split('/').pop() + '…')
    const ask = 'Build this ONE step of the plan "' + file.split('/').pop() + '" into ' + target + '. Write only what this step asks for, in that file\'s own language, and nothing from the other steps.\n\n' + s.text
    let r
    try { r = await S.draft(ask, { file: target }) } catch (e) { r = { ok: false, why: String((e && e.message) || e) } }
    if (r && r.ok && r.code) sayBuild('step ' + s.n + ' is in the box for ' + target.split('/').pop() + (r.lands ? ' · ' + r.lands : '') + ' · insert puts it in the file')
    else sayBuild('step ' + s.n + ': ' + ((r && r.why) || 'no draft came back'), true)
    return Object.assign({}, r, { step: s.n, title: s.title, target })
  }
  let walk = null
  
  
  
  function waitBox() {   
    const S = window.SQUIGGY_SKILLS, from = (S && S.state && S.state().landed) || 0
    return new Promise(res => {
      const tick = () => {
        if (!walk || walk.stop) return res('stop')
        if (walk.skip) { walk.skip = false; return res('skip') }
        if (((S && S.state && S.state().landed) || 0) > from) return res('in')
        setTimeout(tick, 400)
      }
      tick()
    })
  }
  function paintWalk() {
    const w = card && card.querySelector('.plan-walk'); if (!w) return
    w.hidden = !walk
    if (walk) w.querySelector('.plan-walk-at').textContent = 'building it all · step ' + (walk.i + 1) + ' of ' + walk.n + ' · insert it from the box to go on'
  }
  async function buildAll(opts) {
    opts = opts || {}
    if (walk) return { ok: false, why: 'already building, at step ' + (walk.i + 1) }
    const steps = stepsNow(); if (!steps.length) return { ok: false, why: file ? 'no steps in ' + file.split('/').pop() : 'no plan is showing' }
    const S = window.SQUIGGY_SKILLS, target = opts.file || (S && S.state && S.state().file) || ''
    walk = { i: Math.max(0, (parseInt(opts.from, 10) || 1) - 1), n: steps.length, target, stop: false, skip: false, done: [] }
    paintWalk()
    let end = ''
    while (walk && walk.i < walk.n) {
      
      const r = await buildStep(steps[walk.i], { file: walk.target, walk: true })
      if (!r || !r.ok || !r.code) { end = 'stopped at step ' + (walk.i + 1) + ': ' + ((r && r.why) || 'no draft'); break }
      const how = await waitBox()
      if (how === 'stop') { end = 'stopped at step ' + (walk.i + 1) + ', on your word'; break }
      walk.done.push({ step: walk.i + 1, how }); walk.i++; paintWalk()
    }
    const done = walk ? walk.done : []
    if (!end) end = 'built it all: ' + done.filter(d => d.how === 'in').length + ' in, ' + done.filter(d => d.how === 'skip').length + ' skipped'
    walk = null; paintWalk(); sayBuild(end, /stopped/.test(end) && !/your word/.test(end))
    return { ok: true, said: end, done }
  }
  
  
  
  
  
  
  const doneFile = () => file ? file.replace(/\.[^./]+$/, '') + '.done.json' : ''
  function doneOf() { const t = doneFile() && textOf(doneFile()); try { const o = t ? JSON.parse(t) : {}; return o && typeof o === 'object' && o.steps ? o.steps : {} } catch (_) { return {} } }
  function doneSet(step, on) {
    const name = doneFile(); if (!name || !step) return
    const all = doneOf()
    if (on) all[step.title] = { n: step.n, at: new Date().toISOString() }; else delete all[step.title]
    const content = JSON.stringify({ _: 'the steps they marked done in ' + file + ' (the ✓ in the Plan card, cards/plan/plan.js)', plan: file, steps: all }, null, 1) + '\n'
    window.SANDBOX = window.SANDBOX || {}; window.SANDBOX[name] = { kind: 'code', ext: 'json', mime: 'application/json', data: content }
    try { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); if (c && c.invoke) c.invoke('sandbox_write', { name, content }).catch(() => {}) } catch (_) {}
    addButtons()
  }
  
  
  window.addEventListener('oz-write-failed', e => { const d = (e && e.detail) || {}; if (d.name && d.name === doneFile()) { try { sayBuild('the ✓ was not saved: ' + d.why, true) } catch (_) {} } })
  const doneBtn = (s, on) => '<button type="button" class="plan-done' + (on ? ' on' : '') + '" data-done="' + s.n + '" aria-pressed="' + on + '" aria-label="' + (on ? 'done, press to undo: ' : 'mark done: ') + esc(s.title) + '" title="' + (on ? 'done · press to undo' : 'mark this step done') + '">' + (on ? '✓ done' : '✓') + '</button>'
  function addButtons() {   
    if (!card) return
    const steps = stepsNow()
    const md = card.querySelector('.plan-md')
    if (md) [...md.querySelectorAll('h2, h3')].filter(h => STEP_RE.test(h.textContent.trim())).forEach((h, i) => {
      if (!steps[i]) return
      
      const scr = !!screenOf(steps[i]), b = node('<button type="button" class="plan-build" data-step="' + (i + 1) + '">' + (scr ? '🔲 build it on the board' : '▶ build it') + '</button>')
      b.setAttribute('aria-label', (scr ? 'build it on the board: ' : 'build it: ') + steps[i].title)
      
      h.querySelectorAll('.plan-build, .plan-done').forEach(x => x.remove())
      const on = !!doneOf()[steps[i].title]
      h.appendChild(b); h.appendChild(node(doneBtn(steps[i], on))); h.classList.toggle('plan-step-done', on)
    })
    const list = card.querySelector('.plan-steps')
    if (list) {
      list.hidden = !!md || !steps.length
      
      
      const dn = doneOf()
      list.querySelector('ol').innerHTML = steps.map(s => { const scr = !!screenOf(s), on = !!dn[s.title]; return '<li' + (on ? ' class="plan-step-done"' : '') + '><span>' + esc(s.title) + '</span> <button type="button" class="plan-build" data-step="' + s.n + '" aria-label="' + (scr ? 'build it on the board: ' : 'build it: ') + esc(s.title) + '">' + (scr ? '🔲 build it on the board' : '▶ build it') + '</button> ' + doneBtn(s, on) + '</li>' }).join('')
    }
    const all = card.querySelector('.plan-all'); if (all) all.disabled = !steps.length
  }

  window.CARD_BUILDERS = window.CARD_BUILDERS || {}
  window.CARD_BUILDERS.plan = function buildPlan() {
    
    const body = node('<div class="plan-host">'
      + '<div class="plan-row"><label for="plan-file-in">plan</label>'
      + '<input id="plan-file-in" class="plan-file" list="plan-files" spellcheck="false" autocomplete="off" placeholder="a .md or .html in the sandbox" aria-label="the plan or guide to show">'
      + '<datalist id="plan-files"></datalist>'
      + '<button type="button" class="plan-again" title="show it again from the file" aria-label="show it again from the file">↻</button>'
      + '<button type="button" class="plan-all" title="every step, in order, one insert each" aria-label="build it all: every step, in order">▶ build it all</button></div>'
      + '<p class="plan-say" role="status" aria-live="polite"></p>'
      + '<div class="plan-walk" hidden role="region" aria-label="building it all"><span class="plan-walk-at" aria-live="polite"></span>'
      + '<button type="button" class="plan-skip">skip this step</button><button type="button" class="plan-stop">stop</button></div>'
      + '<p class="plan-build-say" role="status" aria-live="polite"></p>'
      + '<details class="plan-steps" open hidden><summary>the steps · build it</summary><ol></ol></details>'
      + '<div class="plan-view"></div></div>')
    card = window.makeCard({ id: 'plan', icon: 'cards/plan/plan.svg', title: 'PLAN', skin: 'p-plan', body, bottom: false })
    const inp = body.querySelector('.plan-file')
    inp.addEventListener('focus', listFiles)
    inp.addEventListener('change', () => open(inp.value))
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') open(inp.value) })
    body.querySelector('.plan-again').addEventListener('click', () => paint('open'))
    body.querySelector('.plan-all').addEventListener('click', () => buildAll())
    body.querySelector('.plan-skip').addEventListener('click', () => { if (walk) walk.skip = true })
    body.querySelector('.plan-stop').addEventListener('click', () => { if (walk) walk.stop = true })
    body.addEventListener('click', e => { const b = e.target.closest('.plan-build'); if (b) { e.preventDefault(); e.stopPropagation(); buildStep(+b.dataset.step) } })
    
    body.addEventListener('click', e => { const d = e.target.closest('.plan-done'); if (!d) return; e.preventDefault(); e.stopPropagation()
      const n = +d.dataset.done, st = stepsNow()[n - 1]; if (!st) return
      doneSet(st, d.getAttribute('aria-pressed') !== 'true')
      const again = body.querySelector('.plan-done[data-done="' + n + '"]'); if (again) again.focus() })
    listFiles(); watch()
    setTimeout(() => placeHome(card), 0)   
    const go = want || file; want = ''
    if (go) setTimeout(() => open(go), 30); else paint('open')
    return card
  }

  
  
  
  
  
  
  
  
  
  
  function placeHome(c) {
    return
    try {
      if (!c || !c.isConnected || !window.OZ_DOCK) return
      if ((JSON.parse(localStorage.getItem('toto_card_dock') || '{}')).plan) return   
      if (!(c.parentElement && c.parentElement.id === 'card-stack')) return           
      const z = document.querySelector('.zone[data-edge="right"]'); if (!z) return
      if ([...z.children].some(o => o !== c && o.classList && (o.classList.contains('card') || o.classList.contains('agent-bar')) && o.dataset.thin !== '1')) return
      window.OZ_DOCK.toWing(c, 'right', true)
      let px = 0; try { px = (JSON.parse(localStorage.getItem('toto_card_size') || '{}'))['plan:w'] || 0 } catch (_) {}
      
      
      const deskW = (document.getElementById('desk') || {}).offsetWidth || window.innerWidth
      if (!px) c.style.setProperty('--ab-size', Math.round(Math.max(420, Math.min(900, deskW * 0.4))) + 'px')
    } catch (_) {}
  }

  
  
  window.planOpen = function (name) {
    
    
    
    
    
    if (card && card.isConnected) { if (window.toggleCard) window.toggleCard('plan', true); return open(name) }
    want = name; if (window.toggleCard) window.toggleCard('plan', true); setTimeout(() => placeHome(card), 60); return { ok: true, file: name, opening: true }
  }
  window.PLAN = {
    open: window.planOpen,
    file: () => file,
    
    state: () => ({ file, open: !!(card && card.isConnected), kind: /\.html?$/i.test(file) ? 'html' : isJsonPlan(file) ? 'plan' : file ? 'md' : '', shownAt: when, changed: !!(card && card.querySelector('.plan-say.on')), steps: stepsNow().length, walk: walk ? walk.i + 1 : 0, said: (card && card.querySelector('.plan-build-say') || {}).textContent || '' }),
    steps: () => stepsNow().map(s => ({ n: s.n, title: s.title })),
    
    done: () => { const d = doneOf(); return { file: doneFile(), steps: stepsNow().filter(s => d[s.title]).map(s => ({ n: s.n, title: s.title, at: d[s.title].at })) } },
    toMd: J => planToMd(J), readJson: text => readPlanJson(text),   
    
    
    stepCode: (planFile, n, target) => { const e = (window.SANDBOX || {})[planFile]; if (!e) return ''
      const md = /\.json$/i.test(planFile) ? ((J => J ? planToMd(J) : '')(readPlanJson(e.data))) : String(e.data || '')
      const st = stepsOfMd(md), s = stepAt(n, st); return s ? planCodeFor(s.text, target) : '' },
    build: (which, opts) => buildStep(which, opts),
    screenOf: s => screenOf(s),   
    buildAll: opts => buildAll(opts),
    stop: () => { if (walk) walk.stop = true; return !!walk },
    html: () => (card && card.querySelector('.plan-md')) ? card.querySelector('.plan-md').innerHTML : (card && card.querySelector('.plan-frame') ? card.querySelector('.plan-frame').srcdoc : ''),
  }
})()
