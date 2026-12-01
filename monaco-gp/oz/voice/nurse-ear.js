












































































































(function () {
  'use strict'

  
  var config = {
    targetBot: 'nurse',                                             
    wakePhrases: ['hello nurse', 'hey nurse', 'ok nurse'],          
    sleepPhrases: ['thanks nurse', 'goodbye nurse', "that's all nurse"],
    sendPhrases: ['send that', 'send it now', 'okay send', 'nurse send'],   
    transcribePhrases: ['transcribe', 'take notes', 'write this down', 'record this', 'note this conversation'],
    affirmatives: ['yes', 'i agree', 'go ahead', 'sure', 'okay', 'yep', 'yeah', 'we do', 'i do'],

    noiseFloor: 0.06,                                               
    pauseMs: 2500,                                                  
    idleSleepMs: 45000,                                             
    consentTimeoutMs: 15000,                                        
    interruptAfterMs: 30000,                                        
    contextWarnPct: 0.75,                                           
    flowGapMs: 1200,                                                
    leashBackoffMs: 8000,                                           
    mergeWindowMs: 0,                                               
    greeting: "i'm here.",
    signoff: 'okay — i\'ll be here.',
    consentAsk: 'are you both okay with me writing this down? say yes.',
    consentDecline: "okay, i won't write it down. just us then.",
    interruptLine: 'buddy — let me get this in, pause a sec'
  }

  var ON_KEY = 'toto_ear_on'                                       

  
  function now() { return Date.now() }
  function lsGet(k) { try { return localStorage.getItem(k) } catch (_) { return null } }
  function lsSet(k, v) { try { localStorage.setItem(k, v) } catch (_) {} }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim() }
  function wordCount(s) { var n = norm(s); return n ? n.split(' ').length : 0 }
  function speak(t) { try { if (window.OZ_VOICE && window.OZ_VOICE.speak) window.OZ_VOICE.speak(t) } catch (_) {} }

  
  function firstMatch(text, phrases) {
    var n = norm(text)
    for (var i = 0; i < phrases.length; i++) { if (n.indexOf(norm(phrases[i])) > -1) return phrases[i] }
    return ''
  }
  
  
  function wordMatch(text, phrases) {
    var w = ' ' + norm(text) + ' '
    for (var i = 0; i < phrases.length; i++) {
      var p = norm(phrases[i]); if (!p) continue
      if (w.indexOf(' ' + p + ' ') > -1) return phrases[i]
    }
    return ''
  }
  
  function trailingMatch(text, phrases) {
    var n = norm(text)
    for (var i = 0; i < phrases.length; i++) {
      var p = norm(phrases[i]); if (!p) continue
      if (n === p || n.slice(-p.length - 1) === ' ' + p || n.slice(-p.length) === p) return phrases[i]
    }
    return ''
  }
  
  function strip(text, phrase) {
    if (!phrase) return text
    var re = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'), 'i')
    return text.replace(re, ' ').replace(/\s+/g, ' ').trim()
  }
  
  
  
  function isAffirmative(text) { return wordCount(text) <= 4 && !!wordMatch(text, config.affirmatives) }

  
  function readBotContext(botId) {
    try {
      var model = lsGet('toto_bot_' + botId + '_model') || ''
      var hist = []
      if (window.engineHist && window.engineHist.load) { try { hist = window.engineHist.load(botId) || [] } catch (_) {} }
      if (!hist.length) { try { hist = JSON.parse(lsGet('toto_hist_' + botId) || '[]') } catch (_) { hist = [] } }
      var histChars = hist.reduce(function (a, m) { return a + ('' + (m && m.content || '')).length }, 0)
      var sysChars = 0; try { sysChars = window.compileChart ? window.compileChart(botId).length : 0 } catch (_) {}
      var tok = Math.ceil((histChars + sysChars) / 4)
      var win = (window.ctxWindow ? window.ctxWindow(model) : 128000) || 128000
      var pct = Math.min(1, tok / win)
      return { tok: tok, win: win, pct: pct, ok: true }
    } catch (_) { return { tok: 0, win: 128000, pct: 0, ok: false } }   
  }

  
  function resolveBar(botId) {
    botId = botId || config.targetBot
    try { if (window.bars && window.bars[botId]) return window.bars[botId] } catch (_) {}
    try {
      var el = document.querySelector('.agent-bar[data-agent="' + botId + '"]')
      if (el) return el
    } catch (_) {}
    return null
  }

  
  
  
  
  var M = {
    on: false,                    
    state: 'asleep',
    buf: '',                      
    partial: '',                  
    lastEnergy: 1,                
    haveEnergy: false,            
    lastVoiceAt: 0,               
    lastActivityAt: 0,            
    uttStartAt: 0,                
    leashUntil: 0,                
    consentUntil: 0,             
    consentAsked: false,
    lastSendAt: 0,                
    source: null,                 
    _timer: null                  
  }

  
  
  function noopSource() {
    return { start: function () { try { console.log('[nurse-ear] no STT backend — mock-only (feed events via OZ_EAR.feed)') } catch (_) {} }, stop: function () {} }
  }

  
  
  function ozMicSource(mic) {
    return {
      start: function (emit) {
        try {
          
          if (typeof mic.start === 'function' && mic.start.length >= 1) { mic.start(emit); return }
          
          mic.onpartial = function (t) { emit({ type: 'partial', text: t }) }
          mic.onfinal = function (t) { emit({ type: 'final', text: t }) }
          mic.onenergy = function (l) { emit({ type: 'energy', level: l }) }
          mic.onspeechstart = function () { emit({ type: 'speechstart' }) }
          mic.onspeechend = function () { emit({ type: 'speechend' }) }
          if (typeof mic.start === 'function') mic.start()
          else if (typeof mic.listen === 'function') mic.listen()
        } catch (e) { try { console.log('[nurse-ear] ozMic start failed', e) } catch (_) {} }
      },
      stop: function () { try { if (typeof mic.stop === 'function') mic.stop() } catch (_) {} }
    }
  }

  
  function srSource(SR) {
    var rec = null
    return {
      start: function (emit) {
        try {
          rec = new SR(); rec.continuous = true; rec.interimResults = true; rec.lang = 'en-US'
          rec.onresult = function (e) {
            var interim = '', finals = ''
            for (var i = e.resultIndex; i < e.results.length; i++) {
              var r = e.results[i]
              if (r.isFinal) finals += r[0].transcript
              else interim += r[0].transcript
            }
            if (finals.trim()) emit({ type: 'final', text: finals })
            if (interim.trim()) emit({ type: 'partial', text: interim })
          }
          rec.onspeechstart = function () { emit({ type: 'speechstart' }) }
          rec.onspeechend = function () { emit({ type: 'speechend' }) }
          rec.onend = function () { try { if (M.on) rec.start() } catch (_) {} }   
          rec.onerror = function () {}
          rec.start()
        } catch (e) { try { console.log('[nurse-ear] SR start failed', e) } catch (_) {} }
      },
      stop: function () { try { if (rec) rec.stop() } catch (_) {} rec = null }
    }
  }

  
  
  
  function autoSource() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition
    var dead = /Electron/i.test(navigator.userAgent) || location.protocol === 'oz:' || !!window.__TAURI__
    try { if (window.ozMic && (!SR || dead)) return ozMicSource(window.ozMic) } catch (_) {}
    if (SR) return srSource(SR)
    return noopSource()
  }

  
  function feed(evt) {
    if (!evt || !evt.type) return
    if (evt.type === 'energy') { M.lastEnergy = +evt.level || 0; M.haveEnergy = true; return }
    if (evt.type === 'speechstart') { return }
    if (evt.type === 'speechend') { return }   

    if (evt.type === 'partial' || evt.type === 'final') {
      var text = String(evt.text == null ? '' : evt.text)
      
      if (M.haveEnergy && M.lastEnergy < config.noiseFloor) return
      
      if (M.state === 'asleep' && wordCount(text) < 2 && !wordMatch(text, config.wakePhrases)) return

      M.lastActivityAt = now()
      if (norm(text)) M.lastVoiceAt = now()

      if (evt.type === 'partial') { M.partial = text; onPartial(text) }
      else { M.partial = ''; onFinal(text) }
    }
  }

  
  function onPartial(text) {
    
    if (M.state === 'awake' || M.state === 'transcribing') {
      
    }
  }

  function onFinal(text) {
    switch (M.state) {
      case 'asleep':   return handleAsleep(text)
      case 'consent':  return handleConsent(text)
      case 'awake':    return handleAwake(text)
      case 'transcribing': return handleAwake(text)   
    }
  }

  function handleAsleep(text) {
    var wake = wordMatch(text, config.wakePhrases)
    if (!wake) return
    
    M.uttStartAt = now(); M.leashUntil = 0
    var rest = strip(text, wake)                                    
    
    if (firstMatch(rest, config.transcribePhrases)) { enterConsent(); return }
    enterAwake()
    if (norm(rest)) accumulate(rest)                               
  }

  function handleConsent(text) {
    if (isAffirmative(text)) {
      M.state = 'transcribing'; M.consentUntil = 0
      M.uttStartAt = now(); M.leashUntil = 0
      speak('thanks — writing it down now.')
      return
    }
    
  }

  function handleAwake(text) {
    
    var sendCmd = trailingMatch(text, config.sendPhrases)
    if (sendCmd) {
      var body = strip(text, sendCmd)
      if (norm(body)) accumulate(body)
      flush('manual')                                              
      return
    }
    
    
    if (trailingMatch(text, config.sleepPhrases)) { flush('sleep'); goSleep(); return }
    
    accumulate(text)
  }

  function accumulate(text) {
    var t = String(text == null ? '' : text).trim()
    if (!t) return
    M.buf = M.buf ? (M.buf + ' ' + t) : t
    M.lastVoiceAt = now()
    if (!M.uttStartAt) M.uttStartAt = now()
  }

  
  function enterAwake() {
    M.state = 'awake'; M.buf = ''; M.partial = ''
    M.uttStartAt = now(); M.leashUntil = 0; M.lastVoiceAt = now(); M.lastActivityAt = now()
    speak(config.greeting)
  }
  function enterConsent() {
    M.state = 'consent'; M.buf = ''; M.partial = ''
    M.consentUntil = now() + config.consentTimeoutMs; M.consentAsked = true
    M.lastActivityAt = now()
    speak(config.consentAsk)
  }
  function goSleep() {
    if (M.state === 'asleep') return
    M.state = 'asleep'; M.buf = ''; M.partial = ''
    M.uttStartAt = 0; M.leashUntil = 0; M.consentUntil = 0; M.consentAsked = false
    speak(config.signoff)
  }

  
  
  function flush(reason) {
    var text = (M.buf || '').trim()
    
    if (M.partial && M.partial.trim() && (reason === 'manual' || reason === 'interrupt')) {
      text = (text + ' ' + M.partial.trim()).trim()
    }
    
    text = strip(text, trailingMatch(text, config.sendPhrases))
    if (!text) { openFresh(); return false }

    
    if (config.mergeWindowMs > 0 && (now() - M.lastSendAt) < config.mergeWindowMs) {
      
    }

    var bar = resolveBar(config.targetBot)
    var id = config.targetBot
    if (bar) { try { if (bar.dataset && bar.dataset.agent) id = bar.dataset.agent } catch (_) {} }

    var sent = false
    try {
      if (bar && window.OZ_VOICE && window.OZ_VOICE.send) {
        window.OZ_VOICE.send(bar, id, text)                        
        sent = true
      } else {
        try { console.log('[nurse-ear] no nurse bar / OZ_VOICE — dropping snippet:', text) } catch (_) {}
      }
    } catch (e) { try { console.log('[nurse-ear] send failed', e) } catch (_) {} }

    M.lastSendAt = now()
    openFresh()                                                    
    return sent
  }

  function openFresh() {
    M.buf = ''; M.partial = ''
    M.uttStartAt = now(); M.leashUntil = 0
    M.lastVoiceAt = now(); M.lastActivityAt = now()
  }

  
  function tick() {
    if (!M.on) return
    var t = now()

    
    if (M.state === 'consent') {
      if (t > M.consentUntil) { speak(config.consentDecline); enterAwake() }
      return
    }

    
    if ((M.state === 'awake' || M.state === 'transcribing')) {
      if (!M.buf && !M.partial && (t - M.lastActivityAt) > config.idleSleepMs) { goSleep(); return }
    }

    if (M.state === 'awake' || M.state === 'transcribing') {
      var gap = t - M.lastVoiceAt
      var haveBuf = !!(M.buf && M.buf.trim())

      
      
      
      
      
      
      var elapsed = M.uttStartAt ? (t - M.uttStartAt) : 0
      var ctx = readBotContext(config.targetBot)
      var overTime = elapsed > config.interruptAfterMs
      var overCtx = ctx.ok && ctx.pct >= config.contextWarnPct
      var atPause = gap >= 300                                     

      
      if (overCtx && haveBuf && atPause) {
        speak(config.interruptLine)
        flush('interrupt')
        return
      }
      
      if (overTime && haveBuf) {
        var hotFlow = gap < config.flowGapMs
        if (hotFlow) {
          M.leashUntil = t + config.leashBackoffMs                 
        } else if (t >= (M.leashUntil || 0) && atPause) {
          speak(config.interruptLine)
          flush('interrupt')
          return
        }
      }

      
      if (haveBuf && gap >= config.pauseMs) {
        flush('pause')
        return
      }
    }
  }

  function startTimer() { stopTimer(); M._timer = setInterval(tick, 250) }
  function stopTimer() { if (M._timer) { clearInterval(M._timer); M._timer = null } }

  
  function start() {
    if (M.on) return
    M.on = true; M.state = 'asleep'; M.buf = ''; M.partial = ''
    M.lastActivityAt = now(); M.lastVoiceAt = now()
    lsSet(ON_KEY, '1')
    M.source = autoSource()
    try { M.source.start(feed) } catch (e) { try { console.log('[nurse-ear] source start failed', e) } catch (_) {} }
    startTimer()
    paintToggles()
  }
  function stop() {
    if (!M.on) return
    M.on = false
    try { if (M.source && M.source.stop) M.source.stop() } catch (_) {}
    M.source = null
    stopTimer()
    M.state = 'asleep'; M.buf = ''; M.partial = ''
    lsSet(ON_KEY, '0')
    paintToggles()
  }
  function toggle() { M.on ? stop() : start() }
  function isOn() { return M.on }

  
  function startConversation() {
    if (!M.on) start()
    enterConsent()
  }

  
  function publicSend() {
    if (M.state === 'asleep') return false                        
    return flush('manual')
  }

  function setSource(adapter) {
    
    try { if (M.source && M.source.stop) M.source.stop() } catch (_) {}
    M.source = adapter || noopSource()
    if (M.on) { try { M.source.start(feed) } catch (_) {} }
  }

  function stateSnapshot() {
    return {
      on: M.on, state: M.state, buffer: M.buf, partial: M.partial,
      elapsed: M.uttStartAt ? (now() - M.uttStartAt) : 0,
      context: readBotContext(config.targetBot)
    }
  }

  
  function paintOne(btn) {
    if (!btn) return
    btn.textContent = M.on ? '👂' : '🚫'
    btn.classList.toggle('on', M.on)
    btn.title = M.on ? 'nurse ear ON — say "hello nurse"' : 'nurse ear OFF — click to always-listen for the wake word'
  }
  function paintToggles() {   }

  function addToggle(bar) {
    
    
    
    
    
    
    
    return
  }

  function scan() { try { document.querySelectorAll('.agent-bar').forEach(addToggle) } catch (_) {} }
  function boot() {
    scan()
    var desk = document.getElementById('desk')
    if (desk && window.MutationObserver) {
      try { new MutationObserver(function () { scan() }).observe(desk, { childList: true, subtree: true }) } catch (_) {}
    }
    
    if (lsGet(ON_KEY) === '1') { try { start() } catch (_) {} }
  }
  
  try {
    if (typeof document !== 'undefined' && document.addEventListener) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
      else boot()
    }
  } catch (_) {}

  
  window.OZ_EAR = {
    start: start,
    stop: stop,
    toggle: toggle,
    isOn: isOn,
    send: publicSend,
    setSource: setSource,
    feed: feed,
    startConversation: startConversation,
    state: stateSnapshot,
    config: config,
    _machine: M                                                    
  }
})()
