




































































(function () {
  if (window.OZ_CLOCK) return

  
  
  
  
  
  
  const GEO_KEY = 'oz_geo', GEO_TTL = 864e5, SLC = { lat: 40.76, lon: -111.89 }
  let geoP = null
  function geo() {
    if (window.ozBeta === true) { try { const m = JSON.parse(localStorage.getItem('oz_geo_manual') || 'null'); if (m && m.lat != null) return Promise.resolve({ lat: m.lat, lon: m.lon }) } catch (_) {} return Promise.resolve(null) }   
    
    try { const m = JSON.parse(localStorage.getItem('oz_geo_manual') || 'null'); if (m && m.lat != null) return Promise.resolve({ lat: m.lat, lon: m.lon }) } catch (_) {}
    try { const c = JSON.parse(localStorage.getItem(GEO_KEY) || 'null'); if (c && Date.now() - c.ts < GEO_TTL) return Promise.resolve({ lat: c.lat, lon: c.lon }) } catch (_) {}
    if (!geoP) geoP = (async () => {
      try {
        const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 2000)
        const r = await fetch('https://ip-api.com/json/', { signal: ctrl.signal }); clearTimeout(t)
        if (r.ok) { const g = await r.json(); if (g.lat) localStorage.setItem(GEO_KEY, JSON.stringify({ lat: g.lat, lon: g.lon, ts: Date.now() })) }
      } catch (_) {}
    })().finally(() => { geoP = null })
    return Promise.resolve(SLC)   
  }

  
  const WX_ICON = { 0:'☀️',1:'🌤',2:'⛅',3:'☁️',45:'🌫',48:'🌫',51:'🌦',53:'🌦',55:'🌧',61:'🌧',63:'🌧',65:'🌧',71:'🌨',73:'🌨',75:'❄️',80:'🌦',81:'🌧',82:'⛈',95:'⛈',96:'⛈',99:'⛈' }
  const WX_DESC = { 0:'Clear',1:'Mostly Clear',2:'Partly Cloudy',3:'Overcast',45:'Foggy',48:'Icy Fog',51:'Light Drizzle',53:'Drizzle',55:'Heavy Drizzle',61:'Light Rain',63:'Rain',65:'Heavy Rain',71:'Light Snow',73:'Snow',75:'Heavy Snow',80:'Showers',81:'Rain Showers',82:'Violent Showers',95:'Thunderstorm',96:'Thunderstorm',99:'Thunderstorm' }

  
  const cache = { wx: null, forecast: null, air: null, sun: null, ts: 0 }

  async function refresh() {
    
    const g = await geo(); if (!g) return
    const { lat, lon } = g
    const rt = Math.round
    
    try {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
        + `&current=temperature_2m,weathercode,apparent_temperature,relative_humidity_2m,windspeed_10m,surface_pressure`
        + `&hourly=visibility`   
        + `&daily=weathercode,temperature_2m_max,temperature_2m_min,sunrise,sunset`
        + `&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=8`
      const d = await (await fetch(u)).json(), c = d.current
      let vis = null; try { const h = d.hourly, i = h.time.findIndex(t => t >= c.time); vis = h.visibility[i > 0 ? i - 1 : 0] } catch (_) {}
      cache.wx = { temp: rt(c.temperature_2m), code: c.weathercode, icon: WX_ICON[c.weathercode] || '⛅', desc: WX_DESC[c.weathercode] || '', feels: rt(c.apparent_temperature), humidity: rt(c.relative_humidity_2m), wind: rt(c.windspeed_10m), pressure: rt(c.surface_pressure), vis: vis != null ? rt(vis) : null }
      cache.forecast = d.daily.time.map((iso, i) => ({ date: iso, code: d.daily.weathercode[i], hi: rt(d.daily.temperature_2m_max[i]), lo: rt(d.daily.temperature_2m_min[i]), icon: WX_ICON[d.daily.weathercode[i]] || '⛅' }))
      cache.sun = { sunrise: d.daily.sunrise && d.daily.sunrise[0], sunset: d.daily.sunset && d.daily.sunset[0] }
    } catch (_) {}
    
    
    try {
      const u = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}`
        + `&current=us_aqi,pm2_5,pm10,ozone,uv_index,grass_pollen,birch_pollen,ragweed_pollen&timezone=auto`
      const d = await (await fetch(u)).json(), c = d.current
      cache.air = {
        aqi: rt(c.us_aqi), pm25: c.pm2_5, pm10: c.pm10, ozone: c.ozone, uv: c.uv_index, band: aqiBand(c.us_aqi),
        pollen: { grass: c.grass_pollen, birch: c.birch_pollen, ragweed: c.ragweed_pollen },
      }
    } catch (_) {}
    cache.ts = Date.now()
  }
  function aqiBand(a) { return a == null ? '—' : a <= 50 ? 'Good' : a <= 100 ? 'Moderate' : a <= 150 ? 'Unhealthy for sensitive' : a <= 200 ? 'Unhealthy' : a <= 300 ? 'Very Unhealthy' : 'Hazardous' }

  
  function moon(date) {
    const d = date || new Date()
    const SYN = 29.530588853, NEW0 = Date.UTC(2000, 0, 6, 18, 14)   
    const age = ((((d.getTime() - NEW0) / 864e5) % SYN) + SYN) % SYN
    const frac = age / SYN
    const names = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent']
    const icons = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘']
    const i = Math.round(frac * 8) % 8
    return { phase: names[i], icon: icons[i], age: Math.round(age * 10) / 10, illumination: Math.round((1 - Math.cos(frac * 2 * Math.PI)) / 2 * 100) }
  }

  
  function now() {
    
    
    
    
    return new Date().toLocaleString(undefined, { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' local'
  }

  window.OZ_CLOCK = {
    now, geo, moon,
    weather:  () => cache.wx,
    forecast: () => cache.forecast,
    air:      () => cache.air,
    sun:      () => cache.sun,
    
    all() { return { time: now(), weather: cache.wx, air: cache.air, sun: cache.sun, moon: moon(), forecast: cache.forecast } },
    refresh,
  }

  refresh()
  setInterval(refresh, 10 * 60 * 1000)
})()
