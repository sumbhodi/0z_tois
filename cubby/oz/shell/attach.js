










































































;(function () {

  
  window.SANDBOX = window.SANDBOX || {}

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') }

  
  function kind(name, mime) {
    const n = (name || '').toLowerCase(), ext = (n.split('.').pop() || '')
    if ((mime || '').startsWith('image/')) return 'image'
    if (['ics','ical','vcs'].includes(ext)) return 'calendar'                                   
    if (['mbox','eml'].includes(ext)) return 'email'                                             
    
    if (/samsung|google.?fit|takeout|fitbit|garmin|apple.?health|\bhealth\b|\bsleep\b|\bsteps\b|heart.?rate/.test(n)
        && ['zip','json','csv','xml'].includes(ext)) return 'health'
    if (['html','htm','js','css','py','json','ts','jsx','tsx','c','cpp','java','rb','go','rs','sh','sql'].includes(ext)) return 'code'
    if (['md','txt','rtf','doc','docx','odt','pdf'].includes(ext)) return 'doc'
    return 'other'
  }

  
  
  
  const EASY_IMG = /\.(png|jpe?g|gif|webp|bmp|svg)$/i
  function cardFor(k, ext) {
    if (ext === 'pdf' || ext === 'html' || ext === 'htm') return 'webview'
    if (k === 'image') return 'webview'          
    
    
    
    
    
    
    
    
    
    if (k === 'doc') return 'tiptap'            
    if (k === 'calendar') return 'calendar'
    if (k === 'email') return 'email'         
    if (k === 'health') return 'spa'
    return 'monaco'                              
  }
  const linkHTML = (key, card, name) => `<button class="att-file" data-key="${esc(key)}" data-card="${card}" title="click to open">${esc(name)}</button>`

  
  
  function say(bar, html) {
    const screen = bar.querySelector('.convo-screen')
    if (screen) {
      const stream = bar.querySelector('.msg-stream')
      const msg = document.createElement('div')
      msg.className = 'msg msg-bot msg-attach'; msg.innerHTML = html
      screen.insertBefore(msg, stream); msg.scrollIntoView({ block: 'nearest' }); return
    }
    const sink = bar.querySelector('.att-sink')
    if (!sink) return
    const row = document.createElement('div'); row.className = 'att-row'; row.innerHTML = html
    sink.appendChild(row); row.scrollIntoView({ block: 'nearest' })
  }

  
  
  function pendAdd(bar, p) { bar._pend = (bar._pend || []).concat([p]); pendRender(bar); const s = bar.querySelector('.msg-stream'); if (s) { try { s.focus() } catch (_) {} } }
  function pendRender(bar) {
    const stream = bar.querySelector('.msg-stream'); if (!stream) return
    const list = bar._pend || []
    let row = bar.querySelector('.att-pend')
    if (!list.length) { if (row) row.remove(); return }
    if (!row) {
      row = document.createElement('div'); row.className = 'att-pend'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'pictures waiting to send')
      stream.parentNode.insertBefore(row, stream)
      row.addEventListener('click', e => {
        const x = e.target.closest('[data-pend-x]')
        if (x) { e.stopPropagation(); const i = +x.dataset.pendX, gone = (bar._pend || [])[i]; bar._pend.splice(i, 1)
          try { const v = window.OZ_VISION_PENDING; if (gone && v && v.name === gone.name && v.agent === bar.dataset.agent) window.OZ_VISION_PENDING = null } catch (_) {}
          try { const a = window.OZ_ATTACH_PENDING; if (gone && a && a.name === gone.name) window.OZ_ATTACH_PENDING = null } catch (_) {}
          pendRender(bar); return }
        if (e.target.closest('.att-pend-send')) { e.stopPropagation(); if (window.ozSendStream) window.ozSendStream(bar, bar.dataset.agent) }
      })
    }
    const n = list.length
    row.innerHTML = list.map((p, i) => `<span class="att-pend-chip">🖼 ${esc(p.name)}<button type="button" class="att-pend-x" data-pend-x="${i}" aria-label="remove ${esc(p.name)}, do not send it" title="remove">✕</button></span>`).join('')
      + `<button type="button" class="att-pend-send" aria-label="send ${n === 1 ? 'the picture' : n + ' pictures'}, with what you typed if anything" title="send (or press Enter in the typing line)">➤ send</button>`
  }
  window.ozPendTake = bar => { const p = (bar && bar._pend) || []; if (bar) { bar._pend = []; pendRender(bar) } return p }

  
  function openCard(id) { if (window.toggleCard) window.toggleCard(id, true, {}) }

  
  window.attachAction = function (bar, act) {
    const input = bar.querySelector('.ab-file')
    if (act === 'photo')      { input.accept = 'image/*'; input.setAttribute('capture', 'environment'); input.click() }
    else if (act === 'file')  { input.accept = ''; input.removeAttribute('capture'); input.click() }
    else if (act === 'screen') captureScreen(bar)
    else if (act === 'link') {   
      
      
      
      ;(async () => {
        const ask = q => Promise.resolve(window.ozPrompt ? window.ozPrompt(q) : window.prompt(q))
        const url = String(await ask('the link (https://…) — the bot reads it down the ladder') || '').trim()
        if (!/^https?:\/\//i.test(url)) return
        let host = 'link'; try { host = new URL(url).hostname.replace(/^www\./, '') } catch (_) {}
        const land = text => window.attachFile(bar, new File(['FROM: ' + url + '\n\n' + text], 'link-' + host + '.txt', { type: 'text/plain' }))
        
        
        
        
        const sn = window.OZ_LANE && window.OZ_LANE.sniff ? window.OZ_LANE.sniff(url) : { kind: 'url' }
        if (sn.kind === 'youtube') {
          window.attachFile(bar, new File(['FROM: ' + url + '\n\nA YOUTUBE VIDEO (id ' + sn.id + '), not a page — the clean-read ladder was skipped on purpose.\nTHE PRIMED MOVE: yt_transcript saves its transcript to the library (lessons/transcripts/). ASK THE HUMAN FIRST — "want the transcript saved?" — then fire it on a yes and digest what comes back.'], 'link-youtube-' + sn.id + '.txt', { type: 'text/plain' }))
          return
        }
        try {
          const text = await window.OZ_CLEAN_READ(url, {})
          if (text && String(text).trim()) { land(String(text)); return }
          throw { say: 'the read came back empty' }
        } catch (e) {
          const why = (e && e.say) ? e.say : 'the ladder could not get in'
          const paste = await ask('the door: ' + why + ' — hit the link yourself and paste the pertinent part')
          if (paste && String(paste).trim()) land(String(paste))
        }
      })()
    }
  }

  
  

  
  
  
  
  async function captureScreen(bar, sinkFile, note) {
    const land = sinkFile || (f => window.attachFile(bar, f))
    const tell = note || (h => say(bar, h))
    const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
    if (c && c.invoke) {
      try {
        const s = await c.invoke('screenshot_pick')
        const bin = atob(s), arr = new Uint8Array(bin.length)
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
        land(new File([arr], `screenshot-${Date.now()}.png`, { type: 'image/png' }))
      } catch (_) {
        tell(`<div class="att-card"><div class="att-meta">🖥️ <span class="att-dim">screenshot canceled.</span></div></div>`)
      }
      return
    }
    const md = navigator.mediaDevices
    if (!md || !md.getDisplayMedia) {
      tell(`<div class="att-card"><div class="att-meta">🖥️ <span class="att-dim">screenshot needs screen-capture — unavailable here. it needs https (works on Pages); native grabs it directly.</span></div></div>`)
      return
    }
    try {
      const stream = await md.getDisplayMedia({ video: true })
      const track = stream.getVideoTracks()[0]
      const video = document.createElement('video')
      video.srcObject = stream; await video.play()
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth; canvas.height = video.videoHeight
      canvas.getContext('2d').drawImage(video, 0, 0)
      track.stop()
      canvas.toBlob(blob => land(new File([blob], `screenshot-${Date.now()}.png`, { type: 'image/png' })), 'image/png')
    } catch (e) {
      tell(`<div class="att-card"><div class="att-meta">🖥️ <span class="att-dim">screenshot canceled.</span></div></div>`)
    }
  }

  
  
  
  
  
  
  
  
  
  
  const OZ_TIPS = {
    photo:  "uses the device's camera",
    screen: 'space to switch capture,\nalt/cmd + Tab to switch apps\nesc to cancel',
    file:   'search local disk',
  }
  let _tipEl = null
  const tipOff = () => { if (_tipEl) { _tipEl.remove(); _tipEl = null } }
  const tipOn = (item, text) => {
    tipOff()
    _tipEl = document.createElement('div')
    _tipEl.style.cssText = 'position:fixed;z-index:100;background:#fff;color:#000;border:2px solid;border-color:#404040 #dfdfdf #dfdfdf #404040;padding:6px 12px;font-size:var(--fs-ui);white-space:pre-line;pointer-events:none;max-width:260px'
    _tipEl.textContent = text
    document.body.appendChild(_tipEl)
    ozFit(_tipEl, item.getBoundingClientRect())
  }

  
  
  
  
  
  
  function ozFit(el, r, below) {
    const PAD = 8, w = el.offsetWidth, h = el.offsetHeight
    const vw = window.innerWidth, vh = window.innerHeight
    let left, top
    if (below) {                                   
      left = r.left; top = r.bottom + 2
      if (top + h > vh - PAD) top = r.top - h - 2  
    } else {                                       
      const roomRight = vw - r.right, roomLeft = r.left
      left = (roomRight >= w + PAD || roomRight >= roomLeft) ? r.right + 2 : r.left - w - 2
      top = r.top
    }
    el.style.left = Math.round(Math.max(PAD, Math.min(left, vw - w - PAD))) + 'px'
    el.style.top  = Math.round(Math.max(PAD, Math.min(top,  vh - h - PAD))) + 'px'
  }
  
  function tipWire(el, act) {
    const text = OZ_TIPS[act]; if (!el || !text) return el
    el.addEventListener('mouseenter', () => tipOn(el, text))
    el.addEventListener('mouseleave', tipOff)
    el.addEventListener('focus', () => tipOn(el, text))
    el.addEventListener('blur', tipOff)
    el.addEventListener('click', tipOff)
    return el
  }
  
  function tipRow(root) {
    if (!root) return
    root.querySelectorAll('[data-att],[data-act]').forEach(b => tipWire(b, b.dataset.att || b.dataset.act))
  }
  
  
  
  
  
  const tipTarget = e => {
    const el = e.target && e.target.closest && e.target.closest('[data-att],[data-act]')
    if (!el) return null
    const act = el.dataset.att || el.dataset.act
    return OZ_TIPS[act] ? { el, text: OZ_TIPS[act] } : null
  }
  document.addEventListener('mouseover', e => { const t = tipTarget(e); if (t) tipOn(t.el, t.text) })
  document.addEventListener('mouseout',  e => { if (tipTarget(e)) tipOff() })
  document.addEventListener('focusin',   e => { const t = tipTarget(e); if (t) tipOn(t.el, t.text) })
  document.addEventListener('focusout',  e => { if (tipTarget(e)) tipOff() })
  document.addEventListener('click',     e => { if (tipTarget(e)) tipOff() }, true)

  window.OZ_ATTACH = {
    screenshot: (sinkFile, note) => captureScreen(null, sinkFile, note),
    tips: OZ_TIPS, tipWire, tipRow,
    menu(anchor, sink) {
      const old = document.querySelector('.oz-plus-menu'); if (old) old.remove()
      const m = document.createElement('div'); m.className = 'oz-plus-menu'
      m.style.cssText = 'position:fixed;z-index:99;background:#fff;color:#000;border:2px solid;border-color:#404040 #dfdfdf #dfdfdf #404040;padding:2px;display:flex;flex-direction:column;min-width:190px'
      const r = anchor.getBoundingClientRect()
      m.style.left = Math.round(r.left) + 'px'; m.style.top = Math.round(r.bottom + 2) + 'px'
      
      
      
      
      
      let tipEl = null
      const tipHide = () => { if (tipEl) { tipEl.remove(); tipEl = null } }
      const tipShow = (item, text) => {
        tipHide()
        tipEl = document.createElement('div')
        tipEl.style.cssText = 'position:fixed;z-index:100;background:#fff;color:#000;border:2px solid;border-color:#404040 #dfdfdf #dfdfdf #404040;padding:6px 12px;font-size:var(--fs-ui);white-space:pre-line;max-width:300px'
        tipEl.textContent = text
        const r = item.getBoundingClientRect()
        tipEl.style.left = Math.round(r.right + 2) + 'px'
        tipEl.style.top = Math.round(r.top) + 'px'
        document.body.appendChild(tipEl)
      }
      const mi = (txt, fn, tip) => {
        const b = document.createElement('button'); b.textContent = txt
        b.style.cssText = 'font-family:inherit;font-size:var(--fs-ui);text-align:left;padding:6px 10px;background:none;border:none;cursor:pointer;color:#000'
        b.addEventListener('click', e => { e.stopPropagation(); tipHide(); m.remove(); fn() })
        if (tip) {
          b.addEventListener('mouseenter', () => tipShow(b, tip))
          b.addEventListener('mouseleave', tipHide)
          b.addEventListener('focus', () => tipShow(b, tip))
          b.addEventListener('blur', tipHide)
        }
        return b
      }
      const pick = accept => {
        const i = document.createElement('input'); i.type = 'file'; if (accept) i.accept = accept
        i.style.display = 'none'; document.body.appendChild(i)
        i.addEventListener('change', () => { const f = i.files && i.files[0]; i.remove(); if (f) sink.file(f) })
        i.click()
      }
      
      
      
      m.append(
        mi('📸 photo', () => pick('image/*'), OZ_TIPS.photo),
        mi('🖥️ screenshot', () => captureScreen(null, sink.file, () => sink.note && sink.note('screenshot canceled — or unavailable here.')),
          OZ_TIPS.screen),
        mi('📎 file', () => pick(''), OZ_TIPS.file),
        
        
        
        ...(sink.folder ? [mi('📂 folder', () => sink.folder(), 'a whole folder:\nevery file in it, pictures too')] : []),
        
        
        
        mi('🔗 link', async () => {
          const url = window.ozPrompt ? await window.ozPrompt('the link — we read it clean:', 'https://') : null
          if (!url || !/^https?:\/\//i.test(url)) { if (sink.note) sink.note('no link — nothing fetched.'); return }
          
          
          const sn0 = window.OZ_LANE && window.OZ_LANE.sniff ? window.OZ_LANE.sniff(url) : { kind: 'url' }
          if (sn0.kind === 'youtube') {
            sink.file(new File(['FROM: ' + url + '\n\nA YOUTUBE VIDEO (id ' + sn0.id + '), not a page — the clean-read ladder was skipped on purpose.\nTHE PRIMED MOVE: yt_transcript saves its transcript to the library (lessons/transcripts/). ASK THE HUMAN FIRST — "want the transcript saved?" — then fire it on a yes and digest what comes back.'], 'link-youtube-' + sn0.id + '.txt', { type: 'text/plain' }))
            return
          }
          let text = ''
          try { text = await (window.OZ_CLEAN_READ ? window.OZ_CLEAN_READ(url) : Promise.reject(new Error('no clean read'))) } catch (e) {
            const why = (e && e.say) || ((e && e.blocked) ? 'a wall or a bouncer' : ((e && e.message) || 'no read'))
            const pasted = window.ozPrompt ? await window.ozPrompt('the site did not hand over the text (' + why + '). open it yourself, copy the pertinent part, paste it here:', '') : null
            if (!pasted || !pasted.trim()) { if (sink.note) sink.note('the read was walled and nothing was pasted — nothing attached.'); return }
            text = pasted.trim()
          }
          let host = 'page'; try { host = new URL(url).hostname.replace(/^www\./, '') } catch (_) {}
          const name = 'link-' + host.replace(/[^a-z0-9.-]/gi, '') + '.txt'
          sink.file(new File(['FROM: ' + url + '\n\n' + text], name, { type: 'text/plain' }))
        }, 'we read it clean;\nwalled → paste the part')
      )
      const close = e => { if (!m.contains(e.target)) { tipHide(); m.remove(); document.removeEventListener('mousedown', close) } }
      document.addEventListener('mousedown', close)
      document.body.appendChild(m)
      ozFit(m, anchor.getBoundingClientRect(), true)
    },
    
    
    
    
    
    lightbox(src, name) {
      const old = document.querySelector('.oz-lightbox'); if (old) old.remove()
      const v = document.createElement('div'); v.className = 'oz-lightbox'
      v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', (name || 'picture') + ' — expanded. click, or press escape, to close')
      v.style.cssText = 'position:fixed;inset:0;z-index:120;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;cursor:zoom-out'
      const i = document.createElement('img'); i.src = src; i.alt = name || ''
      i.style.cssText = 'max-width:94vw;max-height:94vh;background:#c0c0c0;padding:3px;border:2px solid;border-color:#dfdfdf #404040 #404040 #dfdfdf'
      const shut = () => { v.remove(); document.removeEventListener('keydown', onk) }
      const onk = e => { if (e.key === 'Escape') shut() }
      v.addEventListener('click', shut); document.addEventListener('keydown', onk)
      v.appendChild(i); document.body.appendChild(v)
    },
    thumb(src, name) {
      const i = document.createElement('img'); i.className = 'att-img'
      i.src = src; i.alt = name || 'shared picture'
      i.tabIndex = 0; i.setAttribute('role', 'button'); i.title = 'click to expand'
      return i
    },
    
    kindOf: kind,
    cardFor,
    easyImg: name => EASY_IMG.test(name),
    fileLink(key, card, label) {
      const b = document.createElement('button'); b.className = 'att-file'
      b.dataset.key = key; b.dataset.card = card
      b.textContent = label || key; b.title = 'click to open'
      return b
    }
  }
  
  
  
  document.addEventListener('click', e => {
    const t = e.target.closest ? e.target.closest('.att-file') : null
    if (!t) return
    e.stopPropagation()
    const card = t.dataset.card, key = t.dataset.key
    openCard(card)
    const sb = (window.SANDBOX || {})[key]
    if (card === 'webview' && window.previewSandboxFile) window.previewSandboxFile(key)
    else if (card === 'monaco' && window.mcOpenSandbox) window.mcOpenSandbox(key)
    else if (card === 'tiptap' && window.tiptapReveal && !window.tiptapReveal(key) && window.tiptapNewDoc && sb && typeof sb.data === 'string') {
      const pre = document.createElement('pre'); pre.textContent = sb.data.slice(0, 60000)
      window.tiptapNewDoc(key, pre.outerHTML)
    }
  })
  
  
  
  document.addEventListener('click', e => {
    const t = e.target
    if (t && t.classList && t.classList.contains('att-img')) { e.stopPropagation(); window.OZ_ATTACH.lightbox(t.src, t.alt) }
  })
  document.addEventListener('keydown', e => {
    const t = e.target
    if ((e.key === 'Enter' || e.key === ' ') && t && t.classList && t.classList.contains('att-img')) { e.preventDefault(); window.OZ_ATTACH.lightbox(t.src, t.alt) }
  })

  
  window.attachFile = function (bar, file) {
    const ext = (file.name.split('.').pop() || '').toLowerCase()
    const k = kind(file.name, file.type)
    const reader = new FileReader()

    reader.onload = () => {
      
      
      
      const folder = k === 'code' ? 'code/' : k === 'doc' ? 'writing/' : ''
      const key = folder + file.name
      window.SANDBOX[key] = { kind: k, ext, mime: file.type, data: reader.result }   

      const card = cardFor(k, ext)
      
      
      window.OZ_ATTACH_PENDING = { agent: bar.dataset.agent, name: file.name, kind: k, key, at: Date.now() }
      if (k === 'image' && EASY_IMG.test(file.name)) {
        say(bar, `<div class="att-card">
          <img class="att-img" src="${reader.result}" alt="${esc(file.name)}" tabindex="0" role="button" title="click to expand">
          <div class="att-meta"><b>${esc(file.name)}</b><br><span class="att-dim">cached. a model with vision reads it — one without will say it can't see it.</span></div>
        </div>`)
        
        
        window.OZ_VISION_PENDING = { agent: bar.dataset.agent, name: file.name, data: reader.result }
      } else if (k === 'image') {
        
        
        openCard('webview'); if (window.previewSandboxFile) window.previewSandboxFile(key)
        say(bar, `<div class="att-card"><div class="att-meta">${linkHTML(key, 'webview', file.name)}<br><span class="att-dim">an odd image format — opened in 👀 preview. click the name to see it again.</span></div></div>`)
      } else if (k === 'code') {
        openCard('monaco'); openCard('webview')
        say(bar, `<div class="att-card"><div class="att-meta">${linkHTML(key, card, file.name)}<br><span class="att-dim">opened in 🏁 monaco + 👀 preview. click the name to reopen — you've got a copy inline.</span></div></div>`)
      } else if (k === 'doc') {
        openCard(card)
        say(bar, `<div class="att-card"><div class="att-meta">${linkHTML(key, card, file.name)}<br><span class="att-dim">opens in ${card === 'webview' ? '👀 preview' : '📄 tiptap'} — click the name, any time.</span></div></div>`)
      } else if (k === 'calendar') {
        openCard('calendar')
        say(bar, `<div class="att-card"><div class="att-meta">${linkHTML(key, 'calendar', file.name)}<br><span class="att-dim">opened in 📅 calendar — cached. let's go over it together.</span></div></div>`)
      } else if (k === 'email') {
        openCard('email')
        say(bar, `<div class="att-card"><div class="att-meta">${linkHTML(key, 'email', file.name)}<br><span class="att-dim">opened in ✉️ email — cached. let's go over it together.</span></div></div>`)
      } else if (k === 'health') {
        openCard('spa')
        say(bar, `<div class="att-card"><div class="att-meta">${linkHTML(key, 'spa', file.name)}<br><span class="att-dim">opened in 🧘 wellness — cached. let's read it together.</span></div></div>`)
      } else {
        say(bar, `<div class="att-card"><div class="att-meta">${linkHTML(key, 'monaco', file.name)}<br><span class="att-dim">a <b>.${esc(ext)}</b> file — 🏁 monaco is the catch-all. click the name to open it.</span></div></div>`)
      }

      
      
      
      
      
      
      const agentId = bar.dataset.agent
      if (agentId && window.runTurn && bar.querySelector('.msg-stream')) {
        const noun = { image: 'a photo', code: 'a code file', doc: 'a document', calendar: 'a calendar',
          email: 'an email export', health: 'health data' }[k] || 'a file'
        const where = { code: '🏁 monaco + 👀 preview', doc: '📄 tiptap', calendar: '📅 calendar',
          email: '✉️ email', health: '🧘 wellness' }[k]
        let msg = `I just attached ${noun}: ${file.name}${where ? ` — it's open in ${where} now` : ''}.`
        
        
        
        
        const isText = !(k === 'image' || k === 'other' || ext === 'zip' || ext === 'pdf')
        if (isText && typeof reader.result === 'string') {
          const lines = reader.result.split('\n'), CAP = 400
          const shown = lines.slice(0, CAP).join('\n')
          const tail = lines.length > CAP ? `\n…(${lines.length - CAP} more lines — the whole file is in the sandbox as "${key}"; read_file to see the rest)` : ''
          msg += `\n\nits contents (sandbox key "${key}"):\n\`\`\`${ext}\n${shown}${tail}\n\`\`\``
        }
        
        
        
        
        
        if (k === 'image') pendAdd(bar, { key, name: file.name, msg })
        else window.runTurn(bar, agentId, msg, { echo: false })
      }
    }

    
    
    if (k === 'image' || k === 'other' || ext === 'zip' || ext === 'pdf') reader.readAsDataURL(file)   
    else reader.readAsText(file)
  }

})()
