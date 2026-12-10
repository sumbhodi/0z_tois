











































































window.REG = (function () {
  
  
  
  
  
  
  
  const providers = [
    { id: 'anthropic',  name: 'Anthropic',     tag: 'recommended', pay: 'payg', url: 'https://console.anthropic.com/settings/keys', ph: 'sk-ant-…', rpm: 50, tpm: 40000,  limits: 'pay as you go · ~50 req/min (climbs as you add credit)' },
    { id: 'groq',       name: 'Groq',          tag: '',            pay: 'free', url: 'https://console.groq.com/keys',                ph: 'gsk_…',    rpm: 30, tpm: 12000,  limits: 'free · ~30 req/min · 12k tok/min — the tight one (paces ~12s/call)' },
    { id: 'gemini',     name: 'Google Gemini', tag: '',            pay: 'both', url: 'https://aistudio.google.com/apikey',           ph: 'AIza…',    rpm: 15, tpm: 250000, limits: 'free tier (~15 req/min) — or add a card for pay-as-you-go + higher limits · IMAGES (nano) need prepay on' },
    { id: 'mistral',    name: 'Mistral',       tag: '',            pay: 'both', url: 'https://console.mistral.ai/api-keys',          ph: '…',        rpm: 60, tpm: 500000, limits: 'free tier + pay as you go (EU · clean licenses)' },
    { id: 'deepseek',   name: 'DeepSeek',      tag: '',            pay: 'payg', url: 'https://platform.deepseek.com/api_keys',       ph: 'sk-…',     rpm: 60, tpm: 60000,  limits: 'pay as you go · the cheapest tokens going' },
    { id: 'openai',     name: 'OpenAI',        tag: '',            pay: 'payg', url: 'https://platform.openai.com/api-keys',          ph: 'sk-…',     rpm: 60, tpm: 60000,  limits: 'pay as you go · generous' },
    { id: 'xai',        name: 'xAI (Grok)',    tag: '',            pay: 'payg', url: 'https://console.x.ai/',                         ph: 'xai-…',    rpm: 60, tpm: 60000,  limits: 'pay as you go · grok-4.3, 1M context' },
    { id: 'openrouter', name: 'OpenRouter',    tag: '',            pay: 'payg', url: 'https://openrouter.ai/keys',                    ph: 'sk-or-…',  rpm: 20, tpm: 40000,  limits: 'pay as you go · one key, every model' },
    
    
    
    
    { id: 'hf',         name: 'Hugging Face',  tag: 'free',        pay: 'both', url: 'https://huggingface.co/settings/tokens',        ph: 'hf_…',     rpm: 60, tpm: 0,      limits: 'one key, many labs · free allowance, then pay as you go' },
    
    
    
    
    
    { id: 'replicate',  name: 'Replicate',    tag: 'image',       pay: 'payg', url: 'https://replicate.com/account/api-tokens',     ph: 'r8_…',     rpm: 60, tpm: 0,      limits: 'pay as you go · every model + the UPSCALERS (clarity · SUPIR · Real-ESRGAN) + Flux/SDXL — your sunk credits' },
    { id: 'tensor',     name: 'Tensor.art',   tag: 'image',       pay: 'payg', url: 'https://tensor.art/',                           ph: 'tensor api key', rpm: 60, tpm: 0, limits: 'credit-based — spends your Credits (~300/day refill) · make a key in Account → API · Nano Banana Pro 4K' },
    
    
    { id: 'local',      name: 'yocal (this Mac)', tag: 'yocal',    pay: '',     noKey: true, url: '', ph: '', rpm: 0, tpm: 0, limits: 'local · no key · no API spend · runs on your machine (start mlx_lm.server)' },
    
    
    
  ]
  
  const modelsByProvider = {
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    anthropic:  ['claude-fable-5-1', 'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-haiku-4-5', 'claude-fable-5', 'claude-opus-4-8', 'claude-sonnet-5', 'claude-sonnet-4-6'],
    
    
    
    groq:       [],
    
    
    
    
    
    
    
    
    
    
    
    gemini:     ['gemini-3.5-flash-lite', 'gemini-3.8-flash'],
    mistral:    ['mistral-large-latest', 'mistral-small-latest'],
    deepseek:   ['deepseek-flash', 'deepseek-v4-pro'],
    openai:     ['gpt-6-luna', 'gpt-5.6-sol'],
    xai:        ['grok-4.3'],
    openrouter: ['meta-llama/llama-3.3-70b-instruct', 'anthropic/claude-opus-4.8'],
    
    
    
    
    
    
    
    hf:         ['openai/gpt-oss-120b',                 
                 'zai-org/GLM-5.2',                     
                 'openai/gpt-oss-20b',                  
                 'deepseek-ai/DeepSeek-V4-Flash-0731',  
                 'moonshotai/Kimi-K3',                  
                 'meta-llama/Llama-3.3-70B-Instruct',   
                 'Qwen/Qwen3.5-397B-A17B',              
                 'google/gemma-4-31B-it'],              
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    local:      ['mlx-community/gemma-4-26b-a4b-it-4bit'],           
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    ollama:     [],
  }
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  if (!window.__TAURI__ || window.ozLocalOff === true) {
    for (let i = providers.length - 1; i >= 0; i--) if (providers[i].tag === 'yocal') providers.splice(i, 1)
    delete modelsByProvider.local
    delete modelsByProvider.ollama
  }

  const hasKey = id => !!localStorage.getItem('toto_' + id + '_key')
  
  
  
  function agentProviders(id) {
    try { const p = window.AGENT_DATA && window.AGENT_DATA[id] && window.AGENT_DATA[id].providers
      return (Array.isArray(p) && p.length) ? p : null } catch (_) { return null }
  }
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  function caps(id) {
    try { const c = window.AGENT_DATA && window.AGENT_DATA[id] && window.AGENT_DATA[id].caps
      return Array.isArray(c) ? c : [] } catch (_) { return [] }
  }
  function hasCap(id, cap) { return caps(id).indexOf(cap) > -1 }
  
  function withCap(cap) {
    try { return Object.keys(window.AGENT_DATA || {}).filter(id => hasCap(id, cap)) } catch (_) { return [] }
  }
  
  
  
  
  
  
  
  
  function houseFor(skin) {
    try {
      const D = window.AGENT_DATA || {}
      if (skin) { for (const id of Object.keys(D)) if (D[id] && D[id].house === skin) return id }
      const any = withCap('house'); return any.length ? any[0] : ''
    } catch (_) { return '' }
  }

  
  
  
  function availableModels(agentId) {
    const allow = agentId ? agentProviders(agentId) : null
    return providers
      .filter(p => p.noKey || hasKey(p.id))
      .filter(p => !allow || allow.includes(p.id))
      .map(p => ({ id: p.id, name: p.name, models: modelsByProvider[p.id] || [] }))
  }

  
  
  
  
  
  
  const skins = ['oz', 'unicorn', 'clinical', 'corporate', 'analog', 'beach', 'desert', 'historian', 'monaco', 'neo', 'orange', 'phone']
  skins.push('squiggy')   
  skins.push('tutor')     
  skins.push('sakha')     
  skins.push('jack')      

  
  
  
  const agents = [
    { id: 'toto',       label: 'toto',       img: 'agents/toto/collar.png' },
    
    { id: 'squiggy',    label: 'Squiggy',    img: 'agents/squiggy/squiggy.png' },   
    { id: 'archie',     label: 'Archie',     img: 'agents/archie/archie.png' },   
    { id: 'buggy',      label: 'Buggy',      img: 'agents/buggy/buggy.png' },     
    { id: 'jack',       label: 'Jack',       img: 'agents/jack/jack.png' },       
    { id: 'sakha',      label: 'Sakha',      img: 'agents/sakha/sakha.png' },      
    { id: 'baird',      label: 'Baird',      img: 'agents/baird/baird.png' },       
    
    
    
    { id: 'bleep',      label: '¢|@∪0Ɛ',     img: 'agents/bleep/bleep.jpg' },   
    
    
    
    { id: 'nurse',      label: 'nurse',      img: 'agents/nurse/nurse.png' },       
    { id: 'wellness',   label: 'Vita',       img: 'agents/wellness/wellness-icon.png' },
    { id: 'tutor',      label: 'tutor',      img: 'agents/tutor/gradcap.png' },   
    { id: 'learnbot',   label: 'Learn bot',  img: 'agents/learnbot/gradcap.png' },   
    { id: 'learner',    label: 'learner',    img: 'cards/learn/learn.png' },      
    
    
    { id: 'pa',         label: 'PA',         img: 'agents/pa/phone.png' },   
    { id: 'timetravel', label: 'traveler',   img: 'agents/timetravel/skate.png' },   
    { id: 'newsie',     label: 'the newsie', img: 'agents/newsie/newsie-roll-sm.png' },   
    { id: 'dria',       label: 'Dria',       img: 'agents/dria/alexa-card.png' },   
    { id: 'gamer',      label: 'the gamer',  img: 'agents/gamer/gamer.png' },   
    
    
    
    
    
    
    { id: 'alpha',      label: 'Alpha',      img: 'agents/alpha/alpha.png' },   
    { id: 'aoladdin',   label: 'AOLaddin',   img: 'agents/aoladdin/aoladdin.png' },   
    { id: 'muskett',    label: 'Muskett',    img: 'agents/muskett/muskett.png' },     
    
    
    
    
    { id: 'vogel',      label: 'Vogel',      img: 'agents/vogel/vogel.png' },
    
    
    
    
    
    
    
    
    
    { id: 'trawman',    label: 'S. Trawman', img: 'agents/trawman/trawman.png' },   
    { id: 'uni',        label: 'UNI corn',   img: 'agents/uni/uni.png' },           
    { id: 'intern',     label: '$1B',        img: 'agents/intern/intern.png' },     
    
    
    
  ]
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const readCustom = () => { try { return JSON.parse(localStorage.getItem('toto_custom_agents') || '[]') } catch (_) { return [] } }
  const writeCustom = list => { try { localStorage.setItem('toto_custom_agents', JSON.stringify(list)) } catch (_) {} }
  readCustom().forEach(a => { if (a.id && !agents.find(b => b.id === a.id)) agents.push({ id: a.id, label: a.label, emoji: '🧩' }) })

  
  const subs = new Set()
  function emit() { subs.forEach(fn => { try { fn() } catch (_) {} }) }
  function onChange(fn) { subs.add(fn); return () => subs.delete(fn) }

  
  
  
  
  
  
  
  function addAgent(id, label, extra) {
    if (!id || agents.find(a => a.id === id)) return
    agents.push({ id, label: label || id, emoji: '🧩' })
    const rec = Object.assign({}, extra || {}, { id, label: label || id })
    const custom = readCustom(); if (!custom.find(a => a.id === id)) { custom.push(rec); writeCustom(custom) }
    emit()
  }
  function removeAgent(id) {
    const i = agents.findIndex(a => a.id === id); if (i >= 0) agents.splice(i, 1)
    writeCustom(readCustom().filter(a => a.id !== id))
    emit()
  }
  function addSkin(name) { if (name && !skins.includes(name)) { skins.push(name); emit() } }
  function addModel(provider, model) {
    const l = modelsByProvider[provider] || (modelsByProvider[provider] = [])
    if (model && !l.includes(model)) { l.push(model); emit() }
  }

  return { providers, modelsByProvider, skins, agents, hasKey, availableModels, agentProviders, caps, hasCap, withCap, houseFor, addAgent, removeAgent, addSkin, addModel, onChange, emit }
})()


window.AGENTS_ROSTER = window.REG.agents
