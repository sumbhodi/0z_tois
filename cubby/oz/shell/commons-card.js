











;(function () {
  'use strict'
  let card = null, faceSel = '', chainView = false, held = new Set(), editing = null, logRows = null
  const S = () => window.SANDBOX || {}
  const inv = (cmd, args) => { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); return c && c.invoke ? c.invoke(cmd, args) : Promise.reject(new Error('the commons needs the app')) }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const nameOf = b => { const a = (window.AGENT_DATA || {})[b]; return (a && a.name) || (b === 'jaims' ? 'You' : b.charAt(0).toUpperCase() + b.slice(1)) }
  const faceOf = b => { const a = (window.AGENT_DATA || {})[b], img = a && a.icon && a.icon.img
    return img ? '<img src="' + esc(img) + '" alt="" class="cm-face-img">' : '<span class="cm-face-letter" aria-hidden="true">' + esc(nameOf(b).charAt(0)) + '</span>' }
  const myTier = () => { try { const P = window.OZ_PERM, a = (window.OZ_PROFILE && window.OZ_PROFILE.agents) || []; const t = P.tier(a[0] || 'toto'); return { t, label: P.label(t) } } catch (_) { return { t: 'talk', label: 'talk' } } }

  
  function notes() {
    const G = window.OZ_GUARD, out = []
    for (const k of Object.keys(S())) {
      const m = /^commons\/pile\/([^/]+)\/(inbox|read)\/([^/]+\.md)$/.exec(k); if (!m) continue
      const raw = String((S()[k] || {}).data || ''), p = (G && G.parse(raw)) || {}
      const body = raw.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^#[^\n]*\n+/, '')
      const clip = (/^📎 (\S+)/m.exec(body) || [])[1] || ''
      out.push({ key: k, to: m[1], box: m[2], file: m[3], from: p.from || (/-([a-z0-9_-]+?)(?:-\d+)?\.md$/.exec(m[3]) || [])[1] || '?', prov: p, clip,
        text: body.replace(/^📎 \S+\n+/m, '').trim() })
    }
    return out.sort((a, b) => a.file < b.file ? 1 : -1)   
  }
  
  function waiting() {
    const H = window.OZ_HIL, R = window.OZ_PILE_COMMONS; if (!H || !H.all || !H.bots) return []
    const out = []
    for (const b of H.bots()) for (const e of H.all(b)) {
      const p = e.persist, c = p && p.call
      if (!p || p.tool !== 'pile_note' || !c || !c.to || !(R && R.reach(c.to))) continue
      out.push({ bot: b, id: e.id, to: String(c.to).toLowerCase(), note: String(c.note || ''), file: c.file || '', call: c })
    }
    return out
  }

  function paint() {
    if (!card) return
    const host = card.querySelector('.cm-host'); if (!host) return
    const linked = window.OZ_PILE_COMMONS && window.OZ_PILE_COMMONS.linked()
    if (!linked) { host.innerHTML = '<p class="cm-say" role="status">The commons is not linked into this app yet.</p><button class="cm-btn cm-go" data-act="link" aria-label="link the commons into this app">🔗 Link the commons</button>'; return }
    const all = notes(), wait = waiting(), tier = myTier()
    const lanes = {}; all.forEach(n => { lanes[n.to] = lanes[n.to] || 0; if (n.box === 'inbox') lanes[n.to]++ }); wait.forEach(w => { if (!(w.to in lanes)) lanes[w.to] = 0 })
    const presses = tier.t === 'talk' || tier.t === 'cli'
    let h = '<p class="cm-say" role="status">Your dial: <b>' + esc(tier.label) + '</b>. ' + (presses ? 'Every pass waits for your ✓.' : 'Notes and files pass with no press; a job by note still runs at the lower tier, and outside words still wait for you.') + '</p>'
    h += '<div class="cm-lanes" role="group" aria-label="the lanes: a face per bot, with notes waiting">' + Object.keys(lanes).sort().map(b =>
      '<button class="cm-face' + (faceSel === b ? ' on' : '') + '" data-act="face" data-bot="' + esc(b) + '" aria-pressed="' + (faceSel === b) + '" aria-label="' + esc(nameOf(b)) + ': ' + lanes[b] + ' waiting. show their inbox">' + faceOf(b) +
      '<span class="cm-face-name">' + esc(nameOf(b)) + '</span>' + (lanes[b] ? '<span class="cm-count">' + lanes[b] + '</span>' : '') + '</button>').join('') + '</div>'
    h += '<div class="cm-tools"><button class="cm-btn" data-act="add" aria-label="pass something: a note or a file to a bot">＋ Pass something</button>' +
      '<button class="cm-btn" data-act="log" aria-label="roll back: the commons history">⟲ Roll back</button>' +
      '<button class="cm-btn" data-act="chain" aria-pressed="' + chainView + '" aria-label="chain view: who passed what to whom, hops and tokens">⛓ Chains</button></div>'
    if (editing === 'add') h += addForm()
    if (logRows) h += '<div class="cm-log" role="list" aria-label="the commons history, newest first">' + (logRows.length ? logRows.map(r => '<div class="cm-row" role="listitem"><span class="cm-what">' + esc(r.when) + ' · ' + esc(r.what) + '</span>' +
      (r.what === 'the commons opens' || /^Revert |^⟲ roll back/.test(r.what) ? '' : '<button class="cm-btn" data-act="undo" data-sha="' + esc(r.sha) + '" aria-label="roll back: ' + esc(r.what) + '">⟲ Undo</button>') + '</div>').join('') : '<p class="cm-say">No history yet.</p>') + '</div>'
    if (chainView) h += chains(all)
    const ws = wait.filter(w => !faceSel || w.to === faceSel || w.bot === faceSel)
    const ns = all.filter(n => !faceSel || n.to === faceSel || n.from === faceSel)
    h += '<div class="cm-notes" role="list" aria-label="notes">'
    h += ws.map(w => { const k = w.bot + ':' + w.id, isHeld = held.has(k)
      return '<div class="cm-row cm-wait' + (isHeld ? ' held' : '') + '" role="listitem"><span class="cm-what">' + esc(nameOf(w.bot)) + ' → ' + esc(nameOf(w.to)) + ' · ' + esc(w.note.slice(0, 60)) + (w.file ? ' · 📎' : '') + (isHeld ? ' · ⏸ held' : ' · waits for you') + '</span>' +
        (editing === k ? '<label class="cm-lab">the note<textarea class="cm-in" data-f="edit" rows="3" aria-label="edit the note before it passes">' + esc(w.note) + '</textarea></label><button class="cm-btn cm-go" data-act="editsave" data-k="' + esc(k) + '" aria-label="pass the edited note">✓ Pass as edited</button>' : '') +
        '<button class="cm-btn cm-go" data-act="pass" data-k="' + esc(k) + '" aria-label="pass it: ' + esc(nameOf(w.bot)) + ' to ' + esc(nameOf(w.to)) + '">✓ Pass</button>' +
        '<button class="cm-btn" data-act="edit" data-k="' + esc(k) + '" aria-label="edit the note first">✎ Edit</button>' +
        '<button class="cm-btn" data-act="hold" data-k="' + esc(k) + '" aria-pressed="' + isHeld + '" aria-label="hold it: it keeps waiting">⏸ Hold</button>' +
        '<button class="cm-btn" data-act="deny" data-k="' + esc(k) + '" aria-label="do not pass it">✕ No</button></div>' }).join('')
    h += ns.map(n => '<div class="cm-row" role="listitem"><span class="cm-what">' + esc(nameOf(n.from)) + (n.prov.strip ? ' (' + esc(n.prov.strip) + ')' : '') + ' → ' + esc(nameOf(n.to)) + ' · ' + esc(n.text.replace(/\s+/g, ' ').slice(0, 60)) + (n.clip ? ' · 📎' : '') +
      (n.prov.outside ? ' · ⚠ outside words' : '') + (n.box === 'read' ? ' · read' : ' · waiting') + '</span>' +
      '<button class="cm-btn" data-act="open" data-key="' + esc(n.key) + '" aria-expanded="' + (editing === n.key) + '" aria-label="open the note whole">↗ Open</button>' +
      (editing === n.key ? '<pre class="cm-body" tabindex="0">' + esc(n.text) + (n.clip ? '\n\n📎 ' + esc(n.clip) : '') + '\n\nhop ' + esc(n.prov.hop || 1) + ' · ~' + esc(n.prov.tokens || 0) + ' tokens · chain ' + esc(n.prov.chain || '') + '</pre>' : '') + '</div>').join('')
    if (!ws.length && !ns.length) h += '<p class="cm-say">Nothing passed yet' + (faceSel ? ' for ' + esc(nameOf(faceSel)) : '') + '.</p>'
    host.innerHTML = h + '</div>'
  }
  function addForm() {
    const bots = new Set(Object.keys(window.AGENT_DATA || {})); notes().forEach(n => { bots.add(n.to); bots.add(n.from) }); bots.delete('jaims'); bots.delete('?')
    return '<div class="cm-add" role="group" aria-label="pass something">' +
      '<label class="cm-lab">to<select class="cm-in" data-f="to" aria-label="which bot">' + [...bots].sort().map(b => '<option value="' + esc(b) + '">' + esc(nameOf(b)) + '</option>').join('') + '</select></label>' +
      '<label class="cm-lab">a line<input class="cm-in" data-f="line" type="text" aria-label="the note, one line"></label>' +
      '<label class="cm-lab cm-drop">a file (drag it here, or pick)<input class="cm-in" data-f="file" type="file" aria-label="a file to pass, copied into the commons"></label>' +
      '<button class="cm-btn cm-go" data-act="send" aria-label="pass it now">✓ Pass</button></div>'
  }
  function chains(all) {
    const by = {}; all.forEach(n => { const c = n.prov.chain || n.key; (by[c] = by[c] || []).push(n) })
    return '<div class="cm-chains" role="list" aria-label="chains: who passed what to whom">' + Object.keys(by).map(c => { const L = by[c].slice().sort((a, b) => (a.prov.hop || 1) - (b.prov.hop || 1)), last = L[L.length - 1]
      return '<div class="cm-row" role="listitem"><span class="cm-what">' + L.map(n => esc(nameOf(n.from)) + ' → ' + esc(nameOf(n.to))).join(' · ') + ' — ' + (last.prov.hop || 1) + ' hop(s) of ' + ((window.OZ_GUARD || {}).HOP_MAX || 4) + ' · ~' + (last.prov.tokens || 0) + ' tokens</span></div>' }).join('') + '</div>'
  }

  async function onClick(e) {
    const b = e.target.closest('[data-act]'); if (!b) return
    const act = b.dataset.act, H = window.OZ_HIL, k = b.dataset.k || '', [kb, kid] = k.split(':'), id = +kid
    const say = t => { const s = card.querySelector('.cm-say'); if (s) s.textContent = t }
    try {
      if (act === 'face') faceSel = faceSel === b.dataset.bot ? '' : b.dataset.bot
      else if (act === 'chain') chainView = !chainView
      else if (act === 'add') editing = editing === 'add' ? null : 'add'
      else if (act === 'open') editing = editing === b.dataset.key ? null : b.dataset.key
      else if (act === 'hold') held.has(k) ? held.delete(k) : held.add(k)
      else if (act === 'pass') { held.delete(k); H.resolve(kb, id) }            
      else if (act === 'deny') { held.delete(k); H.deny(kb, id) }
      else if (act === 'edit') editing = editing === k ? null : k
      else if (act === 'editsave') {
        const w = waiting().find(x => x.bot + ':' + x.id === k), t = (card.querySelector('[data-f="edit"]') || {}).value || ''
        if (w && t.trim()) { H.deny(kb, id); const r = await window.OZ_PILE_COMMONS.pass(w.bot, w.to, t.trim(), Object.assign({}, w.call, { edited: 'jaims' })); editing = null; say(r) }
      }
      else if (act === 'send') {
        const to = card.querySelector('[data-f="to"]').value, line = card.querySelector('[data-f="line"]').value.trim(), fi = card.querySelector('[data-f="file"]').files[0]
        if (!line && !fi) { say('Write a line or pick a file first.'); return }
        const call = { tier: 'god' }; if (fi) { call.file = fi.name; call.fileData = await fi.text() }
        const r = await window.OZ_PILE_COMMONS.pass('jaims', to, line || ('a file: ' + fi.name), call); editing = null; say(r)
      }
      else if (act === 'log') logRows = logRows ? null : await inv('commons_log', { n: 40 })
      else if (act === 'undo') { const r = await inv('commons_rollback', { sha: b.dataset.sha }); logRows = await inv('commons_log', { n: 40 }); say('⟲ rolled back (commit ' + r.sha + ').') ; return paintSoon() }
      else if (act === 'link') { await inv('commons_link', {}); if (window.OZ_FS && window.OZ_FS.rescan) await window.OZ_FS.rescan() }
    } catch (err) { say('✗ ' + ((err && err.message) || err)); return }
    paint()
  }
  let _t = null
  
  
  
  
  let _hand = 0
  function paintSoon() { clearTimeout(_t); _t = setTimeout(() => {
    if (!card || !card.isConnected) return
    if (Date.now() - _hand < 1500 || card.querySelector('.cm-host :focus')) return paintSoon()
    paint() }, 250) }

  window.CARD_BUILDERS = window.CARD_BUILDERS || {}
  window.CARD_BUILDERS.commons = function buildCommons () {
    const body = document.createElement('div'); body.className = 'cm-host'; body.setAttribute('role', 'region'); body.setAttribute('aria-label', 'the Commons: notes and files passed between apps')
    
    
    
    
    
    
    
    
    
    
    card = window.makeCard({ id: 'commons', icon: 'skin/commons-tree.jpg', title: 'THE COMMONS', skin: 'p-commons', headArt: 'skin/commons-topbar.png', body, bottom: false })
    body.addEventListener('click', onClick)
    for (const ev of ['pointermove', 'pointerdown']) body.addEventListener(ev, () => { _hand = Date.now() }, { passive: true })   
    body.addEventListener('dragover', e => { if (e.target.closest('.cm-drop')) e.preventDefault() })
    body.addEventListener('drop', e => { const d = e.target.closest('.cm-drop'); if (!d) return; e.preventDefault(); const i = d.querySelector('input[type=file]'); if (i && e.dataTransfer.files.length) i.files = e.dataTransfer.files })
    paint()
    return card
  }
  
  if (!window.__cmHeard) { window.__cmHeard = true
    setInterval(() => { if (card && card.isConnected) { const sig = Object.keys(S()).filter(k => k.indexOf('commons/') === 0).length + ':' + waiting().length; if (sig !== card.__sig) { card.__sig = sig; paintSoon() } } }, 1000) }

  
  
  
  
  
  
  if (!window.__cmKnock) { window.__cmKnock = true
    const KEY = 'oz_commons_knocked'
    const seen = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')) } catch (_) { return new Set() } }
    const mine = id => { const R = window.REG && window.REG.agents; return Array.isArray(R) && R.some(a => a && a.id === id) }
    setInterval(() => {
      const H = window.OZ_HIL, run = window.ozRunTurn; if (!H || !run) return
      const was = seen(), now = Object.keys(S()).filter(k => /^commons\/pile\/[^/]+\/inbox\/[^/]+\.md$/.test(k) && !was.has(k)); if (!now.length) return
      for (const k of now) {
        was.add(k); const bot = k.split('/')[2]; if (!mine(bot)) continue
        const from = (/\d{4}-\d{2}-\d{2}-\d{4}-([a-z0-9_-]+?)(?:-\d+)?\.md$/.exec(k) || [])[1] || 'another bot'
        
        
        
        
        const bar = document.querySelector('.agent-bar[data-agent="' + bot + '"]')
        if (bar && bar._running) { was.delete(k); continue }
        try { window.toggleAgent && window.toggleAgent(bot, true) } catch (_) {}
        
        
        
        
        Promise.resolve(run(bot, 'You have a note on the pile from ' + from + '. Read it and tell me what you would do; anything you do waits for my press.')).then(async () => {
          const b = () => document.querySelector('.agent-bar[data-agent="' + bot + '"]')
          for (let i = 0; i < 1200 && b() && b()._running; i++) await new Promise(r => setTimeout(r, 500))
          H.ask(bot, { label: '✓ go ahead (' + from + '\'s note)', cmd: 'Go ahead.', run: () => run(bot, 'Go ahead.'), deny: () => run(bot, 'Hold off on that.') })
        }).catch(() => {})
      }
      try { localStorage.setItem(KEY, JSON.stringify([...was].slice(-400))) } catch (_) {}
    }, 2000)
  }

  const st = document.createElement('style')
  st.textContent = '.cm-host{display:flex;flex-direction:column;gap:10px;padding:10px;font-size:1.05rem}' +
    '.cm-lanes{display:flex;flex-wrap:wrap;gap:8px}.cm-face{position:relative;display:flex;flex-direction:column;align-items:center;min-width:64px;min-height:64px;padding:6px;border-radius:12px;border:2px solid transparent;background:var(--card-bg2,rgba(127,127,127,.12));cursor:pointer;color:inherit;font:inherit}' +
    '.cm-face.on{border-color:var(--accent,#3a7)}.cm-face-img{width:40px;height:40px;border-radius:50%;object-fit:cover}.cm-face-letter{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-weight:700;background:rgba(127,127,127,.25)}' +
    '.cm-count{position:absolute;top:2px;right:2px;min-width:22px;height:22px;border-radius:11px;background:#2f9e5a;color:#fff;font-size:.8rem;display:grid;place-items:center}' +
    '.cm-tools{display:flex;flex-wrap:wrap;gap:8px}.cm-btn{min-height:var(--hit);min-width:var(--hit);padding:0 14px;border-radius:10px;border:1px solid rgba(127,127,127,.45);background:transparent;color:inherit;font:inherit;cursor:pointer}' +
    '.cm-btn:focus-visible,.cm-face:focus-visible,.cm-in:focus-visible{outline:3px solid var(--accent,#3a7);outline-offset:2px}.cm-go{background:#2f9e5a;color:#fff;border-color:#2f9e5a}' +
    '.cm-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px 0;border-top:1px solid rgba(127,127,127,.25)}.cm-what{flex:1 1 220px}.cm-wait{background:rgba(47,158,90,.08)}.cm-wait.held{opacity:.65}' +
    '.cm-body{flex-basis:100%;white-space:pre-wrap;margin:0;padding:8px;border-radius:8px;background:rgba(127,127,127,.1)}.cm-add{display:flex;flex-wrap:wrap;gap:8px;align-items:end}' +
    '.cm-lab{display:flex;flex-direction:column;gap:4px;font-size:.95rem}.cm-in{min-height:var(--hit);font:inherit}.cm-drop{border:2px dashed rgba(127,127,127,.5);padding:6px;border-radius:10px}.cm-say{margin:0}'
  document.head.appendChild(st)
})()
