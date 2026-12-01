






































































(function () {
  if (window.OZ_CLIMATE) return
  const KEY = 'toto_climate_log', CAP = 1000   
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch (_) { return [] } }
  const save = l => { try { localStorage.setItem(KEY, JSON.stringify(l.slice(-CAP))) } catch (_) {} }

  
  
  
  
  
  function log(src) {
    const c = window.OZ_CLOCK
    const wx  = (c && c.weather()) || null
    const air = (c && c.air && c.air()) || null
    let loc = null
    try {
      const g = JSON.parse(localStorage.getItem('oz_geo_manual') || localStorage.getItem('oz_geo') || 'null')
      if (g && g.lat != null) loc = { lat: g.lat, lon: g.lon }   
    } catch (_) {}
    const e = {
      t: Date.now(),                                        
      when: (c && c.now()) || new Date().toLocaleString(),  
      src: src || 'human',                                  
      loc,
      now: wx  ? { temp: wx.temp, code: wx.code, desc: wx.desc, humidity: wx.humidity, wind: wx.wind, pressure: wx.pressure, vis: wx.vis } : null,
      air: air ? { uv: air.uv, aqi: air.aqi, pm25: air.pm25, pm10: air.pm10, ozone: air.ozone } : null,
    }
    const l = load(); l.push(e); save(l); return e
  }

  
  
  
  const federated = () => load().map(e => ({ loc: e.loc, t: e.t, now: e.now, air: e.air })).filter(e => e.loc && (e.now || e.air))
  const feed  = () => load()           
  const clear = () => save([])

  
  
  
  
  
  const DKEY = 'toto_climate_daily', DCAP = 5500
  const loadDaily = () => { try { return JSON.parse(localStorage.getItem(DKEY) || '{}') } catch (_) { return {} } }
  function rollUp(e) {
    if (!e || !(e.now || e.air)) return
    const day = new Date(e.t).toISOString().slice(0, 10)   
    const d = loadDaily()
    const r = d[day] || { day, n: 0 }
    const n = e.now || {}, a = e.air || {}
    const hi = (k, v) => { if (v != null && (r[k] == null || v > r[k])) r[k] = v }
    const lo = (k, v) => { if (v != null && (r[k] == null || v < r[k])) r[k] = v }
    hi('tmax', n.temp); lo('tmin', n.temp)
    hi('hmax', n.humidity); hi('wmax', n.wind); lo('pmin', n.pressure)   
    hi('uvmax', a.uv); hi('aqimax', a.aqi)
    if (n.precip != null) r.precip = Math.max(r.precip || 0, n.precip)   
    r.n++
    d[day] = r
    
    const keys = Object.keys(d).sort()
    while (keys.length > DCAP) { delete d[keys.shift()] }
    try { localStorage.setItem(DKEY, JSON.stringify(d)) } catch (_) {}
  }
  const _log = log
  log = function (src) { const e = _log(src); try { rollUp(e) } catch (_) {} return e }   
  const daily = () => { const d = loadDaily(); return Object.keys(d).sort().map(k => d[k]) }   

  
  
  
  let lastAuto = 0
  function autoTick() {
    if (Date.now() - lastAuto < 14 * 60000) return   
    try { if (window.OZ_CLOCK && window.OZ_CLOCK.weather && window.OZ_CLOCK.weather()) { lastAuto = Date.now(); log('auto') } } catch (_) {}
  }
  setTimeout(autoTick, 60000)               
  setInterval(autoTick, 15 * 60000)         

  window.OZ_CLIMATE = { log, feed, federated, clear, daily, rollUp }
})()
