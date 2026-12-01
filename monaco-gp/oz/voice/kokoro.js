












(function () {
  'use strict'
  var CDN = 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm'
  var MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX'
  
  var VOICES = {
    af_heart: 'Heart · warm, American', af_bella: 'Bella · bright', af_nicole: 'Nicole · soft', af_sky: 'Sky · light',
    am_michael: 'Michael · even', am_fenrir: 'Fenrir · deep', am_puck: 'Puck · quick', am_adam: 'Adam · plain',
    bf_emma: 'Emma · British', bm_george: 'George · British, deep', bm_lewis: 'Lewis · British'
  }
  var tts = null, loading = null, status = 'idle', queue = [], speaking = false, current = null, gen = 0
  var listeners = []
  function setStatus(s) { status = s; listeners.forEach(function (f) { try { f(s) } catch (_) {} }) }

  function load() {
    if (tts) return Promise.resolve(tts)
    if (loading) return loading
    if (window.OZ_PROFILE && window.OZ_PROFILE.voice === false) { setStatus('off'); return Promise.reject(new Error('this strip has no voice of its own (OZ_PROFILE.voice: false)')) }   
    setStatus('loading')
    loading = import(CDN).then(function (m) {
      
      
      var phone = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
      
      
      
      
      var gpu = ('gpu' in navigator), android = /Android/i.test(navigator.userAgent)
      
      
      
      var plan = android ? [['wasm', 'q8']] : phone ? (gpu ? [['webgpu', 'fp16'], ['wasm', 'q8']] : [['wasm', 'q8']]) : (gpu ? [['webgpu', 'fp32']] : [['wasm', 'q8']])
      
      
      
      try { var force = localStorage.getItem('oz_kokoro_road'); if (force && /^(webgpu|wasm)-(fp32|fp16|q8)$/.test(force)) plan = [force.split('-')] } catch (_) {}
      var attempt = function (i) {
        var device = plan[i][0], dtype = plan[i][1]
        var tag = ' (' + (device === 'webgpu' ? 'GPU ' : 'CPU ') + dtype + ')'
        return m.KokoroTTS.from_pretrained(MODEL, { dtype: dtype, device: device, progress_callback: function (p) {
          if (p && p.status === 'progress' && p.file && /onnx/.test(p.file)) setStatus('loading ' + Math.round(p.progress || 0) + '%' + tag)
        } }).then(function (t) { t._road = tag; return t }).catch(function (e) { if (i + 1 < plan.length) { setStatus('loading' + tag + ' failed — trying the next'); return attempt(i + 1) } throw e })
      }
      return attempt(0)
    }).then(function (t) { tts = t; setStatus('ready'); return t })   
      .catch(function (e) { setStatus('failed'); loading = null; throw e })
    return loading
  }

  
  function sentences(text) {
    var t = String(text || '').replace(/```[\s\S]*?```/g, ' (code) ').replace(/\s+/g, ' ').trim()
    if (!t) return []
    var out = t.match(/[^.!?…]+[.!?…]+["”’)]*|[^.!?…]+$/g) || [t]
    return out.map(function (s) { return s.trim() }).filter(function (s) { return /[A-Za-z0-9]/.test(s) })
  }
  var ctx = null, last = null
  
  
  
  function audioCtx() {
    if (window.OZ_AUDIO_CTX) ctx = window.OZ_AUDIO_CTX
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') { try { ctx.resume() } catch (_) {} }
    return ctx
  }
  function unlock(c) { if (c) ctx = c; audioCtx() }

  
  
  
  
  function playBuffer(raw, myGen) {
    return new Promise(function (resolve) {
      try {
        var c = audioCtx()
        var samples = raw && raw.audio ? raw.audio : null, rate = (raw && raw.sampling_rate) || 24000
        if (!samples || !samples.length || myGen !== gen) return resolve()
        var buf = c.createBuffer(1, samples.length, rate)
        try { buf.copyToChannel(samples, 0) } catch (_) { buf.getChannelData(0).set(samples) }
        var src = c.createBufferSource(); src.buffer = buf; src.connect(c.destination)
        
        last = { seconds: Math.round(buf.duration * 10) / 10, rate: rate, ctxRate: c.sampleRate, state: c.state, peak: (function () { var m = 0; for (var i = 0; i < samples.length; i += 97) { var a = Math.abs(samples[i]); if (a > m) m = a } return Math.round(m * 100) / 100 })(), ended: false, err: '' }
        current = src; src.onended = function () { last.ended = true; if (current === src) current = null; resolve() }
        if (c.state === 'suspended') { try { c.resume() } catch (_) {} }
        src.start()
      } catch (e) { last = { err: String(e && e.message || e) }; resolve() }
    })
  }

  function speak(text, voice, opts) {
    opts = opts || {}
    var parts = sentences(text); if (!parts.length) return Promise.resolve(false)
    var v = VOICES[voice] ? voice : 'af_heart'
    var myGen = ++gen                                    
    hush(true); speaking = true
    return load().then(function (t) {
      if (myGen !== gen) return false
      var speed = opts.rate || 1.0
      var next = function (i) {   
        return Promise.race([
          t.generate(parts[i], { voice: v, speed: speed }),
          new Promise(function (_, rej) { setTimeout(function () { rej(new Error('generate stalled 60 s on "' + parts[i].slice(0, 30) + '"')) }, 60000) })
        ])
      }
      var pending = next(0)
      var chain = Promise.resolve()
      parts.forEach(function (_, i) {
        chain = chain.then(function () {
          if (myGen !== gen) return
          return pending.then(function (wav) {
            if (myGen !== gen) return
            if (i + 1 < parts.length) pending = next(i + 1)
            return playBuffer(wav, myGen)
          })
        })
      })
      return chain.then(function () { if (myGen === gen) speaking = false; return true })
    }).catch(function (e) { speaking = false; console.warn('[kokoro] ' + (e && e.message || e)); return false })
  }
  function hush(quiet) {
    if (!quiet) gen++
    speaking = false
    if (current) { try { current.stop() } catch (_) {} current = null }
  }
  function isSpeaking() { return speaking }

  window.OZ_KOKORO = {
    speak: speak, hush: hush, isSpeaking: isSpeaking, ready: load, VOICES: VOICES, unlock: unlock, get last() { return last }, get road() { return tts && tts._road || '' },
    get status() { return status }, onStatus: function (f) { listeners.push(f) }
  }
})()
