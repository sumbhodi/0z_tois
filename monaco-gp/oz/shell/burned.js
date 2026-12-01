








(function () {
  if (window.WS_BURNED) return
  const KEY = 'toto2-ws-burned'   
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch (_) { return {} } }
  const save = m => { try { localStorage.setItem(KEY, JSON.stringify(m)) } catch (_) {} }
  window.WS_BURNED = {
    is(agentId, id)     { const m = load(); return !!(agentId && id && m[agentId] && m[agentId].includes(id)) },
    burn(agentId, id)   { if (!agentId || !id) return; const m = load(); const s = new Set(m[agentId] || []); s.add(id); m[agentId] = [...s]; save(m) },
    unburn(agentId, id) { if (!agentId || !id) return; const m = load(); if (!m[agentId]) return; m[agentId] = m[agentId].filter(x => x !== id); if (!m[agentId].length) delete m[agentId]; save(m) },
    list(agentId)       { return (load()[agentId]) || [] },
    reset()             { save({}) },   
  }
})()
