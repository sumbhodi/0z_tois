






























































































;(function () {
  'use strict'
  const MT = window.makeTool
  const APP = window.OZ_APP_CLI

  
  
  
  
  
  const knownCards = () => { const B = Object.keys(window.CARD_BUILDERS || {}), P = window.OZ_PROFILE
    return B.concat(Object.keys(window.CARD_DOORS || {}).filter(k => !B.includes(k) && (!(P && P.cards) || P.cards.includes(k)))) }
  const openCards = () => [...document.querySelectorAll('.card[data-card]')].map(c => ({
    id: c.dataset.card,
    where: c.dataset.edge && c.dataset.edge !== 'center' ? c.dataset.edge + ' wing' : 'the desk',
    open: !c.classList.contains('collapsed'),
  }))
  const cardEl = id => document.querySelector(`.card[data-card="${id}"]`)
  const EDGES = ['left', 'right', 'top', 'bottom', 'desk']
  const SKINS = ['oz', 'unicorn', 'clinical', 'corporate', 'orange']
  function nearest(name, pool) {   
    const n = String(name || '').toLowerCase()
    if (pool.indexOf(n) > -1) return n
    
    
    
    
    return pool.find(p => p.startsWith(n)) || pool.find(p => n.startsWith(p)) || pool.find(p => p.indexOf(n) > -1) || null
  }
  
  
  
  
  window.OZ_LINT = { nearest }
  
  
  
  
  
  
  
  const CARD_ALIAS = { preview: 'chromebox', webview: 'chromebox', 'chrome box': 'chromebox' }
  const aliasCard = id => CARD_ALIAS[String(id || '').trim().toLowerCase()] || id
  const teachCard = bad => `"${bad}" isn't a card. cards on this build: ${knownCards().join(' · ') || '(none registered yet)'}${openCards().length ? `\nopen right now: ${openCards().map(c => c.id).join(' · ')}` : ''}`

  
  function doOpen(id, on) {
    if (!id) return 'which card? — template: ui_open {"card":"monaco","on":true} · cli: `ozui open monaco`\n' + teachCard('')
    if (!window.toggleCard) return 'the desk isn\'t up yet — try again in a moment.'
    
    const real = nearest(aliasCard(id), knownCards())
    
    
    
    if (!real) {
      const bots = ((window.REG && window.REG.agents) || []).map(x => x.id)   
      const bot = bots.includes(id) ? id : nearest(id, bots)
      if (bot && window.toggleAgent) { window.toggleAgent(bot, on !== false); return `${bot} (a bot) ${on !== false ? 'docked' : 'closed'}.${bot !== id ? ` (you said "${id}" — I read it as ${bot}.)` : ''}` }
      
      if (window.toggleSuite && window.toggleSuite(id, on !== false)) return `suite ${id} ${on !== false ? 'opened' : 'closed'}.`
      return teachCard(id)
    }
    window.toggleCard(real, on !== false)
    return `${real} ${on !== false ? 'opened' : 'closed'}.${real !== id ? ` (you said "${id}" — I read it as ${real}.)` : ''}`
  }
  function doBot(id, on) {   
    const bots = ((window.REG && window.REG.agents) || []).map(x => x.id)
    const bot = bots.includes(id) ? id : nearest(id, bots)
    if (!bot) return '"' + id + '" is not a bot here. bots: ' + bots.join(' · ')
    if (!window.toggleAgent) return 'the desk isn\'t up yet — try again in a moment.'
    window.toggleAgent(bot, on !== false)
    return `${bot} (a bot) ${on !== false ? 'docked' : 'closed'}.${bot !== id ? ` (you said "${id}" — I read it as ${bot}.)` : ''}`
  }
  function doDock(id, edge) {
    const eg = nearest(String(edge || ''), EDGES)
    if (!eg) return `dock where? edges: left · right · top · bottom · desk (desk = the middle).\ntemplate: ui_dock {"card":"monaco","edge":"left"} · cli: \`ozui dock monaco left\``
    const real = nearest(aliasCard(id), knownCards())   
    if (!real) return teachCard(id)
    let el = cardEl(real), railNote = ''
    if (!el) { doOpen(real, true); el = cardEl(real); railNote = `(${real} wasn't open — opened it first.) ` }   
    if (!el) return `couldn't raise ${real} — is its builder registered?`
    if (!window.OZ_DOCK) return 'the dock isn\'t up yet.'
    if (eg === 'desk') { window.OZ_DOCK.toDesk(el); return railNote + `${real} is back on the desk (the middle).` }
    window.OZ_DOCK.toWing(el, eg)
    return railNote + `${real} docked ${eg}.`
  }
  function doZoom(dir) {
    if (!window.zoomBy) return 'zoom isn\'t up yet.'
    const d = nearest(String(dir || 'bigger'), ['bigger', 'smaller', 'reset']) || 'bigger'
    if (d === 'reset') { try { localStorage.setItem('toto_zoom', '1') } catch (_) {} window.zoomBy(0); return 'zoom reset — 100%.' }
    const before = parseFloat(localStorage.getItem('toto_zoom') || '1')
    window.zoomBy(d === 'smaller' ? -0.1 : 0.1)
    const after = parseFloat(localStorage.getItem('toto_zoom') || '1')
    if (before === after) return `already at the ${d === 'smaller' ? 'smallest (70%)' : 'biggest (200% — the WCAG bar)'} — the bumper held.`   
    return `zoom ${d} — now ${Math.round(after * 100)}%.`
  }
  function doSkin(s) {
    const real = nearest(s, SKINS)
    if (!real) return `"${s || ''}" isn't a skin. skins: ${SKINS.join(' · ')}.\ntemplate: ui_skin {"skin":"clinical"} · cli: \`ozui skin clinical\``
    if (!window.setSkin) return 'the skinner isn\'t up yet.'
    window.setSkin(real)
    return `dressed in ${real}.`
  }
  function doAccess(mode, on) {
    const m = nearest(mode, ['focus', 'chunky'])
    if (!m) return 'which mode? focus (keyboard travel: arrows walk, G grabs) · chunky (fatter targets).\ntemplate: ui_access {"mode":"focus","on":true} · cli: `ozui access focus on`'
    const want = on !== false
    if (m === 'focus') { if (!window.OZ_KBD) return 'focus mode isn\'t up yet.'; window.OZ_KBD.set(want); return `focus mode ${want ? 'ON — arrows travel, G grabs and lets go, ? shows the key map' : 'off'}.` }
    document.body.classList.toggle('chunky', want)
    try { localStorage.setItem('oz_chunky', want ? '1' : '0') } catch (_) {}
    return `chunky ${want ? 'ON — fatter buttons and sliders' : 'off'}.`
  }
  function doExplain() {
    const cards = openCards()
    const lines = ['THE SCREEN, plainly:']
    lines.push(`- theme: ${document.documentElement.dataset.skin || 'oz'} · zoom ${Math.round(parseFloat(localStorage.getItem('toto_zoom') || '1') * 100)}%` +
      `${document.body.classList.contains('kbd-mode') ? ' · focus mode ON' : ''}${document.body.classList.contains('chunky') ? ' · chunky targets' : ''}`)
    if (!cards.length) lines.push('- the desk is empty — the topbar tiles (top of the window) open cards.')
    cards.forEach(c => lines.push(`- ${c.id}: ${c.open ? 'open' : 'a collapsed bar'} on ${c.where}`))
    lines.push('- the topbar, left to right: bot tiles · card tiles · ⌖ focus mode · theme · eat-me/drink-me (zoom) · ▮ chunky · ⚙ settings')
    lines.push('(walk the human through ONE step at a time — never the whole list at once.)')
    return lines.join('\n')
  }
  function doTools() {   
    return [
      'THE DESK — what you can do here (JSON tool · CLI twin):',
      '  ui_open    · `ozui open <card>`        — open/close a card (the human\'s topbar tile, pressed by you)',
      '  ui_dock    · `ozui dock <card> <edge>` — move a card: left · right · top · bottom · desk (the middle)',
      '  ui_zoom    · `ozui zoom bigger`        — bigger · smaller · reset (the eat-me/drink-me buttons)',
      '  ui_skin    · `ozui skin clinical`      — theme: ' + SKINS.join(' · '),
      '  ui_access  · `ozui access focus on`    — accessibility: focus (keyboard travel) · chunky (fat targets)',
      '  ui_explain · `ozui explain`            — map the screen plainly (use when the human sounds lost)',
      'rails: a typo\'d card name gets matched or listed · docking an unopened card opens it first · zoom clamps and says so.',
      'cards on this build: ' + (knownCards().join(' · ') || '(none yet)'),
    ].join('\n')
  }

  
  const SCREEN_DO = { ui_open: b => doOpen(String(b.card || ''), b.on), ui_dock: b => doDock(String(b.card || ''), b.edge), ui_zoom: b => doZoom(b.dir),
    ui_skin: b => doSkin(String(b.skin || '')), ui_access: b => doAccess(String(b.mode || ''), b.on), ui_explain: () => doExplain(), ui_help: () => doTools() }
  function doScreen(call) {
    
    const R = window.OZ_GUI
    if (!R) return 'gui: the reader (shell/screen-reader.js) is not loaded on this build.'
    
    const world = { cards: knownCards(), bots: ((window.REG && window.REG.agents) || []).map(x => x.id), suites: (typeof SUITES !== 'undefined' ? SUITES : []).map(x => x.id), skins: SKINS }
    const p = R.plan(String(call.say || ''), world)
    const lines = ['heard: "' + p.heard + '"']
    p.steps.forEach(s => { let got; try { got = call.dry ? '(dry: not run)' : String(SCREEN_DO[s.door](s.body)) } catch (e) { got = 'failed: ' + e.message }
      lines.push('✓ ' + s.said + ' → ' + got.split('\n')[0] + (s.door === 'ui_explain' || s.door === 'ui_help' ? '\n' + got.split('\n').slice(1).join('\n') : '')) })
    p.skipped.forEach(k => lines.push('✗ skipped "' + k.part + '": ' + k.why))
    if (p.ask_back) lines.push(p.ask_back)
    return lines.join('\n')
  }

  
  if (MT) {
    
    
    
    
    
    
    
    
    
    
    
    
    const deskBack = () => { try {
      const open = [...document.querySelectorAll('.card[data-card]')].map(c => c.dataset.card)
      const bars = [...document.querySelectorAll('.agent-bar[data-agent]')].map(b => b.dataset.agent)
      const r = document.documentElement
      return 'on the desk: ' + (open.join(' \u00b7 ') || 'nothing') + ' \u00b7 bars: ' + (bars.join(' \u00b7 ') || 'none') +
        ' \u00b7 skin ' + (r.dataset.skin || '?') + ' \u00b7 zoom ' + (r.style.getPropertyValue('--oz-zoom') || '1')
    } catch (e) { return 'could not read the desk' } }
    MT({ id: 'ui_probe', need: 'optional: card, paper, click, wait, read', card: '0z-controls', part: 'desk', klass: 'read', readback: deskBack,
      blurb: 'smoke-test a paper through the port: click a selector inside a card\'s frame, wait, read selectors back. Eyes for a session that cannot see the screen.',
      clue: 'probe a card.\ntemplate: { "tool": "ui_probe", "card": "scroll", "paper": "myview", "click": ".hat", "wait": 800, "read": ["article", ".breakdown"] }\npaper "desk" = the whole page (a sheet, the top bar, a card without a frame) · "card" = the card\'s own bar · "bar" = a bot bar (agent: …) · max: chars of text per read (240) · frame: "<selector>" = any iframe on the page (the woodshop\'s .forge-frame).',
      strike: async call => {
        
        
        const desk = call.paper === 'desk' || call.paper === 'top'
        
        
        const pick = call.frame ? document.querySelector(String(call.frame)) : null
        if (call.frame && !(pick && pick.tagName === 'IFRAME')) return JSON.stringify({ error: 'no frame matches ' + call.frame })
        const card = (desk || pick) ? null : [...document.querySelectorAll('[data-card="' + String(call.card || 'scroll') + '"]')].find(c => c.querySelector('iframe.app-frame'))
        if (!card && !desk && !pick) return JSON.stringify({ error: 'no open card ' + call.card })
        const out = { card: desk ? 'desk' : pick ? 'frame ' + call.frame : (call.card || 'scroll'), ls: { columns: (() => { try { return localStorage.getItem('paper-columns') } catch (_) { return null } })() } }
        if (card && call.top && call.paper) { const want = String(call.paper).toLowerCase().replace(/[^a-z]/g, ''); const b = [...card.querySelectorAll('.card-paper')].find(x => (x.getAttribute('aria-label') || '').toLowerCase().replace(/[^a-z]/g, '').includes(want) || (x.querySelector('img') && (x.querySelector('img').getAttribute('src') || '').replace(/[^a-z]/g, '').includes(want))); if (b) { b.click(); out.top = b.getAttribute('aria-label') } await new Promise(r => setTimeout(r, call.wait || 800)) }
        const frames = card ? [...card.querySelectorAll('iframe.app-frame')] : []
        
        if (desk || call.paper === 'card' || call.paper === 'bar') {
          const doc = document, root = desk ? document : call.paper === 'bar' ? (document.querySelector('.agent-bar[data-agent="' + (call.agent || 'newsie') + '"]') || card) : card
          if (call.click) { const el = root.querySelector(call.click); if (!el) out.click = 'NOT FOUND ' + call.click; else { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, view: window })); out.click = 'clicked ' + call.click } }
          if (call.click || call.wait) await new Promise(r => setTimeout(r, call.wait || 800))
          out.read = {}; [].concat(call.read || []).forEach(sel => { try { const all = root.querySelectorAll(sel); const el = all[0]; out.read[sel] = { count: all.length, items: call.list ? [...all].slice(-30).map(x => (x.innerText || x.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90)) : undefined, text: el ? (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, +call.max || 240) : '', hidden: el ? getComputedStyle(el).display === 'none' : null } } catch (e) { out.read[sel] = { error: e.message } } })
          try { const sb = window.SANDBOX || {}; out.reads = JSON.parse((sb['reads/log.json'] || {}).data || '[]').slice(-3) } catch (_) {}
          return JSON.stringify(out)
        }
        const frame = pick || (call.paper ? frames.find(f => (f.dataset.paper || '') === call.paper) : frames.find(f => !f.hidden))
        out.frames = frames.map(f => ({ paper: f.dataset.paper || '', hidden: !!f.hidden, src: (f.getAttribute('src') || '').slice(0, 50), srcdoc: (f.srcdoc || '').length, port: (f.dataset.port || '').slice(0, 60) }))
        if (!frame) return JSON.stringify(Object.assign(out, { error: 'no frame for ' + call.paper }))
        let doc = null; try { doc = frame.contentDocument } catch (e) { return JSON.stringify(Object.assign(out, { error: 'frame not readable: ' + e.message })) }
        if (!doc || !doc.body) return JSON.stringify(Object.assign(out, { error: 'frame has no document yet' }))
        out.paper = doc.body.dataset.paper || ''; out.title = (doc.title || '').slice(0, 40); out.breakdown = typeof doc.defaultView.BREAKDOWN
        if (call.click) { const el = doc.querySelector(call.click); if (!el) out.click = 'NOT FOUND ' + call.click; else { el.scrollIntoView({ block: 'center' }); el.dispatchEvent(new doc.defaultView.MouseEvent('click', { bubbles: true, cancelable: true, button: 0, view: doc.defaultView })); out.click = 'clicked ' + call.click + ' <' + el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : '') + '>' } }
        if (call.click || call.wait) await new Promise(r => setTimeout(r, call.wait || 800))
        const reads = [].concat(call.read || [])
        out.read = {}
        reads.forEach(sel => { try { const all = doc.querySelectorAll(sel); const el = all[0]; const cs = el ? doc.defaultView.getComputedStyle(el) : null
          out.read[sel] = { count: all.length, items: call.list ? [...all].slice(0, 30).map(x => (x.innerText || x.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90)) : undefined, text: el ? (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, +call.max || 240) : '', font: cs ? cs.fontSize + ' ' + cs.fontWeight + ' ' + cs.fontFamily.split(',')[0] + ' ' + cs.textDecorationLine + ' ' + cs.color : '', href: el && el.href ? String(el.href).slice(0, 80) : '', hidden: el ? (cs.display === 'none' || cs.visibility === 'hidden') : null, grid: cs && cs.display === 'grid' ? cs.gridTemplateColumns.slice(0, 60) : undefined, cls: el ? String(el.className).slice(0, 40) : '' } } catch (e) { out.read[sel] = { error: e.message } } })
        if (call.rules) { try { const el = doc.querySelector(call.rules); const hits = []; if (el) [...doc.styleSheets].forEach(ss => { let rs = []; try { rs = [...ss.cssRules] } catch (_) { return } rs.forEach(r => { try { if (r.selectorText && el.matches(r.selectorText) && /font|color|decoration|text-transform/.test(r.style.cssText)) hits.push((ss.href || 'inline').split('/').pop().slice(0, 30) + ' :: ' + r.selectorText.slice(0, 60) + ' { ' + r.style.cssText.slice(0, 120) + ' }') } catch (_) {} }) }); out.rules = hits.slice(-12) } catch (e) { out.rules = 'error ' + e.message } }
        try { const sb = window.SANDBOX || {}; const log = JSON.parse((sb['port/sheet-log.json'] || {}).data || '[]'); out.beacon = log.slice(-8).map(l => new Date(l.at).toLocaleTimeString() + ' ' + l.paper + ' ' + l.what + (l.extra ? ' · ' + l.extra.slice(0, 120) : '')) } catch (_) {}
        return JSON.stringify(out)
      } })
    MT({ id: 'ui_open', card: '0z-controls', part: 'desk', klass: 'write', readback: deskBack,
      blurb: 'open or close a card on the desk — the same switch the human\'s topbar tiles flip.',
      
      
      
      
      
      clue: 'open/close a card, or dock/close a bot\'s bar.\ntemplate: { "tool": "ui_open", "card": "monaco", "on": true } · { "tool": "ui_open", "bot": "sakha", "on": true }\n- required: card or bot · optional: on\n- bot: a bot\'s id; its bar docks (on) or closes (on false). use it when a card has the same name.',
      strike: call => call.bot != null && String(call.bot).trim() ? doBot(String(call.bot).trim(), call.on) : doOpen(String(call.card || '').trim(), call.on) })
    MT({ id: 'ui_dock', card: '0z-controls', part: 'desk', klass: 'write', readback: deskBack,
      blurb: 'move a card to a wing (left · right · top · bottom) or back to the desk — the bot\'s grab key.',
      clue: 'dock a card.\ntemplate: { "tool": "ui_dock", "card": "monaco", "edge": "left" }\n- required: card, edge\n- edge: "left" | "right" | "top" | "bottom" | "desk"',
      strike: call => doDock(String(call.card || '').trim(), call.edge) })
    MT({ id: 'ui_zoom', card: '0z-controls', part: 'desk', klass: 'write', readback: deskBack,
      blurb: 'grow or shrink the whole UI — "make everything bigger".',
      clue: 'zoom the UI.\ntemplate: { "tool": "ui_zoom", "dir": "bigger" }\n- required: dir\n- dir: "bigger" | "smaller" | "reset"',
      strike: call => doZoom(call.dir) })
    
    
    
    
    const handGo = async (fn) => { const H = window.OZ_HAND; if (!H) return { err: 'shell/hand.js is not loaded' }
      const mine = H.state().mode === 'off'; if (mine) H.start('watch', String(window.OZ_ACTOR || 'claude'), 'normal')
      try { return await fn(H) } catch (e) { return { err: String((e && e.message) || e) } } finally { if (mine) H.end('') } }
    const ctlLine = x => x.role + ' · ' + (x.name || '(no name)') + (x.state ? ' · ' + x.state : '') + (x.wet ? ' · wet (theirs alone)' : '')
    let handLast = ''
    MT({ id: 'ui_controls', need: 'optional: role', card: '0z-controls', part: 'desk', klass: 'read',
      readback: () => handLast || 'the controls have not been read yet',
      blurb: 'list every button, link, tab and field on the 0z screen by role and name, the way a screen reader says them. Reads only.',
      clue: 'read the controls before you press one.\ntemplate: { "tool": "ui_controls" } · { "tool": "ui_controls", "role": "button" }\n- a field says filled or empty, never what is in it. "wet" = a secret field: theirs alone.\n- then point, fill or press by the EXACT name you read (ui_point · ui_fill · ui_press). Never by position.',
      strike: call => { if (!window.OZ_CONTROLS) return 'ui_controls: shell/controls.js is not loaded.'
        const r = window.OZ_CONTROLS.read({ max: 600 }), want = call && call.role ? String(call.role).toLowerCase() : '', rows = r.controls.filter(x => !want || x.role === want)
        handLast = 'read ' + rows.length + ' controls; pressed nothing'
        return 'ui_controls: ' + rows.length + (want ? ' ' + want + '(s)' : ' controls') + (r.unnamed ? ' · ' + r.unnamed + ' with no name' : '') + '\n' + rows.map(ctlLine).join('\n') } })
    MT({ id: 'ui_point', need: 'required: name · optional: role, spell', card: '0z-controls', part: 'desk', klass: 'stage',
      readback: () => { const l = document.getElementById('mc-hand-light'); return l && !l.hidden && l.className === 'you' ? 'a green light is on the screen, labelled "' + (l.textContent || '') + '"; nothing was pressed' : 'no green light is showing' },
      blurb: 'the pencil\'s finger: a GREEN light on a control so the human sees where to press, a spelling on their clipboard if needed. Presses nothing.',
      clue: 'show them where to press.\ntemplate: { "tool": "ui_point", "name": "Save" } · { "tool": "ui_point", "name": "File name", "spell": "Lab7.java" }\n- name: the control\'s exact name (ui_controls). role: optional. spell: optional, put on their clipboard.\n- it presses NOTHING: they press it. Use it for anything that is theirs (Save, Send, Submit, a secret field).',
      
      strike: async call => { const H = window.OZ_HAND; let r; try { r = H ? await H.point({ name: String(call.name || ''), role: call.role || '' }, { spell: call.spell }) : { err: 'shell/hand.js is not loaded' } } catch (e) { r = { err: String((e && e.message) || e) } }
        return r.err ? 'ui_point: ' + r.err : 'ui_point: lit "' + r.lit + '"' + (r.copied ? ' · on their clipboard: ' + call.spell : '') + '. They press it.' } })
    MT({ id: 'ui_fill', need: 'required: name, text · optional: role', card: '0z-controls', part: 'desk', klass: 'stage',
      readback: (call, out) => { try { const f = window.OZ_CONTROLS.find({ name: String(call.name || ''), role: call.role || '' }); return f.row ? '"' + f.row.name + '" now reads ' + (f.row.state || '?') : 'the box could not be found again' } catch (_) { return 'the box could not be read' } },
      blurb: 'the pencil writes: type into a box by its name, with the hand on screen. Never Enter, never Save or Send, never a secret field.',
      clue: 'fill in a box.\ntemplate: { "tool": "ui_fill", "name": "Search notes", "text": "loops" }\n- name: the box\'s exact name (ui_controls). It types and stops: no Enter, nothing is sent or saved.\n- a secret field (password, SSN, account, card) is handed to THEM: it waits while they type and press Enter, then you carry on. You never see it.',
      
      
      strike: async call => { const r = await handGo(H => H.fill({ name: String(call.name || ''), role: call.role || '' }, String(call.text == null ? '' : call.text), { handoff: true, bot: window.OZ_ACTOR }))
        if (r.err) return 'ui_fill: ' + r.err
        if (r.wet) return r.his === 'stopped' ? 'ui_fill: a secret field, handed to them, and they STOPPED the run. Stop here and ask what they want.' : 'ui_fill: a secret field: they filled it themselves (' + r.his + '). You never saw it. Carry on with the next step.'
        return 'ui_fill: typed into "' + r.filled.name + '" (' + r.filled.state + '). Nothing was sent or saved.' } })
    MT({ id: 'ui_press', need: 'required: name · optional: role', card: '0z-controls', part: 'desk', klass: 'write',
      readback: () => handLast || 'nothing was pressed yet',
      blurb: 'press a control by its exact name, with the hand on screen. What law.js names as theirs (Send, Submit, Delete, a form\'s submit, a secret field) is pointed at instead.',
      clue: 'press a button, link or tab.\ntemplate: { "tool": "ui_press", "name": "Next page" } · { "tool": "ui_press", "name": "Rubric", "role": "tab" }\n- name: the exact name (ui_controls). Two controls of that name: give the role, or read again. None: nothing is pressed.\n- a control that is theirs (send, submit, delete, save out, a form\'s submit, a secret field) is NOT pressed: it lights green, the run WAITS for their own press, then you carry on.',
      
      strike: async call => { const r = await handGo(H => H.press({ name: String(call.name || ''), role: call.role || '' }, { handoff: true, bot: window.OZ_ACTOR }))
        if (r.err) { handLast = 'nothing was pressed (' + r.err + ')'; return 'ui_press: ' + r.err }
        handLast = r.pressed ? 'pressed "' + (r.control && r.control.name) + '"' : 'pressed nothing; pointed at it for them (' + r.why + ')'
        if (r.his) { handLast = r.his === 'stopped' ? 'handed to them; they stopped the run' : 'handed to them; they did it (' + r.his + ')'
          return r.his === 'stopped' ? 'ui_press: that one was theirs (' + r.why + '), and they STOPPED the run. Stop here and ask what they want.' : 'ui_press: that one was theirs (' + r.say + '). They did it themselves (' + r.his + '). Carry on with the next step.' }
        return r.pressed ? 'ui_press: pressed "' + (r.control && r.control.name) + '" (' + (r.control && r.control.role) + ').' : 'ui_press: NOT pressed. ' + r.say + ' It is lit green for them.' } })
    
    
    
    
    
    
    
    
    
    MT({ id: 'hil_press', need: 'required: bot', card: null, klass: 'sharp',
      blurb: 'press the oldest green button waiting on a bot — the rig\'s finger. key-locked; a human at the keyboard just presses the button.',
      clue: 'template: { "tool": "hil_press", "bot": "tutor" }',
      readback: call => { try { const H = window.OZ_HIL; const l = H && H.peek ? H.peek(String((call && call.bot) || '')) : null; return l ? (l.length ? l.length + ' green button(s) still waiting: ' + l.slice(0, 2).join(' · ') : 'nothing waiting on that bot now') : 'OZ_HIL has no peek' } catch (_) { return 'could not read the buttons' } },
      strike: call => {
        const bot = String((call && call.bot) || '').trim(); const H = window.OZ_HIL
        if (!bot) return 'hil_press: pass "bot".'
        if (!H || !H.resolve || !H.peek) return 'hil_press: OZ_HIL is not on this build.'
        const before = H.peek(bot); if (!before.length) return 'hil_press: nothing is waiting on ' + bot + '.'
        H.resolve(bot)
        return 'hil_press: pressed "' + before[0] + '" on ' + bot + (before.length > 1 ? ' (' + (before.length - 1) + ' more waiting)' : '') + '.'
      } })
    
    
    
    
    MT({ id: 'goalie_set', need: 'optional: ball, brain, on', card: null, klass: 'write',
      readback: () => { try { const b = Object.keys(localStorage).filter(k => /^oz_brain_/.test(k) && localStorage.getItem(k) === '1').map(k => k.slice(9)); return '⚽ ' + (localStorage.getItem('oz_super_goalie') === '1' ? 'on' : 'off') + ' · 🛎 on for: ' + (b.join(', ') || 'no bot') } catch (_) { return 'could not read the switches' } },
      blurb: '(port-only) switch the ⚽ super goalie, or one bot\'s 🛎 second brain, on or off — the same switches as the gear.',
      clue: 'template: { "tool": "goalie_set", "ball": true } · { "tool": "goalie_set", "brain": "squiggy", "on": true }',
      strike: call => {
        const on = v => v === true || v === 'true' || v === 1 || v === '1' || v === 'on'
        if (call.ball != null) { localStorage.setItem('oz_super_goalie', on(call.ball) ? '1' : '0'); return '⚽ super goalie ' + (on(call.ball) ? 'on' : 'off') + '.' }
        const b = String(call.brain || '').trim(); if (!b) return 'goalie_set: pass "ball": true|false, or "brain": "<bot>" with "on": true|false.'
        localStorage.setItem('oz_brain_' + b, on(call.on) ? '1' : '0'); return '🛎 second brain for ' + b + ' ' + (on(call.on) ? 'on' : 'off') + '.'
      } })
    
    
    
    
    
    
    MT({ id: 'esp_set', need: 'required: bot, on', card: null, klass: 'write',
      readback: () => { try { const b = Object.keys(localStorage).filter(k => /^toto_esp_/.test(k) && localStorage.getItem(k) === '1').map(k => k.slice(9)); return '🧠 ESP on for: ' + (b.join(', ') || 'no bot') } catch (_) { return 'could not read the ESP switches' } },
      blurb: '(port-only) switch one bot\'s 🧠 ESP on or off: show its thinking and tool calls in its bar, or hide them. Display only.',
      clue: 'template: { "tool": "esp_set", "bot": "tutor", "on": true }',
      strike: call => {
        const on = v => v === true || v === 'true' || v === 1 || v === '1' || v === 'on'
        const b = String(call.bot || '').trim(); if (!b) return 'esp_set: pass "bot": "<bot id>" and "on": true|false.'
        const want = on(call.on), now = (() => { try { return localStorage.getItem('toto_esp_' + b) === '1' } catch (_) { return false } })()
        const btn = document.querySelector('.agent-bar[data-agent="' + b.replace(/"/g, '') + '"] .ab-esp')
        if (btn && want !== now) btn.click()                                    
        else if (!btn) localStorage.setItem('toto_esp_' + b, want ? '1' : '0')  
        return '🧠 ESP for ' + b + ' ' + (want ? 'on' : 'off') + (btn ? ' (its bar\'s button pressed)' : ' (no bar open; set for the next one)') + '.'
      } })
    MT({ id: 'factory_reset', need: 'required: confirm', card: null, klass: 'sharp',
      
      
      
      
      
      readback: () => { try {
        const F = window.OZ_FACTORY
        return localStorage.length + ' key(s) left in storage' +
          (F && F.peekKeys ? ' \u00b7 ' + F.peekKeys().length + ' of them API keys (kept by design)' : '')
      } catch (_) { return 'could not re-read storage' } },
      blurb: '(human-only, port-only) wipe every convo, room, dial, and setting — KEEP the API keys — reload.',
      clue: 'factory reset. template: { "tool": "factory_reset", "confirm": "wipe" }',
      strike: async call => {   
        if (call.confirm !== 'wipe') return 'refused — a factory reset needs confirm:"wipe" in the call.'
        
        
        
        
        
        if (window.OZ_FACTORY && typeof window.OZ_FACTORY.reset === 'function') {
          
          let n
          try { n = await window.OZ_FACTORY.reset() } catch (err) { return (err && err.message) || String(err) }
          setTimeout(() => location.reload(), 900)
          return 'factory reset (the gear\'s own small wipe) — wiped ' + n + ' entries (a copy of every one: ' + (window.OZ_FACTORY.lastCopy || 'none needed') + ') · kept API keys, My Music, the time-travel map, the authored library and the coursework · reloading.'
        }
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        return 'refused — factory.js didn\'t load; nothing was reset. (A factory reset keeps a copy of everything in the sandbox trash first, and that road lives in factory.js.)'
      } })
    MT({ id: 'ui_skin', card: '0z-controls', part: 'desk', klass: 'write', readback: deskBack,
      blurb: 'change the theme — the dropdown by the zoom buttons.',
      clue: 'set the skin.\ntemplate: { "tool": "ui_skin", "skin": "clinical" }\n- required: skin',
      strike: call => doSkin(String(call.skin || '').trim()) })
    MT({ id: 'ui_access', card: '0z-controls', part: 'desk', klass: 'write', readback: deskBack,
      blurb: 'accessibility switches — focus mode (keyboard travel) and chunky mode (fatter targets).',
      clue: 'flip an accessibility mode.\ntemplate: { "tool": "ui_access", "mode": "focus", "on": true }\n- required: mode · optional: on\n- mode: "focus" | "chunky"',
      strike: call => doAccess(String(call.mode || ''), call.on) })
    MT({ id: 'ui_explain', card: '0z-controls', part: 'desk', klass: 'read', readback: deskBack,
      blurb: 'the OT move — read the screen and say what\'s where, plainly. use it when the human is lost.',
      clue: 'map the current screen.\ntemplate: { "tool": "ui_explain" }',
      strike: doExplain })
    MT({ id: 'ui_help', card: '0z-controls', part: 'desk', klass: 'read', readback: deskBack,
      blurb: 'the overview — everything you can do on the desk, both lanes, explained.',
      clue: 'list the desk tools.\ntemplate: { "tool": "ui_help" }',
      strike: doTools })
    
    
    
    
    
    
    MT({ id: 'gui', need: 'required: say · optional: dry', card: '0z-controls', part: 'desk', klass: 'write', readback: deskBack,
      blurb: 'say what you want done to the screen in plain words — open, close, dock, zoom, theme, focus/chunky, explain. A no-model reader does it, or says what it could not read.',
      clue: 'one sentence to the screen.\ntemplate: { "tool": "gui", "say": "open monaco, then dock it left and make everything bigger" }\n- required: say · optional: dry (true = show the plan, do nothing)\nit knows: open · close · dock <card> left/right/top/bottom/middle · bigger · smaller · reset zoom · theme <name> · focus mode on/off · chunky on/off · explain the screen. A question ("is monaco open?") only reads.',
      strike: call => doScreen(call) })
  }

  
  if (APP) {
    const pos = a => (a._ && a._[0]) || ''
    APP.makeApp({
      name: 'ozui',
      blurb: 'the desk — open/dock cards · zoom · theme · accessibility · explain the screen.',
      
      clue: 'ozui — the DESK. any button the human can hit, you can hit:\n' +
            '  ozui open monaco          # open a card (ozui close monaco puts it away)\n' +
            '  ozui dock monaco left     # left | right | top | bottom | desk (the middle)\n' +
            '  ozui zoom bigger          # bigger | smaller | reset\n' +
            '  ozui skin clinical        # ' + SKINS.join(' | ') + '\n' +
            '  ozui access focus on      # focus | chunky · on | off\n' +
            '  ozui explain              # map the screen plainly — use when the human is lost\n' +
            '  ozui tools                # everything you can do here, explained\n' +
            'typos are caught (a near name is matched or the real list comes back). docking an unopened card opens it first.',
      subs: {
        open:    a => doOpen(pos(a), true),
        close:   a => doOpen(pos(a), false),
        dock:    a => doDock(pos(a), (a._ && a._[1]) || a.flags.edge),
        zoom:    a => doZoom(pos(a)),
        skin:    a => doSkin(pos(a)),
        access:  a => doAccess(pos(a), ((a._ && a._[1]) || 'on') !== 'off'),
        explain: doExplain,
        tools:   doTools,
        onboard: () => window.OZ_ONBOARD ? (window.OZ_ONBOARD.open(), 'the setup door is open — "how do you drive?" (each row is a toggle; done closes it).') : 'onboarding isn\'t up yet.',   
        read:    doExplain,   
        
        say:     a => doScreen({ say: (a._ || []).join(' ') }),
      },
    })
  }
})()
