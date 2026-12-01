














































































(function () {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition
  var HAS_TTS = !!window.speechSynthesis
  var READ_KEY = 'toto_voice_read'                                    
  
  
  
  
  
  
  
  function readOn() { try { var v = localStorage.getItem(READ_KEY); return v === '1' } catch (_) { return false } }

  
  
  
  
  
  
  
  
  
  function voices() { try { return window.speechSynthesis.getVoices() || [] } catch (_) { return [] } }
  
  
  
  function rankVoice(v) {
    var uri = String(v.voiceURI || '').toLowerCase(), name = String(v.name || '').toLowerCase(), lang = String(v.lang || '').toLowerCase()
    var r = 0
    if (/^en/.test(lang)) r += 1000; if (/^en-us/.test(lang)) r += 100
    if (/premium/.test(uri) || /premium/.test(name)) r += 50
    else if (/enhanced/.test(uri) || /enhanced/.test(name)) r += 40
    else if (/siri/.test(uri) || /siri/.test(name)) r += 30
    else if (/google|microsoft.*natural|neural/.test(uri + name)) r += 20
    if (/compact|eloquence|novelty|fred|zarvox|bells|whisper|trinoids|boing|bubbles|cellos|bad news|good news|jester|organ|superstar|wobble|albert|bahh|junior|kathy|ralph/.test(uri + ' ' + name)) r -= 60
    return r
  }
  function quality(v) { var t = (String(v.voiceURI) + ' ' + String(v.name)).toLowerCase(); return /premium/.test(t) ? 'premium' : /enhanced/.test(t) ? 'enhanced' : /siri/.test(t) ? 'siri' : '' }
  function bestDeviceVoice() { var l = voices().slice().sort(function (a, b) { return rankVoice(b) - rankVoice(a) }); return l[0] || null }
  
  
  
  var DEFAULT_VOICE = { nurse: 'kokoro:af_heart' }
  function voicePref(agentId) {
    var want = ''
    if (agentId) { try { want = localStorage.getItem('toto_bot_' + agentId + '_voice') || '' } catch (_) {} }
    if (!want) { try { want = localStorage.getItem('oz-voice') || '' } catch (_) {} }
    if (!want && agentId && DEFAULT_VOICE[agentId]) want = DEFAULT_VOICE[agentId]
    return want
  }
  
  
  
  
  var PHONE = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))
  
  
  
  
  function chosenVoice(agentId) { try { return agentId ? (localStorage.getItem('toto_bot_' + agentId + '_voice') || '') : '' } catch (_) { return '' } }
  function kokoroVoice(agentId) { var w = voicePref(agentId); if (!/^kokoro:/.test(w)) return ''; if (PHONE && !/^kokoro:/.test(chosenVoice(agentId))) return ''; return w.slice(7) }
  function pickVoice(agentId) {
    try {
      var want = ''
      if (agentId) { try { want = localStorage.getItem('toto_bot_' + agentId + '_voice') || '' } catch (_) {} }
      if (!want) { try { want = localStorage.getItem('oz-voice') || '' } catch (_) {} }
      if (!want) return PHONE ? bestDeviceVoice() : null   
      var list = voices()
      for (var i = 0; i < list.length; i++) { if (list[i].name === want || list[i].voiceURI === want) return list[i] }
      return null
    } catch (_) { return null }
  }
  function speak(text, opts) {
    
    
    
    if (window.OZ_PROFILE && window.OZ_PROFILE.voice === false) return
    opts = opts || {}
    if (!opts.force && !readOn()) return
    var t = String(text == null ? '' : text).replace(/```[\s\S]*?```/g, ' (code) ').trim()
    if (!t) return
    
    
    var cv = cloudVoice(opts.agentId)
    if (cv) { hush(); cloudSpeak(t, cv, opts.agentId).then(function (ok) { if (!ok) deviceSpeak() }); return }   
    var kv = kokoroVoice(opts.agentId), K = window.OZ_KOKORO
    if (kv && K) {
      if (K.status === 'ready') { hush(); K.speak(t, kv, { rate: opts.rate }); return }
      
      
      
      
      
      if (K.status !== 'failed') {
        var waited = false, cap = setTimeout(function () { waited = true; deviceSpeak() }, 25000)
        K.ready().then(function () { if (waited) return; clearTimeout(cap); hush(); K.speak(t, kv, { rate: opts.rate }) })
                 .catch(function () { if (waited) return; clearTimeout(cap); deviceSpeak() })
        return
      }
    }
    deviceSpeak()
    function deviceSpeak() {
    if (!HAS_TTS) return
    try {
      var u = new SpeechSynthesisUtterance(t)
      u.rate = opts.rate || 1.04; u.pitch = opts.pitch == null ? 0.9 : opts.pitch
      var v = pickVoice(opts.agentId); if (v) u.voice = v
      
      
      speechSynthesis.cancel(); setTimeout(function () { try { speechSynthesis.speak(u) } catch (_) {} }, 60)
    } catch (_) {}
    }
  }
  
  
  
  
  var ttsUnlocked = false
  function unlockAudio() {   
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return
      if (!window.OZ_AUDIO_CTX) window.OZ_AUDIO_CTX = new AC()
      if (window.OZ_AUDIO_CTX.state === 'suspended') window.OZ_AUDIO_CTX.resume()
      if (window.OZ_KOKORO && window.OZ_KOKORO.unlock) window.OZ_KOKORO.unlock(window.OZ_AUDIO_CTX)
    } catch (_) {}
  }
  function unlockTTS() {
    unlockAudio()
    if (ttsUnlocked || !HAS_TTS) return
    ttsUnlocked = true
    try { var u0 = new SpeechSynthesisUtterance(' '); u0.volume = 0; u0.rate = 2; speechSynthesis.speak(u0) } catch (_) {}
  }
  try { document.addEventListener('touchend', unlockTTS, { capture: true, passive: true }); document.addEventListener('click', unlockTTS, { capture: true }) } catch (_) {}
  
  function warmKokoro() {
    try {
      if (window.OZ_PROFILE && window.OZ_PROFILE.voice === false) return   
      var K = window.OZ_KOKORO; if (!K || K.status !== 'idle') return
      
      if (PHONE && !Object.keys(window.AGENT_DATA || {}).some(function (id) { return /^kokoro:/.test(chosenVoice(id)) })) return
      var ids = Object.keys(window.AGENT_DATA || {}).concat(Object.keys(DEFAULT_VOICE))
      if (ids.some(function (id) { return !!kokoroVoice(id) })) K.ready().catch(function () {})
    } catch (_) {}
  }
  var kick = function () { setTimeout(warmKokoro, 2500) }   
  if (document.readyState === 'complete') kick(); else window.addEventListener('load', kick)
  function hush() { if (HAS_TTS) try { speechSynthesis.cancel() } catch (_) {}; if (window.OZ_KOKORO) try { window.OZ_KOKORO.hush() } catch (_) {}; cloudHush() }
  function isSpeaking() { try { return !!(HAS_TTS && speechSynthesis.speaking) || !!(window.OZ_KOKORO && window.OZ_KOKORO.isSpeaking()) || !!cloud.current } catch (_) { return false } }

  
  
  
  
  
  
  var CLOUD_VOICES = { alloy: 'Alloy · neutral', ash: 'Ash · warm, low', ballad: 'Ballad · soft, British', coral: 'Coral · bright, warm', echo: 'Echo · steady', fable: 'Fable · storyteller', nova: 'Nova · friendly', onyx: 'Onyx · deep', sage: 'Sage · calm', shimmer: 'Shimmer · clear', verse: 'Verse · expressive' }
  
  
  var CLOUD_TONE = { nurse: 'Relaxed and conversational, normal speaking pace, like a nurse giving a quick verbal report to a doctor she works with every day. Peer to peer, plain and friendly, no drama, no slow reading voice.' }
  var CLOUD_SPEED = { nurse: 1.08 }
  var cloud = { gen: 0, current: null }
  function cloudKey() { try { return localStorage.getItem('toto_openai_key') || '' } catch (_) { return '' } }
  function cloudVoice(agentId) { var w = voicePref(agentId); return /^openai:/.test(w) ? w.slice(7) : '' }
  function cloudHush() { cloud.gen++; try { if (cloud.current) cloud.current.stop() } catch (_) {} cloud.current = null }
  function cloudSentences(text) {
    var t = String(text || '').replace(/```[\s\S]*?```/g, ' (code) ').replace(/\s+/g, ' ').trim(); if (!t) return []
    var out = t.match(/[^.!?…]+[.!?…]+["”’)]*|[^.!?…]+$/g) || [t]
    return out.map(function (x) { return x.trim() }).filter(function (x) { return /[A-Za-z0-9]/.test(x) })
  }
  function cloudFetch(sentence, voice, agentId) {
    return fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST', headers: { 'Authorization': 'Bearer ' + cloudKey(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice: voice, input: sentence, response_format: 'mp3', speed: CLOUD_SPEED[agentId] || 1.05, instructions: CLOUD_TONE[agentId] || 'Relaxed, conversational, normal pace, like talking to a colleague.' })
    }).then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error('openai ' + r.status + ': ' + t.slice(0, 120)) }); return r.arrayBuffer() })
  }
  function cloudPlay(bytes, myGen) {
    return new Promise(function (resolve) {
      try {
        unlockAudio(); var c = window.OZ_AUDIO_CTX; if (!c) return resolve()
        c.decodeAudioData(bytes.slice(0), function (buf) {
          if (myGen !== cloud.gen) return resolve()
          var src = c.createBufferSource(); src.buffer = buf; src.connect(c.destination)
          cloud.current = src; src.onended = function () { if (cloud.current === src) cloud.current = null; resolve() }
          if (c.state === 'suspended') { try { c.resume() } catch (_) {} }
          src.start()
        }, function () { resolve() })
      } catch (_) { resolve() }
    })
  }
  
  function cloudSpeak(text, voice, agentId, onStatus) {
    if (!cloudKey()) { onStatus && onStatus('no OpenAI key — gear → API'); return Promise.resolve(false) }
    var parts = cloudSentences(text); if (!parts.length) return Promise.resolve(true)
    cloudHush(); var myGen = cloud.gen
    var pending = cloudFetch(parts[0], voice, agentId), played = false
    var chain = Promise.resolve()
    parts.forEach(function (_, i) {
      chain = chain.then(function () {
        if (myGen !== cloud.gen) return
        return pending.then(function (bytes) {
          if (myGen !== cloud.gen) return
          if (i + 1 < parts.length) pending = cloudFetch(parts[i + 1], voice, agentId)
          played = true
          return cloudPlay(bytes, myGen)
        })
      })
    })
    return chain.then(function () { onStatus && onStatus('cloud voice ' + voice + ' · ' + parts.length + ' sentence' + (parts.length === 1 ? '' : 's')); return true })
      .catch(function (e) { try { console.warn('[voice] cloud road failed', e) } catch (_) {} onStatus && onStatus('cloud voice failed: ' + String(e && e.message || e).slice(0, 100)); return played })
  }

  
  
  function wrapRunTurn() {
    if (!window.runTurn || window.runTurn._voiced) return false
    var orig = window.runTurn
    var wrapped = function (bar, id, text, opts) {
      var p = orig(bar, id, text, opts)
      if (p && p.then) p.then(function (res) {
        if (!(res && res.text && !res.error)) return
        
        
        var t = String(res.text).trim(), s0 = (lastSaid[id] || '').trim()
        if (s0 && t === s0) return
        if (s0 && t.indexOf(s0) === 0) t = t.slice(s0.length).trim()
        if (t) speak(t, { agentId: id })
      }, function () {})
      return p
    }
    wrapped._voiced = true
    window.runTurn = wrapped
    return true
  }

  
  
  
  
  var lastSaid = {}
  function said(id, text) {
    text = String(text == null ? '' : text).trim(); if (!text) return
    lastSaid[id] = text
    if (window.OZ_APPT && window.OZ_APPT.muted) return   
    speak(text, { agentId: id })
  }

  
  
  
  function sendTranscript(bar, id, text) {
    text = (text || '').trim()
    if (!text || !window.runTurn) return
    window.runTurn(bar, id, text, { echo: true })
  }

  
  
  
  var rec, recBar, recId, recStream, recBtn
  function ensureRec() {
    if (rec || !SR) return rec
    rec = new SR(); rec.continuous = false; rec.interimResults = true; rec.lang = 'en-US'
    rec.onresult = function (e) {
      var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript
      if (recStream) recStream.textContent = t                       
      if (e.results[e.results.length - 1].isFinal) {
        var final = t.trim()
        if (recStream && mode() === 'converse') recStream.textContent = ''   
        if (final) { if (recStream && mode() !== 'converse') recStream.textContent = recStream.textContent.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'), ''); landFinal(final) }
      }
    }
    rec.onend = function () { if (micLive && mode() !== 'converse') { try { rec.start(); return } catch (_) {} } setMic(recBtn, false); micLive = false; mediaKeys(false) }   
    rec.onerror = function () { setMic(recBtn, false) }               
    return rec
  }
  
  
  
  
  
  
  var FACE = {
    speaker: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    muted:   '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    ear:     '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 3-2 4-3 6s-1 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M9.5 10.5a2.5 2.5 0 0 1 5 0c0 1.5-1.5 2-1.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    loading: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="12 40"><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite"/></circle></svg>',
    busy:    '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="6" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="18" cy="12" r="2" fill="currentColor"/></svg>',
    send:    '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  }
  function face(btn, kind) { if (btn) btn.innerHTML = FACE[kind] || '' }
  function setMic(btn, on) {
    if (!btn) return
    btn.classList.toggle('rec', !!on)
    var send = btn.parentNode && btn.parentNode.querySelector('.ab-send'); if (send) send.hidden = !on
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  var MODE_KEY = 'toto_voice_mode'
  
  
  
  
  
  
  
  function mode() { try { var m = localStorage.getItem(MODE_KEY); return m === 'converse' || m === 'transcript' ? m : 'talk' } catch (_) { return 'talk' } }
  function setMode(m) { try { localStorage.setItem(MODE_KEY, m) } catch (_) {}; document.querySelectorAll('.ab-mode').forEach(function (b) { b._paint && b._paint() }); if (window.ozMic) window.ozMic.pauseMs = m === 'converse' ? 2400 : 1600 }
  var micLive = false
  var SR_DEAD = /Electron/i.test(navigator.userAgent) || location.protocol === 'oz:' || !!window.__TAURI__
  function useMic() { return !!window.ozMic && (!SR || SR_DEAD) }
  function earStatus(st) {   
    if (!recBtn) return
    face(recBtn, st === 'loading' ? 'loading' : st === 'busy' ? 'busy' : 'ear')
    if (st === 'loading') recBtn.title = 'getting the ears (a one-time download)'
  }
  function appendToStream(text) {
    if (!recStream) return
    var cur = recStream.textContent
    recStream.textContent = cur + (cur && !/\s$/.test(cur) ? ' ' : '') + text
    try { var r = document.createRange(); r.selectNodeContents(recStream); r.collapse(false); var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r) } catch (_) {}
    recStream.dispatchEvent(new Event('input', { bubbles: true }))
  }
  function landFinal(text) {   
    text = (text || '').trim(); if (!text) return
    if (mode() === 'transcript') { OZ_APPT.take(text, recBar, recId); return }   
    if (mode() === 'converse') sendTranscript(recBar, recId, text)
    else appendToStream(text)
  }
  
  function sendStream() {
    if (!recStream || !recBar) return
    var text = recStream.textContent.trim(); if (!text) return
    recStream.textContent = ''
    sendTranscript(recBar, recId, text)
  }
  function startListen(bar, btn) {
    recBar = bar; recId = bar.dataset.agent; recStream = bar.querySelector('.msg-stream'); recBtn = btn
    hush()                                                            
    if (useMic()) {
      var M = window.ozMic
      M.pauseMs = mode() === 'converse' ? 2400 : 1600
      setMic(btn, true); micLive = true; mediaKeys(true)
      if (M.status !== 'ready') { earStatus('loading'); if (!M._earHooked) { M._earHooked = true; M.onStatus(function (st) { if (micLive) earStatus(st === 'ready' ? 'live' : /^loading/.test(st) ? 'loading' : 'live') }) } }
      M.start(function (evt) {
        if (evt.type === 'final') landFinal(evt.text)
        if (evt.type === 'error') { setMic(recBtn, false); micLive = false; earStatus('idle'); mediaKeys(false) }
      }).catch(function () { setMic(btn, false); micLive = false; earStatus('idle'); mediaKeys(false) })
      return
    }
    var r = ensureRec(); if (!r) return
    setMic(btn, true); micLive = true; mediaKeys(true)
    try { r.start() } catch (_) { setMic(btn, false); micLive = false }                
  }
  
  function stopListen() {
    micLive = false; mediaKeys(false)
    var closing = mode() === 'transcript' ? function () { OZ_APPT.close(recBar, recId) } : function () {}   
    if (useMic()) {
      earStatus('busy')
      return window.ozMic.stop().then(function () { earStatus('idle'); setMic(recBtn, false); closing() }).catch(function () { earStatus('idle'); setMic(recBtn, false); closing() })
    }
    if (rec) try { rec.stop() } catch (_) {}
    setMic(recBtn, false)
    setTimeout(closing, 900)   
    return Promise.resolve()
  }
  
  function pressSend() {
    if (mode() !== 'talk') { stopListen(); return }   
    stopListen().then(sendStream)
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  var OZ_APPT = (function () {
    var T = { name: null, disc: '', n: 0, chunk: 0, buf: [], idleT: null, bar: null, id: null, muted: false }
    var CHUNK_TAKES = 5, CHUNK_CHARS = 700, IDLE_MS = 9000
    function hhmm() { return new Date().toTimeString().slice(0, 5) }
    function slug(v) { return String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') }
    function disc() {
      try { var d = (typeof _prepDoc === 'function') ? _prepDoc() : JSON.parse(localStorage.getItem('toto_prep') || 'null'); return (d && d.discipline) || '' } catch (_) { return '' }
    }
    function sb() { return (window.SANDBOX = window.SANDBOX || {}) }
    function touch(name) { try { window.OZ_MAP && window.OZ_MAP.touch(name) } catch (_) {} try { window.dispatchEvent(new CustomEvent('toto-transcript-changed', { detail: { name: name } })) } catch (_) {} }
    
    
    
    var lock = null
    function holdScreen() { try { if (navigator.wakeLock && !lock) navigator.wakeLock.request('screen').then(function (l) { lock = l; l.addEventListener('release', function () { lock = null }) }).catch(function () {}) } catch (_) {} }
    function dropScreen() { try { if (lock) { lock.release(); lock = null } } catch (_) {} }
    try { document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && T.name) holdScreen() }) } catch (_) {}   
    function open(bar, id) {
      if (T.name) return
      holdScreen()
      T.disc = disc() || 'session'; T.bar = bar; T.id = id; T.n = 0; T.chunk = 0; T.buf = []; T.muted = true
      var iso = new Date().toISOString().slice(0, 10)
      T.name = 'notes/nurse/transcripts/' + (slug(T.disc) || 'session') + '-' + iso + '.md'
      var f = sb()[T.name]
      
      
      
      
      if (!f || typeof f.data !== 'string') put(T.name, '# ' + T.disc + ' \u2014 appointment transcript \u2014 ' + iso + '\nrecorded in 0z, transcript mode \u00b7 raw speech-to-text, uncleaned \u00b7 one line per pause\n\n')
      else put(T.name, f.data + '\n_\u2014 recording resumed ' + hhmm() + ' \u2014_\n\n')
      
      
      
      try {
        var onDesk = !!document.querySelector('.card[data-card="clipboard"]')
        if (!onDesk) { window.OZ_CHART_FOCUS = { tab: 'transcripts' }; window.toggleCard && window.toggleCard('clipboard', true) }
        else window.dispatchEvent(new CustomEvent('toto-transcript-open', { detail: { name: T.name } }))
      } catch (_) {}
    }
    function put(name, data) { sb()[name] = { kind: 'doc', ext: 'md', mime: '', data: String(data) }; touch(name) }
    function take(text, bar, id) {
      text = String(text || '').trim(); if (!text) return
      open(bar, id)
      put(T.name, sb()[T.name].data + '- **' + hhmm() + '** ' + text + '\n')
      T.n++; T.buf.push(text)
      clearTimeout(T.idleT)
      if (T.buf.length >= CHUNK_TAKES || T.buf.join(' ').length >= CHUNK_CHARS) flush('size')
      else T.idleT = setTimeout(function () { flush('pause') }, IDLE_MS)
    }
    function flush(why) {
      clearTimeout(T.idleT)
      if (!T.name || !T.buf.length) return
      var lines = T.buf.slice(); T.buf = []; T.chunk++
      var text = 'appointment recording, ' + T.disc + ' \u00b7 chunk ' + T.chunk + (why === 'pause' ? ' (a pause)' : '') + ' \u00b7 stay quiet, keep working:\n' + lines.map(function (l) { return '- ' + l }).join('\n') +
        '\n\n\u2192 transcript_clean this chunk (fix the speech-to-text, mark who is speaking and any change of subject), then transcript_notes: rewrite the notes page whole with what you know so far. no reply to me until the recording ends.'
      if (T.bar && T.id) sendTranscript(T.bar, T.id, text)
    }
    function close(bar, id) {
      if (!T.name) return
      flush('end')
      var name = T.name, n = T.n, d = T.disc
      T.name = null; T.muted = false
      dropScreen()
      touch(name)   
      if (!n) return
      var text = 'the ' + d + ' appointment recording has ended \u2014 ' + n + ' lines in ' + name + '. finish up: transcript_notes the final page whole \u2014 summary, notes, calls to action, and what goes on the next prep sheet. then tell me the calls to action, out loud, briefly.'
      if (bar && id) sendTranscript(bar, id, text)
    }
    return { take: take, close: close, flush: function () { flush('rig') }, get muted() { return T.muted }, get live() { return !!T.name }, get file() { return T.name } }
  })()
  window.OZ_APPT = OZ_APPT

  
  
  
  
  var silent = null
  function mediaKeys(on) {
    try {
      if (!('mediaSession' in navigator)) return
      if (on) {
        if (!silent) {
          
          var n = 8000, buf = new ArrayBuffer(44 + n), v = new DataView(buf)
          var w = function (o, str) { for (var i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)) }
          w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
          v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true)
          for (var k = 0; k < n; k++) v.setUint8(44 + k, 128)
          silent = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))); silent.loop = true; silent.volume = 0.01
        }
        silent.play().catch(function () {})
        navigator.mediaSession.metadata = new MediaMetadata({ title: '0z is listening', artist: recId || 'a bot' })
        var press = function () { if (micLive) pressSend() }
        ;['play', 'pause', 'nexttrack', 'previoustrack', 'stop'].forEach(function (a) { try { navigator.mediaSession.setActionHandler(a, press) } catch (_) {} })
        navigator.mediaSession.playbackState = 'playing'
      } else {
        if (silent) { try { silent.pause() } catch (_) {} }
        ;['play', 'pause', 'nexttrack', 'previoustrack', 'stop'].forEach(function (a) { try { navigator.mediaSession.setActionHandler(a, null) } catch (_) {} })
        navigator.mediaSession.playbackState = 'none'
      }
    } catch (_) {}
  }

  
  
  
  function addControls(bar) {
    if (!bar || bar._voiceWired) return
    var slot = bar.querySelector('.ctx-voice'); if (!slot) return     
    bar._voiceWired = true

    
    
    
    var ear = document.createElement('button')
    ear.className = 'ab-ear' + ((SR || window.ozMic) ? '' : ' no-sr')
    face(ear, 'ear'); ear.setAttribute('aria-label', 'listen')
    ear.title = (SR || window.ozMic) ? 'click to listen · click the green arrow (or the ear again) to send' : 'talk (type it — no live mic in this webview yet)'
    var send = document.createElement('button')
    send.className = 'ab-send'; send.type = 'button'; face(send, 'send'); send.setAttribute('aria-label', 'send'); send.title = 'send this snippet'; send.hidden = true
    ear.addEventListener('mousedown', function (e) { e.stopPropagation() })
    ear.addEventListener('click', function (e) {
      e.stopPropagation()
      if (!SR && !window.ozMic) { promptFallback(bar, ear); return }
      if (ear.classList.contains('rec')) stopListen()                 
      else startListen(bar, ear)
    })
    send.addEventListener('mousedown', function (e) { e.stopPropagation() })
    send.addEventListener('click', function (e) { e.stopPropagation(); if (SR || window.ozMic) pressSend() })   
    send.title = 'send — what is in the input goes to the bot'

    
    var md = document.createElement('button')
    md.className = 'ab-mode'; md.type = 'button'
    md._paint = function () { var m = mode(); md.textContent = m === 'converse' ? 'converse' : m === 'transcript' ? 'transcript' : 'talk→send'; md.dataset.mode = m
      md.title = m === 'converse' ? 'CONVERSE: each pause sends a turn. click for transcript.'
        : m === 'transcript' ? 'TRANSCRIPT: record the appointment. every pause is a line in the file; the nurse cleans and takes notes as it goes, silently, and reads you the calls to action when you stop the ear. click for talk→send.'
        : 'TALK→SEND: your words pile up in the input; read, edit, then ➤ (or the headset button) sends. click for converse.' }
    md._paint()
    md.addEventListener('mousedown', function (e) { e.stopPropagation() })
    md.addEventListener('click', function (e) { e.stopPropagation(); var m = mode(); setMode(m === 'talk' ? 'converse' : m === 'converse' ? 'transcript' : 'talk') })   

    
    var spk = document.createElement('button')
    spk.className = 'ab-speak' + (HAS_TTS ? '' : ' no-tts')
    var paint = function () { face(spk, readOn() ? 'speaker' : 'muted'); spk.setAttribute('aria-label', readOn() ? 'read aloud is on' : 'read aloud is off'); spk.classList.toggle('on', readOn()) }
    spk.title = HAS_TTS ? 'read aloud — speak the reply' : 'read aloud (no speech in this webview)'
    paint()
    spk.addEventListener('mousedown', function (e) { e.stopPropagation() })
    spk.addEventListener('click', function (e) {
      e.stopPropagation()
      if (!HAS_TTS) return
      try { localStorage.setItem(READ_KEY, readOn() ? '0' : '1') } catch (_) {}
      if (!readOn()) hush()                                           
      
      
      
      
      else {
        
        
        
        try { unlockAudio(); var ac = window.OZ_AUDIO_CTX; if (ac) { var o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.18) } } catch (_) {}
        
        
        try {
          var aid = bar.dataset.agent, kv = kokoroVoice(aid), K = window.OZ_KOKORO, line = 'read aloud is on.'
          if (kv && K) { var st = String(K.status || ''); line += /^loading/.test(st) ? ' Heart is ' + st.replace('loading', 'downloading') + '. until she lands you hear the device voice.' : st === 'ready' ? ' Heart is ready.' : st === 'failed' ? ' Heart failed to load on this device. device voice instead.' : ' Heart has not started downloading yet. say something and she will.' }
          else { var dv = pickVoice(aid); if (dv) line += ' device voice ' + dv.name + (quality(dv) ? ', ' + quality(dv) : '') + '.' }
          var u1 = new SpeechSynthesisUtterance(line); u1.rate = 1.05; u1.volume = 1; var dv2 = pickVoice(aid); if (dv2) u1.voice = dv2; speechSynthesis.speak(u1); ttsUnlocked = true
        } catch (_) {}
      }
      document.querySelectorAll('.ab-speak').forEach(function (b) { b._paint && b._paint() })   
    })
    spk._paint = paint

    slot.appendChild(spk); slot.appendChild(md); slot.appendChild(ear); slot.appendChild(send)   
  }

  
  
  function scan() { document.querySelectorAll('.agent-bar').forEach(addControls) }
  function boot() {
    wrapRunTurn()
    scan()
    var desk = document.getElementById('desk')
    if (desk && window.MutationObserver) {
      new MutationObserver(function () { wrapRunTurn(); scan() }).observe(desk, { childList: true, subtree: true })
    }
  }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot)
  else boot()

  
  
  
  
  function preview(val, text, onStatus) {
    text = text || 'This is how I will sound. The quick brown fox jumps over the lazy dog.'
    val = String(val || '')
    unlockAudio()
    if (/^openai:/.test(val)) { onStatus && onStatus(cloudKey() ? 'asking the cloud…' : 'no OpenAI key — gear → API'); cloudSpeak(text, val.slice(7), 'nurse', onStatus); return }
    if (/^kokoro:/.test(val)) {
      var K = window.OZ_KOKORO
      if (!K) { onStatus && onStatus('Heart is not on this build'); return }
      var stamp = ' · build ' + String(window.OZ_BUILD || '?').slice(-6)   
      var tell = function () { onStatus && onStatus((K.status === 'ready' ? 'Heart is ready' + (K.road || '') + ' — rendering…' : K.status === 'failed' ? 'Heart failed to load here' : String(K.status).replace('loading', 'downloading Heart')) + stamp) }
      tell(); if (!K._prevHooked) { K._prevHooked = true; K.onStatus(tell) }
      if (K.status === 'failed') return
      K.ready().then(function () { hush(); return K.speak(text, val.slice(7), {}) }).then(function () {
        
        var L = K.last; if (!L) return
        onStatus && onStatus(L.err ? 'Heart could not play: ' + L.err : 'Heart played ' + L.seconds + 's · peak ' + L.peak + ' · context ' + L.state + ' @' + L.ctxRate + 'Hz · ' + (L.ended ? 'finished' : 'cut off') + (micLive ? ' · ⚠ the ear is live: iOS may route this to the earpiece' : ''))
      }).catch(function (e) {   
        var msg = String((e && (e.message || e.name)) || e || 'unknown').slice(0, 160)
        onStatus && onStatus('Heart error: ' + msg)
        try { console.warn('[kokoro] speak failed', e) } catch (_) {}
      })
      return
    }
    if (!HAS_TTS) { onStatus && onStatus('no speech engine here'); return }
    try {
      var u = new SpeechSynthesisUtterance(text); u.rate = 1.04; u.pitch = 0.9
      var v = val ? voices().find(function (x) { return x.name === val || x.voiceURI === val }) : (PHONE ? bestDeviceVoice() : null)
      if (v) u.voice = v
      onStatus && onStatus(v ? v.name + (quality(v) ? ' · ' + quality(v) : '') : 'system default')
      speechSynthesis.cancel(); setTimeout(function () { try { speechSynthesis.speak(u) } catch (_) {} }, 60)
    } catch (_) {}
  }
  window.OZ_VOICE = { speak: speak, hush: hush, isSpeaking: isSpeaking, voices: voices, rankVoice: rankVoice, quality: quality, preview: preview, CLOUD_VOICES: CLOUD_VOICES, hasCloudKey: cloudKey, send: sendTranscript, hasMic: !!SR || !!window.ozMic, hasTTS: HAS_TTS || !!window.OZ_KOKORO, voicePref: voicePref, mode: mode, setMode: setMode, pressSend: pressSend, said: said }
})()
