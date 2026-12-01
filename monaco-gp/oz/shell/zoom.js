

















window.OZ_PHONE_MQ = '(max-width: 800px), ((hover: none) and (pointer: coarse) and (max-height: 500px))'





try { if (/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent)) document.documentElement.dataset.iosBar = 'overlay' } catch (_) {}

function applyZoom() {
  const z = parseFloat(localStorage.getItem('toto_zoom') || '1')
  const root = document.getElementById('zoom-root')
  if (!root) return
  
  
  root.style.width = 100 / z + 'vw'
  
  
  
  
  const vhUnit = (window.CSS && CSS.supports && CSS.supports('height', '100dvh')) ? 'dvh' : 'vh'
  root.style.height = 100 / z + vhUnit
  root.style.transform = z === 1 ? 'none' : 'scale(' + z + ')'
  
  
  
  
  
  
  try { document.documentElement.style.setProperty('--z', String(z)) } catch (_) {}
  
  
  
  
  
  
  
  
  
  const hull = (() => { try { return window.matchMedia && window.matchMedia(window.OZ_PHONE_MQ).matches } catch (_) { return false } })()
  document.body.style.overflowX = (!hull && window.innerWidth / z < 360) ? 'auto' : ''
  document.body.style.overflowY = (!hull && window.innerHeight / z < 480) ? 'auto' : ''
}
window.addEventListener('resize', applyZoom)   

window.zoomBy = function (step) {
  let z = parseFloat(localStorage.getItem('toto_zoom') || '1') + step
  z = Math.max(0.7, Math.min(2.0, Math.round(z * 100) / 100))   
  localStorage.setItem('toto_zoom', String(z))
  applyZoom()
}

applyZoom()





try {
  if (window.visualViewport && window.matchMedia && window.matchMedia(window.OZ_PHONE_MQ).matches) {
    const vv = window.visualViewport
    const kb = () => {
      const inset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
      document.documentElement.style.setProperty('--kb', (inset > 60 ? inset : 0) + 'px')   
      if (inset > 60) { const a = document.activeElement; if (a && a.isContentEditable) setTimeout(() => { try { a.scrollIntoView({ block: 'end' }) } catch (_) {} }, 50) }
    }
    vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); kb()
  }
} catch (_) {}




try {
  if (window.ResizeObserver && window.matchMedia && window.matchMedia(window.OZ_PHONE_MQ).matches) {
    const setH = () => { const d = document.getElementById('desk'); if (d && d.clientHeight) document.documentElement.style.setProperty('--desk-h', d.clientHeight + 'px') }
    const arm = () => { const d = document.getElementById('desk'); if (!d) return false; new ResizeObserver(setH).observe(d); setH(); return true }
    if (!arm()) document.addEventListener('DOMContentLoaded', () => { arm() || setTimeout(arm, 500) })
  }
} catch (_) {}
