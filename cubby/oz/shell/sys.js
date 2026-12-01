








;(function () {
  function inv(cmd) {
    const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
    return (c && c.invoke) ? c.invoke(cmd) : Promise.reject(new Error('not in tauri'))
  }
  const NATIVE = !!(window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__.invoke))
  let cache = null

  async function refresh() {
    if (!NATIVE) return null
    try { cache = await inv('sys_stats'); return cache } catch (_) { return null }
  }

  
  
  function pingLocal() {
    try { fetch('http://127.0.0.1:8080/v1/models', { method: 'GET' }).then(() => refresh()).catch(() => {}) } catch (_) {}
  }
  
  function wakeFor(agentId) {
    if (!NATIVE) return
    const model = (function () { try { return localStorage.getItem('toto_bot_' + agentId + '_model') || '' } catch (_) { return '' } })()
    if (/^(gemma|qwen|phi|mlx|local|yocal)/i.test(model)) pingLocal()
  }

  window.OZ_SYS = {
    native: NATIVE,
    refresh,
    stats: () => cache,
    pingLocal,
    wakeFor,
    gb: b => (b || 0) / 1073741824,
  }

  if (NATIVE) { refresh(); setInterval(refresh, 20000) }   
})()
