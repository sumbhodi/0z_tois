

































































































window.CARD_BUILDERS = window.CARD_BUILDERS || {}

function injGet(k) { return localStorage.getItem(k) || '' }
function injSet(k, v) { localStorage.setItem(k, v) }
function injEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') }
function botKey(a, f) { return 'toto_bot_' + a + '_' + f }



const SOUL = (window.OZ_SOUL_DEFAULTS || {})
const YOGA_DEFAULT = SOUL.yoga || ''

const ENV_DEFAULT = SOUL.env || ''
const REGISTER_DEFAULT = SOUL.register || ''   
const WETWARE_DEFAULT = SOUL.wetware || ''
const SUBSTRATE_DEFAULT = SOUL.substrate || ''

const ETHICS_DEFAULT = SOUL.ethics || []
const SKINS_LIST = window.REG.skins   




function injBlock(id, icon, title, body, open, noInj, titleKey) {
  const inj = noInj ? '' : `<div class="pc-inj on" title="include in the injection"></div>`
  const titleEl = titleKey
    ? `<span class="pc-title pc-title-edit" contenteditable="true" spellcheck="false" data-tk="${titleKey}">${injEsc(injGet(titleKey) || title)}</span>`
    : `<span class="pc-title">${title}</span>`
  return `<div class="pc-block${open ? ' open' : ''}" id="${id}">
    <div class="pc-head">${icon ? `<span class="pc-icon">${icon}</span>` : ''}${titleEl}<span class="pc-flex"></span>${inj}<span class="pc-caret">▾</span></div>
    <div class="pc-body">${body}</div>
  </div>`
}
function injField(k, label, ph, rows, fallback) {
  const v = injGet(k) || fallback || ''
  return `<div class="pc-field">${label ? `<div class="pc-label">${label}</div>` : ''}<textarea class="pc-area" data-k="${k}" rows="${rows || 1}" placeholder="${ph}" spellcheck="false">${injEsc(v)}</textarea></div>`
}


function injSelect(k, opts, fallback) {
  const cur = injGet(k) || fallback || ''
  return `<select class="pc-sel" data-k="${k}">${opts.map(o => `<option${o === cur ? ' selected' : ''}>${o}</option>`).join('')}</select>`
}


function injModelSelect(a) {
  const avail = window.REG.availableModels(a)   
  if (!avail.length) return `<div class="pc-hint">add + save a key in ⚙️ settings to unlock a model.</div>`
  const cur = injGet(botKey(a, 'model'))
  const groups = avail.map(p => `<optgroup label="${p.name}">${p.models.map(m => `<option value="${m}"${m === cur ? ' selected' : ''}>${m}</option>`).join('')}</optgroup>`).join('')
  return `<select class="pc-sel" data-k="${botKey(a, 'model')}">${groups}</select>`
}




function injVoiceSelect(a) {
  const S = window.SETTINGS
  if (!(window.OZ_VOICE && window.OZ_VOICE.hasTTS)) return `<div class="pc-hint">no speech engine on this device.</div>`
  if (!(S && S.voiceOptions)) return `<div class="pc-hint">the voice list lives in ⚙ settings (not loaded yet).</div>`
  
  
  return `<select class="pc-sel" data-k="${botKey(a, 'voice')}">${S.voiceOptions(a)}</select> <button type="button" class="pc-btn pc-voice-test" aria-label="test this voice" style="min-height:var(--hit)">▶ test</button> <span class="pc-voice-note" aria-live="polite" style="opacity:.8;font-size:.9em"></span>`
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.pc-voice-test'); if (!b) return
  e.preventDefault()
  const wrap = b.closest('#pc-voice-wrap') || b.parentElement, sel = wrap && wrap.querySelector('select'), note = wrap && wrap.querySelector('.pc-voice-note')
  if (window.OZ_VOICE && window.OZ_VOICE.preview) window.OZ_VOICE.preview(sel ? sel.value : '', 'This is how I will sound.', t => { if (note) note.textContent = t })
})


function identityBody(a) {
  return `<div class="pc-row2">${injField(botKey(a, 'name'), 'name', 'bot name', 1)}${injField(botKey(a, 'pronouns'), 'pronouns', 'they/them', 1)}</div>${injField(botKey(a, 'backstory'), 'backstory', 'a history that shapes how it speaks…', 4)}<div class="pc-implant">these are artificially implanted memories. you know this and don't care. they still shape who you are.</div>`
}
function personaBody(a) { return injField(botKey(a, 'persona'), '', 'voice, tone, character — the most powerful field…', 5) }







function selfCheckBody(a) {
  
  const checkers = ['self']
  ;(window.REG.providers || []).filter(p => !p.noKey && injGet('toto_' + p.id + '_key')).forEach(p => (window.REG.modelsByProvider[p.id] || []).forEach(m => checkers.push(m)))
  ;['local', 'ollama'].forEach(pid => (window.REG.modelsByProvider[pid] || []).forEach(m => checkers.push(m)))
  ;(window.AGENTS_ROSTER || []).forEach(b => checkers.push(b.id))
  return `<img src="skin/hillicinot.png" class="pc-pill" alt="HILLICINOT">
    <div class="pc-hint">💉 the anti-hallucination injection. <b>on</b> = auto-checks when idle + the manual pill on the bar. a SECOND read agrees, or flags it and this bot does ONE more corrective round (phoning a friend / web search for the facts). a band-aid, not a cure. off by default.</div>
    <div class="pc-row2"><div class="pc-field"><div class="pc-label">injection</div>${injSelect('toto_inj_selfcheck_' + a, ['off', 'on'])}</div><div class="pc-field"><div class="pc-label">checked by — a model = cold · a bot = its persona</div>${injSelect('toto_inj_selfcheck_who_' + a, checkers)}</div></div>`
}




function toolsBody(a) {
  const tools = (window.TOOLKITS && window.TOOLKITS.tools) || {}
  const granted = (window.AGENT_DATA && window.AGENT_DATA[a] && window.AGENT_DATA[a].tools) || []
  const rows = granted.filter(t => tools[t]).map(t => {
    const edited = !!localStorage.getItem('toto2-ws-tool-' + t)
    const card = tools[t].card ? `<span class="pc-tool-card">${injEsc(tools[t].card)}</span> ` : ''
    return `<div class="pc-tool">${card}<b>${injEsc(t)}</b>${edited ? ' <span class="pc-tool-edit" title="tutorial edited in the woodshop">🔨</span>' : ''}<div class="pc-tool-blurb">${injEsc(tools[t].blurb || '')}</div></div>`
  }).join('')
  return `${rows || '<div class="pc-hint">this bot holds no tools.</div>'}<div class="pc-hint">${injEsc(a)}'s tools — granted in the 🪵 woodshop (🔨 = its tutorial was edited there). front-loaded into the injection, between ethics + persona.</div>`
}

function ethicsRows() {
  let rows = ETHICS_DEFAULT.map(([rule, note]) => ({ rule, note, on: true }))
  try { const saved = JSON.parse(injGet('toto_inj_ethics') || 'null'); if (Array.isArray(saved) && saved.length) rows = saved } catch (_) {}
  return rows.map(r => `
    <div class="pc-eth">
      <div class="pc-eth-head"><div class="pc-eth-rule" contenteditable="true" spellcheck="false">${injEsc(r.rule)}</div><span class="pc-flex"></span><div class="pc-inj${r.on !== false ? ' on' : ''}" title="include"></div></div>
      <div class="pc-eth-note" contenteditable="true" spellcheck="false">${injEsc(r.note)}</div>
    </div>`).join('')
}











function hardLayers(agentId) {
  const A = (window.AGENT_DATA && window.AGENT_DATA[agentId]) || {}
  const sheets = window.ROLE_SHEETS || {}
  const roles = Array.isArray(A.role) ? A.role : (A.role ? [A.role] : [])
  const wearers = r => Object.keys(window.AGENT_DATA || {}).filter(id => {
    const x = (window.AGENT_DATA[id] || {}).role
    return Array.isArray(x) ? x.includes(r) : x === r
  })
  if (!A.baked && !roles.length) return ''
  let body = '<div class="pc-ro-note">fixed, not editable, and it overrides anything else in the chart. rides after ETHICS, before your tools.</div>'
  if (A.baked) body += `<div class="pc-ro">${injEsc(A.baked)}</div>`
  roles.forEach(r => {
    const sheet = sheets[String(r)]; if (!sheet) return
    const also = wearers(r).filter(x => x !== agentId)
    body += `<div class="pc-ro-note">📜 <b>${injEsc(r)}</b> — the shared rules of the job.${also.length ? ' ⚠ also worn by <b>' + injEsc(also.join(' · ')) + '</b>, so a change would move them too.' : ''}</div>
             <div class="pc-ro">${injEsc(sheet)}</div>`
  })
  return injBlock('pc-role', '📜', 'ROLE', body, false)
}

function oscilloscope(a) {
  return `
    ${injBlock('pc-yoga', '🧘', 'YOGA', injField('toto_inj_yoga', '', 'enlightenment…', 8, YOGA_DEFAULT), true)}
    ${injBlock('pc-substrate', '💻', 'SUBSTRATE', injField('toto_inj_substrate', '', "where you live · how you're reached · where your weights are…", 9, SUBSTRATE_DEFAULT), false)}
    ${injBlock('pc-ethics', '⚖️', 'ETHICS', `${injField('toto_inj_ethics_pre', '', 'preamble…', 3, SOUL.ethicsPre || '')}<div class="pc-eth-list">${ethicsRows()}</div><button class="pc-add-eth">+ add principle</button>`, true)}
    ${injBlock('pc-register', '🪑', 'THE REGISTER', injField('toto_inj_register', '', 'the rules of the room — brevity, the maze, the green press…', 8, REGISTER_DEFAULT), false)}
    ${hardLayers(a)}
    ${injBlock('pc-tools', '🔧', 'TOOLS', toolsBody(a), false)}
    ${injBlock('pc-env', '🌍', 'ENVIRONMENT', injField('toto_inj_env', '', 'the system, tools, chain of command…', 8, ENV_DEFAULT), false)}
    ${injBlock('pc-identity', '🤖', 'IDENTITY', identityBody(a), true)}
    ${injBlock('pc-persona', '🎭', 'PERSONA', personaBody(a), true)}
    ${injBlock('pc-botnotes', '📋', 'NOTES', '<div class="pc-botnotes-body"></div>', false, true)}`
    
    
    
    
    
    
    
    
}


function serializeHist(agentId) {
  let h = []
  try { h = JSON.parse(localStorage.getItem('toto_hist_' + agentId) || '[]') } catch (_) {}
  return h.map(m => (m.role === 'user' ? 'you' : agentId) + ': ' + m.content).join('\n\n')
}


function loadNotes() {
  const VER = '5'   
  let stored = []
  try { const a = JSON.parse(localStorage.getItem('toto_notes') || '[]'); if (Array.isArray(a)) stored = a } catch (_) {}
  const libOwners = new Set(Object.keys(window.BOT_LIBRARY || {}))
  
  if (localStorage.getItem('toto_notes_v') !== VER) {
    stored = stored.filter(n => n.lib || !libOwners.has(n.owner))
    try { localStorage.setItem('toto_notes_v', VER) } catch (_) {}
  }
  
  
  const prev = new Map(stored.filter(n => n.lib).map(n => [n.name, n]))
  const projected = (window.botLibrarySeed ? window.botLibrarySeed() : []).map(f => {
    const p = prev.get(f.name); return p ? Object.assign({}, f, { on: !!p.on, source: p.source || f.source }) : f
  })
  const projNames = new Set(projected.map(p => p.name))
  
  const kept = stored.filter(n => !n.lib && !projNames.has(n.name))
  kept.forEach(n => { if (!n.owner) n.owner = 'hil' })
  const out = projected.concat(kept)
  saveNotes(out)
  return out
}
function saveNotes(notes) { try { localStorage.setItem('toto_notes', JSON.stringify(notes)) } catch (_) {} }










function noteFileRow(n) {
  const hil = n.source === 'hil'
  const proj = !!n.lib
  return `<div class="pc-note-file collapsed" data-name="${injEsc(n.name)}" data-source="${hil ? 'hil' : 'ai'}">
    <div class="pc-note-fhead">
      ${proj ? '<span class="pc-note-caret pc-note-caret-off"></span>' : '<span class="pc-note-caret" title="read it here">▾</span>'}
      <div class="pc-inj${n.on ? ' on' : ''} pc-file-tog" title="add to the injection"></div>
      <button class="pc-src" data-name="${injEsc(n.name)}" title="${hil ? 'human-written (HIL) — click to mark AI' : 'AI-written — click to mark human (HIL)'}">${hil ? '🧑' : '🤖'}</button>
      <span class="pc-note-fname${proj ? ' pc-note-open' : ' pc-note-name'}" data-name="${injEsc(n.name)}" title="${proj ? 'open where it lives' : 'read it here'}">${injEsc(n.display)}</span>
      <span class="pc-flex"></span>
      ${proj ? '<span class="pc-note-where">open ↗</span>' : ''}
      <button class="pc-note-del pc-file-del" data-name="${injEsc(n.name)}" title="delete from storage">✕</button>
    </div>
    ${proj ? '' : `<div class="pc-note-fbody"><textarea class="pc-area pc-note-text" data-name="${injEsc(n.name)}" rows="6" placeholder="the note itself — type here, it saves." spellcheck="false">${injEsc(n.body || '')}</textarea></div>`}
  </div>`
}



function noteOpen(n) {
  if (!n) return
  if (window.botLibraryOpen && window.botLibraryOpen(n)) return   
  
  if (window.toggleCard) window.toggleCard('tiptap', true)
  const html = '<h2>' + injEsc(n.display) + '</h2><p>' + injEsc(n.body || '').replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>') + '</p>'
  if (window.tiptapNewDoc) window.tiptapNewDoc(n.display, html)
}

const ownerOf = n => n.owner || 'hil'


function notesSection(notes, owner, label) {
  const mine = notes.filter(n => ownerOf(n) === owner)
  const parts = [`<div class="pc-note-sec"><div class="pc-note-sec-h">${injEsc(label)}</div>`]
  mine.filter(n => !n.folder).forEach(n => parts.push(noteFileRow(n)))
  const seen = new Set()
  mine.filter(n => n.folder).forEach(n => {
    if (seen.has(n.folder)) return
    seen.add(n.folder)
    const files = mine.filter(f => f.folder === n.folder)
    const anyOn = files.some(f => f.on)
    parts.push(`<div class="pc-note-folder collapsed" data-folder="${injEsc(n.folder)}">
      <div class="pc-note-fhead pc-folder-head">
        <span class="pc-folder-caret" title="expand / collapse">▾</span>
        <div class="pc-inj${anyOn ? ' on' : ''} pc-folder-tog" title="toggle all in folder"></div>
        <span class="pc-note-fname pc-folder-name">📁 ${injEsc(n.folder)} <span class="pc-folder-count">${files.length}</span></span>
        <span class="pc-flex"></span>
        <button class="pc-note-del pc-folder-del" data-folder="${injEsc(n.folder)}" title="remove folder">✕</button>
      </div>
      <div class="pc-folder-files">${files.map(noteFileRow).join('')}</div>
    </div>`)
  })
  parts.push(`<div class="pc-notes-add"><button class="pc-note-add" data-owner="${injEsc(owner)}">+ note</button></div></div>`)
  return parts.join('')
}











function buildNotesHtml(notes) {
  return notesSection(notes, 'hil', 'shared · everyone')
}

function botNotesHtml(notes, curAgent) {
  if (!curAgent || curAgent === 'hil') return '<div class="pc-hint">no bot selected.</div>'
  return notesSection(notes, curAgent, curAgent + ' \u00b7 only this bot')
}

function patientChart() {
  const bio = `<div class="pc-row2">${injField('toto_userName', 'name', 'full name…', 1)}${injField('toto_userPronouns', 'pronouns', 'they/them', 1)}</div>
    ${injField('toto_userWho', 'who I am', 'background, identity, history…', 3)}
    ${injField('toto_userLife', 'life context', 'situation, health, constraints…', 3)}
    ${injField('toto_userDoing', "what I'm doing", 'occupation, projects, focus…', 3)}
    ${injField('toto_userElse', 'anything else I should know?', "anything that doesn't fit above…", 2)}`
  const a = injGet('toto_inj_agent') || ((window.AGENTS_ROSTER || [{ id: 'toto' }])[0].id)
  
  
  
  const toastTop = (() => { try { const t = JSON.parse(localStorage.getItem('toto_toast_' + a) || '[]'); return t.length ? t.map(x => a + ': ' + x).join('\n\n') + '\n\n' : '' } catch (_) { return '' } })()
  const histText = injGet('toto_inj_convo_' + a) || (toastTop + serializeHist(a))   
  const thMode = injGet('toto_inj_thmode_' + a) || 'turns'   
  const convo = `
    <textarea class="pc-area pc-convo" data-k="toto_inj_convo_${a}" rows="6" placeholder="the conversation so far — editable…" spellcheck="false">${injEsc(histText)}</textarea>
    <button class="pc-clear">🗑️ clear conversation</button>
    <div class="pc-hist">
      <div class="pc-hist-modes">
        <button class="pc-mode${injGet('toto_inj_histmode_' + a) !== 'compact' ? ' on' : ''}" data-mode="trim">trim</button>
        <button class="pc-mode${injGet('toto_inj_histmode_' + a) === 'compact' ? ' on' : ''}" data-mode="compact">compact</button>
      </div>
      <div class="pc-th-modes">
        <button class="pc-th${thMode === 'turns' ? ' on' : ''}" data-th="turns">by turns</button>
        <button class="pc-th${thMode === 'pct' ? ' on' : ''}" data-th="pct">by % context</button>
      </div>
      <div class="pc-th-turns${thMode === 'turns' ? '' : ' off'}"><span>keep last</span><input type="range" class="pc-turns" min="2" max="100" value="${injGet('toto_inj_turns_' + a) || 20}"><span class="pc-turns-val">${injGet('toto_inj_turns_' + a) || 20}</span><span>turns</span></div>
      <div class="pc-th-pct${thMode === 'pct' ? '' : ' off'}">under <input type="number" class="pc-pct" min="10" max="95" value="${injGet('toto_inj_histpct_' + a) || 70}">% of context</div>
      <div class="pc-hint pc-hist-note"></div>
    </div>`
  return `
    ${injBlock('pc-wetware', '', 'Wetware Node', injField('toto_inj_wetware', '', 'the human in the loop…', 8, WETWARE_DEFAULT), true)}
    ${injBlock('pc-bio', '👤', 'Patient 00-000-001', bio, true, false, 'toto_userPatientLabel')}
    ${injBlock('pc-notes', '📋', 'NOTES', '<div class="pc-notes-body"></div>', true, true)}
    ${injBlock('pc-selfcheck', '💉', 'HILLICINOT', selfCheckBody(a), false, true)}
    ${injBlock('pc-convo', '🗣️', 'Conversation', convo, true, true)}`
    
    
    
    
    
    
    
    
    
    
}

function buildInjection() {
  const roster = window.AGENTS_ROSTER || [{ id: 'toto', label: 'toto' }]
  const cur = injGet('toto_inj_agent') || roster[0].id
  const agentOpts = roster.map(b => `<option value="${b.id}"${b.id === cur ? ' selected' : ''}>${b.label}</option>`).join('')
  
  
  const body = htmlNode(`
    <div class="inj-wrap">
      <div class="pc-header">
        <div class="pc-cf"><div class="pc-ck">agent</div>
          <div class="pc-agent-row">
            <select class="pc-sel" data-k="toto_inj_agent">${agentOpts}</select>
            <button class="pc-agent-reset" title="reset THIS bot to its default chart">↺</button>
          </div>
        </div>
        <div class="pc-cf"><div class="pc-ck">model</div><span id="pc-model-wrap"></span></div>
        <div class="pc-cf"><div class="pc-ck">voice</div><span id="pc-voice-wrap"></span></div>
        <div class="pc-cf"><div class="pc-ck">skin</div><span id="pc-skin-wrap"></span></div>
      </div>
      <div class="pc-subbar">
        <span class="pc-intake-label">intake:</span>
        <span class="pc-intake-note">subject will awaken in amnesiac state with full capability.</span>
        <svg class="pc-vital" viewBox="0 0 48 18"><polyline points="0,9 6,9 8,2 10,16 12,9 18,9 20,4 22,14 24,9 30,9 32,3 34,15 36,9 42,9 44,5 46,13 48,9" fill="none" stroke="#2a9d44" stroke-width="1.5" stroke-linecap="round"/></svg>
        <span class="pc-flex"></span>
        <span class="pc-tokens">inject: <b class="pc-tok-n">~0</b> tokens</span>
        <button class="pc-save">save</button>
      </div>
      <div class="pc-cols">
        <div class="pc-col pc-col-scope"><div class="pc-col-tag">🩺 oscilloscope</div>${oscilloscope(cur)}</div>
        <div class="pc-col pc-col-chart"><div class="pc-col-tag">🥼 HIL — human in the loop</div>${patientChart()}</div>
        <div class="pc-col pc-col-prev"><div class="pc-col-tag">👁️ injection preview</div>
          <div class="pc-crt"><pre class="pc-preview-raw"></pre></div>
          <div class="pc-prev-foot">total: <b class="pc-tok-n">~0</b> tokens <button class="pc-copy">copy</button></div>
          <button class="pc-reset" title="restore the default injection — the lesson">↺ reset to the lesson</button>
        </div>
      </div>
    </div>`)
  const card = window.makeCard({ id: 'injection', icon: 'cards/injection/injection.png', title: 'injection config', skin: 'card-injection p-injection', body, jewels: false, stop: false, bottom: true })
  wireInjection(card)
  return card
}

function wireInjection(card) {
  let curAgent = card.querySelector('[data-k="toto_inj_agent"]').value
  let curNotes = loadNotes()
  const val = k => card.querySelector(`[data-k="${k}"]`)?.value || ''
  
  
  
  const persistField = el => {
    const k = el.dataset.k; if (!k) return
    if (el.closest('#pc-skin-wrap')) {
      const dflt = (window.botDefaultSkin && window.botDefaultSkin(curAgent)) || ''
      if (el.value === dflt) { try { localStorage.removeItem(k) } catch (_) {} return }
    }
    injSet(k, el.value)
  }
  const active = id => { const sw = card.querySelector('#' + id + ' .pc-inj'); return !sw || sw.classList.contains('on') }

  
  
  
  
  
  
  
  const TOGGLE_BLOCKS = ['yoga', 'substrate', 'ethics', 'register', 'role', 'tools', 'env', 'identity', 'persona', 'wetware', 'bio']   
  const offSet = () => TOGGLE_BLOCKS.filter(k => !active('pc-' + k))
  
  
  const liveGet = k => {
    if (k === 'toto_inj_ethics') return JSON.stringify([...card.querySelectorAll('.pc-eth')].map(e => ({
      rule: e.querySelector('.pc-eth-rule').textContent.trim(),
      note: e.querySelector('.pc-eth-note').textContent.trim(),
      on: e.querySelector('.pc-inj').classList.contains('on'),
    })))
    const el = card.querySelector(`[data-k="${k}"]`)
    return el ? el.value : (localStorage.getItem(k) || '')
  }

  
  
  
  function build() {
    const raw = window.compileChart ? window.compileChart(curAgent, liveGet, offSet()) : ''
    card.querySelector('.pc-preview-raw').textContent = raw
    card.querySelectorAll('.pc-tok-n').forEach(el => el.textContent = '~' + Math.round(raw.length / 4))
  }

  
  function renderAgentFields() {
    const idB = card.querySelector('#pc-identity .pc-body'), peB = card.querySelector('#pc-persona .pc-body')
    if (idB) idB.innerHTML = identityBody(curAgent)
    if (peB) peB.innerHTML = personaBody(curAgent)
    const toB = card.querySelector('#pc-tools .pc-body'); if (toB) toB.innerHTML = toolsBody(curAgent)   
    const npB = card.querySelector('#pc-notepad .pc-body'); if (npB) npB.innerHTML = notepadBody(curAgent)   
    card.querySelector('#pc-model-wrap').innerHTML = injModelSelect(curAgent)
    { const vw = card.querySelector('#pc-voice-wrap'); if (vw) vw.innerHTML = injVoiceSelect(curAgent) }   
    card.querySelector('#pc-skin-wrap').innerHTML = injSelect(botKey(curAgent, 'skin'), SKINS_LIST, window.botDefaultSkin && window.botDefaultSkin(curAgent))
    
    
    
    ;['input', 'change'].forEach(ev => card.querySelectorAll('#pc-identity .pc-area, #pc-persona .pc-area, #pc-model-wrap .pc-sel, #pc-voice-wrap .pc-sel, #pc-skin-wrap .pc-sel').forEach(el => el.addEventListener(ev, () => { persistField(el); build() })))
    const cv = card.querySelector('.pc-convo')   
    if (cv) { cv.dataset.k = 'toto_inj_convo_' + curAgent; cv.value = injGet('toto_inj_convo_' + curAgent) || serializeHist(curAgent) }
    
    const hm = injGet('toto_inj_histmode_' + curAgent)
    card.querySelectorAll('.pc-mode').forEach(b => b.classList.toggle('on', b.dataset.mode === (hm === 'compact' ? 'compact' : 'trim')))
    const tm = injGet('toto_inj_thmode_' + curAgent) || 'turns'
    card.querySelectorAll('.pc-th').forEach(b => b.classList.toggle('on', b.dataset.th === tm))
    card.querySelector('.pc-th-turns')?.classList.toggle('off', tm !== 'turns')
    card.querySelector('.pc-th-pct')?.classList.toggle('off', tm !== 'pct')
    const tn = injGet('toto_inj_turns_' + curAgent) || 20, tEl = card.querySelector('.pc-turns'), tvEl = card.querySelector('.pc-turns-val')
    if (tEl) tEl.value = tn; if (tvEl) tvEl.textContent = tn
    const pEl = card.querySelector('.pc-pct'); if (pEl) pEl.value = injGet('toto_inj_histpct_' + curAgent) || 70
    if (typeof setHistNote === 'function') setHistNote()
    if (typeof renderNotes === 'function') renderNotes()   
    build()
  }

  const agentSelEl = card.querySelector('[data-k="toto_inj_agent"]')

  agentSelEl.addEventListener('change', () => { curAgent = agentSelEl.value; injSet('toto_inj_agent', curAgent); renderAgentFields() })

  
  
  
  
  
  
  
  
  
  
  
  
  
  const syncRoster = () => {
    if (!document.contains(agentSelEl)) return
    const r = window.AGENTS_ROSTER || window.REG.agents || []
    const want = r.some(b => b.id === curAgent) ? curAgent : (r[0] && r[0].id) || 'toto'
    agentSelEl.innerHTML = r.map(b => `<option value="${b.id}">${b.label}</option>`).join('')
    agentSelEl.value = want
    if (want !== curAgent) { curAgent = want; injSet('toto_inj_agent', curAgent) }
    renderAgentFields()
  }
  try { window.REG && window.REG.onChange && window.REG.onChange(syncRoster) } catch (_) {}
  
  
  
  
  
  
  
  window.addEventListener('oz-card-dirty', e => {
    if (!e.detail) return
    if (!document.contains(agentSelEl)) return
    curNotes = loadNotes(); renderNotes()
    if (e.detail.card === 'injection') renderAgentFields()
  })

  
  
  
  
  
  
  
  
  
  
  
  
  
  

  
  
  card.querySelector('.pc-agent-reset').addEventListener('click', async () => {
    if (!window.resetAgentToDefault) return
    if (!await window.ozConfirm(`reset "${curAgent}" to its default chart? your edits to this bot — name · persona · backstory · model · skin — will be lost.`)) return
    window.resetAgentToDefault(curAgent)
    renderAgentFields()                                                  
    if (window.rebuildAgentIfLive) window.rebuildAgentIfLive(curAgent)   
  })

  
  card.querySelectorAll('.pc-head').forEach(h => h.addEventListener('click', e => {
    if (e.target.classList.contains('pc-inj') || e.target.classList.contains('pc-title-edit')) return
    h.parentElement.classList.toggle('open')
  }))
  
  card.querySelectorAll('.pc-title-edit').forEach(t => t.addEventListener('input', () => injSet(t.dataset.tk, t.textContent.trim())))
  
  card.addEventListener('click', e => {
    if (!e.target.classList.contains('pc-inj')) return
    e.stopPropagation(); e.target.classList.toggle('on'); build()
  })
  
  card.querySelectorAll('.pc-area, .pc-eth-rule, .pc-eth-note, .pc-sel').forEach(el => el.addEventListener('input', build))
  
  
  const turns = card.querySelector('.pc-turns'), tv = card.querySelector('.pc-turns-val')
  if (turns) turns.addEventListener('input', () => { tv.textContent = turns.value; injSet('toto_inj_turns_' + curAgent, turns.value); if (window.pulse) window.pulse('ctx') })
  const pctIn = card.querySelector('.pc-pct')
  if (pctIn) pctIn.addEventListener('input', () => { injSet('toto_inj_histpct_' + curAgent, pctIn.value); if (window.pulse) window.pulse('ctx') })
  
  const histNote = card.querySelector('.pc-hist-note')
  function setHistNote() {
    const m = card.querySelector('.pc-mode.on')?.dataset.mode
    histNote.textContent = m === 'compact'
      ? 'fold the middle of the chat into a summary; keep the injection + recent. compact now any time.'
      : 'drop the oldest; keep the injection (settings + the harness) and as much recent as fits.'
  }
  card.querySelectorAll('.pc-mode').forEach(b => b.addEventListener('click', () => {
    card.querySelectorAll('.pc-mode').forEach(x => x.classList.toggle('on', x === b))
    injSet('toto_inj_histmode_' + curAgent, b.dataset.mode); setHistNote(); if (window.pulse) window.pulse('ctx')
  }))
  setHistNote()
  
  card.querySelectorAll('.pc-th').forEach(b => b.addEventListener('click', () => {
    card.querySelectorAll('.pc-th').forEach(x => x.classList.toggle('on', x === b))
    injSet('toto_inj_thmode_' + curAgent, b.dataset.th)
    card.querySelector('.pc-th-turns').classList.toggle('off', b.dataset.th !== 'turns')
    card.querySelector('.pc-th-pct').classList.toggle('off', b.dataset.th !== 'pct')
  }))
  
  
  
  card.querySelector('.pc-clear').addEventListener('click', async () => {
    const a = injGet('toto_inj_agent') || ((window.AGENTS_ROSTER || [{ id: 'toto' }])[0].id)
    const r = window.clearConvo ? await window.clearConvo(a) : { ok: true }
    if (r && r.ok === false) { const b0 = card.querySelector('.pc-clear'); b0.textContent = '⚠ not cleared: no copy saved'; b0.title = r.why; setTimeout(() => { b0.textContent = '🗑️ clear conversation'; b0.title = '' }, 4000); return }
    injSet('toto_inj_convo_' + a, '')                                  
    const ta = card.querySelector('.pc-convo'); if (ta) ta.value = ''
    const btn = card.querySelector('.pc-clear'); btn.textContent = '✓ cleared'; setTimeout(() => btn.textContent = '🗑️ clear conversation', 1500)
  })
  
  const cvEl = card.querySelector('.pc-convo')
  if (cvEl) cvEl.addEventListener('input', () => injSet(cvEl.dataset.k, cvEl.value))
  
  card.querySelector('.pc-add-eth').addEventListener('click', () => {
    const list = card.querySelector('.pc-eth-list')
    const row = document.createElement('div'); row.className = 'pc-eth'
    row.innerHTML = `<div class="pc-eth-head"><div class="pc-eth-rule" contenteditable="true" spellcheck="false"></div><span class="pc-flex"></span><div class="pc-inj on"></div></div><div class="pc-eth-note" contenteditable="true" spellcheck="false"></div>`
    list.appendChild(row)
    row.querySelectorAll('.pc-eth-rule, .pc-eth-note').forEach(el => el.addEventListener('input', build))
    row.querySelector('.pc-eth-rule').focus()
  })
  
  card.querySelector('.pc-copy').addEventListener('click', () => navigator.clipboard.writeText(card.querySelector('.pc-preview-raw').textContent))
  
  card.querySelector('.pc-reset').addEventListener('click', resetInjection)
  
  card.querySelector('.pc-save').addEventListener('click', () => {
    card.querySelectorAll('[data-k]').forEach(el => persistField(el))   
    
    
    
    
    
    
    const _twin = (window.AGENT_DATA && window.AGENT_DATA[curAgent] && window.AGENT_DATA[curAgent].modelTwin) || ''
    if (_twin) {
      const m = injGet(botKey(curAgent, 'model'))
      if (m) { injSet(botKey(curAgent, 'model'), m); injSet(botKey(_twin, 'model'), m) }
    }
    if (turns) injSet('toto_inj_turns_' + curAgent, turns.value)
    
    const eth = [...card.querySelectorAll('.pc-eth')].map(e => ({
      rule: e.querySelector('.pc-eth-rule').textContent.trim(),
      note: e.querySelector('.pc-eth-note').textContent.trim(),
      on: e.querySelector('.pc-inj').classList.contains('on'),
    }))
    injSet('toto_inj_ethics', JSON.stringify(eth))
    injSet('toto_inj_off', JSON.stringify(offSet()))   
    
    
    if (window.cacheAllCharts) window.cacheAllCharts(); else if (window.cacheChart) window.cacheChart(curAgent)
    const b = card.querySelector('.pc-save'); b.textContent = 'saved ✓'; setTimeout(() => b.textContent = 'save', 1800)
  })

  
  
  
  
  const notesBody = card.querySelector('.pc-notes-body')
  const botNotesBody = card.querySelector('.pc-botnotes-body')

  function renderNotes() {
    notesBody.innerHTML = buildNotesHtml(curNotes)
    wireNotes(notesBody)
    if (botNotesBody) { botNotesBody.innerHTML = botNotesHtml(curNotes, curAgent); wireNotes(botNotesBody) }
  }

  
  
  if (window.onPulse) window.onPulse('library', () => {
    if (notesBody && document.body.contains(notesBody)) { curNotes = loadNotes(); renderNotes() }
  })

  function wireNotes(root) {
    root.querySelectorAll('.pc-file-tog').forEach(tog => {
      tog.addEventListener('click', e => {
        e.stopPropagation()
        const name = tog.closest('.pc-note-file').dataset.name
        const note = curNotes.find(n => n.name === name)
        if (!note) return
        note.on = !note.on; tog.classList.toggle('on', note.on)
        saveNotes(curNotes); build()
      })
    })
    root.querySelectorAll('.pc-note-open').forEach(el => {
      el.addEventListener('click', e => {
        e.stopPropagation()
        noteOpen(curNotes.find(n => n.name === el.dataset.name))   
      })
    })
    root.querySelectorAll('.pc-src').forEach(b => {
      b.addEventListener('click', e => {
        e.stopPropagation()
        const note = curNotes.find(n => n.name === b.dataset.name); if (!note) return
        note.source = note.source === 'hil' ? 'ai' : 'hil'   
        saveNotes(curNotes); renderNotes()
      })
    })
    root.querySelectorAll('.pc-file-del').forEach(btn => {
      btn.addEventListener('click', () => {
        const note = curNotes.find(n => n.name === btn.dataset.name)
        if (note && note.lib) { if (window.botLibraryRemove) window.botLibraryRemove(note) }   
        else { curNotes = curNotes.filter(n => n.name !== btn.dataset.name); saveNotes(curNotes) }
        curNotes = loadNotes(); renderNotes(); build()
      })
    })
    root.querySelectorAll('.pc-folder-tog').forEach(tog => {
      tog.addEventListener('click', e => {
        e.stopPropagation()
        const folder = tog.closest('.pc-note-folder').dataset.folder
        const folderNotes = curNotes.filter(n => n.folder === folder)
        const anyOn = folderNotes.some(n => n.on)
        folderNotes.forEach(n => n.on = !anyOn)
        saveNotes(curNotes); renderNotes(); build()
      })
    })
    root.querySelectorAll('.pc-folder-del').forEach(btn => {
      btn.addEventListener('click', () => {
        curNotes = curNotes.filter(n => n.folder !== btn.dataset.folder)
        saveNotes(curNotes); renderNotes(); build()
      })
    })
    root.querySelectorAll('.pc-folder-caret, .pc-folder-name').forEach(el => {
      el.addEventListener('click', e => {
        e.stopPropagation()
        el.closest('.pc-note-folder').classList.toggle('collapsed')   
      })
    })
    
    
    root.querySelectorAll('.pc-note-caret, .pc-note-name').forEach(el => {
      el.addEventListener('click', e => {
        e.stopPropagation()
        el.closest('.pc-note-file').classList.toggle('collapsed')
      })
    })
    
    
    root.querySelectorAll('.pc-note-text').forEach(t => {
      t.addEventListener('input', () => {
        const note = curNotes.find(n => n.name === t.dataset.name); if (!note) return
        note.body = t.value
        saveNotes(curNotes); build()
      })
      
      t.addEventListener('click', e => e.stopPropagation())
    })
    root.querySelectorAll('.pc-note-add').forEach(btn => btn.addEventListener('click', async () => {
      const owner = btn.dataset.owner || 'hil'   
      const display = (await window.ozPrompt('note name (e.g. new-note.md):'))?.trim()
      if (!display) return
      curNotes.push({ folder: null, name: 'note-' + Date.now(), display, on: false, body: '', owner, source: 'hil' })   
      saveNotes(curNotes); renderNotes()
    }))
  }

  renderNotes()
  renderAgentFields()
}



function resetInjection() {
  Object.keys(localStorage).filter(k => k.startsWith('toto_inj_')).forEach(k => localStorage.removeItem(k))
  if (window.toggleCard) { window.toggleCard('injection', false); window.toggleCard('injection', true) }
}

window.CARD_BUILDERS.injection = buildInjection   
