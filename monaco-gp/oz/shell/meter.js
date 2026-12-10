








;(function () {
  const KEY = 'toto_meter'
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { since: Date.now(), by: {} } }
    catch (_) { return { since: Date.now(), by: {} } }
  }
  function save(m) { try { localStorage.setItem(KEY, JSON.stringify(m)) } catch (_) {} }
  const est = s => Math.max(0, Math.round(('' + (s || '')).length / 4))   

  window.OZ_METER = {
    
    hit(provider, inTok, outTok) {
      if (!provider) return
      const i = typeof inTok === 'string' ? est(inTok) : (inTok | 0)
      const o = typeof outTok === 'string' ? est(outTok) : (outTok | 0)
      const m = load(); const b = m.by[provider] || (m.by[provider] = { req: 0, in: 0, out: 0 })
      b.req++; b.in += i; b.out += o; save(m)
    },
    stats() { return load() },
    
    
    export() {
      const m = load(), days = Math.max(1, Math.round((Date.now() - m.since) / 86400000))
      const by = Object.entries(m.by).map(([provider, b]) => ({ provider, requests: b.req, tokens_in: b.in, tokens_out: b.out, tokens: b.in + b.out }))
      const total = by.reduce((a, r) => ({ requests: a.requests + r.requests, tokens: a.tokens + r.tokens }), { requests: 0, tokens: 0 })
      return { since: new Date(m.since).toISOString(), days, by_provider: by, total }
    },
    reset() { save({ since: Date.now(), by: {} }) },
  }

  
  
  
  
  
  
  
  
  
  
  let PRICES = null
  try { fetch('prices.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { PRICES = j }).catch(() => {}) } catch (_) {}
  function priceOf(table, r) {   
    table = table || {}
    const loc = (table.local && table.local.providers) || ['local', 'ollama']
    if (loc.indexOf(r.provider) > -1) return { cost: 0, ceiling: false }
    const p = (table.per_mtok || {})[r.model]; if (!p || p.in == null || p.out == null) return { cost: null, ceiling: false }
    const ci = p.cached_in != null ? p.cached_in : p.in, wi = p.written_in != null ? p.written_in : p.in
    
    
    const ceiling = !!p.ceiling || ((r.cached || 0) > 0 && p.cached_in == null) || ((r.written || 0) > 0 && p.written_in == null)
    return { cost: ((r.in || 0) * p.in + (r.cached || 0) * ci + (r.written || 0) * wi + (r.out || 0) * p.out) / 1e6, ceiling }
  }
  const pad = n => String(n).padStart(2, '0'), d0 = new Date()
  const SESSION = d0.getFullYear() + '-' + pad(d0.getMonth() + 1) + '-' + pad(d0.getDate()) + '-' + pad(d0.getHours()) + pad(d0.getMinutes())
  let lines = [], timer = null
  const spendFile = () => 'port/spend-' + SESSION + '.jsonl'
  function spendFlush() {
    if (timer) { clearTimeout(timer); timer = null }
    try { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); c && c.invoke && lines.length && c.invoke('sandbox_write', { name: spendFile(), content: lines.join('\n') + '\n' }) } catch (_) {}
  }
  
  
  
  
  const LAST_BRAIN = {}
  function spend(o) {
    try {
      o = o || {}
      if (o.bot && o.model) LAST_BRAIN[String(o.bot)] = { model: String(o.model), provider: String(o.provider || ''), at: Date.now() }
      const u = o.usage, est = !u
      const r = { ts: new Date().toISOString(), app: (typeof document !== 'undefined' && document.title) || '0z', bot: String(o.bot || ''),
        provider: String(o.provider || ''), model: String(o.model || ''),
        in: u ? (u.input | 0) : Math.max(0, o.estIn | 0), cached: u ? (u.cached | 0) : 0, written: u ? (u.written | 0) : 0,
        out: u ? (u.output | 0) : Math.max(0, o.estOut | 0), est, tag: String(o.tag || '') }
      
      try { if (window.OZ_OUTCOMES && window.OZ_OUTCOMES.ids) { const id = window.OZ_OUTCOMES.ids(r.bot); r.turn = id.turn; r.ask_id = id.ask_id } } catch (_) {}
      const pr = priceOf(PRICES, r); r.cost = pr.cost == null ? null : Math.round(pr.cost * 1e6) / 1e6; if (pr.ceiling) r.ceiling = true
      r.priced_as = (PRICES && PRICES.as_of) || null
      lines.push(JSON.stringify(r)); if (!timer) timer = setTimeout(spendFlush, 1000)
    } catch (_) {}
  }
  
  
  function spendTotals(rows, table, now) {
    now = now || Date.now(); const mid = new Date(now); mid.setHours(0, 0, 0, 0)
    const spans = { day: mid.getTime(), week: now - 7 * 864e5, month: now - 30 * 864e5 }, out = {}
    Object.keys(spans).forEach(k => { out[k] = { calls: 0, paid_calls: 0, cost: 0, unpriced: 0, est: 0, ceiling: 0, tokens_in: 0, tokens_out: 0, by_model: {} } })
    ;(rows || []).forEach(r => {
      const t = Date.parse(r.ts); if (!(t > 0)) return
      const c = r.cost != null ? { cost: r.cost, ceiling: !!r.ceiling } : priceOf(table, r)
      Object.keys(spans).forEach(k => {
        if (t < spans[k]) return
        const s = out[k]; s.calls++; s.tokens_in += (r.in || 0) + (r.cached || 0) + (r.written || 0); s.tokens_out += r.out || 0
        if (r.est) s.est++
        if (c.cost == null) s.unpriced++; else { s.cost += c.cost; if (c.cost > 0) s.paid_calls++; if (c.ceiling) s.ceiling++ }
        const m = s.by_model[r.model || '?'] || (s.by_model[r.model || '?'] = { calls: 0, cost: 0, unpriced: 0 }); m.calls++; if (c.cost == null) m.unpriced++; else m.cost += c.cost
      })
    })
    Object.keys(out).forEach(k => { out[k].cost = Math.round(out[k].cost * 100) / 100; Object.values(out[k].by_model).forEach(m => { m.cost = Math.round(m.cost * 1e4) / 1e4 }) })
    return out
  }
  
  function spendRows() {
    const rows = [], SB = (typeof window !== 'undefined' && window.SANDBOX) || {}
    Object.keys(SB).filter(k => /^port\/spend-.*\.jsonl$/.test(k) && k !== spendFile()).forEach(k => String((SB[k] || {}).data || '').split('\n').forEach(l => { try { if (l.trim()) rows.push(JSON.parse(l)) } catch (_) {} }))
    lines.forEach(l => { try { rows.push(JSON.parse(l)) } catch (_) {} })
    return rows
  }
  
  
  
  
  function wallet(rows, topups, table) {
    const loc = ((table || {}).local && table.local.providers) || ['local', 'ollama'], W = {}
    const get = p => W[p] || (W[p] = { provider: p, loaded: 0, spent: 0, unpriced: 0, topups: 0, last_topup: null })
    ;(topups || []).forEach(t => { if (!t || !t.provider) return; const w = get(t.provider), a = Number(t.amount); if (!isFinite(a)) return; w.loaded += a; w.topups++; if (!w.last_topup || t.ts > w.last_topup) w.last_topup = t.ts })
    ;(rows || []).forEach(r => { if (!r || !r.provider || loc.indexOf(r.provider) > -1) return; const c = r.cost != null ? r.cost : priceOf(table, r).cost, w = get(r.provider); if (c == null) w.unpriced++; else w.spent += c })
    return Object.values(W).map(w => Object.assign(w, { loaded: Math.round(w.loaded * 100) / 100, spent: Math.round(w.spent * 1e4) / 1e4, left: Math.round((w.loaded - w.spent) * 100) / 100 }))
      .sort((a, b) => (b.loaded - a.loaded) || (b.spent - a.spent) || a.provider.localeCompare(b.provider))
  }
  
  
  Object.assign(window.OZ_METER, { spend, spendTotals, priceOf, spendRows, spendFlush, spendFile, wallet, prices: () => PRICES, lastBrain: bot => LAST_BRAIN[String(bot || '')] || null })
  try { window.addEventListener('beforeunload', spendFlush) } catch (_) {}
})()
