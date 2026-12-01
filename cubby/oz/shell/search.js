









;(function () {
  const key = k => { try { return localStorage.getItem(k) || '' } catch (_) { return '' } }
  const enc = encodeURIComponent
  const strip = s => String(s || '').replace(/<[^>]+>/g, '').trim()

  
  async function tavily(q) {
    const k = key('toto_tavily_key'); if (!k) throw new Error('no Tavily key — add one in ⚙️ settings (free at tavily.com).')
    const r = await fetch('https://api.tavily.com/search', {
      method: 'POST', headers: { 'Authorization': 'Bearer ' + k, 'content-type': 'application/json' },
      body: JSON.stringify({ query: q, max_results: 5, include_answer: true }),
    })
    if (!r.ok) throw new Error('Tavily ' + r.status + ' — ' + (await r.text()).slice(0, 120))
    const j = await r.json()
    const lines = (j.results || []).map(x => `• ${x.title} — ${x.url}\n  ${strip(x.content).slice(0, 300)}`)
    return (j.answer ? `answer: ${j.answer}\n\n` : '') + (lines.length ? 'sources:\n' + lines.join('\n') : 'no results.')
  }

  
  
  
  

  
  async function duckduckgo(q) {
    const r = await fetch('https://api.duckduckgo.com/?q=' + enc(q) + '&format=json&no_html=1&skip_disambig=1')
    if (!r.ok) throw new Error('DuckDuckGo ' + r.status)
    const j = await r.json(); const out = []
    if (j.AbstractText) out.push(j.AbstractText + (j.AbstractURL ? ' (' + j.AbstractURL + ')' : ''))
    ;(j.RelatedTopics || []).slice(0, 6).forEach(t => { if (t.Text) out.push('• ' + t.Text + (t.FirstURL ? ' — ' + t.FirstURL : '')) })
    return out.length ? out.join('\n') : 'DuckDuckGo had no instant answer (it only covers well-known topics — try wikipedia or tavily for a full search).'
  }

  
  async function wikipedia(q) {
    const r = await fetch('https://en.wikipedia.org/w/rest.php/v1/search/page?q=' + enc(q) + '&limit=5')
    if (!r.ok) throw new Error('Wikipedia ' + r.status)
    const j = await r.json(); const pages = j.pages || []
    if (!pages.length) return 'Wikipedia: no matching articles.'
    return pages.map(p => `• ${p.title} — https://en.wikipedia.org/wiki/${enc(p.key || p.title)}\n  ${strip(p.excerpt)}`).join('\n')
  }

  const ENGINES = { tavily, duckduckgo, wikipedia }   

  
  window.searchWeb = async function (engine, query, agentId) {
    if (!query) throw new Error('searchWeb: pass a query.')
    
    
    
    const bare = String(query).trim()
    if (/^https?:\/\/\S+$/i.test(bare) && window.OZ_CLEAN_READ) {
      try { return await window.OZ_CLEAN_READ(bare, { eyes: agentId || '' }) }
      catch (e) { return '(the door answered: ' + ((e && e.say) || (e && e.message) || 'no read') + ')' }
    }
    if (window.__TAURI__ && window.__TAURI__.invoke) { try { return await window.__TAURI__.invoke('web_search', { engine, query }) } catch (_) {} }
    const fn = ENGINES[String(engine || 'wikipedia').toLowerCase()]
    if (!fn) throw new Error('searchWeb: unknown engine "' + engine + '" — use tavily · duckduckgo · wikipedia.')
    return fn(query)
  }
  window.SEARCH_ENGINES = Object.keys(ENGINES)
  
  
  window.searchEnginesLive = () => Object.keys(ENGINES).filter(e => e === 'duckduckgo' || e === 'wikipedia' || (e === 'tavily' && key('toto_tavily_key')))   

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
})()
