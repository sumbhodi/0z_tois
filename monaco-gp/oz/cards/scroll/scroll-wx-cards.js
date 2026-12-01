

















































































;(function () {
  'use strict'
  const B = 'shell/icons/'
  const rt = v => v != null ? Math.round(v) : '—'
  const r1 = v => v != null ? Math.round(v * 10) / 10 : '—'
  const row = (k, v) => `<div class="wx-detail-row"><span class="wx-detail-key">${k}</span><span class="wx-detail-val">${v}</span></div>`
  const uvLabel = v => v <= 2 ? 'Low' : v <= 5 ? 'Moderate' : v <= 7 ? 'High' : v <= 10 ? 'Very High' : 'Extreme'
  const aqiLabel = v => v <= 50 ? 'Good' : v <= 100 ? 'Moderate' : v <= 150 ? 'Unhealthy for sensitive' : v <= 200 ? 'Unhealthy' : v <= 300 ? 'Very unhealthy' : 'Hazardous'
  const wd = d => { if (d == null) return ''; const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']; return dirs[Math.round(d / 45) % 8] }
  const WX_DESC = { 0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Icy fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 56: 'Freezing drizzle', 57: 'Freezing drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains', 80: 'Rain showers', 81: 'Rain showers', 82: 'Heavy showers', 85: 'Snow showers', 86: 'Snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm' }

  
  function condPng(code, prob) {
    const dec = (p, lo, hi) => Math.max(lo, Math.min(hi, Math.round((p == null ? 30 : p) / 10) * 10))
    let f = null
    if (code === 0) f = 'uv.png'
    else if (code === 1) f = 'wx/mainly-clear.png'
    else if (code === 2) f = 'wx/partly.png'
    else if (code === 3) f = 'wx/overcast.png'
    else if (code === 45 || code === 48) f = 'wx/fog.png'
    else if (code === 51 || code === 53 || code === 80) f = 'wx/partly-rain-' + dec(prob, 10, 50) + '.png'
    else if (code === 55 || code === 61 || code === 63 || code === 81) f = 'wx/overcast-rain-' + dec(prob, 10, 100) + '.png'
    else if (code === 65 || code === 82) f = 'wx/raining-now.png'
    else if (code === 75 || code === 86) f = 'wx/snowing-now.png'
    else if ([56, 57, 66, 67, 71, 73, 77, 85].indexOf(code) > -1) f = 'wx/snow-' + dec(prob, 10, 100) + '.png'
    else if (code === 95) f = 'wx/storm.png'
    else if (code === 96 || code === 99) f = 'wx/storm-rain.png'
    return f ? B + f : null
  }
  function metricPng(w, d) {
    d = d || {}
    const dec = p => Math.max(10, Math.min(100, Math.round(p / 10) * 10))
    const MOON = ['moon-new.png', 'moon-waxcres.png', 'moon-firstq.png', 'moon-waxgib.png', 'moon-full.png', 'moon-wangib.png', 'moon-lastq.png', 'moon-wancres.png']
    switch (w) {
      case 'weather': return condPng(d.code, d.rain)
      case 'feels': return condPng(d.code, d.rain)   
      case 'humidity': return B + 'wx/humidity.png'
      case 'dewpoint': return B + 'wx/dewpoint.png'
      case 'uv': case 'uv-peak': return B + 'uv.png'
      case 'rain': return d.rain > 0 ? B + 'wx/overcast-rain-' + dec(d.rain) + '.png' : B + 'wx/overcast.png'
      case 'pressure': return d.pressure == null ? B + 'wx/pressure-mid.png' : d.pressure > 1020 ? B + 'wx/pressure-high.png' : d.pressure < 1000 ? B + 'wx/pressure-low.png' : B + 'wx/pressure-mid.png'
      case 'wind': case 'gusts': return B + 'wx/windsock.png'
      case 'cloudcover': return d.cloudcover == null ? B + 'wx/partly.png' : d.cloudcover < 10 ? B + 'wx/mainly-clear.png' : d.cloudcover < 30 ? B + 'wx/partly.png' : d.cloudcover < 70 ? B + 'wx/mostly-cloudy.png' : B + 'wx/overcast.png'
      case 'ozone': return B + 'wx/ozone.png'
      case 'aqi': return B + 'wx/lungs.png'
      case 'visibility': return B + 'wx/eyeball.png'
      case 'dust': return B + 'wx/dust.png'
      case 'pm25': return d.pm25 == null ? B + 'wx/pm25-med.png' : d.pm25 < 12 ? B + 'wx/pm25-light.png' : d.pm25 < 35 ? B + 'wx/pm25-low.png' : d.pm25 < 55 ? B + 'wx/pm25-med.png' : d.pm25 < 150 ? B + 'wx/pm25-high.png' : B + 'wx/pm25-heavy.png'
      case 'pm10': return d.pm10 == null ? B + 'wx/pm10-med.png' : d.pm10 < 54 ? B + 'wx/pm10-light.png' : d.pm10 < 154 ? B + 'wx/pm10-low.png' : d.pm10 < 254 ? B + 'wx/pm10-med.png' : d.pm10 < 354 ? B + 'wx/pm10-high.png' : B + 'wx/pm10-heavy.png'
      case 'solar': return B + 'sun.png'
      case 'moon-phase': case 'lunar': {
        const days = (Date.now() - new Date('2000-01-06').getTime()) / 86400000
        return B + MOON[Math.round((days % 29.53) / 29.53 * 8) % 8]
      }
    }
    return null
  }

  
  
  const g = (inner, o) => `<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true"${o || ''}>${inner}</svg>`
  const GL = {
    sun: g('<circle cx="12" cy="12" r="5" fill="currentColor"/><g stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M19.8 4.2l-2.1 2.1M6.3 17.7l-2.1 2.1"/></g>'),
    partly: g('<circle cx="8.5" cy="7.8" r="3.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M8.5 1.6v1.9M1.6 7.8h1.9M3.7 3l1.3 1.3M13.3 3l-1.3 1.3"/></g><path fill="currentColor" d="M8.9 20.4a4.2 4.2 0 0 1-.5-8.36A5.5 5.5 0 0 1 18.8 11.3 3.7 3.7 0 0 1 18.4 20.4H8.9z"/>'),
    cloud: g('<path fill="currentColor" d="M6.6 19a4.6 4.6 0 0 1-.5-9.17A6.1 6.1 0 0 1 17.9 8.4 4.1 4.1 0 0 1 17.6 19H6.6z"/>'),
    fog: g('<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 8.5h13M3 12.5h18M6 16.5h13M4 20.5h9"/></g>'),
    rain: g('<path fill="currentColor" d="M6.6 15.2a4.6 4.6 0 0 1-.5-9.17A6.1 6.1 0 0 1 17.9 4.6 4.1 4.1 0 0 1 17.6 15.2H6.6z"/><g stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M8 17.8l-1.2 3M12 17.8l-1.2 3M16 17.8l-1.2 3"/></g>'),
    snow: g('<path fill="currentColor" d="M6.6 15.2a4.6 4.6 0 0 1-.5-9.17A6.1 6.1 0 0 1 17.9 4.6 4.1 4.1 0 0 1 17.6 15.2H6.6z"/><g fill="currentColor"><circle cx="8" cy="19.4" r="1.15"/><circle cx="12" cy="20.9" r="1.15"/><circle cx="16" cy="19.4" r="1.15"/></g>'),
    storm: g('<path fill="currentColor" d="M6.6 14.8a4.6 4.6 0 0 1-.5-9.17A6.1 6.1 0 0 1 17.9 4.2 4.1 4.1 0 0 1 17.6 14.8H6.6z"/><path fill="currentColor" d="M12.7 15.2l-3.4 4.4H12l-1 3.4 4.4-5.2H12.5l1.1-2.4z"/>'),
    thermo: g('<path fill="none" stroke="currentColor" stroke-width="1.7" d="M12 4.5a2 2 0 0 1 2 2v7.2a3.6 3.6 0 1 1-4 0V6.5a2 2 0 0 1 2-2z"/><circle cx="12" cy="17.4" r="2.1" fill="currentColor"/><path stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M12 9v6.5"/>'),
    drop: g('<path fill="currentColor" d="M12 3.2c3.2 4 5.4 6.9 5.4 9.8a5.4 5.4 0 0 1-10.8 0c0-2.9 2.2-5.8 5.4-9.8z"/>'),
    drops: g('<path fill="currentColor" d="M8.5 4.5c2.3 3 3.9 5 3.9 7a3.9 3.9 0 0 1-7.8 0c0-2 1.6-4 3.9-7z" opacity=".55"/><path fill="currentColor" d="M15.5 9c1.8 2.3 3 3.8 3 5.3a3 3 0 0 1-6 0c0-1.5 1.2-3 3-5.3z"/>'),
    wind: g('<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 8.5h11a2.4 2.4 0 1 0-2.4-2.4"/><path d="M3 12.5h15a2.6 2.6 0 1 1-2.6 2.6"/><path d="M3 16.5h8.5a2.2 2.2 0 1 1-2.2 2.2"/></g>'),
    gauge: g('<path fill="none" stroke="currentColor" stroke-width="1.7" d="M4 15a8 8 0 1 1 16 0"/><path stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M12 14.5l4-4"/><circle cx="12" cy="15" r="1.6" fill="currentColor"/>'),
    eye: g('<path fill="none" stroke="currentColor" stroke-width="1.7" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3" fill="currentColor"/>'),
    lungs: g('<path fill="none" stroke="currentColor" stroke-width="1.6" d="M12 3v8"/><path fill="currentColor" d="M9.5 10.5c0 3-.3 6-2.7 8.2-1.6 1.4-3.3.5-3.3-1.4 0-3 .8-6.3 3-8.3 1.5-1.3 3-.9 3 1.5zM14.5 10.5c0 3 .3 6 2.7 8.2 1.6 1.4 3.3.5 3.3-1.4 0-3-.8-6.3-3-8.3-1.5-1.3-3-.9-3 1.5z"/>'),
    moon: g('<path fill="currentColor" d="M15.5 3a8 8 0 1 0 5.5 12.3A7 7 0 0 1 15.5 3z"/>'),
    dust: g('<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 9h13M3 13h17M3 17h11"/></g><g fill="currentColor"><circle cx="19" cy="9" r="1.1"/><circle cx="17" cy="17" r="1.1"/></g>'),
  }
  const condGlyph = code => {
    const c = +code
    const k = (c === 0 || c === 1) ? 'sun' : c === 2 ? 'partly' : c === 3 ? 'cloud' : (c === 45 || c === 48) ? 'fog'
      : ((c >= 71 && c <= 77) || c === 85 || c === 86) ? 'snow' : (c >= 95) ? 'storm'
      : ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) ? 'rain' : 'cloud'
    return GL[k]
  }
  const metricGlyph = (w, d) => {
    switch (w) {
      case 'weather': case 'cloudcover': return condGlyph(d.code)
      case 'feels': return GL.thermo
      case 'humidity': return GL.drop
      case 'dewpoint': return GL.drops
      case 'wind': case 'gusts': return GL.wind
      case 'rain': return GL.rain
      case 'pressure': return GL.gauge
      case 'uv': case 'uv-peak': case 'solar': return GL.sun
      case 'visibility': return GL.eye
      case 'aqi': case 'pm25': case 'pm10': case 'ozone': return GL.lungs
      case 'dust': return GL.dust
      case 'moon-phase': case 'lunar': return GL.moon
      case 'snow-depth': return GL.snow
    }
    return GL.cloud
  }

  
  function skinFamily() {
    try { const r = document.documentElement.dataset.reg; if (r) return r } catch (_) {}
    try { const s = (window.parent && window.parent.document && window.parent.document.documentElement.dataset.skin) || localStorage.getItem('toto_skin'); return s === 'corporate' ? 'corp' : (s || 'oz') } catch (_) { return 'oz' }
  }
  
  
  
  
  function playful(fam) {
    try { const t = window.parent && window.parent.skinTier; if (typeof t === 'function') { const tier = t(fam); return tier === 'fantasy' || tier === 'orange' } } catch (_) {}   
    return playful(fam) || fam === 'orange'
  }
  function icon(w, d) {
    const fam = skinFamily()
    if (playful(fam)) {
      const p = metricPng(w, d || {})
      if (p) return `<img class="sf-wxc-png" src="${p}" alt="" onerror="this.remove()">`
    }
    return metricGlyph(w, d || {})
  }
  
  function condIcon(code, prob) {
    const fam = skinFamily()
    if (playful(fam)) { const p = condPng(+code, prob); if (p) return `<img class="sf-wxc-png" src="${p}" alt="" onerror="this.remove()">` }
    return condGlyph(code)
  }

  
  function card(w, d) {
    d = d || {}
    if (w === 'weather') {
      const sky = d.cloudcover != null ? (d.cloudcover < 10 ? 'Clear sky' : d.cloudcover < 30 ? 'Mostly clear' : d.cloudcover < 70 ? 'Partly cloudy' : 'Overcast') : ''
      const vismi = d.visibility != null ? Math.round(d.visibility / 1609) : null
      return {
        value: d.temp != null ? rt(d.temp) + '°' : '—', label: 'now', sub: (WX_DESC[d.code] || '').toLowerCase(),
        detail: row('condition', WX_DESC[d.code] || '—') + row('temperature', d.temp != null ? rt(d.temp) + '°F' : '—') + row('feels like', d.feels != null ? rt(d.feels) + '°F' : '—') + row('humidity', d.humidity != null ? rt(d.humidity) + '%' : '—') + row('dewpoint', d.dewpoint != null ? rt(d.dewpoint) + '°F' : '—') + row('cloud cover', d.cloudcover != null ? rt(d.cloudcover) + '%' : '—') + row('visibility', vismi != null ? vismi + ' mi' : '—') + row('wind', d.wind != null ? rt(d.wind) + ' mph ' + wd(d.windDir) : '—') + row('gusts', d.windGusts != null ? rt(d.windGusts) + ' mph' : '—') + row('rain chance', d.rain != null ? d.rain + '%' : '—'),
        prose: `Feels like ${rt(d.feels)}°. ${sky}${vismi != null ? '. Visibility ' + vismi + ' mi' : ''}. ${d.isDay ? 'Daytime' : 'Nighttime'}.`,
      }
    }
    if (w === 'feels') {
      const diff = d.feels != null && d.temp != null ? d.feels - d.temp : null
      const diffRt = diff != null ? Math.round(Math.abs(diff)) : 0
      const why = diff == null ? '' : diff < -3 ? `Wind and humidity make it ${diffRt}° cooler than the thermometer.` : diff > 3 ? `Humidity makes it ${diffRt}° warmer than the thermometer.` : 'Feels close to the actual temperature.'
      const diffStr = diff != null ? (diff > 0 ? '+' : '') + Math.round(diff) + '°' : '—'
      return { value: d.feels != null ? rt(d.feels) + '°' : '—', label: 'feels like', sub: diff != null ? diffStr + ' from actual' : '', prose: why, detail: row('feels like', d.feels != null ? rt(d.feels) + '°F' : '—') + row('actual temp', d.temp != null ? rt(d.temp) + '°F' : '—') + row('difference', diffStr), tutorial: ['the thermometer reads air temperature — your body reads heat transfer, not the same number', '<strong>wind</strong> strips the warm layer your body builds; cold feels colder', '<strong>humidity</strong> slows sweat; hot feels hotter'] }
    }
    if (w === 'humidity') {
      const h = d.humidity, comfort = h == null ? '—' : h < 30 ? 'Dry' : h < 50 ? 'Comfortable' : h < 60 ? 'Moderate' : 'Humid'
      const note = h == null ? '—' : h < 30 ? 'static, dry skin, irritated sinuses' : h < 50 ? 'ideal range for most people' : h < 60 ? 'noticeable but tolerable' : 'sweat stops working, heat feels worse'
      return { value: h != null ? rt(h) + '%' : '—', label: 'humidity', sub: comfort.toLowerCase(), detail: row('humidity', h != null ? rt(h) + '%' : '—') + row('comfort level', comfort) + row('note', note), tutorial: ['relative humidity — how much water the air holds vs. how much it can', '<strong>30–50%</strong> ideal · <strong>below 30%</strong> dry, static, cracked lips · <strong>above 60%</strong> humid, sweat stops working'] }
    }
    if (w === 'dewpoint') {
      const dp = d.dewpoint
      const feel = dp == null ? '—' : dp < 35 ? 'Very dry — static, cracked lips' : dp < 45 ? 'Dry and crisp' : dp < 55 ? 'Comfortable' : dp < 60 ? 'Noticeable moisture' : dp < 65 ? 'Sticky — most people uncomfortable' : dp < 70 ? 'Oppressive' : 'Tropical. Sweating gives no relief.'
      const fog = dp != null && d.temp != null ? (Math.abs(dp - d.temp) < 4 ? 'Possible — air near saturation' : dp >= d.temp ? 'Likely — air at or past dew point' : 'Unlikely') : '—'
      return { value: dp != null ? rt(dp) + '°' : '—', label: 'dew point', sub: dp != null ? (dp < 45 ? 'dry' : dp < 55 ? 'comfortable' : dp < 65 ? 'sticky' : 'oppressive') : '', detail: row('dew point', dp != null ? rt(dp) + '°F' : '—') + row('how it feels', feel) + row('fog / dew risk', fog), tutorial: ['unlike humidity %, dew point stays fixed as temp rises — your body always feels the dew point', '<strong>fog</strong> forms when dew point and temp are within ~4°F'] }
    }
    if (w === 'wind') {
      const b = d.wind == null ? '—' : d.wind < 1 ? 'Calm' : d.wind < 4 ? 'Light air' : d.wind < 8 ? 'Light breeze' : d.wind < 13 ? 'Gentle breeze' : d.wind < 19 ? 'Moderate breeze' : d.wind < 25 ? 'Fresh breeze' : 'Strong breeze'
      return { value: d.wind != null ? rt(d.wind) + '<small> mph</small>' : '—', label: 'wind', sub: b.toLowerCase(), detail: row('wind speed', d.wind != null ? rt(d.wind) + ' mph' : '—') + row('direction', wd(d.windDir)) + row('description', b), tutorial: ['Beaufort: 0 Calm → 6 Strong breeze → 12 Hurricane', 'wind chill only below ~50°F — above that, wind just refreshes'] }
    }
    if (w === 'gusts') return { value: d.windGusts != null ? rt(d.windGusts) + '<small> mph</small>' : '—', label: 'gusts', detail: row('gust speed', d.windGusts != null ? rt(d.windGusts) + ' mph' : '—') + row('sustained', d.wind != null ? rt(d.wind) + ' mph' : '—') + row('direction', wd(d.windDir)) }
    if (w === 'rain') return { value: d.rain != null ? d.rain + '%' : '—', label: 'rain', detail: row('rain chance today', d.rain != null ? d.rain + '%' : '—') + row('precip total', d.precipSum != null ? r1(d.precipSum) + ' in' : '—') }
    if (w === 'pressure') {
      const trend = d.pressure == null ? '—' : d.pressure > 1020 ? 'High — stable, clear likely' : d.pressure < 1000 ? 'Low — unsettled, possible storms' : 'Normal range'
      return { value: d.pressure != null ? rt(d.pressure) + '<small> hPa</small>' : '—', label: 'pressure', sub: trend.split(' —')[0].toLowerCase(), detail: row('pressure', d.pressure != null ? rt(d.pressure) + ' hPa' : '—') + row('trend', trend), tutorial: ['<strong>high</strong> stable, clear · <strong>low</strong> unsettled, storms · <strong>falling</strong> weather about to change'] }
    }
    if (w === 'cloudcover') {
      const sky = d.cloudcover != null ? (d.cloudcover < 10 ? 'Clear sky' : d.cloudcover < 30 ? 'Mostly clear' : d.cloudcover < 70 ? 'Partly cloudy' : 'Overcast') : '—'
      return { value: d.cloudcover != null ? rt(d.cloudcover) + '%' : '—', label: 'cloud cover', sub: sky.toLowerCase(), detail: row('cloud cover', d.cloudcover != null ? rt(d.cloudcover) + '%' : '—') + row('description', sky) }
    }
    if (w === 'visibility') {
      const mi = d.visibility != null ? Math.round(d.visibility / 1609) : null
      return { value: mi != null ? mi + '<small> mi</small>' : '—', label: 'visibility', detail: row('visibility', mi != null ? mi + ' mi' : '—') + row('in meters', d.visibility != null ? rt(d.visibility) + ' m' : '—') }
    }
    if (w === 'uv') {
      const lbl = d.uv != null ? uvLabel(d.uv) : '—'
      return { value: d.uv != null ? String(rt(d.uv)) : '—', label: 'uv index', sub: lbl.toLowerCase(), detail: row('UV index', d.uv != null ? String(rt(d.uv)) : '—') + row('level', lbl), tutorial: ['<strong>0–2</strong> Low · <strong>3–5</strong> Moderate, sunscreen · <strong>6–7</strong> High, limit midday · <strong>8+</strong> Very High, cover up'] }
    }
    if (w === 'uv-peak') {
      const lbl = d.uvPeakVal != null ? uvLabel(d.uvPeakVal) : '—'
      return { value: d.uvPeakVal != null ? String(rt(d.uvPeakVal)) : '—', label: 'uv peak', sub: d.uvPeakHour ? 'at ' + d.uvPeakHour : lbl.toLowerCase(), detail: row('peak UV today', d.uvPeakVal != null ? String(rt(d.uvPeakVal)) : '—') + row('peak time', d.uvPeakHour || 'around midday') + row('level', lbl), tutorial: ['UV is strongest around solar noon — plan your cover for the peak window, not the whole day'] }
    }
    if (w === 'solar') return { value: d.sunrise || '—', label: 'sunrise', sub: d.sunset ? 'sets ' + d.sunset : '', detail: row('sunrise', d.sunrise || '—') + row('sunset', d.sunset || '—') + row('daylight', d.dayLen || '—') }
    if (w === 'lunar') { if (!d.moonRise && !d.moonSet) return null; return { value: d.moonRise || '—', label: 'moonrise', sub: d.moonSet ? 'sets ' + d.moonSet : '', detail: row('moonrise', d.moonRise || '—') + row('moonset', d.moonSet || '—') } }
    if (w === 'moon-phase') {
      const NAMES = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent']
      const days = (Date.now() - new Date('2000-01-06').getTime()) / 86400000
      const idx = Math.round((days % 29.53) / 29.53 * 8) % 8, pct = Math.round((days % 29.53) / 29.53 * 100), left = Math.round(29.53 - (days % 29.53))
      return { value: NAMES[idx], label: 'moon', sub: pct + '% through cycle', detail: row('phase', NAMES[idx]) + row('cycle progress', pct + '%') + row('days to new moon', left + ' days') + row('lunar cycle', '29.53 days') }
    }
    if (w === 'aqi') {
      const lbl = d.aqi != null ? aqiLabel(d.aqi) : '—'
      return { value: d.aqi != null ? String(rt(d.aqi)) : '—', label: 'air quality', sub: lbl.toLowerCase(), detail: row('US AQI', d.aqi != null ? String(rt(d.aqi)) : '—') + row('level', lbl) + row('EU AQI', d.aqiEU != null ? String(rt(d.aqiEU)) : '—'), tutorial: ['<strong>0–50</strong> Good · <strong>51–100</strong> Moderate · <strong>101–150</strong> Unhealthy for sensitive · <strong>151+</strong> Unhealthy for all'] }
    }
    if (w === 'pm25') return { value: d.pm25 != null ? r1(d.pm25) + '<small> µg</small>' : '—', label: 'PM 2.5', detail: row('PM 2.5', d.pm25 != null ? r1(d.pm25) + ' µg/m³' : '—') + row('safe limit', '12 µg/m³ (annual EPA)'), tutorial: ['fine particles that reach deep into the lungs — the biggest health risk of common air pollutants'] }
    if (w === 'pm10') return { value: d.pm10 != null ? r1(d.pm10) + '<small> µg</small>' : '—', label: 'PM 10', detail: row('PM 10', d.pm10 != null ? r1(d.pm10) + ' µg/m³' : '—') + row('safe limit', '50 µg/m³ (daily EPA)') }
    if (w === 'ozone') return { value: d.ozone != null ? rt(d.ozone) + '<small> µg</small>' : '—', label: 'ozone', detail: row('ozone', d.ozone != null ? rt(d.ozone) + ' µg/m³' : '—') }
    if (w === 'dust') return { value: d.dust != null ? rt(d.dust) + '<small> µg</small>' : '—', label: 'dust', detail: row('dust', d.dust != null ? rt(d.dust) + ' µg/m³' : '—') }
    if (w === 'snow-depth') { if (d.snowNow == null || rt(d.snowNow) <= 0) return null; return { value: rt(d.snowNow) + '"', label: 'snow depth', detail: row('snow depth', rt(d.snowNow) + '"') } }
    return null
  }

  
  
  
  const ALL = ['weather', 'feels', 'wind', 'gusts', 'humidity', 'dewpoint', 'rain', 'pressure', 'cloudcover', 'visibility', 'uv', 'uv-peak', 'solar', 'lunar', 'moon-phase', 'snow-depth', 'aqi', 'pm25', 'pm10', 'ozone', 'dust']
  const DEFAULT_ROW = ['weather', 'feels', 'wind', 'humidity', 'rain', 'uv', 'solar']   
  const LABELS = { weather: 'now', feels: 'feels like', wind: 'wind', gusts: 'gusts', humidity: 'humidity', dewpoint: 'dew point', rain: 'rain', pressure: 'pressure', cloudcover: 'cloud cover', visibility: 'visibility', uv: 'uv index', 'uv-peak': 'uv peak', solar: 'sunrise · set', lunar: 'moonrise · set', 'moon-phase': 'moon phase', 'snow-depth': 'snow depth', aqi: 'air quality', pm25: 'PM 2.5', pm10: 'PM 10', ozone: 'ozone', dust: 'dust' }
  function enabled() { try { const v = JSON.parse(localStorage.getItem('scroll-wx-widgets') || 'null'); if (Array.isArray(v)) return v } catch (_) {} return DEFAULT_ROW }
  function list(d) { d = d || {}; const on = enabled(); return ALL.filter(w => on.indexOf(w) >= 0 && card(w, d)) }

  window.SF_WX = { card, icon, condIcon, list, desc: WX_DESC, ALL, DEFAULT_ROW, LABELS }
})()
