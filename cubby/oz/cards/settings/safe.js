



















;(function () {
  'use strict'

  
  
  
  
  
  var isImg  = function (e) { return e && (e.kind === 'img' || e.kind === 'image' || /^data:image/.test(e.data || '')) }
  var isCode = function (e) { return e && e.kind === 'code' }
  var JOURNAL_LS = /^toto_(prep|prep_sessions|sleep_|food_|ex_|exercise_|wellness_|chart_|notes$|notes_v$)/
  var LESSON_LS  = /^(toto_learn_|clock-learn-)/
  
  
  
  
  
  
  
  var hasKeyAuthority = function () { return !!(window.OZ_FACTORY && window.OZ_FACTORY.peekKeys) }
  var keyNames = function () { return hasKeyAuthority() ? window.OZ_FACTORY.peekKeys() : [] }

  var BOXES = [
    { id: 'diary',   icon: '📔', label: 'the diary',
      blurb: 'the catch-all: every conversation, your injections and HIL, bot personas, the papers, notes and docs — everything no other box claims.' },
    { id: 'keys',    icon: '🔑', label: 'the key ring',
      blurb: 'your API and search keys, and only those. the one box you never email unencrypted — which is why none of these ever are.' },
    { id: 'album',   icon: '📷', label: 'the photo album',
      blurb: 'every picture in the sandbox — snaps, drops, the studio’s output.' },
    { id: 'codex',   icon: '📜', label: 'the codex',
      blurb: 'the monaco / coder files — every code file in the sandbox.' },
    { id: 'lessons', icon: '🎓', label: 'the lessons',
      blurb: 'the learn suite: courses, skills, styles, and every class’s lessons/ folder.' },
    { id: 'journal', icon: '🩺', label: 'the journal',
      blurb: 'wellness + the chart: sleep, food, exercise, mood, prep sheets and sessions. the health box.' },
  ]

  
  function lsBox(k) {
    if (keyNames().indexOf(k) >= 0) return 'keys'
    if (JOURNAL_LS.test(k)) return 'journal'
    if (LESSON_LS.test(k)) return 'lessons'
    return 'diary'
  }
  function sbBox(name, e) {
    if (name.indexOf('lessons/') === 0) return 'lessons'
    if (isImg(e)) return 'album'
    if (isCode(e)) return 'codex'
    return 'diary'
  }

  
  
  
  
  function collect(box) {
    var out = { ls: {}, sandbox: {} }, i, k
    var wants = function (b) { return box === 'all' ? b !== 'keys' : b === box }
    for (i = 0; i < localStorage.length; i++) {
      k = localStorage.key(i)
      if (k && wants(lsBox(k))) { try { out.ls[k] = localStorage.getItem(k) } catch (_) {} }
    }
    var sb = window.SANDBOX || {}
    Object.keys(sb).forEach(function (name) {
      var e = sb[name]; if (!e || typeof e.data !== 'string') return
      if (wants(sbBox(name, e))) out.sandbox[name] = e.data   
    })
    return out
  }
  function count(box) {
    var c = collect(box)
    return { ls: Object.keys(c.ls).length, files: Object.keys(c.sandbox).length }
  }

  
  function b64(u8) { var s = '', i; for (i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s) }
  function unb64(s) { var bin = atob(s), u8 = new Uint8Array(bin.length), i; for (i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8 }
  function derive(pass, salt) {
    var enc = new TextEncoder()
    return crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (km) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 310000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
    })
  }
  function seal(pass, obj) {
    var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12))
    return derive(pass, salt).then(function (key) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(obj)))
    }).then(function (ct) { return { salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(ct)) } })
  }
  function open(pass, body) {
    return derive(pass, unb64(body.salt)).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(body.iv) }, key, unb64(body.data))
    }).then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)) })
  }

  
  function stamp() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n }; return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) }
  function download(blob, name) {   
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name
    document.body.appendChild(a); a.click()
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove() }, 800)
  }
  
  
  
  
  
  
  
  
  
  
  
  
  
  function saveRaw(box) {
    
    
    
    if (!hasKeyAuthority()) return Promise.resolve({ n: 0, blocked: true })
    var payload = collect(box)
    var n = Object.keys(payload.ls).length + Object.keys(payload.sandbox).length
    if (!n) return Promise.resolve({ n: 0 })
    var body = { oz: 'safe-raw', v: 1, box: box, at: new Date().toISOString(),
                 from: (window.OZ_PROFILE && window.OZ_PROFILE.name) || 'totoII',
                 note: 'PLAINTEXT ON PURPOSE — your data, portable by design. Not encrypted. Do not email it.',
                 ls: payload.ls, sandbox: payload.sandbox }
    var name = 'oz-' + box + '-RAW-' + stamp() + '.json', text = JSON.stringify(body, null, 2)
    var out = (window.OZ_FS && window.OZ_FS.native && window.OZ_FS.exportCopy)
      ? window.OZ_FS.exportCopy(name, text)
      : Promise.resolve(download(new Blob([text], { type: 'application/json' }), name))
    return out.then(function () { return { n: n, name: name, raw: true } })
  }

  function save(box, pass) {
    
    
    if (!hasKeyAuthority()) return Promise.resolve({ n: 0, blocked: true })
    var payload = collect(box)
    var n = Object.keys(payload.ls).length + Object.keys(payload.sandbox).length
    if (!n) return Promise.resolve({ n: 0 })
    return seal(pass, payload).then(function (sealed) {
      var body = { oz: 'safe', v: 1, box: box, at: new Date().toISOString(), from: (window.OZ_PROFILE && window.OZ_PROFILE.name) || 'totoII', salt: sealed.salt, iv: sealed.iv, data: sealed.data }
      var name = 'safe-' + box + '-' + stamp() + '.json', text = JSON.stringify(body)
      var out = (window.OZ_FS && window.OZ_FS.native && window.OZ_FS.exportCopy)
        ? window.OZ_FS.exportCopy(name, text)
        : Promise.resolve(download(new Blob([text], { type: 'application/json' }), name))
      return out.then(function () { return { n: n, name: name } })
    })
  }

  
  
  
  
  
  
  
  
  function foldHist(mine, theirs) {
      
      
      
      
      
      
      
      var key = function (t) { return t.role + '\u0000' + t.content }
    var p = 0
    while (p < mine.length && p < theirs.length && key(mine[p]) === key(theirs[p])) p++
    var mineTail = mine.slice(p), theirsTail = theirs.slice(p)
    if (!mineTail.length) return theirs            
    if (!theirsTail.length) return mine            
    var merged = mineTail.concat(theirsTail)
    if (merged.every(function (t) { return t.at })) merged.sort(function (a, b) { return a.at - b.at })
    return mine.slice(0, p).concat(merged)
  }
  var HIST = /^toto_hist_/
  
  
  function foldName(name) { return /\.[^.\/]+$/.test(name) ? name.replace(/(\.[^.\/]+)$/, '.fold$1') : name + '.fold' }

  
  
  
  
  
  
  
  function commit(payload, opts) {
    var wrote = 0
    Object.keys(payload.ls || {}).forEach(function (k) {
      try {
        if (HIST.test(k) && !(opts && opts.replaceHist)) {
          var mine = [], theirs = []
          try { mine = JSON.parse(localStorage.getItem(k) || '[]') || [] } catch (_) {}
          try { theirs = JSON.parse(payload.ls[k]) || [] } catch (_) {}
          localStorage.setItem(k, JSON.stringify(foldHist(mine, theirs)))
        } else localStorage.setItem(k, payload.ls[k])
        wrote++
      } catch (_) {}
    })
    var sb = payload.sandbox || {}, live = window.SANDBOX || {}
    var writes = Object.keys(sb).map(function (name) {
      wrote++
      var mine = live[name]
      var dest = (mine && typeof mine.data === 'string' && mine.data !== sb[name]) ? foldName(name) : name
      return window.OZ_FS && window.OZ_FS.restore ? window.OZ_FS.restore(dest, sb[name]).catch(function () {}) : Promise.resolve()
    })
    return Promise.all(writes).then(function () { return wrote })
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function preview(boxMeta, body, payload, host) {
    if (document.querySelector('.zsc-prev')) return
    var ls = payload.ls || {}, sb = payload.sandbox || {}, live = window.SANDBOX || {}
    var folds = 0, plains = 0, news = 0, beside = 0
    Object.keys(ls).forEach(function (k) { HIST.test(k) ? folds++ : plains++ })
    Object.keys(sb).forEach(function (n) { var m = live[n]; (m && typeof m.data === 'string' && m.data !== sb[n]) ? beside++ : news++ })
    var w = document.createElement('div'); w.className = 'zsc-wrap zsc-prev'
    w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'unlock ' + boxMeta.label)
    w.innerHTML = '<div class="zsc-panel"><h3>' + boxMeta.icon + ' unlock ' + esc(boxMeta.label) + ' — look before it writes</h3>' +
      '<p class="zsc-sub">sealed ' + esc((body.at || '').slice(0, 16).replace('T', ' · ')) + ' from ' + esc(body.from || '?') +
      '. convos FOLD (both sides kept, nothing lost) · other stores take the file’s copy · a colliding file lands BESIDE yours as a .fold copy.</p>' +
      '<table class="zsc-tbl">' +
      (folds ? '<tr><td>convos to fold</td><td>' + folds + '</td></tr>' : '') +
      (plains ? '<tr><td>stores</td><td>' + plains + '</td></tr>' : '') +
      (news ? '<tr><td>files</td><td>' + news + '</td></tr>' : '') +
      (beside ? '<tr><td>files landing beside yours (.fold)</td><td>' + beside + '</td></tr>' : '') +
      '</table>' +
      '<div class="zsc-row"><button type="button" class="zsc-go">✓ write it</button><button type="button" class="zsc-no">✕ leave it</button></div></div>'
    document.body.appendChild(w)
    w.querySelector('.zsc-no').onclick = function () { w.remove() }
    w.querySelector('.zsc-go').onclick = function () {
      commit(payload).then(function (n) {
        w.remove(); note(host, '✓ ' + n + ' restored — reopening on the new data')
        setTimeout(function () { location.reload() }, 1200)
      })
    }
    w.querySelector('.zsc-go').focus()
  }
  function importFile(boxMeta, pass, file, host) {
    var rd = new FileReader()
    rd.onload = function () {
      var body = null; try { body = JSON.parse(rd.result) } catch (_) {}
      
      
      
      
      if (body && body.oz === 'safe-raw') {
        if (body.box !== boxMeta.id && !(body.box === 'all' && boxMeta.id === 'diary')) { note(host, 'that file is ' + body.box + ' — this button is ' + boxMeta.id); return }
        preview(boxMeta, body, { ls: body.ls || {}, sandbox: body.sandbox || {} }, host); return
      }
      if (!body || body.oz !== 'safe') { note(host, 'not a safe file — save one with 🔒 (or 📄 raw) first'); return }
      if (body.box !== boxMeta.id) { note(host, 'that file is ' + body.box + ' — this button is ' + boxMeta.id) ; return }
      open(pass, body).then(function (payload) { preview(boxMeta, body, payload, host) })
        .catch(function () { note(host, 'wrong passphrase — the file did not open') })
    }
    rd.readAsText(file)
  }

  function note(host, text) {
    var el = host && host.querySelector('.sg-safe-note')
    if (el) { el.textContent = text; clearTimeout(el._t); el._t = setTimeout(function () { el.textContent = '' }, 5000) }
  }

  
  
  
  
  
  
  var inv = function (cmd) { return window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke ? window.__TAURI__.core.invoke(cmd) : Promise.reject(new Error('no shell')) }
  
  
  
  
  
  
  
  
  
  
  var gateUI = null   
  function wireGateNative(el) {
    var green = el.querySelector('.sg-gate-go'), red = el.querySelector('.sg-gate-no')
    var out = el.querySelector('.sg-gate-addr'), jewels = el.querySelector('.sg-gate-row .card-jewels')
    if (!green) return
    var st = { state: 'closed', gate: null, answer: null }
    var jewel = function (which, breathe) {
      if (!jewels) return
      Array.prototype.forEach.call(jewels.querySelectorAll('.cj'), function (j) { j.classList.remove('lit', 'blink') })
      var p = which && jewels.querySelector(which); if (p) { p.classList.add('lit'); if (breathe) p.classList.add('blink') }
    }
    var paint = function () {
      var g = st.gate, open = !!(g && g.open !== false && g.token)
      if (st.state === 'knocking') {
        green.disabled = false; green.textContent = '🟢 LET IT IN'; green.classList.add('armed')
        red.disabled = false; red.textContent = 'no'
        jewel('.cj-a', true)
        return
      }
      green.classList.remove('armed')
      if (st.state === 'busy') { green.disabled = true; green.textContent = '🟢 syncing…'; red.disabled = true; jewel('.cj-g'); return }
      green.disabled = open; green.textContent = open ? '🟢 the gate is open' : '🟢 open the gate'
      red.disabled = !open; red.textContent = open ? 'close' : 'closed'
      jewel(open ? '.cj-a' : null)
      out.innerHTML = open
        ? 'the gate is OPEN as <b>' + esc(g.hosts[0]) + '</b> \u00b7 code <b style="font-size:1.5em;letter-spacing:2px">' + esc(g.token) + '</b>.<br>' +
          'on the phone: <b>sync home</b> and type <b>' + esc(g.hosts[0].replace(/\.local$/, '') + ' ' + g.token) + '</b> (after the first time, just <b>' + esc(g.token) + '</b>)' +
          (g.hosts[1] ? ' <span class="sg-dim">\u00b7 or ' + esc(g.hosts[1] + ' ' + g.token) + '</span>' : '') +
          
          
          '<div class="sg-safe-btns"><button type="button" class="sg-gate-copy" aria-label="copy the phone link to the clipboard">copy the phone link</button></div>' +
          '<span class="sg-dim">paste it into Safari on the phone \u2014 the clipboard carries over from this Mac \u2014 and one tap syncs.</span>'
        : ''
    }
    
    
    inv('gate_status').then(function (g) { st.gate = g; st.state = (g && g.open) ? 'open' : 'closed'; paint() }).catch(function () {})
    el.addEventListener('click', function (e) {
      var cp = e.target.closest && e.target.closest('.sg-gate-copy'); if (!cp || !st.gate) return
      
      
      
      var ip = (st.gate.hosts || []).find(function (h) { return /^\d{1,3}(\.\d{1,3}){3}$/.test(h) }) || st.gate.hosts[0]
      var link = 'https://0zhub.com/app/?gate=' + ip + ':' + st.gate.port + '/g/' + st.gate.token
      var done = function () { cp.textContent = 'copied \u2014 paste it on the phone'; setTimeout(function () { cp.textContent = 'copy the phone link' }, 4000) }
      try { navigator.clipboard.writeText(link).then(done, function () { window.prompt('copy this link', link) }) } catch (_) { window.prompt('copy this link', link) }
    })
    green.addEventListener('click', function () {
      if (st.state === 'knocking') { var a = st.answer; st.answer = null; st.state = 'busy'; paint(); if (a) a('yes'); return }
      if (st.state !== 'closed') return
      inv('gate_open').then(function (g) { st.gate = g; st.state = 'open'; paint() })
        .catch(function () { note(el, 'the gate needs the desktop shell — this build has no LAN hands') })
    })
    red.addEventListener('click', function () {
      if (st.state === 'knocking') { var a = st.answer; st.answer = null; st.state = 'open'; paint(); if (a) a('no'); return }
      inv('gate_close').then(function () { st.gate = null; st.state = 'closed'; paint(); note(el, 'the gate is closed — nothing is listening on the wifi now') })
    })
    gateUI = { arm: function (info, answer) { st.answer = answer; st.state = 'knocking'; paint() },
               done: function () { st.state = st.gate ? 'open' : 'closed'; paint() } }
  }
  
  
  
  
  
  
  
  
  function knock(info) {
    return new Promise(function (done) {
      var answered = false
      var finish = function (v) { if (answered) return; answered = true; if (gateUI) gateUI.done(); done(v) }
      
      var hil = null
      try {
        if (window.OZ_HIL && window.OZ_HIL.ask) hil = window.OZ_HIL.ask('toto', {
          label: '🏡 a phone wants to sync — ' + info.stores + ' stores and ' + info.files + " files in, this desk's diary back out. nothing moves until you press.",
          run: function () { finish('yes') }, deny: function () { finish('no') }
        })
      } catch (_) {}
      var bar = document.querySelector('.agent-bar[data-agent="toto"]') || document.querySelector('.agent-bar')
      if (window.setJewel && bar) window.setJewel(bar, 'waiting')   
      
      
      var line = document.querySelector('.sg-gate-knockline')
      if (line) line.innerHTML = '🏡 <b>' + esc(info.who || 'a phone') + ' is knocking</b> — ' + info.stores + ' stores and ' +
        info.files + ' files of <b>' + esc(info.box || 'diary') + "</b> in, this desk's " + esc(info.box || 'diary') + ' back out.'
      if (gateUI) gateUI.arm(info, function (v) {
        if (line) line.innerHTML = ''
        if (v === 'no' && window.setJewel && bar) window.setJewel(bar, 'off')
        if (hil) { try { v === 'yes' ? hil.resolve() : hil.cancel(); if (v === 'yes') return } catch (_) {} }
        finish(v)
      })
    })
  }

  
  
  
  
  function syncHome(el, box) {
    box = box || 'diary'
    if (box === 'keys') { note(el, 'the key ring never crosses the wifi — get a key from the provider on the phone instead'); return }
    
    
    if (!hasKeyAuthority()) { note(el, 'sync is off right now — factory.js did not load, so nothing can tell a key from a note. reload and try again.'); return }
    var addr = ''
    try { addr = localStorage.getItem('oz_gate_addr') || '' } catch (_) {}
    
    
    
    
    
    var seatRoad = /^http:\/\/[^/]+:8787$/.test(location.origin)   
    var go = function (addr) {
    if (!addr) return
    
    
    
    
    
    
    
    
    
    addr = String(addr).trim()
    var mShort = /^(?:([a-z0-9][a-z0-9.-]*)\s+)?(\d{4,6})$/i.exec(addr)
    if (mShort) {
      var host = mShort[1] || ''
      try { if (!host) host = localStorage.getItem('oz_gate_host') || '' } catch (_) {}
      if (!host) { note(el, 'first time on this phone: type the Mac\u2019s name and the code, like \u201cmy-mac 4821\u201d (it is remembered after that)'); return }
      if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(host) && host.indexOf('.') < 0) host += '.local'
      addr = host + ':8099/g/' + mShort[2]
    }
    try { var mh = /^(?:https?:\/\/)?([^/:]+)/.exec(addr); if (mh) localStorage.setItem('oz_gate_host', mh[1].replace(/\.local$/, '')) } catch (_) {}
    try { localStorage.setItem('oz_gate_addr', addr) } catch (_) {}
    if (!/^https?:\/\//.test(addr)) addr = 'http://' + addr
    var gateOrigin; try { gateOrigin = new URL(addr).origin } catch (_) { note(el, 'that address did not parse — copy it exactly from the Mac'); return }
    
    
    
    var child = window.open(addr, 'oz-gate', 'popup,width=440,height=380')
    if (!child) { note(el, 'the browser blocked the window — allow popups for this site and press again') ; return }
    note(el, '🏡 knocking with the ' + box + ' — press 🟢 on the other device…')
    
    
    var heard = false
    setTimeout(function () { if (!heard) note(el, 'no answer from ' + addr + ' after 8 s \u2014 is the phone on the same wifi as the Mac, and is the gate still open there? try the IP form the Mac shows (192.168.x.x 4821).') }, 8000)
    var onMsg = function (e) {
      if (e.origin !== gateOrigin || e.source !== child) return
      var d = e.data || {}
      if (d.oz === 'gate-ready') {
        heard = true
        var p = collect(box); p.box = box                       
        p.who = (function () { try { return localStorage.getItem('oz_device_name') || 'a phone' } catch (_) { return 'a phone' } })()
        child.postMessage({ oz: 'gate-diary', payload: p }, gateOrigin)
        note(el, '🏡 the ' + box + ' is crossing — waiting for the green press…')
      } else if (d.oz === 'gate-refused') {
        window.removeEventListener('message', onMsg)
        note(el, '🔴 the other device said no — nothing was written or sent.')
      } else if (d.oz === 'gate-folded') {
        window.removeEventListener('message', onMsg)
        commit(d.payload, { replaceHist: true }).then(function (n) {   
          
          var who = (d.payload && d.payload.from) || 'the Mac'
          try { localStorage.setItem('oz_synced_with', who); localStorage.setItem('oz_synced_at', String(Date.now())) } catch (_) {}
          note(el, '✓ ' + box + ' folded with ' + who + ' — ' + n + ' stores, reopening…')
          setTimeout(function () { location.reload() }, 1500)
        })
      }
    }
    window.addEventListener('message', onMsg)
    }
    if (seatRoad) {
      fetch('/gate', { cache: 'no-store' }).then(function (r) { return r.json() }).then(function (g) {
        if (g && g.open && g.url) go(g.url)
        else note(el, 'the gate is closed on the Mac — there: gear → 🔒 the safe → 🟢 open the gate, then press this again')
      }).catch(function () { note(el, 'the desk did not answer on its port — is 0z open on the Mac?') })
      return
    }
    var fresh = false
    try { fresh = (Date.now() - (+localStorage.getItem('oz_gate_addr_at') || 0)) < 10 * 60 * 1000 } catch (_) {}
    if (fresh && addr) { go(addr); return }   
    go(prompt('the gate code from the Mac (4 digits) \u2014 or \u201cmac-name 4821\u201d the first time, or the full address', addr))
  }
  
  
  
  
  
  
  
  
  
  
  
  try {
    var hp = new URLSearchParams((location.hash || '').replace(/^#/, ''))
    var b64 = function (t) { t = String(t || '').replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; return decodeURIComponent(escape(atob(t))) }
    var hk = hp.get('ozkeys'), hn = hp.get('oznotes')
    if (hk || hn) {
      var wroteKeys = 0
      if (hk) { var keys = JSON.parse(b64(hk)) || {}; Object.keys(keys).forEach(function (k) { if (/^toto_[a-z0-9_-]+_key$/.test(k) && keys[k]) { localStorage.setItem(k, String(keys[k])); wroteKeys++ } })
        if (wroteKeys && !localStorage.getItem('toto_default_provider')) { var first = Object.keys(keys).find(function (k) { return keys[k] }); if (first) localStorage.setItem('toto_default_provider', first.replace(/^toto_|_key$/g, '')) } }
      var after = function () { try { history.replaceState(null, '', location.pathname + location.search) } catch (_) {} location.reload() }
      if (hn) { var pl = JSON.parse(b64(hn)) || {}; commit({ ls: pl.ls || {}, sandbox: pl.sandbox || {} }, {}).then(after, after) } else after()
    }
  } catch (e) { try { console.warn('[safe] hand-over link failed', e) } catch (_) {} }
  try {
    var qs = new URLSearchParams(location.search), gateArg = qs.get('gate')
    if (gateArg) {
      try { localStorage.setItem('oz_gate_addr', gateArg); localStorage.setItem('oz_gate_addr_at', String(Date.now())) } catch (_) {}
      try { qs.delete('gate'); history.replaceState(null, '', location.pathname + (qs.toString() ? '?' + qs : '') + location.hash) } catch (_) {}
      var mount = function () {
        if (!document.body || document.querySelector('.sg-gate-banner')) return
        var b = document.createElement('div'); b.className = 'sg-gate-banner'
        b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'sync home')
        b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:14px;z-index:99999;background:#173c2a;color:#fff;border:2px solid #2fae5a;border-radius:14px;padding:12px 14px;display:flex;gap:12px;align-items:center;font:15px -apple-system,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.4)'
        b.innerHTML = '<span style="flex:1">\ud83c\udfe1 the Mac handed over its gate (<b>' + esc(gateArg) + '</b>).<br><span class="sg-safe-note" aria-live="polite" style="opacity:.9;font-size:13px"></span></span>' +
          '<button type="button" class="sg-gate-banner-go" style="font:inherit;font-weight:700;padding:12px 16px;border-radius:10px;border:0;background:#2fae5a;color:#fff;min-height:var(--hit)">sync home now</button>' +
          '<button type="button" class="sg-gate-banner-x" aria-label="dismiss" style="font:inherit;padding:10px 12px;border-radius:10px;border:1px solid #6b7;background:transparent;color:#fff;min-height:var(--hit)">\u2715</button>'
        document.body.appendChild(b)
        b.querySelector('.sg-gate-banner-x').addEventListener('click', function () { b.remove() })
        b.querySelector('.sg-gate-banner-go').addEventListener('click', function () { syncHome(b, 'diary') })
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(mount, 800) }); else setTimeout(mount, 800)
    }
  } catch (_) {}

  
  function renderInto(el) {
    var rows = BOXES.map(function (b) {
      var c = count(b.id)
      var what = (c.ls ? c.ls + ' store' + (c.ls === 1 ? '' : 's') : '') + (c.ls && c.files ? ' · ' : '') + (c.files ? c.files + ' file' + (c.files === 1 ? '' : 's') : '') || 'empty'
      return '<div class="sg-factory sg-safe-row" data-box="' + b.id + '">' +
        '<div class="sg-sec-hint">' + b.icon + ' <b>' + esc(b.label) + '</b> — ' + esc(b.blurb) + ' <b>here now: ' + what + '.</b></div>' +
        '<div class="sg-safe-btns">' +
        '<button type="button" class="sg-safe-save" aria-label="save ' + esc(b.label) + '">🔒 save</button>' +
        '<button type="button" class="sg-safe-import" aria-label="import ' + esc(b.label) + '">📥 import</button>' +
        
        
        (b.id === 'keys' ? '' : '<button type="button" class="sg-safe-sync" aria-label="sync ' + esc(b.label) + ' with another device">🏡 sync</button>') +
          
          
          (b.id === 'keys' ? '' : '<button type="button" class="sg-safe-raw" aria-label="download ' + esc(b.label) + ' as plain readable JSON, not encrypted">📄 raw</button>') +
        '</div></div>'
    }).join('')
    el.innerHTML =
      '<p class="sg-sec-hint">🔒 <b>the safe</b> — six boxes, each saved to ONE encrypted file on this device and imported back the same way. ' +
      'the passphrase below locks and unlocks; it never rides with the file, so the file itself is safe to email or Drive. nothing ever touches a server of ours.</p>' +
      '<div class="sg-factory sg-gate-row">' +
      (window.OZ_FS && window.OZ_FS.native
        ? '<div class="sg-sec-hint">🏡 <b>the gate</b> — open it, and a phone on this wifi can sync a box with this Mac. LAN only, random address, open only while you sync. <b>Nothing crosses without your green press.</b></div>' +
          '<div class="sg-sec-hint sg-gate-knockline" aria-live="polite"></div>' +
          
          
          '<div class="sg-knock-row">' +
          '<button type="button" class="sg-gate-go sg-knock-yes">🟢 open the gate</button>' +
          '<span class="card-jewels"><span class="cj cj-g"></span><span class="cj cj-a"></span><span class="cj cj-r"></span></span>' +
          '<button type="button" class="card-stop sg-gate-no" disabled>closed</button></div>' +
          '<div class="sg-safe-note sg-gate-addr" aria-live="polite"></div>'
        : '<div class="sg-sec-hint">🏡 <b>sync home</b> — on the Mac, open the app’s gear → safe → <b>open the gate</b>. Then press 🏡 on any box below and type the address it shows. Both sides fold — nothing lost either side, no email, nothing leaves the house.</div>' +
          
          
          
          
          
          '<div class="sg-sec-hint sg-buy-note">the gate needs the app — a browser cannot listen on your wifi, ' +
          'reach a disk, or run a local engine. <b>Everything else here is free and stays free.</b></div>' +
          '<div class="sg-safe-btns"><a class="sg-buy" href="https://ozhunga.com/join/" target="_blank" rel="noopener">🏠 get the app — own it, offline, forever</a></div>' +
          '<div class="sg-safe-note sg-gate-addr" aria-live="polite"></div>') +
      '</div>' +
      '<label class="sg-safe-passrow">passphrase <input type="password" class="sg-safe-pass" autocomplete="off" placeholder="locks the save · unlocks the import">' +
      
      
      '<button type="button" class="sg-safe-eye" aria-pressed="false" aria-label="show the passphrase" title="show / hide the passphrase">👁</button></label>' +
      '<div class="sg-safe-note" role="status" aria-live="polite"></div>' +
      
      '<div class="sg-factory"><div class="sg-sec-hint">🏡 <b>sync everything</b> — every box below except the key ring, in one press. ' +
      'the keys stay home until the encryption for them is worth the name.</div>' +
      '<div class="sg-safe-btns"><button type="button" class="sg-safe-sync sg-sync-all">🏡 sync all (not keys)</button></div></div>' +
      rows
    wireGateNative(el)   
    el.addEventListener('click', function (e) {
      var gs = e.target.closest('.sg-safe-sync')   
      if (gs) { var r = gs.closest('.sg-safe-row'); syncHome(el, gs.classList.contains('sg-sync-all') ? 'all' : (r && r.dataset.box)); return }

        
        
        
        var rw = e.target.closest('.sg-safe-raw')
        if (rw) {
          var rr = rw.closest('.sg-safe-row'), rbox = rr && rr.dataset.box
          saveRaw(rbox).then(function (res) {
            if (res.refused) return note(el, 'the key ring has no raw road — that box only ever leaves sealed')
            if (res.blocked) return note(el, 'cannot tell a key from a note right now — refusing rather than guessing')
            if (!res.n) return note(el, 'nothing in that box yet')
            note(el, '📄 ' + res.n + ' item' + (res.n === 1 ? '' : 's') + ' → ' + res.name + ' — PLAINTEXT, readable by anything. yours to carry.')
          })
          return
        }
      var eye = e.target.closest('.sg-safe-eye')
      if (eye) {
        var p = el.querySelector('.sg-safe-pass'), show = p.type === 'password'
        p.type = show ? 'text' : 'password'
        eye.setAttribute('aria-pressed', show ? 'true' : 'false')
        eye.setAttribute('aria-label', show ? 'hide the passphrase' : 'show the passphrase')
        eye.classList.toggle('on', show)
        return
      }
      var b = e.target.closest('.sg-safe-save, .sg-safe-import'); if (!b) return
      var row = b.closest('.sg-safe-row'), boxMeta = BOXES.filter(function (x) { return x.id === row.dataset.box })[0]
      var pass = (el.querySelector('.sg-safe-pass').value || '').trim()
      if (!pass) { note(el, 'the safe needs a passphrase — type one above first'); el.querySelector('.sg-safe-pass').focus(); return }
      if (b.classList.contains('sg-safe-save')) {
        b.disabled = true
        save(boxMeta.id, pass).then(function (r) {
          b.disabled = false
          note(el, r.blocked ? 'the safe will not save right now — factory.js did not load, so nothing can tell a key from a note. reload and try again.'
            : r.n ? '🔒 ' + boxMeta.label + ' sealed — ' + r.n + ' item' + (r.n === 1 ? '' : 's') + ' in ' + r.name : boxMeta.label + ' is empty — nothing to save')
        })
      } else {
        var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.style.display = 'none'
        document.body.appendChild(inp)
        inp.onchange = function () { var f = inp.files && inp.files[0]; inp.remove(); if (f) importFile(boxMeta, pass, f, el) }
        inp.click()
      }
    })
  }

  window.OZ_SAFE = { syncHome: syncHome  , renderInto: renderInto, collect: collect, seal: seal, open: open, fold: foldHist, commit: commit, knock: knock, BOXES: BOXES }   
})()
