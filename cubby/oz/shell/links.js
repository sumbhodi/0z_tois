













































































;(function () {
  
  const EXTERNAL = /^(https?:|mailto:|sms:|tel:)/i
  const _open = window.open.bind(window)   

  function inTauri() { return !!(window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__.invoke)) }

  
  function ozOpen(url) {
    if (!url || !EXTERNAL.test(url)) return false
    if (inTauri()) {
      const invoke = (window.__TAURI__.core && window.__TAURI__.core.invoke) || window.__TAURI__.invoke
      Promise.resolve(invoke('open_url', { url })).catch(e => console.warn('[links] open_url failed', url, e))
      return true
    }
    try { return !!_open.call(window, url, '_blank', 'noopener') } catch (_) { return false }
  }
  window.OZ_OPEN = ozOpen
  
  
  
  
  window.OZ_LINKIFY = function ozLinkify(text) {
    const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    
    const raw = String(text == null ? '' : text), re = /\bhttps?:\/\/[^\s<>"']+/g
    let out = '', at = 0, m
    while ((m = re.exec(raw))) {
      const tail = (m[0].match(/[.,;:!?)\]]+$/) || [''])[0], url = tail ? m[0].slice(0, -tail.length) : m[0]
      out += esc(raw.slice(at, m.index)) + '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(url) + '</a>'
      at = m.index + url.length
    }
    return out + esc(raw.slice(at))
  }

  
  
  
  
  
  
  window.OZ_SPLIT = function (url) {
    if (!url || !EXTERNAL.test(url)) return false
    if (inTauri()) {
      const invoke = (window.__TAURI__.core && window.__TAURI__.core.invoke) || window.__TAURI__.invoke
      let settled = false
      const plain = why => { if (settled) return; settled = true; console.warn('[split] plain open:', why); ozOpen(url) }
      const timer = setTimeout(() => plain('no answer from Chrome in 2.5s'), 2500)
      Promise.resolve(invoke('split_open', { url }))
        .then(() => { clearTimeout(timer); if (settled) return; settled = true; Promise.resolve(invoke('win_tile', { side: 'left' })).catch(() => {}) })
        .catch(e => { clearTimeout(timer); plain(e) })
      return true
    }
    return ozOpen(url)
  }

  
  
  
  window.OZ_PORT_IN = function (json) {
    let p
    try { p = typeof json === 'string' ? JSON.parse(json) : json } catch (_) { return }
    if (!p) return
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    const PORT_KNOBS = { ui_open: 1, factory_reset: 1, inj_set_model: 1, hil_press: 1, mc_stage: 1, mc_edit: 1, mc_read: 1, bh_menu: 1, bh_pick: 1, bd_stage: 1, hawk: 1, convo_clear: 1, ui_probe: 1, goalie_set: 1, esp_set: 1, convo_restore: 1 }
    const knobKey = (() => { try { const f = window.SANDBOX && window.SANDBOX['port/knob.key']; return f && typeof f.data === 'string' ? f.data.trim() : '' } catch (_) { return '' } })()
    const sentKey = typeof p.key === 'string' ? p.key : (p.say && typeof p.say.key === 'string' ? p.say.key : '')   
    const unlocked = !!knobKey && !!sentKey && sentKey.trim() === knobKey
    if (p.tool && PORT_KNOBS[p.tool] && !unlocked) {
      try { const c0 = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
            c0 && c0.invoke && c0.invoke('sandbox_write', { name: 'port/receipt.json', content: JSON.stringify({ tool: p.tool, at: Date.now(), result: 'LOCKED — the doorknobs need the key in port/knob.key (this machine only; no build ships one). Send it as "key".' }) }) } catch (_) {}
      return
    }
    if (p.tool === 'ui_probe' && unlocked && p.click != null) {   
      try { const c0 = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
            c0 && c0.invoke && c0.invoke('sandbox_write', { name: 'port/receipt.json', content: JSON.stringify({ tool: p.tool, at: Date.now(), result: 'REFUSED — ui_probe through the port READS only (17 Nov 2026): "click" presses a button, and a press from outside is a hand they cannot see. Drop "click" and send "read". To press something, use the say road or ask them.' }) }) } catch (_) {}
      return
    }
    if (p.tool && PORT_KNOBS[p.tool] && window.TOOL_USE && window.TOOL_USE[p.tool] && window.TOOL_USE[p.tool].run) {
      ;(async () => {
        let result
        try { window.OZ_ACTOR = 'port'; result = await window.TOOL_USE[p.tool].run(p) } catch (e) { result = p.tool + ' errored: ' + ((e && e.message) || e) } finally { window.OZ_ACTOR = null }
        try { const c0 = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
              c0 && c0.invoke && c0.invoke('sandbox_write', { name: 'port/receipt.json', content: JSON.stringify({ tool: p.tool, at: Date.now(), result: String(result) }) }) } catch (_) {}
      })()
      return
    }
    if (p.tool) {
      try {
        const c0 = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
        c0 && c0.invoke && c0.invoke('sandbox_write', { name: 'port/receipt.json', content: JSON.stringify({
          tool: p.tool, at: Date.now(),
          
          
          
          result: 'REFUSED — the tool road is closed (1 Sep 2026); only the doorknobs pass, with the key in port/knob.key: ' + Object.keys(PORT_KNOBS).join(' · ') + '. A tool off that list runs silently and the human could not see it. '
                + 'Use the SAY road instead: {"say":{"to":"<bot>","text":"…"}} — it lands in the bar, in the open, '
                + 'and the bot fires its own tools under its own goalies. links.js has the why.' }) })
      } catch (_) {}
      try { console.warn('[port] tool road REFUSED — use {"say":{…}}; see links.js') } catch (_) {}
      return
    }
    
    
    
    
    
    
    
    
    
    if (p.fs === 'reload') {
      const fc = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
      if (fc && fc.invoke) {
        Promise.resolve(fc.invoke('sandbox_load_all')).then(map => {
          let n = 0
          Object.keys(map || {}).forEach(name => {
            const data = String(map[name]), cur = window.SANDBOX && window.SANDBOX[name]
            if (cur && cur.data === data) return
            const ext = (name.split('.').pop() || '').toLowerCase()
            window.SANDBOX[name] = { kind: ['md', 'txt', 'rtf'].includes(ext) ? 'doc' : 'code', ext, mime: '', data }
            n++
          })
          try { fc.invoke('sandbox_write', { name: 'port/reload.json', content: JSON.stringify({ at: Date.now(), synced: n }) }) } catch (_) {}
        }).catch(() => {})
      }
      return
    }

    if (p.say && p.say.to && p.say.text) {
      const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
      const stamp = Date.now()
      
      
      
      
      
      const write = (name, obj) => { try { c && c.invoke && c.invoke('sandbox_write', { name, content: JSON.stringify(obj) }) } catch (_) {} }
      
      try { write('port/say-' + stamp + '.json', { at: stamp, to: p.say.to, sent: p.say.text, pending: true }) } catch (_) {}
      
      
      
      
      
      if (p.say.as === 'human' && unlocked && window.ozRunTurn) {
        
        const land = (t, r, st) => { const rec = { at: stamp, to: p.say.to, as: 'human', sent: p.say.text, rounds: r, reply: String(t) }; if (st) rec.stack = st; write('port/reply.json', rec); write('port/say-' + stamp + '.json', rec) }
        ;(async () => {
          
          try { const r = await window.ozRunTurn(p.say.to, p.say.text, { echo: true, by: 'rig' }); land((r && (r.text || r.error)) || '(no reply)', 1, r && r.stack) }
          catch (e) { write('port/reply.json', { at: stamp, to: p.say.to, as: 'human', sent: p.say.text, error: String((e && e.message) || e) }) }
        })()
        return
      }
      
      
      const land = (t, r) => { const rec = { at: stamp, to: p.say.to, sent: p.say.text, rounds: r, reply: String(t) }; write('port/reply.json', rec); write('port/say-' + stamp + '.json', rec) }
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      const from = p.say.as || 'claude'   
      const hostBar = document.querySelector('.agent-bar[data-agent="' + from + '"]')
                   || document.querySelector('.agent-bar[data-agent="' + p.say.to + '"]')
      if (window.confer && hostBar && window.chatUI) {
        ;(async () => {
          try {
            const screen = hostBar.querySelector('.convo-screen'), stream = hostBar.querySelector('.msg-stream')
            const r = await window.confer(from, p.say.to, p.say.text, window.chatUI(screen, stream, from), null)
            const reply = (r && (r.text || r.error)) || '(no reply)'
            land(reply, 1)
            
            
            
            try { if (window.__OZ_PORT_ANSWER) window.__OZ_PORT_ANSWER(reply) } catch (_) {}
          } catch (e) { write('port/reply.json', { at: stamp, to: p.say.to, sent: p.say.text, error: String((e && e.message) || e) }) }
        })()
        return
      }
      
      
      
      
      
      write('port/reply.json', { at: stamp, to: p.say.to, sent: p.say.text, error: 'no docked bar for "' + from + '" or "' + p.say.to + '" — nothing ran. Open the bot first ({"tool":"ui_open","card":"' + p.say.to + '"}) and knock again.' })
      return
    }
    const R = window.OZ_READER
    if (!R) return
    if (p.html && R.readHTML) R.readHTML(p.html, p.url || '')
    else if (p.url && R.read) R.read(p.url)
  }

  
  
  
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = e.target && e.target.closest && e.target.closest('a[href]')
    if (!a) return
    
    
    
    
    if (a.closest('.rdr-body')) return
    const href = a.getAttribute('href') || ''
    if (!EXTERNAL.test(href)) return
    e.preventDefault()
    ozOpen(a.href)   
  }, true)

  
  
  window.open = function (url, ...rest) {
    if (typeof url === 'string' && EXTERNAL.test(url) && inTauri()) { ozOpen(url); return null }
    return _open(url, ...rest)
  }
})()
