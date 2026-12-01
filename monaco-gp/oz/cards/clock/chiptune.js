











































































;(function () {
  let AC = null, live = []   
  const ctx = () => (AC = AC || new (window.AudioContext || window.webkitAudioContext)())

  const SEMI = { C: -9, 'C#': -8, D: -7, 'D#': -6, E: -5, F: -4, 'F#': -3, G: -2, 'G#': -1, A: 0, 'A#': 1, B: 2 }
  const freq = n => { if (n === '-') return 0; const m = /^([A-G]#?)(\d)$/.exec(n); return m ? 440 * Math.pow(2, (SEMI[m[1]] + (+m[2] - 4) * 12) / 12) : 0 }

  
  
  
  
  const MEL = {
    
    
    canon: { bpm: 96, sustain: true, voices: {
        bass:   { wave: 'sine',     line: 'D2/2 A2/2 B2/2 F#2/2 G2/2 D2/2 G2/2 A2/2' },
        chords: { wave: 'triangle', line: 'D3+F#3+A3/2 A2+C#3+E3/2 B2+D3+F#3/2 F#2+A2+C#3/2 G2+B2+D3/2 D3+F#3+A3/2 G2+B2+D3/2 A2+C#3+E3/2' },
        lead:   { wave: 'square',   line: 'F#5/1 E5/1 D5/1 C#5/1 B4/1 A4/1 B4/1 C#5/1 D5/1 C#5/1 B4/1 A4/1 G4/1 F#4/1 G4/1 E4/1' },
        run:    { wave: 'square',   line: 'F#5/.5 A5/.5 F#5/.5 D5/.5 E5/.5 A5/.5 E5/.5 C#5/.5 D5/.5 F#5/.5 D5/.5 B4/.5 C#5/.5 F#5/.5 C#5/.5 A4/.5 B4/.5 D5/.5 B4/.5 G4/.5 A4/.5 D5/.5 A4/.5 F#4/.5 B4/.5 D5/.5 G4/.5 B4/.5 C#5/.5 E5/.5 A4/.5 C#5/.5' },
      }, build: [['bass', 'chords'], ['bass', 'chords', 'lead'], ['bass', 'chords', 'run'], ['bass', 'chords', 'lead', 'run']] },
    
    carol: { bpm: 168, voices: {
        motif:  { wave: 'square',   line: 'E5/.5 D5/.5 E5/.5 C5/.5 E5/.5 D5/.5 E5/.5 C5/.5 E5/.5 D5/.5 E5/.5 C5/.5 D5/.5 C5/.5 B4/.5 A4/.5' },
        bass:   { wave: 'sine',     line: 'A2/2 A2/2 F2/2 G2/2' },
        chords: { wave: 'triangle', line: 'A3+C4+E4/2 A3+C4+E4/2 F3+A3+C4/2 G3+B3+D4/2' },
        high:   { wave: 'square',   line: 'A5/2 G5/2 F5/2 E5/1 D5/1' },
      }, build: [['motif', 'bass'], ['motif', 'bass', 'chords'], ['motif', 'bass', 'chords', 'high']] },
    
    korobeiniki: { bpm: 150, voices: {
        lead: { wave: 'square', line: 'E5/1 B4/.5 C5/.5 D5/1 C5/.5 B4/.5 A4/1 A4/.5 C5/.5 E5/1 D5/.5 C5/.5 B4/1.5 C5/.5 D5/1 E5/1 C5/1 A4/1 A4/1 -/1' },
        bass: { wave: 'sine',   line: 'E2/1 E3/1 A2/1 A3/1 A2/1 A3/1 E2/1 E3/1 E2/1 E3/1 A2/1 A3/1 A2/1 A3/1 E2/2 -/2' },
        harm: { wave: 'triangle', line: 'E4+G4/1 -/.5 -/.5 D4+F#4/1 -/.5 -/.5 C4+E4/1 -/.5 -/.5 -/1 -/.5 -/.5 B3+D4/1 -/.5 -/1 E4+G4/1 -/1 -/1 -/1 -/1' },
      }, build: [['lead'], ['lead', 'bass'], ['lead', 'bass', 'harm']] },
  }

  
  
  const SYN = {
    beep:      { wave: 'square', freq: 880, oneShot: true, pat: [110] },
    beeps:     { wave: 'square', freq: 880, oneShot: true, pat: [90, 90, 90, 90, 90] },   
    ready:     { wave: 'sine',   seq: [[660, 140], [880, 260]], oneShot: true },           
    ding:      { wave: 'sine',   freq: 1046, oneShot: true, pat: [420] },
    klaxon:    { wave: 'sawtooth', freq: 620, freq2: 840, sweep: 1.6 },                     
    tone432:   { wave: 'sine',   freq: 432 },                                               
    solf528:   { wave: 'sine',   freq: 528 },                                               
    solf396:   { wave: 'sine',   freq: 396 },
    pulse432:  { wave: 'sine',   freq: 432, lfo: 0.5 },                                      
    pulse528:  { wave: 'sine',   freq: 528, lfo: 0.7 },

    
    
    grind:     { noise: { type: 'lowpass',  f0: 1400, f1: 180,  q: 1,  dur: 2.4, attack: 0.35, rumble: 42 } },  
    thud:      { noise: { type: 'lowpass',  f0: 500,  f1: 60,   q: 1,  dur: 0.6, attack: 0.01, rumble: 55 } },  
    hiss:      { noise: { type: 'highpass', f0: 1800, f1: 4200, q: 2,  dur: 1.5, attack: 0.25 } },              
    splash:    { noise: { type: 'bandpass', f0: 2600, f1: 400,  q: 1.2, dur: 0.9, attack: 0.008 } },            
    sand:      { noise: { type: 'bandpass', f0: 900,  f1: 300,  q: 0.7, dur: 3.0, attack: 0.8 } },              
    crumble:   { noise: { type: 'highpass', f0: 900,  f1: 2600, q: 1.5, dur: 1.1, attack: 0.02 } },             
    
    
    bray:      { wave: 'sawtooth', oneShot: true, seq: [[300, 90], [520, 200], [470, 160], [250, 320], [180, 260]] },  
    engine:    { noise: { type: 'lowpass',  f0: 260,  f1: 120,  q: 4,  dur: 1.6, attack: 0.05, rumble: 34 } },         
    crowd:     { noise: { type: 'bandpass', f0: 700,  f1: 500,  q: 0.5, dur: 2.6, attack: 1.1 } },                     
    coin:      { wave: 'triangle', oneShot: true, seq: [[1900, 60], [2600, 50], [2100, 90]] },                          

    
    
    
    
    
    bell:      { wave: 'triangle', oneShot: true, seq: [[1320, 900], [1980, 700]] },                                     
    river:     { noise: { type: 'bandpass', f0: 1500, f1: 1100, q: 0.9, dur: 3.4, attack: 1.4 } },                       
    birds:     { wave: 'sine', oneShot: true, seq: [[3100, 45], [3600, 35], [2800, 55], [3900, 30], [3200, 60]] },        
    footfall:  { noise: { type: 'lowpass',  f0: 900,  f1: 140,  q: 2,  dur: 0.22, attack: 0.004, rumble: 70 } },          
    highwind:  { noise: { type: 'highpass', f0: 2200, f1: 3400, q: 0.6, dur: 3.2, attack: 1.2 } },                        
    creak:     { wave: 'sawtooth', oneShot: true, seq: [[190, 220], [150, 300], [205, 180], [140, 380]] },                                      
    sweep432:  { wave: 'sine',   freq: 432, freq2: 440, sweep: 0.25, lfo: 0.4 },             
    
    
    
    
    
    
    
    
    
    bowl:      { bowl: true, base: 216, swell: 1.2, partials: [
                  { r: 1.00, g: 1.00, beat: 1.4 }, { r: 2.71, g: 0.40, beat: 2.7 },
                  { r: 5.43, g: 0.17, beat: 4.1 }, { r: 8.91, g: 0.06, beat: 6.3 }] },
    
    bowlrise:  { bowl: true, base: 216, swell: 9, partials: [
                  { r: 1.00, g: 1.00, beat: 1.2 }, { r: 2.71, g: 0.44, beat: 2.4 },
                  { r: 5.43, g: 0.20, beat: 3.8 }, { r: 8.91, g: 0.08, beat: 5.9 }] },
  }

  function stop() { const a = ctx(); live.forEach(n => { try { n.stop ? n.stop() : (n.gain && n.gain.setTargetAtTime(0.0001, a.currentTime, 0.05)) } catch (_) {} }); live = [] }

  
  function voice(a, master, s) {
    const o = a.createOscillator(); o.type = s.wave || 'sine'; o.frequency.value = s.freq || 440
    const g = a.createGain(); g.gain.value = 1
    o.connect(g); g.connect(master)
    if (s.freq2 && s.sweep) {   
      const lfo = a.createOscillator(), la = a.createGain()
      lfo.frequency.value = s.sweep; la.gain.value = Math.abs(s.freq2 - s.freq) / 2
      o.frequency.value = (s.freq + s.freq2) / 2
      lfo.connect(la); la.connect(o.frequency); lfo.start(); live.push(lfo)
    }
    if (s.lfo) {   
      const lfo = a.createOscillator(), la = a.createGain()
      lfo.frequency.value = s.lfo; la.gain.value = 0.45
      g.gain.value = 0.55
      lfo.connect(la); la.connect(g.gain); lfo.start(); live.push(lfo)
    }
    o.start(); live.push(o); return { o, g }
  }

  
  
  function setVol(a, master, opts) {
    const vol = opts.volume == null ? 0.22 : opts.volume
    if (opts.ramp) { master.gain.setValueAtTime(Math.min(0.03, vol), a.currentTime); master.gain.linearRampToValueAtTime(vol, a.currentTime + opts.ramp) }
    else master.gain.value = vol
  }
  function playSynth(name, opts) {
    const s = SYN[name] || SYN.beep, a = ctx(); if (a.state === 'suspended') a.resume()
    const master = a.createGain(); setVol(a, master, opts); master.connect(a.destination); live.push(master)
    if (s.oneShot) {   
      const fire = () => {
        let t = a.currentTime + 0.02
        const blip = (f, dur) => { const o = a.createOscillator(), g = a.createGain(); o.type = s.wave; o.frequency.value = f; o.connect(g); g.connect(master); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / 1000); o.start(t); o.stop(t + dur / 1000 + 0.02); t += dur / 1000 }
        if (s.seq) s.seq.forEach(([f, d]) => { blip(f, d); t += 0.04 })
        else s.pat.forEach((d, i) => { blip(s.freq, d); if (i < s.pat.length - 1) t += d / 1000 })
        return (t - a.currentTime) * 1000
      }
      const dur = fire()
      if (opts.loop) { const iv = setInterval(() => { if (a.state !== 'closed') fire() }, dur + 900); live.push({ stop: () => clearInterval(iv) }) }
      return
    }
    if (s.noise) return playNoise(a, master, s)   
    if (s.bowl) return playBowl(a, master, s)
    voice(a, master, s)   
  }

  
  
  
  
  
  
  
  let NOISEBUF = null, NOISECTX = null
  function noiseBuf(a) {
    if (NOISEBUF && NOISECTX === a) return NOISEBUF
    const n = a.sampleRate * 2, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
    NOISEBUF = b; NOISECTX = a; return b
  }
  
  
  
  
  function playNoise(a, master, s) {
    const c = s.noise, dur = c.dur || 1.2, t0 = a.currentTime + 0.02
    const src = a.createBufferSource(); src.buffer = noiseBuf(a); src.loop = true
    const bq = a.createBiquadFilter(); bq.type = c.type || 'lowpass'
    bq.frequency.setValueAtTime(c.f0 || 800, t0)
    bq.frequency.exponentialRampToValueAtTime(Math.max(40, c.f1 || c.f0 || 800), t0 + dur)
    if (c.q) bq.Q.value = c.q
    const g = a.createGain()
    const atk = c.attack == null ? 0.06 : c.attack
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(1, t0 + atk)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    src.connect(bq); bq.connect(g); g.connect(master)
    src.start(t0); src.stop(t0 + dur + 0.05); live.push(src)
    if (c.rumble) {   
      const o = a.createOscillator(); o.type = 'sine'; o.frequency.value = c.rumble
      const rg = a.createGain()
      rg.gain.setValueAtTime(0.0001, t0)
      rg.gain.exponentialRampToValueAtTime(0.7, t0 + 0.12)
      rg.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      o.connect(rg); rg.connect(master); o.start(t0); o.stop(t0 + dur + 0.05); live.push(o)
    }
  }

  
  
  
  function playBowl(a, master, s) {
    const base = s.base || 216, swell = s.swell || 1
    s.partials.forEach((p, i) => {
      const pg = a.createGain(); pg.gain.value = 0.0001; pg.connect(master); live.push(pg)
      const f = base * p.r
      ;[-p.beat / 2, p.beat / 2].forEach(d => {
        const o = a.createOscillator(); o.type = 'sine'; o.frequency.value = f + d
        o.connect(pg); o.start(); live.push(o)
      })
      const t0 = a.currentTime + i * swell * 0.16          
      const rise = Math.max(0.4, swell * (1 - i * 0.1))
      pg.gain.setValueAtTime(0.0001, t0)
      pg.gain.linearRampToValueAtTime(p.g * 0.5, t0 + rise)
    })
  }

  
  const parseLine = line => line.trim().split(/\s+/).map(tok => { const [ns, b] = tok.split('/'); return { freqs: ns.split('+').map(freq), dur: parseFloat(b) || 1 } })
  
  function note1(a, master, wave, f, t, dur, sustain) {
    const o = a.createOscillator(), g = a.createGain(); o.type = wave; o.frequency.value = f; o.connect(g); g.connect(master)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.4, t + 0.015)                                   
    g.gain.exponentialRampToValueAtTime(sustain ? 0.32 : 0.16, t + dur * (sustain ? 0.85 : 0.5))   
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.99)                           
    o.start(t); o.stop(t + dur + 0.02)
  }

  function play(name, opts) {
    opts = opts || {}; stop()
    if (SYN[name]) return playSynth(name, opts)
    
    const tune = MEL[name] || MEL.canon, beat = 60 / (tune.bpm || 100)
    const a = ctx(); if (a.state === 'suspended') a.resume()
    const master = a.createGain(); setVol(a, master, opts); master.connect(a.destination); live.push(master)
    const voices = {}; Object.keys(tune.voices).forEach(k => voices[k] = { wave: tune.voices[k].wave, evs: parseLine(tune.voices[k].line) })
    const build = tune.build || [Object.keys(tune.voices)]
    const cycle = Math.max.apply(null, Object.keys(voices).map(k => voices[k].evs.reduce((s, e) => s + e.dur, 0))) * beat
    let pass = 0
    const schedule = start => {
      (build[Math.min(pass, build.length - 1)]).forEach(k => {
        const v = voices[k]; let t = start
        v.evs.forEach(e => { e.freqs.forEach(f => { if (f > 0) note1(a, master, v.wave, f, t, e.dur * beat, k !== 'lead' && k !== 'motif' && (tune.sustain || k === 'chords' || k === 'harm')) }); t += e.dur * beat })
      })
    }
    let t0 = a.currentTime + 0.06
    schedule(t0)
    if (opts.loop) { const iv = setInterval(() => { if (a.state === 'closed') return; if (a.currentTime > t0 + cycle - 0.35) { t0 += cycle; pass++; schedule(t0) } }, 90); live.push({ stop: () => clearInterval(iv) }) }
  }

  
  window.CHIPTUNE = {
    play, stop,
    GROUPS: {
      alerts:   [['beep', 'single beep'], ['beeps', 'beep beep beep'], ['ready', 'get-ready lift'], ['ding', 'ding']],
      holds:    [['klaxon', 'klaxon'], ['tone432', '432 Hz steady'], ['solf528', '528 Hz (solfeggio)'], ['solf396', '396 Hz (solfeggio)'], ['pulse432', '432 pulsing'], ['pulse528', '528 pulsing'], ['sweep432', '440↔432 wave'], ['bowl', 'singing bowl'], ['bowlrise', 'singing bowl (slow rise)']],
      melodies: [['korobeiniki', 'russian folk (8-bit)'], ['canon', 'canon in D'], ['carol', 'carol of the bells']],
      
      world:    [['grind', 'stone on stone'], ['thud', 'heavy landing'], ['hiss', 'snake'], ['splash', 'water'], ['sand', 'wind over dunes'], ['crumble', 'crumbling to dust'],
                 ['bray', 'donkey'], ['engine', 'motor idling'], ['crowd', 'a market'], ['coin', 'coin in a bowl'],
                 ['bell', 'a struck bell'], ['river', 'moving water'], ['birds', 'birds'], ['footfall', 'a footfall'], ['highwind', 'high thin wind'], ['creak', 'old timber']],
    },
  }
})()
