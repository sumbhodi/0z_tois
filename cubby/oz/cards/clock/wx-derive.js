






























































;(function () {

  const M_TO_IN = 39.3701   

  

  
  function fmtHour(h, m) {
    if (m != null && m > 0) return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`
    const ap = h < 12 ? 'AM' : 'PM'
    return `${h === 0 ? 12 : h > 12 ? h - 12 : h}${ap}`
  }

  
  function fmtClock(iso) {
    try { const t = new Date(iso); return `${t.getHours()}:${String(t.getMinutes()).padStart(2,'0')}` }
    catch { return '—' }
  }

  

  
  function snowInches(m) { return m != null ? m * M_TO_IN : null }

  
  
  function rainWindows(probs, nowHour) {
    const hits = (probs || []).map((p, i) => ({ h: i, p })).filter(x => x.h >= nowHour && x.p >= 30)
    if (!hits.length) return []
    const out = []; let start = hits[0].h, prev = hits[0].h
    for (let i = 1; i < hits.length; i++) {
      if (hits[i].h > prev + 1) { out.push([start, prev]); start = hits[i].h }
      prev = hits[i].h
    }
    out.push([start, prev]); return out
  }

  
  function uvPeak(uv) {
    const a = uv || []
    if (!a.length) return { idx: 0, val: null }
    const idx = a.reduce((best, v, i) => v > (a[best] || 0) ? i : best, 0)
    return { idx, val: a[idx] ?? null }
  }

  
  function usnoRiseSet(data) {
    const arr = data || []
    const at = phen => arr.find(e => e.phen === phen)?.time?.slice(0, 5) || null
    return { rise: at('Rise'), set: at('Set') }
  }

  window.wxDerive = { fmtHour, fmtClock, snowInches, rainWindows, uvPeak, usnoRiseSet }

})()
