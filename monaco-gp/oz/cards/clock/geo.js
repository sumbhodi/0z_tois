































































window.geo = (function () {

  const SLC = [40.76, -111.89]          
  const KEY = 'geo-cache'
  const TTL = 24 * 60 * 60 * 1000
  const PROVIDERS = ['https://ipapi.co/json/', 'https://ipwho.is/']

  let _pending = null

  
  function _refresh() {
    if (_pending) return
    _pending = (async () => {
      for (const url of PROVIDERS) {
        try {
          const ctrl = new AbortController()
          const tid  = setTimeout(() => ctrl.abort(), 3000)
          const g    = await fetch(url, { signal: ctrl.signal }).then(r => r.json())
          clearTimeout(tid)
          if (g.latitude) {
            localStorage.setItem(KEY, JSON.stringify(
              { lat: g.latitude, lon: g.longitude, city: g.city || '', ts: Date.now() }))   
            return
          }
        } catch {}
      }
    })().finally(() => { _pending = null })
  }

  
  function coords() {
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || 'null')
      if (c && Date.now() - c.ts < TTL) return [c.lat, c.lon]
    } catch {}

    _refresh()
    return SLC
  }

  return { coords }

})()
