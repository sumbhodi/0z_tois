






























































































;(function () {
  
  
  
  window.OZ_GEAR_SVG = '<img class="oz-gear-ico" src="cards/gear/gear.png" alt="settings">'
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const get = k => localStorage.getItem(k) || ''
  const set = (k, v) => localStorage.setItem(k, v)

  
  
  
  
  
  
  
  window.makeSettings = function (host, opts) {
    opts = opts || {}
    
    
    const isCard = host.classList.contains('card') || !host.querySelector('.ab-head')
    const head = host.querySelector(opts.headSel || (isCard ? '.card-head' : '.ab-head'))
    if (!head || head.querySelector('.ab-gear')) return null   
    const content = opts.content || host.querySelector(isCard ? '.card-body' : '.convo')

    const gear = document.createElement('button')
    
    
    gear.className = 'ab-gear' + (isCard ? ' card-gear' : ''); gear.type = 'button'
    gear.innerHTML = window.OZ_GEAR_SVG || '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7zm7.43-2.53c.04-.32.07-.65.07-.97s-.03-.65-.07-.97l2.11-1.65a.5.5 0 0 0 .12-.64l-2-3.46a.5.5 0 0 0-.61-.22l-2.49 1a7.3 7.3 0 0 0-1.69-.98l-.38-2.65A.49.49 0 0 0 14 2h-4a.49.49 0 0 0-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1a.5.5 0 0 0-.61.22l-2 3.46a.5.5 0 0 0 .12.64L4.57 11c-.04.32-.07.65-.07.97s.03.65.07.97l-2.11 1.65a.5.5 0 0 0-.12.64l2 3.46c.14.24.44.32.68.22l2.49-1c.52.39 1.08.73 1.69.98l.38 2.65c.05.24.26.42.49.42h4c.24 0 .44-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.24.1.54.02.68-.22l2-3.46a.5.5 0 0 0-.12-.64l-2.11-1.65z"/></svg>'
    gear.title = opts.title || 'settings'
    gear.addEventListener('mousedown', e => e.stopPropagation())   
    
    
    
    
    
    
    
    
    
    if (window.mountGear) window.mountGear(head, gear)
    else head.appendChild(gear)   

    const panel = document.createElement('div')
    panel.className = 'tutor-settings'; panel.hidden = true   
    const parent = content ? content.parentNode : host
    parent.insertBefore(panel, content || null)

    
    
    
    const show = on => {
      panel.hidden = !on
      if (content) { content.hidden = on; content.style.display = on ? 'none' : '' }
      if (!on) return
      panel.innerHTML = ''
      if (opts.render) opts.render(panel)
      if (!isCard) { try { foldGear(panel, host) } catch (_) {} }   
      if (!panel.querySelector('.ls-close')) {
        const row = document.createElement('div'); row.className = 'ls-close-row'
        row.innerHTML = '<button class="ls-close">✕ close settings</button>'
        panel.appendChild(row)
      }
    }
    gear.addEventListener('click', e => { e.stopPropagation(); show(panel.hidden) })
    panel.addEventListener('click', e => { if (e.target.closest('.ls-close')) show(false) })
    return { gear, panel, show }
  }

  
  
  
  
  
  
  
  
  
  
  function foldGear(panel, host) {
    const a = (host && host.dataset && host.dataset.agent) || ''
    const kids = Array.from(panel.children).filter(el => !el.classList.contains('ls-close-row'))
    if (!kids.length) return
    const has = (el, sel) => el.matches && (el.matches(sel) || el.querySelector(sel))
    const k = el => {
      if (has(el, '[data-k$="_skin"]')) return 'look'
      if (has(el, '[data-k$="_model"], [data-k$="_voice"], [data-k^="toto_lane_"], .ls-voice, [data-voice-apply], .ls-voice-test')) return 'voice'
      if (has(el, '[data-k$="_name"], [data-k$="_pronouns"], [data-k$="_persona"], [data-k$="_backstory"], .ls-skillnote')) return 'profile'
      if (has(el, 'button[data-super-goalie], button[data-brain], button[data-think], button[data-watch]')) return 'mind'   
      if (has(el, '.tm-body, .tm-add, .wv-reset, .wv-del, [data-mem], .mem-row')) return 'memory'
      return ''
    }
    
    
    const into = {}, order = ['picture', 'profile', 'voice', 'mind', 'memory', 'work', 'look', 'more', 'reset']; let pending = []
    for (const el of kids) { const b = k(el); if (!b) { pending.push(el); continue } (into[b] = into[b] || []).push(...pending, el); pending = [] }
    if (pending.length) (into.more = into.more || []).push(...pending)
    
    
    
    
    
    const mk = html => { const t = document.createElement('div'); t.innerHTML = html; return t.firstElementChild }
    into.picture = [mk(faceRow(a))]; into.work = [mk(workRow(a))]; into.reset = [mk(resetRow(a))]
    
    if (!into.look) { const sk = mk(skinField(a)); wireSkin(sk, a); into.look = [sk] }
    const key = 'oz_gear_open_' + a; let open = null; try { open = JSON.parse(sessionStorage.getItem(key) || 'null') } catch (_) {}
    if (!Array.isArray(open)) open = ['profile']
    const reg = ((window.REG && window.REG.agents) || []).find(x => x && x.id === a) || {}
    const name = get('toto_bot_' + a + '_name') || reg.label || a
    const selText = sel => { const e = panel.querySelector(sel); return e && e.selectedOptions && e.selectedOptions[0] ? e.selectedOptions[0].textContent.trim() : '' }
    
    const RUNG = { talk: 'talk', cli: 'pencil', robot: 'pancakes', reach: 'telescope', god: 'god' }
    const tierNow = () => { const o = host.querySelector('.ab-head .oz-perm-opt.on'); return o ? (RUNG[o.dataset.t] || o.textContent.trim()) : '' }
    const onCount = () => panel.querySelectorAll('button[data-super-goalie][aria-pressed="true"], button[data-brain][aria-pressed="true"], button[data-think][aria-pressed="true"], button[data-watch][aria-pressed="true"]').length   
    const LABEL = {
      
      look: () => ['skin', 'the hat or theme ' + name + ' wears'],
      
      
      voice: () => [[selText('[data-k$="_model"]').split('/').pop(), /default/i.test(selText('[data-k$="_voice"]')) ? '' : selText('[data-k$="_voice"]')].filter(Boolean).join(' · ') || 'model · voice', 'model · tool calling · voice'],
      profile: () => ['profile', 'name · pronouns · persona · backstory'],
      
      mind: () => ['reach & mind' + (tierNow() ? ' · ' + tierNow() : ''), 'the dial · ⚽ super goalie · 🛎 second brain · 💭 thinking · 👁 watch' + (onCount() ? ' · ' + onCount() + ' on' : '')],
      memory: () => ['memory', 'memories · reset to the seed · add a memory'],
      more: () => ['more', 'everything else this bot’s gear keeps'],
      picture: () => [name + '’s picture', get('toto_bot_' + a + '_face') ? 'a face is set · album · + · ✕' : 'no face yet: the skin’s art stands in · album · +'],
      work: () => ['their work', 'what the gallery holds for ' + name],
      reset: () => ['reset', name + '’s chart back to the seed · press twice'],
    }
    const close = panel.querySelector('.ls-close-row')
    for (const b of order) {
      if (!into[b]) continue
      const d = document.createElement('details'); d.className = 'abar'; d.dataset.bar = b; if (open.indexOf(b) > -1) d.open = true
      const sm = document.createElement('summary'); const [t, h] = LABEL[b](); sm.innerHTML = '<span>' + esc(t) + '</span><span class="abar-hint">' + esc(h) + '</span>'
      const body = document.createElement('div'); body.className = 'abar-body'
      if (b === 'mind') body.appendChild(dialMirror(host))
      into[b].forEach(el => body.appendChild(el))
      d.appendChild(sm); d.appendChild(body); panel.insertBefore(d, close || null)
      d.addEventListener('toggle', () => { const now = Array.from(panel.querySelectorAll('details.abar[open]')).map(x => x.dataset.bar); try { sessionStorage.setItem(key, JSON.stringify(now)) } catch (_) {} })
    }
    gearButtons(panel, a, name, into, close)   
    wireFace(panel, a, name); wireWork(panel, a, name); wireReset(panel, a, name)   
    
    const relabel =() => panel.querySelectorAll('details.abar').forEach(d => { const L = LABEL[d.dataset.bar]; if (!L) return; const [t, h] = L(); const sp = d.querySelector('summary').children; if (sp[0]) sp[0].textContent = t; if (sp[1]) sp[1].textContent = h })
    panel.addEventListener('change', relabel); panel.addEventListener('click', () => setTimeout(relabel, 0)); panel.addEventListener('input', e => { if (e.target && /_name$/.test(e.target.dataset && e.target.dataset.k || '')) relabel() })
  }
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const GAL = { COLS: 6, TW: 384, TH: 216, CAP: 56, HEAD: 60 }
  function galRows() {
    const f = window.SANDBOX && window.SANDBOX['commons/gallery/index.jsonl']; if (!f || typeof f.data !== 'string') return null
    const out = []; f.data.split('\n').forEach(l => { if (!l.trim()) return; try { const r = JSON.parse(l); r._line = l.toLowerCase(); out.push(r) } catch (_) {} }); return out
  }
  function galFor(a, name) {
    const rows = galRows(); if (!rows) return null
    const words = [a, String(name || '').toLowerCase()].filter((w, i, L) => w && L.indexOf(w) === i)
    return rows.filter(r => words.some(w => r._line.indexOf(w) > -1))
  }
  
  function galTile(r, all, size) {
    return new Promise(res => {
      const f = window.SANDBOX && window.SANDBOX['commons/gallery/sheets/' + r.sheet + '.jpg']; const src = f && (f.data || f.url)
      if (!src || !/^data:image|^blob:|^oz:|^https?:/.test(src)) return res(null)
      const same = all.filter(x => x.sheet === r.sheet).sort((x, y) => x.n - y.n), i = same.findIndex(x => x.path === r.path && x.n === r.n); if (i < 0) return res(null)   
      const im = new Image(); im.onload = () => { try {
        const x = (i % GAL.COLS) * GAL.TW, y = GAL.HEAD + Math.floor(i / GAL.COLS) * (GAL.TH + GAL.CAP), side = GAL.TH
        const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(im, x + (GAL.TW - side) / 2, y, side, side, 0, 0, size, size)
        res(c.toDataURL('image/png')) } catch (_) { res(null) } }
      im.onerror = () => res(null); im.src = src
    })
  }
  
  function smallFace(file, size) {
    return new Promise(res => { const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => {
      const side = Math.min(im.width, im.height), c = document.createElement('canvas'); c.width = c.height = size
      c.getContext('2d').drawImage(im, (im.width - side) / 2, (im.height - side) / 2, side, side, 0, 0, size, size); res(c.toDataURL('image/png')) }
      im.onerror = () => res(null); im.src = rd.result }; rd.onerror = () => res(null); rd.readAsDataURL(file) })
  }
  
  
  function faceRow(a) {
    const face = get('toto_bot_' + a + '_face')
    return `<div class="ls-row gear-face" data-face-row>`
      + `<div class="gear-face-now">${face ? `<img class="gear-face-img" src="${esc(face)}" alt="${esc(a)}’s face">` : `<span class="gear-face-none">no face yet: the skin’s art stands in</span>`}</div>`
      + `<div class="gear-face-btns" role="group" aria-label="choose ${esc(a)}’s face">`
      + `<button type="button" data-face="album" title="Choose from ${esc(a)}’s album (the gallery)">album</button>`
      + `<button type="button" data-face="all" title="Choose from the whole gallery">all</button>`
      + `<button type="button" data-face="file" title="Choose from disk" aria-label="choose a picture from disk">+</button>`
      + `<button type="button" data-face="clear" title="Remove the face: the skin’s art comes back" aria-label="remove the face"${face ? '' : ' disabled'}>✕</button></div>`
      + `<input type="file" accept="image/*" data-face-file hidden aria-label="a picture from disk">`
      + `<div class="gear-face-grid" role="group" aria-label="pictures to choose from" hidden></div><div class="ls-skillnote gear-face-say" aria-live="polite"></div></div>`
  }
  function setFace(panel, a, data) {
    try { if (data) set('toto_bot_' + a + '_face', data); else localStorage.removeItem('toto_bot_' + a + '_face') } catch (e) { const s = panel.querySelector('.gear-face-say'); if (s) s.textContent = 'could not keep it: ' + e.message; return }
    if (window.ozRefaceAgent) window.ozRefaceAgent(a)   
    const now = panel.querySelector('.gear-face-now'); if (now) now.innerHTML = data ? `<img class="gear-face-img" src="${esc(data)}" alt="${esc(a)}’s face">` : `<span class="gear-face-none">no face yet: the skin’s art stands in</span>`
    const x = panel.querySelector('[data-face="clear"]'); if (x) x.disabled = !data
    panel.dispatchEvent(new Event('change'))   
  }
  async function showGrid(panel, a, rows, say) {
    const grid = panel.querySelector('.gear-face-grid'), sayEl = panel.querySelector('.gear-face-say'); grid.innerHTML = ''; grid.hidden = false
    const all = galRows() || [], stills = rows.filter(r => r.kind === 'still').slice(0, 24)
    sayEl.textContent = say(stills.length)
    for (const r of stills) {
      const pic = await galTile(r, all, 96); if (!pic) continue
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gear-face-pick'; b.setAttribute('aria-label', 'use ' + (r.name || 'this picture'))
      b.innerHTML = `<img src="${pic}" alt="">`; b.addEventListener('click', async e => { e.preventDefault(); const big = await galTile(r, all, 160); if (big) setFace(panel, a, big); grid.hidden = true })
      grid.appendChild(b)
    }
    if (stills.length && !grid.children.length) sayEl.textContent = 'the gallery has ' + stills.length + ' here, but its sheets are not in this app’s reach yet'
  }
  function wireFace(panel, a, name) {
    const row = panel.querySelector('[data-face-row]'); if (!row) return
    const file = row.querySelector('[data-face-file]')
    row.querySelectorAll('button[data-face]').forEach(b => b.addEventListener('click', async e => {
      e.preventDefault(); const k = b.dataset.face
      if (k === 'clear') return setFace(panel, a, '')
      if (k === 'file') return file.click()
      const rows = k === 'album' ? galFor(a, name) : galRows()
      if (!rows) { row.querySelector('.gear-face-say').textContent = 'the gallery is not in this app yet (commons/gallery/index.jsonl)'; return }
      showGrid(panel, a, rows, n => k === 'album' ? (n ? n + ' in ' + name + '’s album' : 'nothing in the gallery names ' + name + ' yet: “all” shows everything') : n + ' pictures in the gallery (the first 24)')
    }))
    file.addEventListener('change', async () => { const f = file.files && file.files[0]; if (!f) return; const d = await smallFace(f, 160); if (d) setFace(panel, a, d); file.value = '' })
  }
  
  function workRow(a) { return `<div class="ls-row gear-work" data-work-row><div class="ls-skillnote gear-work-say" aria-live="polite"></div><div class="gear-face-grid gear-work-grid" role="group" aria-label="${esc(a)}’s work"></div></div>` }
  async function wireWork(panel, a, name) {
    const row = panel.querySelector('[data-work-row]'); if (!row) return
    const say = row.querySelector('.gear-work-say'), grid = row.querySelector('.gear-work-grid'), rows = galFor(a, name)
    if (!rows) { say.textContent = 'the gallery is not in this app yet'; return }
    say.textContent = rows.length ? rows.length + ' in the gallery for ' + name + (rows.length > 12 ? ' (the newest 12 shown)' : '') : 'nothing in the gallery for ' + name + ' yet'
    const all = galRows() || []
    for (const r of rows.slice(-12).reverse()) { const pic = await galTile(r, all, 96); if (!pic) continue; const im = document.createElement('img'); im.src = pic; im.alt = r.name || ''; im.title = (r.name || '') + ' · ' + (r.kind || ''); grid.appendChild(im) }
  }
  
  
  
  const RESET_KEYS = a => ['name', 'pronouns', 'persona', 'backstory', 'model', 'voice', 'skin', 'face', 'watch'].map(k => 'toto_bot_' + a + '_' + k).concat(['toto_lane_' + a, 'toto_think_' + a, 'oz_brain_' + a])
  function resetRow(a) { return `<div class="ls-row gear-reset-row"><button type="button" class="gear-reset" data-gear-reset>reset ${esc(a)} to the seed</button><div class="ls-skillnote">its name, pronouns, persona, backstory, model, voice, skin and face go back to how it shipped. Its memories and work stay.</div></div>` }
  function wireReset(panel, a, name) {
    const b = panel.querySelector('[data-gear-reset]'); if (!b) return
    b.addEventListener('click', e => {
      e.preventDefault()
      if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.dataset.label = b.textContent; b.textContent = 'press again to reset ' + name; b.classList.add('armed'); setTimeout(() => { if (b.isConnected && b.dataset.armed === '1') { b.dataset.armed = ''; b.textContent = b.dataset.label; b.classList.remove('armed') } }, 4000); return }
      RESET_KEYS(a).forEach(k => { try { localStorage.removeItem(k) } catch (_) {} })
      if (window.rebuildAgentIfLive) window.rebuildAgentIfLive(a)   
    })
  }
  const GEAR_GROUPS = [
    
    
    
    
    { id: 'who',    ico: '👤', bars: ['picture', 'profile'],      hint: 'picture · name · pronouns · persona · backstory' },
    { id: 'brain',  ico: '💡', bars: ['voice', 'mind'],           hint: 'model · voice · reach & mind' },
    { id: 'memory', ico: '📚', bars: ['memory', 'work'],          hint: 'their memory · their work' },
    { id: 'more',   ico: '⋯',  bars: ['look', 'more', 'reset'],   hint: 'skin (the hat) · everything else · reset' },
  ]
  function gearButtons(panel, a, name, into, close) {
    const row = document.createElement('div'); row.className = 'gear-btns'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', name + '’s settings: four groups')
    const bars = () => Array.from(panel.querySelectorAll(':scope > details.abar'))
    const pick = g => {
      row.dataset.on = g || ''
      row.querySelectorAll('.gear-btn').forEach(b => b.setAttribute('aria-pressed', b.dataset.group === g ? 'true' : 'false'))
      const G = GEAR_GROUPS.find(x => x.id === g)
      const mine = bars().filter(d => G && G.bars.indexOf(d.dataset.bar) > -1)
      bars().forEach(d => { d.hidden = mine.indexOf(d) < 0 })
      if (mine.length === 1) mine[0].open = true   
    }
    for (const G of GEAR_GROUPS) {
      const n = G.bars.filter(b => into[b]).length
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gear-btn'; b.dataset.group = G.id
      b.innerHTML = '<span class="gear-btn-ico" aria-hidden="true">' + G.ico + '</span><span class="gear-btn-word">' + G.id + '</span>'
      b.setAttribute('aria-pressed', 'false')
      if (!n) { b.setAttribute('aria-disabled', 'true'); b.title = 'nothing kept here for ' + name; b.setAttribute('aria-label', G.id + ', nothing kept here for ' + name) }
      else { b.title = G.hint; b.setAttribute('aria-label', G.id + ': ' + G.hint) }
      b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (!n) return; pick(row.dataset.on === G.id ? '' : G.id) })
      row.appendChild(b)
    }
    panel.insertBefore(row, panel.firstChild)
    pick('')
  }
  
  
  function dialMirror(host) {
    const row = document.createElement('div'); row.className = 'ls-row abar-dial'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'permission tier — how far this bot may reach')
    const draw = () => {
      const opts = host.querySelectorAll('.ab-head .oz-perm-opt'); row.innerHTML = ''
      if (!opts.length) { row.innerHTML = '<span class="ls-label" style="font-weight:400">the dial is on the bar’s head</span>'; return }
      opts.forEach(o => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'abar-tier' + (o.classList.contains('on') ? ' on' : '') + (o.dataset.ask ? ' ask' : '')
        b.innerHTML = o.innerHTML; b.setAttribute('aria-pressed', o.classList.contains('on') ? 'true' : 'false')
        b.title = o.dataset.ask ? 'above this bot’s ceiling: asks for your OK' : o.textContent.trim()
        b.addEventListener('click', e => { e.stopPropagation(); o.click(); setTimeout(draw, 0) })
        row.appendChild(b)
      })
    }
    draw(); return row
  }

  
  function field(k, label, ph, rows, fallback) {
    const v = get(k) || fallback || ''
    const input = rows > 1
      ? `<textarea class="ls-ta" rows="${rows}" data-k="${k}" spellcheck="false" placeholder="${esc(ph)}">${esc(v)}</textarea>`
      : `<input class="ls-in" type="text" data-k="${k}" value="${esc(v)}" placeholder="${esc(ph)}">`
    return `<div class="ls-row"><label class="ls-label">${label}</label>${input}</div>`
  }
  function modelField(a) {
    const avail = (window.REG && window.REG.availableModels && window.REG.availableModels(a)) || []
    if (!avail.length) return `<div class="ls-row"><label class="ls-label">model</label><div class="ls-skillnote">add + save a key in the ⚙️ settings card to unlock a model.</div></div>`
    
    
    
    
    
    
    
    const live = (() => { try { const p = !get('toto_bot_' + a + '_model') && window.pickProvider ? window.pickProvider(a) : null; return p && p.model } catch (_) { return null } })()
    const cur = get('toto_bot_' + a + '_model') || live || 'claude-haiku-4-5'
    const groups = avail.map(p => `<optgroup label="${esc(p.name)}">${p.models.map(m => `<option value="${esc(m)}"${m === cur ? ' selected' : ''}>${esc(m)}</option>`).join('')}</optgroup>`).join('')
    
    return `<div class="ls-row"><label class="ls-label">model</label><select class="ls-sel" data-k="toto_bot_${a}_model" data-model>${groups}</select></div>` + laneField(a)
  }
  
  
  
  
  function laneField(a) {
    if (!window.OZ_NATIVE) return ''
    const cur = get('toto_lane_' + a)
    let now = ''; try { const was = localStorage.getItem('toto_lane_' + a); localStorage.removeItem('toto_lane_' + a); now = window.OZ_NATIVE.lane(a); if (was != null) localStorage.setItem('toto_lane_' + a, was) } catch (_) {}
    const say = { native: "the provider's own (schema)", text: "0z's own (the fences)" }
    const rows = [['', "this bot's default \u2014 now: " + (say[now] || say.text)], ['native', say.native], ['text', say.text]]
    return `<div class="ls-row"><label class="ls-label">tool calling</label><select class="ls-sel" data-lane data-k="toto_lane_${a}" aria-label="tool calling for ${esc(a)}">${rows.map(([v, t]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`
  }
  function skinField(a) {
    const skins = (window.REG && window.REG.skins) || []
    const cur = get('toto_bot_' + a + '_skin')
    const opts = ['<option value="">— default hat —</option>']
      .concat(skins.map(s => `<option value="${esc(s)}"${s === cur ? ' selected' : ''}>${esc(s)}</option>`)).join('')
    return `<div class="ls-row"><label class="ls-label">skin (the hat)</label><select class="ls-sel" data-k="toto_bot_${a}_skin" data-skin>${opts}</select></div>`
  }
  
  
  
  function voiceOptions(a) {
    const list = (window.OZ_VOICE && window.OZ_VOICE.voices && window.OZ_VOICE.voices()) || []
    
    const cur = (window.OZ_VOICE && window.OZ_VOICE.voicePref) ? window.OZ_VOICE.voicePref(a) : (get('toto_bot_' + a + '_voice') || get('oz-voice') || '')
    
    const K = window.OZ_KOKORO && window.OZ_KOKORO.VOICES
    const kok = K ? `<optgroup label="in the browser · no key (downloads once)">` + Object.keys(K).map(id =>
      `<option value="kokoro:${id}"${'kokoro:' + id === cur ? ' selected' : ''}>${esc(K[id])}</option>`).join('') + `</optgroup>` : ''
    
    
    const rank = (window.OZ_VOICE && window.OZ_VOICE.rankVoice) || (() => 0), qual = (window.OZ_VOICE && window.OZ_VOICE.quality) || (() => '')
    
    
    const seen = new Set(), sorted = list.slice().sort((a, b) => rank(b) - rank(a)).filter(v => { const k = v.voiceURI || (v.name + '|' + v.lang); if (seen.has(k)) return false; seen.add(k); return true })
    const val = v => v.voiceURI || v.name
    const opt = v => `<option value="${esc(val(v))}"${(val(v) === cur || v.name === cur) ? ' selected' : ''}>${esc(v.name)}${qual(v) ? ' · ' + qual(v) : ''}${v.lang ? ' · ' + esc(v.lang) : ''}</option>`
    const en = sorted.filter(v => /^en/i.test(v.lang || '')), rest = sorted.filter(v => !/^en/i.test(v.lang || ''))
    
    
    const CV = (window.OZ_VOICE && window.OZ_VOICE.CLOUD_VOICES) || null
    const hasKey = !!(window.OZ_VOICE && window.OZ_VOICE.hasCloudKey && window.OZ_VOICE.hasCloudKey())
    const cloud = CV ? `<optgroup label="cloud · your OpenAI key · pennies, best phrasing${hasKey ? '' : ' (add the key in gear → API)'}">` + Object.keys(CV).map(id =>
      `<option value="openai:${id}"${'openai:' + id === cur ? ' selected' : ''}${hasKey ? '' : ' disabled'}>${esc(CV[id])}</option>`).join('') + `</optgroup>` : ''
    return '<option value="">— system default —</option>' + cloud + kok +
      (en.length ? `<optgroup label="this device · English (best first)">` + en.map(opt).join('') + `</optgroup>` : '') +
      (rest.length ? `<optgroup label="this device · other languages">` + rest.map(opt).join('') + `</optgroup>` : '')
  }
  function voiceField(a) {
    if (!(window.OZ_VOICE && window.OZ_VOICE.hasTTS)) return `<div class="ls-row"><label class="ls-label">voice</label><div class="ls-skillnote">no speech engine on this device.</div></div>`
    return `<div class="ls-row"><label class="ls-label">voice</label><select class="ls-sel" data-k="toto_bot_${a}_voice" data-voice>${voiceOptions(a)}</select></div>`
      + `<div class="ls-row"><label class="ls-label">apply to</label>`
      + `<select class="ls-sel" data-voice-scope><option value="this">just ${esc(a)}</option><option value="all">all bots</option></select>`
      + `<button class="ls-in ls-voice-test" type="button" data-voice-test style="flex:0 0 auto;cursor:pointer;text-align:center">▶ test</button></div>`
  }
  function wireVoice(scope, a) {
    const sel = scope.querySelector('select[data-voice]'); if (!sel) return
    const scopeSel = scope.querySelector('select[data-voice-scope]')
    
    const refill = () => { const cur = sel.value; sel.innerHTML = voiceOptions(a); if (cur) sel.value = cur }
    if (sel.options.length <= 1) { try { window.speechSynthesis.addEventListener('voiceschanged', refill); setTimeout(refill, 400) } catch (_) {} }
    sel.addEventListener('change', () => {
      const val = sel.value, s = scopeSel ? scopeSel.value : 'this'
      if (s === 'all') { set('oz-voice', val); set('toto_bot_' + a + '_voice', '') }   
      else set('toto_bot_' + a + '_voice', val)
    })
    const test = scope.querySelector('[data-voice-test]')
    if (test) test.addEventListener('click', e => {
      e.preventDefault()
      
      const note = test.nextElementSibling && test.nextElementSibling.classList.contains('ls-voice-note') ? test.nextElementSibling : (() => { const n = document.createElement('span'); n.className = 'ls-voice-note'; n.style.cssText = 'margin-left:8px;opacity:.8;font-size:.9em'; test.after(n); return n })()
      if (window.OZ_VOICE && window.OZ_VOICE.preview) window.OZ_VOICE.preview(sel.value, 'This is how ' + a + ' will sound.', t => { note.textContent = t })
      else if (window.OZ_VOICE && window.OZ_VOICE.speak) window.OZ_VOICE.speak('This is how ' + a + ' will sound.', { force: true, agentId: a })
    })
  }

  
  
  
  
  
  
  
  function wireModel(scope, a) {
    const twin = (window.AGENT_DATA && window.AGENT_DATA[a] && window.AGENT_DATA[a].modelTwin) || ''
    scope.querySelectorAll('select[data-model]').forEach(el => el.addEventListener('change', () => {
      set(el.dataset.k, el.value)
      if (twin) { set('toto_bot_' + a + '_model', el.value); set('toto_bot_' + twin + '_model', el.value) }
    }))
    scope.querySelectorAll('select[data-lane]').forEach(el => el.addEventListener('change', () => { set(el.dataset.k, el.value) }))   
  }
  
  function wireSkin(scope, a) {
    scope.querySelectorAll('select[data-skin]').forEach(el => el.addEventListener('change', () => {
      set(el.dataset.k, el.value)
      if (window.rebuildAgentIfLive) window.rebuildAgentIfLive(a)
    }))
  }

  
  
  
  function paperFields(a) {
    
    
    if (!(window.REG && window.REG.hasCap && window.REG.hasCap(a, 'paper'))) return ''
    const sel = (k, label, note, opts, d) => { const cur = get(k) || d; return `<div class="ls-row"><label class="ls-label">${label}</label><select class="ls-sel" data-paper data-k="${k}">${opts.map(([v, t]) => `<option value="${v}"${String(v) === String(cur) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>` + (note ? `<div class="ls-skillnote">${esc(note)}</div>` : '') }
    let book = 0; try { const f = window.SANDBOX && window.SANDBOX['feedline/links.json']; book = f ? JSON.parse(f.data || '[]').length : 0 } catch (_) {}
    return `<div class="ls-skillnote" style="margin-top:12px"><b>the paper</b> — the Feedline's knobs; they take on the next cut.</div>`
      + sel('feedline-target', 'how long a paper', "the Port Side View's front page runs about seventy stories.", [['40', 'about 40 stories'], ['70', 'about 70, a front page'], ['100', 'about 100'], ['0', 'everything that earns a 7']], '70')
      + sel('feedline-wires', 'wires per cut', 'the newsie picks them; more wires, more tokens.', [['3-6', '3 to 6'], ['4-8', '4 to 8'], ['6-10', '6 to 10']], '4-8')
      + sel('feedline-per-wire', 'candidates per wire', 'how deep into each wire the cut looks; the link book adds older ones.', [['25', '25'], ['40', '40'], ['60', '60']], '40')
      + `<div class="ls-row"><label class="ls-label">the link book</label><input class="ls-in" type="number" min="200" step="100" data-k="wire-db-max" value="${esc(get('wire-db-max') || '3000')}" aria-label="how many links the book keeps"></div>`
      + `<div class="ls-skillnote">one line per link seen, no pictures; ${book} in it now. past the cap the oldest-seen go first. nothing here leaves this machine.</div>`
      + bibleFields() + cookieFields() + ladderFields()
      + `<div class="ls-row" style="margin-top:10px"><label class="ls-label">the paper</label>${paperBtn('paper-reset', 'reset the paper to factory')}</div>`
      + `<div class="ls-skillnote">the editions, the bible, the link book, the drawer, the reading log and the knobs go; the wires' catalog, your keys and the chats stay.</div>`
  }
  
  
  
  function ladderFields() {
    let L = {}; try { L = JSON.parse(get('read-ladder') || '{}') || {} } catch (_) {}
    const onTop = k => L[k] !== false
    const onB = k => ((L.bouncer || {})[k] !== false)
    const row = (k, label, note, sub) => `<div class="ls-row" style="align-items:center${sub ? ';padding-left:18px' : ''}"><label class="ls-label" style="flex:1 1 auto;font-weight:400">${label} <span style="opacity:.65">· ${note}</span></label><input type="checkbox" data-ladder="${k}"${(sub ? onB(k.slice(8)) : onTop(k)) ? ' checked' : ''}></div>`
    return `<div class="ls-skillnote" style="margin-top:12px"><b>the read ladder</b> — how a link becomes text, rung by rung. Toggle, don't edit; you can brick it, and the factory reset walks it back. The code behind it: <i>shell/clean-read.js</i>.</div>`
      + row('robots', 'the rules check', 'robots.txt first — a page the site asks bots to skip stays skipped; we answer to a higher authority')
      + row('eyesFirst', 'eyes first', 'a seeing bot gets the rendered page and its picture (the crawl rung with a shot)')
      + row('ally', 'the a11y rung', 'a plain fetch read clean by trafilatura on the local server — deterministic, no middleman; first for blind bots')
      + row('crawl', 'the crawl rung', 'real Chromium at 127.0.0.1:11235 — it is not part of this beta')
      + `<div class="ls-skillnote">the paste ask has no switch — the human rung always answers. <b>the bouncer's verdicts</b>, one each:</div>`
      + row('bouncer.challenge', 'challenge', 'prove-you-are-human pages', 1)
      + row('bouncer.paywall', 'paywall', "including the page's own declaration", 1)
      + row('bouncer.login', 'login wall', 'members only past this point', 1)
      + row('bouncer.refused', 'refused', 'the site, or the reader service, said no', 1)
      + row('bouncer.thin', 'thin read', 'almost nothing came back', 1)
      + `<div class="ls-row" style="margin-top:6px"><label class="ls-label">the ladder</label>${paperBtn('ladder-reset', 'reset the ladder to factory')}</div>`
  }
  
  
  const sbFile = name => { try { const f = window.SANDBOX && window.SANDBOX[name]; return f ? JSON.parse(f.data || 'null') : null } catch (_) { return null } }
  const sbPut = (name, obj) => { try { window.SANDBOX[name] = { kind: 'code', ext: 'json', mime: '', data: JSON.stringify(obj) } } catch (_) {} }
  
  
  
  
  const sbGone = name => { try { if (window.OZ_FS && window.OZ_FS.remove) window.OZ_FS.remove(name); delete window.SANDBOX[name] } catch (_) {} }
  const paperBtn = (act, label) => `<button class="ls-in" type="button" data-paper-act="${act}" style="flex:0 0 auto;cursor:pointer;text-align:center">${esc(label)}</button>`
  function bibleFields() {
    const b = sbFile('feedline/bible.json') || {}
    const B = window.BIBLE, txt = B ? B.text(Object.assign({ editions: 0 }, b)) : ''
    const led = B ? B.ledger(b, (window.WIRE_NAMES || {})) : ''
    return `<div class="ls-skillnote" style="margin-top:12px"><b>the bible</b> — exactly what the newsie reads before a cut. One box; edit it, it reads it next cut. Its cuts add a line a day at the bottom.</div>`
      + `<div class="ls-row"><label class="ls-label">the bible</label><textarea class="ls-ta ls-bible" rows="10" data-bible="text" spellcheck="false" placeholder="nothing cut yet; the newsie starts from the short bible (the desks) and writes its own after the first cut">${esc(txt)}</textarea></div>`
      + (led ? `<div class="ls-skillnote">${esc(led)} (counted by the cuts, not edited)</div>` : '')
      + (b.editions ? `<div class="ls-row"><label class="ls-label"></label>${paperBtn('bible-reset', 'start the bible over')}</div>` : '')
  }
  
  function cookieFields() {
    const log = sbFile('reads/log.json'); const rows = Array.isArray(log) ? log : []
    const face = r => r.rating > 0 ? '👍' : r.rating < 0 ? '👎' : '😐'
    const line = (r, i) => `<div class="ls-row" style="align-items:center"><label class="ls-label" style="flex:1 1 auto;font-weight:400">${esc(new Date(r.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))} · ${esc(r.paper || '')} · ${esc(r.source || '')} · ${esc(r.category || '')} · ${esc((r.keywords || []).slice(0, 4).join(', '))} ${face(r)}</label><button class="ls-in" type="button" data-cookie-x="${i}" aria-label="forget this one" style="flex:0 0 auto;cursor:pointer;padding:4px 10px">✕</button></div>`
    const shown = rows.map((r, i) => [r, i]).reverse().slice(0, 40)
    return `<div class="ls-skillnote" style="margin-top:12px"><b>cookies and milk</b> — your reading log, ${rows.length} line${rows.length === 1 ? '' : 's'}, on this machine only: source · category · keywords · rating, never the headline. The newsie reads it only when you tick the box on The Feedline.</div>`
      + (rows.length ? shown.map(([r, i]) => line(r, i)).join('') + (rows.length > 40 ? `<div class="ls-skillnote">(the newest 40 shown)</div>` : '') : `<div class="ls-skillnote">nothing rated yet.</div>`)
      + (rows.length ? `<div class="ls-row"><label class="ls-label"></label>${paperBtn('cookies-reset', 'forget all my cookies')}</div>` : '')
  }
  const PAPER_FILES = /^(editions\/(myview|feedline)-|feedline\/|reads\/|port\/hold-)/
  function wirePaper(scope, a) {
    scope.querySelectorAll('select[data-paper]').forEach(el => el.addEventListener('change', () => set(el.dataset.k, el.value)))
    scope.querySelectorAll('input[data-ladder]').forEach(el => el.addEventListener('change', () => {
      let L = {}; try { L = JSON.parse(get('read-ladder') || '{}') || {} } catch (_) {}
      const k = el.dataset.ladder
      if (k.indexOf('bouncer.') === 0) { L.bouncer = L.bouncer || {}; L.bouncer[k.slice(8)] = el.checked } else L[k] = el.checked
      set('read-ladder', JSON.stringify(L))
    }))
    scope.querySelectorAll('textarea[data-bible]').forEach(el => el.addEventListener('input', () => {
      const b = sbFile('feedline/bible.json') || { editions: 0, lastAt: 0, wires: {}, sources: {}, themes: [], rules: [], asks: [], notes: [] }
      b.text = el.value; sbPut('feedline/bible.json', b)   
    }))
    scope.querySelectorAll('button[data-cookie-x]').forEach(el => el.addEventListener('click', e => {
      e.preventDefault(); const log = sbFile('reads/log.json'); if (!Array.isArray(log)) return
      log.splice(+el.dataset.cookieX, 1); sbPut('reads/log.json', log); renderBot(scope, a)
    }))
    
    scope.querySelectorAll('button[data-paper-act]').forEach(el => el.addEventListener('click', e => {
      e.preventDefault()
      if (el.dataset.armed !== '1') { el.dataset.armed = '1'; el.dataset.label = el.textContent; el.textContent = 'press again to ' + el.textContent; setTimeout(() => { if (el.isConnected) { el.dataset.armed = ''; el.textContent = el.dataset.label } }, 4000); return }
      const act = el.dataset.paperAct
      if (act === 'ladder-reset') { try { localStorage.removeItem('read-ladder') } catch (_) {} }
      else if (act === 'bible-reset') sbGone('feedline/bible.json')
      else if (act === 'cookies-reset') sbGone('reads/log.json')
      else if (act === 'paper-reset') { Object.keys(window.SANDBOX || {}).filter(k => PAPER_FILES.test(k)).forEach(sbGone); ['feedline-target', 'feedline-wires', 'feedline-per-wire', 'wire-db-max', 'myview-wires', 'myview-opts', 'myview-horo', 'milk-consent', 'paper-columns'].forEach(k => { try { localStorage.removeItem(k) } catch (_) {} }) }
      renderBot(scope, a)
    }))
  }

  
  
  
  function assistantChatsField() {
    const on = get('oz_show_assistant_chats') === '1'
    return `<div class="ls-row" style="align-items:center;margin-top:10px"><label class="ls-label" style="flex:1 1 auto;font-weight:400" for="oz-asst-chats">show assistant chats <span style="opacity:.65">· all bots · on: a folded bot box opens when its bot starts to talk. off: it stays folded; its jewels and STOP show it working.</span></label><input id="oz-asst-chats" type="checkbox" data-assistant-chats${on ? ' checked' : ''} aria-label="show assistant chats, all bots"></div>`
  }
  
  
  
  
  
  function superGoalieField(u) {
    u = u || ''
    const on = get('oz_super_goalie') === '1', key = !!get('toto_gemini_key')
    const note = !key ? 'needs a Gemini key (⚙ keys) before it can do anything.' : on ? 'on: an unsure goalie or a false alarm is checked by the decider (one turn, ~200 ms, your Gemini key).' : 'off: nothing leaves the Mac.'
    return `<div class="ls-row" style="align-items:center;margin-top:10px"><span class="ls-label" style="flex:1 1 auto;font-weight:400" id="oz-ball-note${u}">⚽ super goalie <span style="opacity:.65">· all bots · ${note}</span></span><button type="button" data-super-goalie data-u="${u}" aria-label="super goalie, all bots" aria-pressed="${on ? 'true' : 'false'}" aria-describedby="oz-ball-note${u}" style="font-size:1.05em;padding:6px 14px;border-radius:999px;cursor:pointer">⚽ ${on ? 'on' : 'off'}</button></div>`
  }
  
  
  
  
  
  
  function brainField(a, u) {
    u = u || ''
    const on = get('oz_brain_' + a) === '1', key = !!get('toto_gemini_key')
    const note = !key ? 'needs a Gemini key (⚙ keys) before it can do anything.' : on ? 'on: a promise with nothing run is caught and the bot is asked once to act (one reply, ~200 ms, your Gemini key).' : 'off: as it always was.'
    return `<div class="ls-row" style="align-items:center;margin-top:10px"><span class="ls-label" style="flex:1 1 auto;font-weight:400" id="oz-brain-note-${esc(a)}${u}">🛎 second brain <span style="opacity:.65">· ${esc(a)} only · ${note}</span></span><button type="button" data-brain="${esc(a)}" data-u="${u}" aria-label="second brain, ${esc(a)} only" aria-pressed="${on ? 'true' : 'false'}" aria-describedby="oz-brain-note-${esc(a)}${u}" style="font-size:1.05em;padding:6px 14px;border-radius:999px;cursor:pointer">🛎 ${on ? 'on' : 'off'}</button></div>`
  }
  
  
  
  
  
  
  
  
  function thinkField(a, u) {
    u = u || ''
    const on = get('toto_think_' + a) === '1'
    const note = on ? 'on: its local model thinks before it answers (up to 8192 tokens). the 🧠 on its bar shows the thought or hides it.' : 'off: it answers straight away, as it always did.'
    return `<div class="ls-row" style="align-items:center;margin-top:10px"><span class="ls-label" style="flex:1 1 auto;font-weight:400" id="oz-think-note-${esc(a)}${u}">💭 thinking <span style="opacity:.65">· ${esc(a)} only · ${note}</span></span><button type="button" data-think="${esc(a)}" data-u="${u}" aria-label="thinking, ${esc(a)} only" aria-pressed="${on ? 'true' : 'false'}" aria-describedby="oz-think-note-${esc(a)}${u}" style="font-size:1.05em;padding:6px 14px;border-radius:999px;cursor:pointer">💭 ${on ? 'on' : 'off'}</button></div>`
  }
  
  
  
  
  
  
  
  
  
  
  
  function watchField(a, u) {
    u = u || ''
    const on = get('toto_bot_' + a + '_watch') === '1'
    const note = on ? 'on: any card it touches opens and comes to the front, so you watch it work.' : 'off: it works without opening, unfolding or fronting a card. a folded or closed card stays that way.'
    return `<div class="ls-row" style="align-items:center;margin-top:10px"><span class="ls-label" style="flex:1 1 auto;font-weight:400" id="oz-watch-note-${esc(a)}${u}">👁 watch it work <span style="opacity:.65">· ${esc(a)} only · ${note}</span></span><button type="button" data-watch="${esc(a)}" data-u="${u}" aria-label="watch it work, ${esc(a)} only" aria-pressed="${on ? 'true' : 'false'}" aria-describedby="oz-watch-note-${esc(a)}${u}" style="font-size:1.05em;padding:6px 14px;min-height:var(--hit);min-width:var(--hit);border-radius:999px;cursor:pointer">👁 ${on ? 'on' : 'off'}</button></div>`
  }
  
  
  
  
  
  
  function eyesField(a, u) {
    u = u || ''
    let holds = false; try { holds = ((window.AGENT_DATA && window.AGENT_DATA[a] && window.AGENT_DATA[a].tools) || []).indexOf('preview_eyes') > -1 } catch (_) {}
    if (!holds) return ''
    
    const on = window.ozLocalOff === true || get('toto_eyes_cloud_' + a) === '1', key = !!get('toto_gemini_key')
    const note = on ? (key ? 'Gemini Flash-Lite, your Gemini key: ≈$0.006 a look at most, ~2 s. the page and its files go to Google.' : 'Gemini Flash-Lite, but no Gemini key is saved (⚙ keys): the eyes stay off until one is.') : 'local gemma on this Mac: free, nothing leaves it. needs yocal running.'
    return `<div class="ls-row" style="align-items:center;margin-top:10px"><span class="ls-label" style="flex:1 1 auto;font-weight:400" id="oz-eyes-note-${esc(a)}${u}">👓 eyes <span style="opacity:.65">· ${esc(a)} only · ${note}</span></span>${window.ozLocalOff === true ? '' : `<button type="button" data-eyes="${esc(a)}" data-u="${u}" aria-label="eyes, ${esc(a)} only: ${on ? 'Gemini Flash-Lite, cloud' : 'local gemma'}. press to switch" aria-pressed="${on ? 'true' : 'false'}" aria-describedby="oz-eyes-note-${esc(a)}${u}" style="font-size:1.05em;padding:6px 14px;min-height:var(--hit);min-width:var(--hit);border-radius:999px;cursor:pointer">👓 ${on ? 'Flash-Lite' : 'local'}</button>`}</div>`
  }
  
  
  
  
  
  
  
  
  
  
  
  
  const CALLER_SAY = { off: 'off', local: 'local only', haiku: 'up to Haiku', sonnet: 'up to Sonnet', opus: 'up to Opus' }
  function callerField(a, u) {
    u = u || ''
    const L = window.OZ_LANE || {}, top = L.callerTop ? L.callerTop(a) : 'haiku', local = !!(L.callerLocal && L.callerLocal(a)), key = !!get('toto_anthropic_key')
    const note = !local ? 'acts only on a local model; this bot is on a cloud model now, so nothing changes.'
      : top === 'off' ? 'off: as it always was.'
      : top === 'local' ? 'local only: its words and code are read on this Mac and typed by its own model. nothing leaves the Mac, ever.'
      : !key ? 'no Anthropic key is saved (⚙ keys), so it stays local only until one is.'
      : top === 'haiku' ? 'local first; a step it could not make goes to Haiku 5.5, your Anthropic key, about $0.0004 a call, at most 2 a turn. its words leave the Mac for that call.'
      : top === 'sonnet' ? 'local, then Haiku, then Sonnet 5.5 (about $0.01 a call). the bake-off found Sonnet no better than Haiku at 20 times the price.'
      : 'local, then Haiku, then Opus 5.5 (about $0.017 a call; it skips Sonnet). Opus landed every clear step in the bake-off.'
    const opts = Object.keys(CALLER_SAY).map(k => `<option value="${k}"${k === top ? ' selected' : ''}>${CALLER_SAY[k]}</option>`).join('')
    return `<div class="ls-row" style="align-items:center;margin-top:10px"><label class="ls-label" style="flex:1 1 auto;font-weight:400" for="oz-caller-top-${esc(a)}${u}">⌨ tool caller reaches <span style="opacity:.65" id="oz-caller-note-${esc(a)}${u}">· ${esc(a)} only · ${note}</span></label><select id="oz-caller-top-${esc(a)}${u}" data-caller-top="${esc(a)}" data-u="${u}" aria-describedby="oz-caller-note-${esc(a)}${u}" style="font-size:1.05em;padding:6px 10px;border-radius:8px">${opts}</select></div>`
  }
  let swN = 0
  
  
  
  
  function switchesField(a) { const u = '-' + (++swN); return callerField(a, u) + superGoalieField(u) + brainField(a, u) + thinkField(a, u) + watchField(a, u) + eyesField(a, u) }
  const SW = {   
    ball:  { sel: 'button[data-super-goalie]', key: () => 'oz_super_goalie', row: (a, u) => superGoalieField(u) },
    brain: { sel: 'button[data-brain]', key: a => 'oz_brain_' + a, row: (a, u) => brainField(a, u) },
    think: { sel: 'button[data-think]', key: a => 'toto_think_' + a, row: (a, u) => thinkField(a, u) },
    watch: { sel: 'button[data-watch]', key: a => 'toto_bot_' + a + '_watch', row: (a, u) => watchField(a, u) },   
    eyes:  { sel: 'button[data-eyes]', key: a => 'toto_eyes_cloud_' + a, row: (a, u) => eyesField(a, u) },   
    
  }
  
  
  
  
  
  
  const swKind = el => el.hasAttribute('data-super-goalie') ? 'ball' : el.hasAttribute('data-brain') ? 'brain' : el.hasAttribute('data-watch') ? 'watch' : el.hasAttribute('data-eyes') ? 'eyes' : 'think'
  const swBot = el => el.dataset.brain || el.dataset.think || el.dataset.watch || el.dataset.eyes || ''
  function wireSwitches(root) {
    
    ;(root || document).querySelectorAll('select[data-caller-top]').forEach(el => {
      if (el.dataset.wired) return; el.dataset.wired = '1'
      el.addEventListener('change', () => {
        const a = el.dataset.callerTop, mine = el.dataset.u; set('oz_caller_top_' + a, el.value)
        let again = null
        document.querySelectorAll('select[data-caller-top]').forEach(s => {
          if (s.dataset.callerTop !== a) return
          const row = s.closest('.ls-row'); if (!row) return
          const t = document.createElement('div'); t.innerHTML = callerField(a, s.dataset.u); const fresh = t.firstElementChild
          row.replaceWith(fresh); if (s.dataset.u === mine) again = fresh.querySelector('select[data-caller-top]')
        })
        wireSwitches(document); if (again) again.focus()
      })
    })
    ;(root || document).querySelectorAll('button[data-super-goalie], button[data-brain], button[data-think], button[data-watch], button[data-eyes]').forEach(el => {   
      if (el.dataset.wired) return; el.dataset.wired = '1'
      
      
      
      el.addEventListener('click', () => flip(swKind(el), swBot(el), el.getAttribute('aria-pressed') !== 'true', el.dataset.u))
    })
  }
  function flip(kind, a, on, mine) {
        const K = SW[kind]; if (!K) return
        set(K.key(a), on ? '1' : '0')
        try { window.dispatchEvent(new CustomEvent('oz-switch', { detail: { kind, bot: a, on } })) } catch (_) {}
        let again = null
        document.querySelectorAll(K.sel).forEach(b => {   
          if (swBot(b) !== a) return
          const row = b.closest('.ls-row'); if (!row) return
          const t = document.createElement('div'); t.innerHTML = K.row(a, b.dataset.u); const fresh = t.firstElementChild
          row.replaceWith(fresh); if (b.dataset.u === mine) again = fresh.querySelector(K.sel)
        })
        wireSwitches(document); if (again) again.focus()
  }
  window.ozSwitchFlip = (kind, a, on) => flip(kind, a, on, '')   
  function renderBot(panel, a) {
    const d = (window.AGENT_DATA && window.AGENT_DATA[a]) || {}
    panel.innerHTML =
      `<div class="ls-skillnote">${esc(a)}'s chart — the same one the 💉 injection card keeps. persona is the strongest field; change it here or there, it's one record.</div>` +
      field('toto_bot_' + a + '_name', 'name', 'optional', 1) +
      field('toto_bot_' + a + '_pronouns', 'pronouns', 'they/them', 1) +
      field('toto_bot_' + a + '_persona', 'persona', 'core personality + how it speaks. the most powerful field.', 4, d.persona) +
      field('toto_bot_' + a + '_backstory', 'backstory', 'implanted memories — a history that shapes the voice.', 3, d.backstory) +
      
      
      
      
      
      voiceField(a) + modelField(a) + skinField(a) + paperFields(a) + assistantChatsField() + switchesField(a)

    
    panel.querySelectorAll('input[data-k], textarea[data-k]').forEach(el =>
      el.addEventListener('input', () => set(el.dataset.k, el.value)))
    wireModel(panel, a); wireSkin(panel, a); wireVoice(panel, a); wirePaper(panel, a)
    panel.querySelectorAll('input[data-assistant-chats]').forEach(el => el.addEventListener('change', () => set('oz_show_assistant_chats', el.checked ? '1' : '0')))
    
    
    
    wireSwitches(panel)   

    
    
    
    
    if ((window.REG && window.REG.hasCap && window.REG.hasCap(a, 'travel')) && window.TT_REVEAL) {
      const b = document.createElement('button')
      b.className = 'tt-folder-btn'
      b.textContent = '🗂 open the trips folder — every adventure is files; the trash is undo'
      b.style.cssText = 'display:block;width:100%;min-height:var(--hit);margin-top:10px;padding:8px 12px;'
        + 'background:#171b22;color:#ffd27a;border:1px solid #3a4250;border-radius:8px;'
        + 'box-shadow:0 3px 0 rgba(0,0,0,.55);font-family:inherit;font-size:inherit;font-weight:bold;cursor:pointer'
      b.addEventListener('click', () => window.TT_REVEAL())
      panel.appendChild(b)
    }
  }

  
  window.wireBotSettings = function (bar, agentId) {
    return window.makeSettings(bar, {
      headSel: '.ab-head',   
      content: bar.querySelector('.convo'),
      title: 'persona · backstory · model',
      render: panel => renderBot(panel, agentId),
    })
  }

  
  
  window.wireCardSettings = function (card, render, opts) {
    return window.makeSettings(card, Object.assign({ title: 'settings', render: render }, opts || {}))
  }

  
  
  
  window.SETTINGS = { modelField, skinField, voiceField, voiceOptions, wireModel, wireSkin, wireVoice, field, esc, get, set, switchesField, wireSwitches }   

  
  
  
  
  
  
  
  
  
  
  
  try {
    const D = window.AGENT_DATA || {}
    Object.keys(D).forEach(id => {
      const twin = D[id] && D[id].modelTwin
      if (!twin || !D[twin]) return
      const mine = get('toto_bot_' + id + '_model'), theirs = get('toto_bot_' + twin + '_model')
      if (!mine && theirs) {
        set('toto_bot_' + id + '_model', theirs)
        try { console.info('[twin] ' + id + ' adopted ' + twin + "'s model: " + theirs) } catch (_) {}
      }
    })
  } catch (_) {}
})()
