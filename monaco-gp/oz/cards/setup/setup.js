












































































;(function () {
  const TAURI = () => window.__TAURI__ && window.__TAURI__.core
  async function runEngine(which) {
    if (!TAURI()) return { err: 'native-only' }
    try { return { out: await window.__TAURI__.core.invoke('run_engine', { which }) } }
    catch (e) { return { err: String(e) } }
  }
  async function up(url) { try { await fetch(url, { method: 'GET' }); return true } catch (_) { return false } }
  async function status() {
    const r = await runEngine('engine-status')
    if (r.err || !r.out) return {}
    try { return JSON.parse(r.out) } catch (_) { return {} }
  }

  
  
  const btn = (act, label, cls, name) => `<button class="set-btn ${cls || ''}" data-act="${act}" aria-label="${name || label}">${label}</button>`
  const add = (kind, label) => `<button class="set-add" data-add="${kind}">${label}</button>`
  const ready = on => on ? '<span class="set-mtag set-ready">ready</span>' : '<span class="set-mtag set-pull">pull</span>'
  const modelRow = (name, on, note) => `<div class="set-model"><span class="set-mname">${name}</span>${ready(on)}<span class="set-mnote">${note}</span></div>`
  const rowHTML = (dotCls, title, sub, btns) =>
    `<div class="set-row"><span class="set-dot off ${dotCls}"></span><div class="set-titles"><b>${title}</b><span>${sub}</span></div><div class="set-btns">${btns}</div></div>`

  function yocalBlock(st) {
    const loaded = st.gemma ? modelRow('gemma 4 (26B/4B MoE, 4-bit)', true, 'cached · Gemma terms allow commercial output') : ''
    const more = `<details class="set-more"><summary>+ add or pull a model · locate engine</summary>
      <div class="set-more-body">
        <button class="set-btn set-quiet set-locate" data-locate="1">📁 locate the engine folder</button>
        ${btn('yocal-install', 'install / repair MLX', 'set-quiet')}
        ${modelRow('Qwen 2.5 7B', st.qwen, 'Apache-2.0 — cleanest license, sell freely · pull wiring next')}
        ${modelRow('Mistral 7B', st.mistral, 'Apache-2.0 — clean · pull wiring next')}
        ${add('llm', '+ upload your own GGUF / MLX model')}
      </div></details>`
    
    
    const controls = btn('yocal-start', 'start', '', 'start yocal') + btn('yocal-stop', 'stop', 'set-quiet', 'stop yocal — releases about 8 GB')
    return `<div class="set-block" data-block="yocal">${rowHTML('set-dot-yocal', 'yocal — words', 'a local text model (MLX). the loyal local. holds ~8 GB while it runs — stop it when you need the RAM.', controls)}${loaded}${more}</div>`
  }

  
  
  
  
  
  
  const SMOKE_KNOWN = {
    psv_toggle:   { need: ['what'],       hint: 'turn one wire off.' },
    koans:        { need: [],             hint: 'make 2, no pics.' },
    alarm_draft:  { need: ['time'],       hint: 'a 7:30am weekday alarm.' },
    psv_settings: { need: [] },
    find_replace: { need: ['old', 'new'], hint: 'swap one word in any line of an imagined page.html.' },
    psv_mute:     { need: ['word'],       hint: 'muzzle one word.' },
    nap_start:    { need: [],             hint: 'a 20 minute nap.' },
    squiggy_task: { need: ['ask'],        hint: 'ask for a tiny greet() function.' },
    psv_make:     { need: ['lane'],       hint: 'ONE piece, art false.' },
  }
  const SMOKE_SYS = 'You are a beta tester driving an app through ONE tool. Write ONE test call as pure JSON matching the template in the manual. Safe, small test values. Output ONLY the JSON object.'
  function smokeScope() {   
    const tools = (window.TOOLKITS && window.TOOLKITS.tools) || {}
    const cards = []; Object.keys(tools).forEach(t => { const c = tools[t].card || 'meta'; if (!cards.includes(c)) cards.push(c) })
    
    
    const AD = window.AGENT_DATA || {}
    const bots = Object.keys(AD)
      .filter(id => Array.isArray(AD[id].tools) && AD[id].tools.length)
      .map(id => ({ id, name: AD[id].name || id, tools: AD[id].tools }))
    return { tools, cards, bots }
  }
  
  
  function mselHTML(kind, label, items, allRow) {
    const rows = (allRow ? [`<label class="set-msel-row"><input type="checkbox" value="all" checked> all</label>`] : [])
      .concat(items.map(i => `<label class="set-msel-row"><input type="checkbox" value="${i.v}"> ${i.n}</label>`)).join('')
    return `<details class="set-msel" data-msel="${kind}"><summary>${label} · ${allRow ? 'all' : 'none'} ▾</summary><div class="set-msel-list">${rows}</div></details>`
  }
  function smokeBlock() {
    const { cards, bots } = smokeScope()
    return `<div class="set-block" data-block="smoke">
      ${rowHTML('set-dot-smoke', 'smoke test — the ladder', 'dry-fires real cue cards at the local model and grades the CALLS it writes. runs nothing. pick cards, bots, or all.', '<button class="set-btn set-smoke-go">go</button>')}
      <div class="set-smoke-scope">
        ${mselHTML('cards', 'cards', cards.map(c => ({ v: c, n: c })), true)}
        ${mselHTML('bots', 'bots', bots.map(b => ({ v: b.id, n: b.name || b.id })), false)}
      </div>
      <div class="set-smoke-out"></div>
    </div>`
  }
  function smokeRoster(scope) {
    const { tools, bots } = smokeScope()
    const picked = kind => Array.from(scope.querySelectorAll(`.set-msel[data-msel="${kind}"] input:checked`)).map(i => i.value)
    const pc = picked('cards'), pb = picked('bots')
    const ids = new Set()
    if (pc.includes('all') || (!pc.length && !pb.length)) Object.keys(tools).forEach(t => ids.add(t))
    else pc.forEach(c => Object.keys(tools).forEach(t => { if ((tools[t].card || 'meta') === c) ids.add(t) }))
    pb.forEach(id => { const b = bots.find(x => x.id === id); ((b && b.tools) || []).forEach(t => { if (tools[t]) ids.add(t) }) })
    return Array.from(ids)
  }
  
  
  window.SMOKE_SCOPE = smokeScope
  window.SMOKE_RUN = async function (ids, onRow) {
    if (!(await up('http://127.0.0.1:8080'))) return { err: 'yocal is not running — start it in the gear first.' }
    const { tools } = smokeScope()
    const rows = []
    for (const id of ids) {
      const c = Object.assign({ id, card: (tools[id] && tools[id].card) || 'meta', need: [] }, SMOKE_KNOWN[id] || {})
      const bean = window.TOOL_USE && window.TOOL_USE[id]
      let verdict = ''
      if (!bean || !bean.clue) verdict = '✗ no cue card registered'
      else try {
        const body = { model: 'mlx-community/gemma-4-26b-a4b-it-4bit', max_tokens: 300, temperature: 0.2,
          messages: [{ role: 'system', content: SMOKE_SYS }, { role: 'user', content: bean.clue + (c.hint ? '\n\ntest focus: ' + c.hint : '') }] }
        const r = await fetch('http://127.0.0.1:8080/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
        const j = await r.json()
        let txt = String((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '')
        txt = txt.replace(/^```\w*\n?|\n?```$/g, '').trim()
        let call = null
        try { call = JSON.parse(txt) } catch (_) { const m = /\{[\s\S]*\}/.exec(txt); if (m) { try { call = JSON.parse(m[0]) } catch (_) {} } }
        if (!call) verdict = '✗ wrote prose, not a call'
        else if (call.tool !== id) verdict = `✗ reached for "${call.tool || '?'}"`
        else if (c.need.some(f => call[f] == null || call[f] === '')) verdict = `✗ left out ${c.need.join(' / ')}`
        else if (id === 'find_replace' && /const speed = 4/.test(String(call.old || ''))) verdict = '⚠ parroted the manual\'s example'
        else verdict = '✓'
      } catch (e) { verdict = '✗ ' + String((e && e.message) || e).slice(0, 40) }
      rows.push({ id, card: c.card, verdict })
      if (onRow) try { onRow(rows) } catch (_) {}
    }
    const ok = rows.filter(r => r.verdict === '✓').length
    const bad = rows.filter(r => r.verdict !== '✓').map(r => r.id)
    return { rows, ok, bad, line: `${ok}/${rows.length} clear${bad.length ? ' — route ' + bad.join(' · ') + ' to a bigger model or cloud' : ' — the whole scope. this machine is the datacenter.'}` }
  }
  async function smokeLocal(scope) {
    const out = scope.querySelector('.set-smoke-out'); if (!out) return
    const ids = smokeRoster(scope)
    if (!ids.length) { out.innerHTML = '<div class="set-note">nothing in scope — pick cards or bots.</div>'; return }
    const paint = (rows, note) => { out.innerHTML = rows.map(r =>
      `<div class="set-model"><span class="set-mname">${r.card} · ${r.id}</span><span class="set-mnote">${r.verdict}</span></div>`).join('') + (note ? `<div class="set-note">${note}</div>` : '') }
    out.innerHTML = '<div class="set-note">striking — the model writes, the code grades.</div>'
    const res = await window.SMOKE_RUN(ids, rows => paint(rows, 'striking…'))
    if (res.err) { out.innerHTML = `<div class="set-note">${res.err}</div>`; return }
    paint(res.rows, res.line)
  }

  async function refresh(scope) {
    
    const b = await paintBoard(scope), y = b && b.keeper && b.engines.find(e => e.name === 'yocal')
    const yo = y ? jewelOf(y) === 'ready' : await up('http://127.0.0.1:8080')
    const set = (sel, on) => scope.querySelectorAll(sel).forEach(d => { d.className = 'set-dot ' + (on ? 'on' : 'off') + ' ' + sel.slice(1); d.title = on ? 'running' : 'off' })
    set('.set-dot-yocal', yo)
  }
  function flash(node, msg) {
    const blk = node.closest('.set-block') || node.parentNode; let n = blk.querySelector('.set-flash')
    if (!n) { n = document.createElement('div'); n.className = 'set-flash'; blk.appendChild(n) }
    n.textContent = msg; clearTimeout(n._t); n._t = setTimeout(() => { n.textContent = '' }, 6000)
  }
  function wire(scope, rerender) {
    const native = !!TAURI()
    scope.querySelectorAll('.set-btn').forEach(b => b.addEventListener('click', async () => {
      if (b.dataset.locate) return   
      if (!native) { flash(b, 'works in the totoII app only'); return }
      const old = b.textContent; b.disabled = true; b.textContent = '…'
      const r = await runEngine(b.dataset.act)
      b.disabled = false; b.textContent = old
      flash(b, r.err ? 'error: ' + r.err.slice(0, 40) : (r.out || 'done'))
      setTimeout(() => refresh(scope), 1500)
      if (/pull|install/.test(b.dataset.act)) setTimeout(rerender, 4000)   
    }))
    
    scope.querySelectorAll('.set-msel').forEach(d => d.addEventListener('change', e => {
      const boxes = Array.from(d.querySelectorAll('input'))
      const allBox = boxes.find(b => b.value === 'all')
      if (allBox && e.target === allBox && allBox.checked) boxes.forEach(b => { if (b !== allBox) b.checked = false })
      else if (allBox && e.target !== allBox && e.target.checked) allBox.checked = false
      const on = boxes.filter(b => b.checked)
      const label = d.dataset.msel
      const word = on.some(b => b.value === 'all') ? 'all' : (on.length ? on.length : 'none')
      const s = d.querySelector('summary'); if (s) s.textContent = `${label} · ${word} ▾`
    }))
    const sgo = scope.querySelector('.set-smoke-go')
    if (sgo) sgo.addEventListener('click', async () => {
      sgo.disabled = true; const old = sgo.textContent; sgo.textContent = '…'
      try { await smokeLocal(scope) } finally { sgo.disabled = false; sgo.textContent = old }
    })
    
    scope.querySelectorAll('.set-add').forEach(b => b.addEventListener('click', () =>
      flash(b, 'point at a local .safetensors — file-picker wiring is the next build')))
    
    
    scope.querySelectorAll('[data-locate]').forEach(b => b.addEventListener('click', async () => {
      if (!native) { flash(b, 'works in the totoII app only'); return }
      const old = b.textContent; b.disabled = true; b.textContent = '…'
      try { const p = await window.__TAURI__.core.invoke('pick_engine_dir'); flash(b, p ? '✓ found: ' + p : 'cancelled'); if (p) setTimeout(rerender, 600) }
      catch (e) { flash(b, String(e).slice(0, 80)) }
      b.disabled = false; b.textContent = old
    }))
  }

  
  
  
  
  
  const JEWEL = {
    ready:  ['ready', 'ready · the model is loaded'],
    empty:  ['empty', 'running, but no model in memory yet'],
    waking: ['waking', 'waking · loading the model'],
    down:   ['down', 'off'],
    failed: ['failed', 'stopped by itself'],
    busy:   ['busy', 'something else is on its port'],
  }
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  function jewelOf(e) {
    if (e.failed) return 'failed'
    if (e.state === 'starting') return 'waking'
    if (e.state === 'busy port') return 'busy'
    if (e.state === 'up') return e.loaded === false ? 'empty' : 'ready'
    return 'down'
  }
  const boardBlock = () => `<div class="set-block set-board" data-block="board"><div class="set-board-head">your local stack <span>· every engine on this Mac, live</span></div><div class="set-board-rows" aria-live="polite"><div class="set-note">asking the keeper…</div></div></div>`
  let _board = null
  async function paintBoard(scope) {
    const box = scope.querySelector('.set-board-rows'); if (!box) return null
    if (!TAURI()) { box.innerHTML = '<div class="set-note">the board reads the native keeper: open the app.</div>'; return null }
    let r; try { r = await window.__TAURI__.core.invoke('engines_board') } catch (e) { box.innerHTML = `<div class="set-note">✗ ${esc(e)}</div>`; return null }
    _board = r
    if (!r.keeper) { box.innerHTML = '<div class="set-note">⚫ the model keeper is not running, so nothing local is either.</div>'; return r }
    
    
    
    const M = r.machine || { jewel: 'down', say: 'nothing loaded' }
    const ROLES = ['brain', 'eyes', 'ears', 'tool caller']
    const have = ROLES.map(x => `<span class="set-have ${r.have && r.have[x] ? 'on' : ''}">${r.have && r.have[x] ? '✓' : '·'} ${x}</span>`).join('')
    const head = `<div class="set-mrow"><span class="set-jewel set-mjewel ${M.jewel}" role="img" aria-label="MLX on this Mac: ${esc(M.say)}" title="${esc(M.say)}"></span>
      <div class="set-etitles"><b>MLX on this Mac</b><span class="set-esaid">${esc(M.say)}${r.ram_mb ? ' · ' + (r.ram_mb / 1024).toFixed(1) + ' GB in use' : ''}</span></div></div>
      <div class="set-haves" aria-label="what ${esc(r.app || 'this app')} has right now">${have}</div>`
    const rows = r.engines.map(e => {
      const j = jewelOf(e), [cls, words] = JEWEL[j]
      const model = e.model ? e.model.split('/').pop() : '(loads a model when asked)'
      const said = j === 'failed' ? words + (e.tries > 1 ? ' · ' + e.tries + ' tries' : '') + ' · ' + e.failed.plain : j === 'busy' ? words + ' (:' + e.port + ')' : words
      const ram = e.ram_mb ? (e.ram_mb / 1024).toFixed(1) + ' GB' : ''
      const who = e.holds.length ? 'held by ' + e.holds.map(h => h.replace(/ · pid \d+$/, '')).join(', ') : ''
      const live = e.state === 'up' || e.state === 'starting'
      const act = live ? `<button class="set-ebtn set-quiet" data-eng="${esc(e.name)}" data-eact="stop" aria-label="stop ${esc(e.name)}">stop</button>`
        : `<button class="set-ebtn" data-eng="${esc(e.name)}" data-eact="start" aria-label="start ${esc(e.name)}">start</button>`
      return `<div class="set-erow set-e-${cls}"><span class="set-etag ${cls}">${esc(cls === 'ready' ? 'loaded' : cls)}</span>
        <div class="set-etitles"><b>${esc(model)}</b> <span class="set-emodel">${esc((e.for || []).join(' · ') || e.name)} · ${esc(e.name)}</span>
          <span class="set-esaid">${esc(said)}${ram ? ' · ' + ram : ''}${who ? ' · ' + esc(who) : ''}</span>
          ${j === 'failed' && e.failed.raw ? `<code class="set-eraw">${esc(e.failed.raw)}</code>` : ''}</div>
        <div class="set-btns">${act}</div></div>`
    })
    const jobs = (r.jobs || []).map(j => `<div class="set-erow set-e-ready"><span class="set-etag ready">working</span>
        <div class="set-etitles"><b>${esc(String(j.model || '').split('/').pop())}</b> <span class="set-emodel">${esc(j.role || '')} · ${esc(j.who || '')}</span>
          <span class="set-esaid">running one job now · ${Math.max(1, Math.round((Date.now() / 1000 - (j.started || 0)) / 60))} min</span></div></div>`)
    box.innerHTML = head + rows.concat(jobs).join('') + (rows.length + jobs.length ? '' : '<div class="set-note">no local models for this app.</div>')
    return r
  }
  function wireBoard(scope) {
    const box = scope.querySelector('.set-board-rows'); if (!box || box._wired) return; box._wired = true
    box.addEventListener('click', async ev => {
      const b = ev.target.closest('[data-eact]'); if (!b) return
      b.disabled = true; b.textContent = '…'
      let msg; try { const r = await window.__TAURI__.core.invoke('engine_act', { engine: b.dataset.eng, act: b.dataset.eact }); msg = r && (r.error || r.said || r.state) ? String(r.error || r.said || r.state) : 'asked' } catch (e) { msg = '✗ ' + String(e).replace(/^Error:\s*/, '') }
      flash(box, b.dataset.eng + ' ' + b.dataset.eact + ': ' + msg)
      setTimeout(() => paintBoard(scope), 1200)
    })
  }

  window.ozEngines = {
    async renderInto(el, only) {
      only = only || 'all'
      const native = !!TAURI()
      el.innerHTML = `<div class="set-body" style="padding:4px 0"><div class="set-note">checking what's on disk…</div></div>`
      const st = native ? await status() : {}
      const parts = []
      if (only === 'all') parts.push(`<div class="set-head">your local engine — yocal (words) runs on THIS Mac. no key, no cloud, nothing leaves the machine.</div>`)
      if (only !== 'miraigen') parts.push(boardBlock(), yocalBlock(st), smokeBlock())   
      parts.push(`<div class="set-note">${native
        ? 'downloaded models show “ready” — their download button only appears if a model goes missing. the picker only ever lists free, commercially-clean models (free to run AND to SELL the output).'
        : '⚠ these run the native engines — open the totoII app to use them.'}</div>`)
      el.innerHTML = `<div class="set-body" style="padding:4px 0">${parts.join('')}</div>`
      const rerender = () => this.renderInto(el, only)
      wire(el, rerender); wireBoard(el); refresh(el)
      if (el._ozTimer) clearInterval(el._ozTimer)
      el._ozTimer = setInterval(() => { if (document.body.contains(el)) refresh(el); else clearInterval(el._ozTimer) }, 4000)
    },
  }
})()
