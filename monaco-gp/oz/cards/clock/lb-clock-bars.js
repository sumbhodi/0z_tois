








































































;(function() {

  
  
  const WX_ICON = window.WX_ICON
  const WX_DESC = window.WX_DESC

  

  function cwEnabled(widget) {
    let cw = {}
    try { cw = JSON.parse(localStorage.getItem('clock-widgets') || '{}') } catch {}
    return cw[widget] !== false
  }

  

  function buildWX() {
    const b = window.clockBars || {}
    const w = b.weather || {}
    const s = b.sky     || {}
    const a = b.air     || {}

    
    const D = {
      temp:       w.temp,
      code:       w.code,
      isDay:      w.isDay,
      feels:      w.feels,
      humidity:   w.humidity,
      dewpoint:   w.dewpoint,
      wind:       w.wind,
      windDir:    w.windDir,
      windGusts:  w.windGusts,
      pressure:   w.pressure,
      rain:       w.rain,
      precipSum:  w.precipSum,
      cloudcover: w.cloudcover,
      visibility: w.visibility,
      uv:         a.uv   ?? w.uv,
      uvPeakVal:  w.uvPeakVal,
      uvPeakHour: w.uvPeakHour,
      snowNow:    w.snowNow,
      aqi:        a.aqi,
      pm25:       a.pm25,
      pm10:       a.pm10,
      ozone:      a.ozone,
      dust:       a.dust,
      sunrise:    s.sunrise,
      sunset:     s.sunset,
      moonRise:   s.moonRise,
      moonSet:    s.moonSet,
    }

    window.WX = {
      D,
      enabled:  cwEnabled,
      rt:       v => Math.round(v),
      r1:       v => Math.round(v * 10) / 10,
      WX_ICON,
      WX_DESC,
      
      cardData: window.wxCardData,
    }
  }

  
  
  

  window.renderClockBars = function renderClockBars() {
    buildWX()
  }

  
  
  
  
  const TILE_ALIAS = { 'precip-total': 'rain', 'hourly-rain': 'rain', 'sun-arc': 'solar' }

  function wireTiles() {
    document.querySelectorAll('[data-zone="left"] [data-widget], [data-zone="right"] [data-widget]')
      .forEach(el => {
        const w = TILE_ALIAS[el.dataset.widget] || el.dataset.widget
        
        
        
        
        
        if (w.startsWith('bic-') || w === 'timetravel' || el._wxTile) return   
        el._wxTile = true
        el.style.cursor = 'pointer'
        el.setAttribute('role', 'button')
        el.setAttribute('tabindex', '0')
        const open = () => { if (window._faceDrag) return; if (window.wxOverlay) window.wxOverlay(w, el) }   
        el.addEventListener('click', open)
        el.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open() }
        })
      })
  }
  wireTiles()

})()
