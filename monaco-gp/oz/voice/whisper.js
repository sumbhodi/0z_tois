
























(function () {
  'use strict'
  var CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/+esm'   
  
  
  
  
  
  
  var MODEL = 'onnx-community/whisper-base.en'
  var RATE = 16000                                     

  var asr = null, loading = null, status = 'idle', listeners = []
  function setStatus(s) { status = s; listeners.forEach(function (f) { try { f(s) } catch (_) {} }) }

  function load() {
    if (asr) return Promise.resolve(asr)
    if (loading) return loading
    setStatus('loading')
    loading = import(CDN).then(function (m) {
      var device = ('gpu' in navigator) ? 'webgpu' : 'wasm'
      var dtype = device === 'webgpu' ? { encoder_model: 'fp32', decoder_model_merged: 'q4' } : 'q8'
      return m.pipeline('automatic-speech-recognition', MODEL, { dtype: dtype, device: device, progress_callback: function (p) {
        if (p && p.status === 'progress' && p.file && /onnx/.test(p.file)) setStatus('loading ' + Math.round(p.progress || 0) + '%')
      } }).catch(function (e) {
        
        if (device !== 'wasm') return m.pipeline('automatic-speech-recognition', MODEL, { dtype: 'q8', device: 'wasm' })
        throw e
      })
    }).then(function (p) { asr = p; setStatus('ready'); return p })
      .catch(function (e) { setStatus('failed'); loading = null; throw e })
    return loading
  }

  
  
  var busy = Promise.resolve()
  function transcribe(f32) {
    if (!f32 || f32.length < RATE / 4) return Promise.resolve('')          
    var run = busy.then(function () { return load() }).then(function (p) { return p(f32, { chunk_length_s: 30, stride_length_s: 5, return_timestamps: false }) })
      .then(function (r) { return String((r && r.text) || '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim() })   
    busy = run.catch(function () {})
    return run
  }

  
  var stream = null, ctx = null, node = null, src = null, emitFn = null
  var take = [], takeLen = 0, inSpeech = false, lastLoud = 0, speechStart = 0
  var FLOOR = 0.015, PAUSE_MS = 1600, MIN_SPEECH_MS = 400, MAX_TAKE_S = 28   

  function rms(buf) { var s = 0; for (var i = 0; i < buf.length; i++) s += buf[i] * buf[i]; return Math.sqrt(s / (buf.length || 1)) }

  function flushTake(why) {
    if (!takeLen) return
    var out = new Float32Array(takeLen), o = 0
    take.forEach(function (c) { out.set(c, o); o += c.length })
    take = []; takeLen = 0
    var e = emitFn
    return transcribe(out).then(function (text) {
      if (text && e) e({ type: 'final', text: text })
    }).catch(function (err) { try { console.warn('[whisper] ' + why + ': ' + (err && err.message || err)) } catch (_) {} })
  }

  function onAudio(ev) {
    var buf = ev.inputBuffer.getChannelData(0)
    var level = rms(buf), now = Date.now()
    if (emitFn) emitFn({ type: 'energy', level: level })
    var loud = level > FLOOR
    if (loud) lastLoud = now
    if (!inSpeech && loud) { inSpeech = true; speechStart = now; if (emitFn) emitFn({ type: 'speechstart' }) }
    
    take.push(new Float32Array(buf)); takeLen += buf.length
    if (!inSpeech) { while (takeLen > RATE * 0.5) { takeLen -= take.shift().length } return }
    var overlong = takeLen > RATE * MAX_TAKE_S
    if ((!loud && now - lastLoud > PAUSE_MS) || overlong) {
      inSpeech = false
      if (emitFn) emitFn({ type: 'speechend' })
      if (now - speechStart >= MIN_SPEECH_MS || overlong) flushTake(overlong ? 'long take' : 'pause')
      else { take = []; takeLen = 0 }
    }
  }

  function start(emit) {
    emitFn = typeof emit === 'function' ? emit : function () {}
    if (stream) return                                            
    load().catch(function () {})                                  
    return navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } }).then(function (s) {
      stream = s
      ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: RATE })
      if (ctx.state === 'suspended') ctx.resume()
      src = ctx.createMediaStreamSource(s)
      node = ctx.createScriptProcessor(4096, 1, 1)               
      node.onaudioprocess = onAudio
      src.connect(node); node.connect(ctx.destination)          
      take = []; takeLen = 0; inSpeech = false; lastLoud = 0
      setStatus(asr ? 'ready' : status)
    }).catch(function (e) { try { console.warn('[whisper] mic: ' + (e && e.name) + ' ' + (e && e.message)) } catch (_) {} ; if (emitFn) emitFn({ type: 'error', error: e && e.name }); throw e })
  }
  
  function stop() {
    if (!stream) return Promise.resolve()
    try { node && node.disconnect(); src && src.disconnect() } catch (_) {}
    try { stream.getTracks().forEach(function (t) { t.stop() }) } catch (_) {}
    try { ctx && ctx.close() } catch (_) {}
    stream = null; node = null; src = null; ctx = null
    var p = inSpeech || takeLen > RATE * 0.5 ? flushTake('release') : Promise.resolve()
    inSpeech = false; take = []; takeLen = 0
    return p
  }

  window.ozMic = {
    start: start, stop: stop, ready: load, transcribe: transcribe,
    get status() { return status }, onStatus: function (f) { listeners.push(f) },
    get listening() { return !!stream }, MODEL: MODEL,
    get pauseMs() { return PAUSE_MS }, set pauseMs(v) { PAUSE_MS = Math.max(600, +v || PAUSE_MS) }
  }
})()
