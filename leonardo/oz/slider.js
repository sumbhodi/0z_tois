





(function (root) {
  const SLOW = 0.15, FAST = 1.5, MIN_GAIN = 0.3, MAX_GAIN = 3   
  function speedSlider (el) {
    if (!el || el._speed) return el
    el._speed = true
    let down = null
    const num = (v, d) => { const n = parseFloat(v); return isNaN(n) ? d : n }
    const set = (v) => {
      const min = num(el.min, 0), max = num(el.max, 100), step = num(el.step, 1) || 1
      v = Math.min(max, Math.max(min, v)); v = min + Math.round((v - min) / step) * step
      const dec = (String(step).split('.')[1] || '').length; v = +v.toFixed(dec)
      if (+el.value !== v) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })) }
    }
    const at = (x) => { const r = el.getBoundingClientRect(), min = num(el.min, 0), max = num(el.max, 100); return min + (max - min) * Math.min(1, Math.max(0, (x - r.left) / (r.width || 1))) }
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      e.preventDefault()                                     
      down = { x: e.clientX, v: +el.value, moved: false, lastX: e.clientX, lastT: e.timeStamp }
      try { el.setPointerCapture(e.pointerId) } catch (_) {}
      el.focus()
    })
    el.addEventListener('pointermove', (e) => {
      if (!down) return
      if (!down.moved && Math.abs(e.clientX - down.x) < 3) return
      const dx = e.clientX - down.lastX, dt = Math.max(1, e.timeStamp - down.lastT), speed = Math.abs(dx) / dt
      const gain = speed <= SLOW ? MIN_GAIN : speed >= FAST ? MAX_GAIN : MIN_GAIN + (MAX_GAIN - MIN_GAIN) * (speed - SLOW) / (FAST - SLOW)
      const span = num(el.max, 100) - num(el.min, 0), width = el.getBoundingClientRect().width || 1
      
      
      down.moved = true; down.v = Math.min(num(el.max, 100), Math.max(num(el.min, 0), down.v + dx * (span / width) * gain)); set(down.v)
      down.lastX = e.clientX; down.lastT = e.timeStamp
    })
    const up = (e) => {
      if (!down) return
      if (!down.moved) set(at(e.clientX))                    
      down = null; el.dispatchEvent(new Event('change', { bubbles: true }))
    }
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { down = null })
    return el
  }
  root.speedSlider = speedSlider
})(window)
