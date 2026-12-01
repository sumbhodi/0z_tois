













(function () {
  
  
  
  function sgEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') }
  const DOOR = window.LEO_AT.assistant + '/keys'   
  
  const PROVIDERS = [
    { id: 'gemini',    name: 'Google Gemini', tag: 'image · video · chat', pay: 'both', url: 'https://aistudio.google.com/apikey',          ph: 'AIza…' },
    { id: 'openai',    name: 'OpenAI',        tag: 'image · speech · chat', pay: 'payg', url: 'https://platform.openai.com/api-keys',         ph: 'sk-…' },
    { id: 'xai',       name: 'xAI (Grok)',    tag: 'image · video · chat', pay: 'payg', url: 'https://console.x.ai/',                        ph: 'xai-…' },
    { id: 'elevenlabs', name: 'ElevenLabs', tag: 'sound effects · music · speech', pay: 'both', url: 'https://elevenlabs.io/app/settings/api-keys', ph: 'sk_…' },   
    { id: 'replicate', name: 'Replicate',     tag: 'image · video · sound', pay: 'payg', url: 'https://replicate.com/account/api-tokens',    ph: 'r8_…' },
    { id: 'anthropic', name: 'Anthropic',     tag: 'chat',                 pay: 'payg', url: 'https://console.anthropic.com/settings/keys',  ph: 'sk-ant-…' },
  ]
  
  
  
  
  
  
  
  
  
  
  let have = new Set()   
  function send(keys) {   
    return fetch(DOOR, { method: 'POST', body: JSON.stringify({ keys }) }).then(r => r.json()).then(r => r && !r.error && Array.isArray(r.have) ? r : null).catch(() => null)
  }
  function names() {
    return fetch(DOOR).then(r => r.json()).then(r => r && !r.error && Array.isArray(r.have) ? r.have : null).catch(() => null)
  }
  
  function stored() {
    const out = {}
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), m = /^leo_([a-z0-9_-]+)_key$/.exec(k || ''); if (m) out[m[1]] = localStorage.getItem(k) || '' } } catch (_) {}
    return out
  }
  async function moveIn(tries) {
    const old = stored(); if (!Object.keys(old).length) return
    const on = await names()
    if (!on) { if (tries > 0) setTimeout(() => moveIn(tries - 1), 5000); return }   
    const go = {}; for (const [id, v] of Object.entries(old)) if (v.trim() && on.indexOf(id) < 0) go[id] = v.trim()
    if (Object.keys(go).length && !(await send(go))) { if (tries > 0) setTimeout(() => moveIn(tries - 1), 5000); return }   
    try { Object.keys(old).forEach(id => localStorage.removeItem('leo_' + id + '_key')) } catch (_) {}
    console.log('[keys] the page holds no keys now (' + Object.keys(old).length + ' entries moved or already in the store)')   
    window.dispatchEvent(new Event('leo-keys'))
  }
  moveIn(12)
  function sgRow(p) {
    const tag = p.tag ? `<span class="sg-tag">${p.tag}</span>` : ''
    const free = '<span class="sg-tag sg-tag-free">free tier</span>'
    const payg = '<span class="sg-tag sg-tag-payg">pay as you go</span>'
    const pay = p.pay === 'free' ? free : p.pay === 'payg' ? payg : p.pay === 'both' ? free + payg : ''
    
    return `<div class="sg-row" data-p="${p.id}">
      <div class="sg-row-top"><span class="sg-name">${p.name}</span>${tag}${pay}<span class="sg-on" hidden>✓ on file</span><button type="button" class="sg-forget" hidden aria-label="remove the ${sgEsc(p.name)} key" title="remove the ${sgEsc(p.name)} key from this Mac">✕</button><a class="sg-get" href="${p.url}" target="_blank" rel="noopener">Get a key ↗</a></div>
      <input type="password" class="sg-key" data-p="${p.id}" placeholder="${p.ph}" aria-label="${sgEsc(p.name)} key" autocomplete="off" spellcheck="false">
    </div>`
  }
  function mount(el) {
    el.innerHTML = `<div class="sg-hint">Bring your own keys. Each key is stored on this Mac, in its Keychain, and used only to call that provider. You pay the provider directly. A key on file is never shown again; type a new one to replace it.</div>
      ${PROVIDERS.map(sgRow).join('')}
      <button type="button" class="sg-save">Save keys</button><div class="sg-note" aria-live="polite"></div>`
    const save = el.querySelector('.sg-save'), note = el.querySelector('.sg-note')
    const paint = list => {
      if (list) have = new Set(list)
      el.querySelectorAll('.sg-row').forEach(r => { const on = have.has(r.dataset.p)
        r.querySelector('.sg-on').hidden = !on; r.querySelector('.sg-forget').hidden = !on
        const box = r.querySelector('.sg-key'); box.placeholder = on ? 'on file · type a new key to replace it' : PROVIDERS.find(p => p.id === r.dataset.p).ph })
    }
    
    
    
    
    const NOT_UP = 'Leonardo\'s server is not answering yet, so the keys on file cannot be listed.'
    const refresh = async (tries = 0) => { const l = await names(); paint(l)
      if (l) { if (note.textContent === NOT_UP) note.textContent = ''; return }
      note.textContent = NOT_UP; if (tries < 40) setTimeout(() => refresh(tries + 1), 3000) }
    
    
    
    
    save.onclick = async () => {
      const keys = {}; el.querySelectorAll('.sg-key').forEach(b => { if (b.value.trim()) keys[b.dataset.p] = b.value.trim() })
      if (!Object.keys(keys).length) { note.textContent = 'Nothing typed. Keys on file: ' + ([...have].join(', ') || 'none'); return }
      const r = await send(keys)
      if (!r) { note.textContent = 'Not saved: Leonardo\'s server did not answer. Your typing is still in the boxes.'; return }
      el.querySelectorAll('.sg-key').forEach(b => { b.value = '' })
      paint(r.have)
      save.classList.add('sg-saved'); save.textContent = 'Saved'; setTimeout(() => { save.classList.remove('sg-saved'); save.textContent = 'Save keys' }, 1500)
      note.textContent = 'Keys on file: ' + (r.have.join(', ') || 'none')
      window.dispatchEvent(new Event('leo-keys'))
    }
    el.querySelectorAll('.sg-forget').forEach(b => b.onclick = async () => {
      const id = b.closest('.sg-row').dataset.p, nm = PROVIDERS.find(p => p.id === id).name
      if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'remove?'; setTimeout(() => { b.dataset.armed = ''; b.textContent = '✕' }, 3000); return }   
      const r = await send({ [id]: '' }); b.dataset.armed = ''; b.textContent = '✕'
      if (!r) { note.textContent = 'Not removed: Leonardo\'s server did not answer.'; return }
      paint(r.have); note.textContent = nm + ' key removed. Keys on file: ' + (r.have.join(', ') || 'none')
      window.dispatchEvent(new Event('leo-keys'))
    })
    window.addEventListener('leo-keys', refresh)
    refresh()
  }
  
  const has = id => have.has(id)   
  window.LEO_KEYS = { mount, has, PROVIDERS }
})();
