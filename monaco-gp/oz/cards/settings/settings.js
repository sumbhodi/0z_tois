










































































































window.CARD_BUILDERS = window.CARD_BUILDERS || {}

function sgGet(k) { return localStorage.getItem(k) || '' }
function sgSet(k, v) { localStorage.setItem(k, v) }




function mirrorKeys() {
  try {
    const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
    if (!c || !c.invoke) return
    const keys = {}
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), m = /^toto_([a-z0-9_-]+)_key$/.exec(k || '')
      if (m && localStorage.getItem(k)) keys[m[1]] = localStorage.getItem(k)
    }
    Promise.resolve(c.invoke('keys_mirror', { keys })).then(r => {
      if (r && r.wrote && r.wrote.length) console.log('[keys] mirrored → ' + r.path + ' · ' + r.wrote.join(' '))
    }).catch(() => {})
  } catch (_) {}
}
function sgEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') }
function sgHasKey() { return PROVIDERS.some(p => sgGet('toto_' + p.id + '_key')) }
function commitFields(scope) { scope.querySelectorAll('[data-k]').forEach(el => sgSet(el.dataset.k, el.value)) }



const PROVIDERS = window.REG.providers          
const MODELS = window.REG.modelsByProvider      
const BOTS = window.REG.agents                  
















const SEARCH = [
  { id: 'tavily', name: 'Tavily', url: 'https://app.tavily.com/home', ph: 'tvly-… · general live web', tag: 'web' },
  
  
]

function sgRow(p) {
  const tag = p.tag ? `<span class="sg-tag sg-tag-${p.tag}">${p.tag}</span>` : ''
  
  const free = '<span class="sg-tag sg-tag-free">free · limited</span>'
  const payg = '<span class="sg-tag sg-tag-payg">pay as you go</span>'
  const pay = p.pay === 'free' ? free : p.pay === 'payg' ? payg : p.pay === 'both' ? free + payg : ''
  
  if (p.noKey) return `<div class="sg-row">
    <div class="sg-row-top"><span class="sg-name">${p.name}</span>${tag}</div>
    <div class="sg-nokey">no key needed — runs on this Mac. start it in the 🔧 setup card.</div>
  </div>`
  return `<div class="sg-row">
    <div class="sg-row-top"><span class="sg-name">${p.name}</span>${tag}${pay}<a class="sg-get" href="${p.url}" target="_blank" rel="noopener">get a key ↗</a></div>
    <input type="password" class="sg-key" data-k="toto_${p.id}_key" placeholder="${p.ph}" value="${sgEsc(sgGet('toto_' + p.id + '_key'))}" autocomplete="off">
  </div>`
}


function sgField(k, label, ph, rows) {
  const ctrl = rows
    ? `<textarea data-k="${k}" rows="${rows}" placeholder="${ph}">${sgEsc(sgGet(k))}</textarea>`
    : `<input type="text" data-k="${k}" placeholder="${ph}" value="${sgEsc(sgGet(k))}">`
  return `<div class="sg-field"><label>${label}</label>${ctrl}</div>`
}





function sgChromeField(P) {
  if (!(P && P.chromeHide && window.OZ_CHROME)) return ''
  const cur = window.OZ_CHROME.mode()
  const opt = (v, label, note) => `<label class="sg-chrome-opt" style="display:flex;align-items:center;gap:10px;min-height:var(--hit,44px);padding:6px 12px;border:1px solid var(--line);border-radius:var(--r-md,8px);cursor:pointer;font-size:1.05em">`
    + `<input type="radio" name="oz-chrome-mode" value="${v}"${v === cur ? ' checked' : ''} style="width:22px;height:22px;margin:0">`
    + `<span><b>${label}</b> <span class="sg-dim">· ${note}</span></span></label>`
  return `<fieldset class="sg-chrome" style="border:0;padding:0;margin:0 0 14px;display:grid;gap:8px">`
    + `<legend class="sg-sec-hint" style="padding:0;margin-bottom:6px">🪟 <b>the top bars</b> — the main bar and the apps bar, as one</legend>`
    + opt('auto', 'auto-hide', 'they show when you rest the mouse on the top bar of the highest card; Esc or F6 too')
    + opt('scroll', 'hide on scroll', 'scroll down to tuck them away, scroll up to bring them back')
    + opt('never', 'never hide', 'always there')
    + `</fieldset>`
}

function sgSelect(k, label, options) {
  const cur = sgGet(k)
  const opts = options.map(o => `<option value="${o}"${o === cur ? ' selected' : ''}>${o}</option>`).join('')
  return `<div class="sg-field"><label>${label}</label><select class="sg-select" data-k="${k}">${opts}</select></div>`
}






function sgModelField(botId, unset) {
  const allow = window.REG.agentProviders ? window.REG.agentProviders(botId) : null   
  
  
  
  
  let saved = PROVIDERS.filter(p => p.noKey || sgGet('toto_' + p.id + '_key'))
  if (allow) saved = saved.filter(p => allow.includes(p.id))   
  if (!saved.length) return `<div class="sg-field"><label>model</label><div class="sg-dim">add + save a key above to unlock a model.</div></div>`
  const cur = sgGet('toto_bot_' + botId + '_model')
  const groups = saved.map(p =>
    `<optgroup label="${p.name}">${(MODELS[p.id] || []).map(m => `<option value="${m}"${m === cur ? ' selected' : ''}>${m}</option>`).join('')}</optgroup>`).join('')
  
  let none = ''
  if (unset) {
    let live = ''; try { const pv = !cur && window.pickProvider ? window.pickProvider(botId) : null; live = (pv && pv.model) || '' } catch (_) {}
    
    
    none = typeof unset === 'string'
      ? `<option value=""${cur ? '' : ' selected'}>${sgEsc(unset)}${live ? ' \u2014 now: ' + sgEsc(live) : ''}</option>`
      : `<option value=""${cur ? '' : ' selected'}>not picked${live ? ' \u2014 runs ' + sgEsc(live) : ''}</option>`
  }
  return `<div class="sg-field"><label>model</label><select class="sg-select" data-k="toto_bot_${botId}_model" aria-label="model for ${sgEsc(botId)}">${none}${groups}</select></div>`
}






const SG_RUNG_DEFAULT = ['', 'its own model', 'claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5']
function sgLadderFields(botId) {
  const allow = window.REG.agentProviders ? window.REG.agentProviders(botId) : null
  let saved = PROVIDERS.filter(p => p.noKey || sgGet('toto_' + p.id + '_key'))
  if (allow) saved = saved.filter(p => allow.includes(p.id))
  const rows = [1, 2, 3, 4].map(n => {
    const k = 'oz_ladder_' + botId + '_' + n, cur = sgGet(k) || ''
    const groups = saved.map(p =>
      `<optgroup label="${p.name}">${(MODELS[p.id] || []).map(m => `<option value="${m}"${m === cur ? ' selected' : ''}>${m}</option>`).join('')}</optgroup>`).join('')
    const dflt = `<option value=""${cur ? '' : ' selected'}>default — ${sgEsc(SG_RUNG_DEFAULT[n])}</option>`
    const skip = n > 1 ? `<option value="skip"${cur === 'skip' ? ' selected' : ''}>skip this rung</option>` : ''
    return `<div class="sg-field"><label>rung ${n}${n === 1 ? ' · first try' : n === 4 ? ' · top' : ''}</label><select class="sg-select" data-k="${k}" aria-label="ladder rung ${n} for ${sgEsc(botId)}">${dflt}${skip}${groups}</select></div>`
  }).join('')
  return '<div class="sg-sec-hint" style="margin-top:8px">🪜 the ladder in the box’s head: one press tries the same ask again on the next rung up. bottom rung first.</div>' + rows
}



function sgFleetField() {
  const off = sgGet('oz_fleet_on') === '0'
  return '<div class="sg-sec-hint" style="margin-top:8px">🚀 on: Squiggy may hand several files out at once (box_jobs), each draft staged for your insert. off: the old road only, one file at a time in the box (sq_draft), as before the fleet.</div>' +
    `<div class="sg-field"><label>the fleet</label><select class="sg-select" data-k="oz_fleet_on" aria-label="the fleet: on or off"><option value="1"${off ? '' : ' selected'}>on: box_jobs and the box</option><option value="0"${off ? ' selected' : ''}>off: the box only (the old road)</option></select></div>`
}



function sgContextFields(botId) {
  return '<div class="sg-sec-hint" style="margin-top:8px">🧠 context — how this keeps a long chat in budget (the ✂️ / 🪗 bar under its chat).</div>' +
    sgSelect('toto_inj_histmode_' + botId, 'when it fills', ['trim', 'compact']) +
    sgSelect('toto_inj_thmode_' + botId, 'measured by', ['turns', 'pct']) +
    sgField('toto_inj_turns_' + botId, 'keep last (turns)', '20') +
    sgField('toto_inj_histpct_' + botId, 'or at (% of window)', '70')
}





function sgSelfCheck(botId) {
  
  
  const checkers = ['self']
  PROVIDERS.filter(p => !p.noKey && sgGet('toto_' + p.id + '_key')).forEach(p => (MODELS[p.id] || []).forEach(m => checkers.push(m)))
  ;['local', 'ollama'].forEach(pid => (MODELS[pid] || []).forEach(m => checkers.push(m)))
  ;(BOTS || []).forEach(b => checkers.push(b.id))
  return '<div class="sg-sec-hint" style="margin-top:8px"><img src="skin/bandaid.png" style="height:22px;vertical-align:-6px;margin-right:6px" alt="">anti-hallucination injection — <b>on</b> = auto-checks when idle + the manual button on the bar. A second read agrees, or flags it and the original does ONE more corrective round (web search for the facts). A band-aid, not a cure — off by default.</div>' +
    sgSelect('toto_inj_selfcheck_' + botId, 'injection', ['off', 'on']) +
    sgSelect('toto_inj_selfcheck_who_' + botId, 'checked by — a model = cold · a bot = its persona', checkers)
}









const MC_ROSTER = [
  { id: 'mc_auto',    label: 'autocomplete', light: true },
  
  { id: 'mc_squiggy', label: 'Box Bot' },
  { id: 'mc_teach',   label: 'Teach' },
  { id: 'mc_fix',     label: 'Fix' },
  { id: 'oz_backup',  label: 'Back up', backup: true },
]

function sgBackupFields() {
  const P = window.OZ_PROFILE, cur = sgGet('toto_backup_who')
  const bots = ((P && P.agents) ? (BOTS || []).filter(b => P.agents.includes(b.id)) : (BOTS || []))
  const rows = [['', 'the cold back up: no persona, the model below'], ['self', 'the same bot, asked again']].concat(bots.map(b => [b.id, (b.name || b.id) + ', with its own model']))
  return '<div class="sg-sec-hint" style="margin-top:8px">\ud83c\udfaf <b>the back up</b> \u2014 when a bot asks for a file and a few files could be the one, the back up is asked one numbered question and the tool runs; nothing is handed back to the bot or to you. It also takes the second try at a tool call the first bot could not shape. One file that fits is fixed with no model at all.</div>'
    + `<div class="sg-field"><label>who backs up</label><select class="sg-select" data-k="toto_backup_who" aria-label="who backs up">${rows.map(([v, t]) => `<option value="${sgEsc(v)}"${v === cur ? ' selected' : ''}>${sgEsc(t)}</option>`).join('')}</select></div>`
    + sgModelField('oz_backup', true)
}
function sgMcSubbar(sel) {
  return `<div class="sg-subbar">${MC_ROSTER.map(h => `<button class="sg-pill${h.id === sel ? ' on' : ''}" data-bot="${h.id}">${h.label}</button>`).join('')}</div>`
}





function sgModelSaid(botId, unset) {
  const cur = sgGet('toto_bot_' + botId + '_model')
  if (cur) return cur.split('/').pop()
  return typeof unset === 'string' ? unset : 'not picked'
}
function sgBotBars(card, bars) {
  card.querySelector('.sg-botfields').innerHTML = bars.filter(Boolean).map(b => sgBar(b[0], b[1], b[2], b[3], b[4])).join('')
}
function sgRenderBot(card, botId, mini) {
  const k = s => 'toto_bot_' + botId + '_' + s
  
  if (mini || botId === 'mc_squiggy') {   
    const helper = MC_ROSTER.find(h => h.id === botId) || MC_ROSTER[0]
    if (helper.backup) return sgBotBars(card, [['backup', 'the back up · ' + (sgGet('toto_backup_who') || 'cold') + ' · ' + sgModelSaid('oz_backup'), 'who backs up · its model', sgBackupFields(), true]])
    if (helper.light) return sgBotBars(card, [
      ['model', 'model · ' + sgModelSaid(botId), 'the model ' + helper.label + ' suggests with', sgModelField(botId, true), true],
      ['style', 'how it suggests', 'style · preference', sgField(k('style'), 'style', 'terse · idiomatic · type-hinted · comments-off — how suggestions should read') +
        sgField(k('preference'), 'preference', 'what to prefer or avoid when it suggests — libraries, patterns, naming…', 2)],
    ])
    const unset = botId === 'mc_squiggy' ? 'same as Squiggy' : true
    return sgBotBars(card, [
      ['profile', 'profile' + (sgGet(k('name')) ? ' · ' + sgGet(k('name')) : ''), 'name · pronouns · backstory · persona', sgField(k('name'), 'name', 'optional') +
        sgField(k('pronouns'), 'pronouns', 'they/them') +
        sgField(k('backstory'), 'backstory', 'a history or context that shapes how it speaks.', 2) +
        sgField(k('persona'), 'persona', 'core personality + instructions. the most powerful field.', 4), true],
      ['model', 'model · ' + sgModelSaid(botId, unset), 'the model it thinks with', sgModelField(botId, unset)],
      
      botId === 'mc_squiggy' ? ['ladder', '🪜 ladder', 'the four rungs the box’s ladder climbs', sgLadderFields(botId)] : null,
      
      
      botId === 'mc_squiggy' ? ['fleet', '🚀 fleet · ' + (sgGet('oz_fleet_on') === '0' ? 'off' : 'on'), 'many boxes at once (box_jobs), or the old road', sgFleetField()] : null,
      ['context', 'context · ' + (sgGet('toto_inj_histmode_' + botId) || 'trim'), 'when it fills · measured by · keep last · or at %', sgContextFields(botId)],
      ['selfcheck', 'self-check · ' + (sgGet('toto_inj_selfcheck_' + botId) || 'off'), 'the anti-hallucination pass · who checks', sgSelfCheck(botId)],
    ])
  }
  
  const reg = window.REG && window.REG.hasCap && window.REG.hasCap(botId, 'registers')
  const mind = ['mind', 'reach & mind', '⚽ super goalie · 🛎 second brain · 💭 thinking · 👁 watch', sgSwitches(botId)]
  sgBotBars(card, [
    reg
      ? ['profile', 'voices', '5th grade · phd · snippet', sgField(k('persona'), '5th grade — the house voice', 'a smart precocious 5th grader who is not sure the adult will follow, so they over-explain. lots of examples.', 3) +
          sgField(k('pronouns'), 'phd voice', 'a PhD in this subject explaining it to a PhD in interpretive dance.', 2) +
          sgField(k('backstory'), 'snippet voice', 'the answer you wanted when you googled it, before the ad and the three scrolls.', 2), true]
      : ['profile', 'profile' + (sgGet(k('name')) ? ' · ' + sgGet(k('name')) : ''), 'name · pronouns · backstory · persona', sgField(k('name'), 'name', 'optional') +
          sgField(k('pronouns'), 'pronouns', 'they/them') +
          sgField(k('backstory'), 'backstory', 'a history or context that shapes how it speaks.', 2) +
          sgField(k('persona'), 'persona', 'core personality + instructions. the most powerful field.', 4), true],
    ['model', 'model · ' + sgModelSaid(botId), 'the model it thinks with', sgModelField(botId)],
    mind[3] ? mind : null,
    ['context', 'context · ' + (sgGet('toto_inj_histmode_' + botId) || 'trim'), 'when it fills · measured by · keep last · or at %', sgContextFields(botId)],
    ['selfcheck', 'self-check · ' + (sgGet('toto_inj_selfcheck_' + botId) || 'off'), 'the anti-hallucination pass · who checks', sgSelfCheck(botId)],
  ])
  sgWireSwitches(card)
}



























































function sgSwitches(botId) { return window.SETTINGS && window.SETTINGS.switchesField ? window.SETTINGS.switchesField(botId) : '' }
function sgWireSwitches(card) { const f = card && card.querySelector('.sg-botfields'); if (f && window.SETTINGS && window.SETTINGS.wireSwitches) window.SETTINGS.wireSwitches(f) }

function sgSubbar(sel) {
  const P = window.OZ_PROFILE   
  const list = (P && P.agents) ? BOTS.filter(b => P.agents.includes(b.id)) : BOTS
  
  
  
  
  
  
  
  
  const helpers = id => ((window.AGENT_DATA && window.AGENT_DATA[id] && window.AGENT_DATA[id].helpers) || [])
    .map(h => `<button class="sg-pill${h.id === sel ? ' on' : ''}" data-bot="${sgEsc(h.id)}" data-helper-of="${sgEsc(id)}"${h.say ? ` aria-label="${sgEsc(h.say)}"` : ''}>${sgEsc(h.label || h.id)}</button>`).join('')
  const pills = list.map(b => `<button class="sg-pill${b.id === sel ? ' on' : ''}" data-bot="${b.id}">${b.label}</button>` + helpers(b.id)).join('')
  return `<div class="sg-subbar">${pills}</div>`
}


function sgLocationField() {
  let label = 'auto-detected from your connection'
  try { const m = JSON.parse(sgGet('oz_geo_manual') || 'null'); if (m && m.name) label = '📍 ' + m.name } catch (_) {}
  return `<div class="sg-field sg-loc">
    <label>location <span class="sg-dim">— weather · air · sun · moon</span></label>
    <div class="sg-loc-row">
      <input type="text" class="sg-loc-search" placeholder="search a city…" autocomplete="off">
      <button type="button" class="sg-loc-here" title="use my location (auto-detect)">📍</button>
    </div>
    <div class="sg-loc-results"></div>
    <div class="sg-loc-current">${label}</div>
  </div>`
}



function sgMeter() {
  const r = (window.OZ_METER && window.OZ_METER.export()) || null
  if (!r || !r.by_provider.length) return ''
  const k = n => n >= 1000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + 'k' : String(n)
  const rows = r.by_provider.map(p => `<div class="sg-meter-row"><span>${sgEsc(p.provider)}</span><span class="sg-meter-num">${p.requests.toLocaleString()} req · ~${k(p.tokens)} tok</span></div>`).join('')
  return `<div class="sg-meter">
    <div class="sg-sec-hint">📊 receipts — what this device routed (${r.days}d). local only · no content · no identity. your number for the table.</div>
    ${rows}
    <div class="sg-meter-row sg-meter-total"><span>total</span><span class="sg-meter-num">${r.total.requests.toLocaleString()} req · ~${k(r.total.tokens)} tok</span></div>
    <button class="sg-meter-copy" type="button">copy receipt (JSON)</button>
  </div>`
}









const SG_GROUPS = [
  { tab: 'api',   ico: '🔑', word: 'keys',  hint: 'API keys · fuel · reset' },
  { tab: 'hil',   ico: '👤', word: 'you',   hint: 'the human in the loop: who you are · where · secrets' },
  { tab: 'bot',   ico: '🤖', word: 'bots',  hint: 'each bot: profile · model · reach & mind · context · self-check' },
  { tab: 'yocal', ico: '🔧', word: 'yocal', hint: 'your local engine, on this Mac' },
  { tab: 'safe',  ico: '🔒', word: 'safe',  hint: 'the safe: what this app keeps locked' },
]

function sgGroupButtons(mini, noYocal) {
  const G = SG_GROUPS.filter(g => !(g.tab === 'yocal' && noYocal) && !(g.tab === 'safe' && mini))
  return `<div class="sg-tabs gear-btns" role="group" aria-label="settings: ${G.length} groups" data-on="" style="--gear-n:${G.length}">`
    + G.map(g => `<button type="button" class="sg-tab gear-btn" data-tab="${g.tab}" aria-pressed="false" title="${sgEsc(g.hint)}" aria-label="${sgEsc(g.word + ': ' + g.hint)}"><span class="gear-btn-ico" aria-hidden="true">${g.ico}</span><span class="gear-btn-word">${g.word}</span></button>`).join('')
    + '</div>'
}


function sgBar(id, title, hint, body, dflt) {
  let open = null; try { open = JSON.parse(sessionStorage.getItem('oz_gear_open_app') || 'null') } catch (_) {}
  const isOpen = Array.isArray(open) ? open.indexOf(id) > -1 : !!dflt
  return `<details class="abar" data-bar="${sgEsc(id)}"${isOpen ? ' open' : ''}><summary><span>${sgEsc(title)}</span><span class="abar-hint">${sgEsc(hint)}</span></summary><div class="abar-body">${body}</div></details>`
}

function sgMainKey(p) { return p.id === 'anthropic' || p.id === 'gemini' || !!p.noKey }

function sgSaidKeys(list) { const k = list.filter(p => !p.noKey), n = k.filter(p => sgGet('toto_' + p.id + '_key')).length; return k.length ? ' · ' + (n ? n + ' saved' : 'none saved') : '' }























































































function buildSettings(opts) {
  
  const mini = !!(opts && opts.mini)   
  const ov = document.createElement('div')
  ov.className = 'sg-overlay' + (mini ? ' sg-mini' : '')
  const tipOpen = sgGet('toto2_byok_tip') !== 'off'
  
  
  
  const _P = window.OZ_PROFILE, deluxe = !_P, googleOnly = !!(_P && _P.googleOnly)
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const noYocal = googleOnly || !window.__TAURI__ || window.ozLocalOff === true
  let apiProviders = googleOnly ? PROVIDERS.filter(p => p.id === 'gemini') : PROVIDERS
  
  
  
  
  if (!window.__TAURI__ || window.ozLocalOff === true) apiProviders = apiProviders.filter(p => !p.noKey && p.id !== 'local' && p.id !== 'ollama')
  ov.innerHTML = `
   <div class="sg-modal" role="dialog" aria-modal="true">
    <div class="sg-modal-head"><span class="sg-modal-title"><span class="sg-modal-ic">⚙️</span> settings</span></div>
    <div class="sg-body sg-gearpage">

      <!-- <div class="sg-tabs">
        <button class="sg-tab on" data-tab="api">API</button>
        <button class="sg-tab" data-tab="hil">HIL</button>
        <button class="sg-tab" data-tab="bot">${mini ? 'bots' : 'BOT'}</button>
        ${noYocal ? '' : '<button class="sg-tab" data-tab="yocal">yocal</button>'}
        ${mini ? '' : '<button class="sg-tab" data-tab="safe">🔒 safe</button>'}
      </div>   <- kept; (27 Nov 2026) the five thin tabs became the bot gear's big buttons (sgGroupButtons, above). Same data-tab,
               same .sg-tab class, so every caller and every seat that presses .sg-tab[data-tab="bot"] still finds its button. -->
      ${sgGroupButtons(mini, noYocal)}

      <div class="sg-panel sg-gearpage" data-panel="api" hidden>
        



        ${sgBar('keys', 'main keys' + sgSaidKeys(apiProviders.filter(sgMainKey)), (window.ozLocalOff === true ? 'Anthropic · Gemini' : 'Anthropic · Gemini · yocal') + ' · your own keys'    , `
        <div class="sg-gate">
          <div class="sg-gate-key">🔑</div>
          



          
          <div class="sg-gate-copy"><b>the keys to 0z</b><br><span class="sg-dim">the cards work keyless — the bots need brains. a key wakes them up. it lives in your browser and calls the provider direct — never a server of ours. free tickets exist (Gemini).</span></div>
        </div>
        ${false ? `<div class="sg-factory" style="margin-top:8px"><div class="sg-sec-hint" id="sg-pull-hint">📥 <b>keys from the desk</b> — copies the keys you already saved on this Mac (the one key drawer, <code>~/Local/0z-desk/keys.json</code>) into this app. A key that is not in the drawer stays as it is.</div><button class="sg-pull" aria-label="keys from the desk" aria-describedby="sg-pull-hint">📥 keys from the desk</button></div>` : ''}
        


















        ${!window.__TAURI__ ? `
        <div class="sg-ferryman">
          <span class="sg-ferryman-ic" aria-hidden="true">&#9204;</span>
          <span>This build is free and stays free. We judge you silently if you are paying for
          tokens but not the ferryman on the river Styx.
          <a class="sg-ferryman-link" href="#" data-fupm="1">FUPM &#8594;</a></span>
        </div>` : ''}
        <div class="sg-providers">${apiProviders.filter(sgMainKey).map(sgRow).join('')}</div>
        <button class="sg-info" title="about keys — click to hide / show">ⓘ</button>
        <div class="sg-tip${tipOpen ? ' open' : ''}">
          
        ${googleOnly
            ? `🎟️ <b>free ticket to oz</b> — grab a free key from <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> (no card), paste it above, and you're in. one key runs chat + pictures.`
            : `🎟️ <b>free ticket to oz</b> — Google hands you a key free, no card:
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>.
          paste it above and you're in.<br>
          want the strongest models? <b>i recommend <a href="https://www.anthropic.com/api" target="_blank" rel="noopener">Anthropic</a></b> — it's who toto's built on.`}
        </div>`)}
        ${apiProviders.some(p => !sgMainKey(p) && p.tag !== 'image') ? sgBar('more', 'more keys' + sgSaidKeys(apiProviders.filter(p => !sgMainKey(p) && p.tag !== 'image')), apiProviders.filter(p => !sgMainKey(p) && p.tag !== 'image').map(p => p.name).join(' · '), `
        <div class="sg-providers">${apiProviders.filter(p => !sgMainKey(p) && p.tag !== 'image').map(sgRow).join('')}</div>`) : ''}
        ${(apiProviders.some(p => p.tag === 'image') || !googleOnly) ? sgBar('pics', 'pictures & search' + sgSaidKeys(apiProviders.filter(p => p.tag === 'image').concat(googleOnly ? [] : SEARCH)), 'picture keys · web search keys', `
        <div class="sg-providers">${apiProviders.filter(p => !sgMainKey(p) && p.tag === 'image').map(sgRow).join('')}</div>
        ${googleOnly ? '' : `<div class="sg-searchkeys">
          <div class="sg-sec-hint">🔍 web search keys — optional. <b>DuckDuckGo + Wikipedia are keyless</b> and always on; add a key to unlock the others. same toll: the key calls them direct, never us.</div>
          ${SEARCH.map(sgRow).join('')}
        </div>`}`) : ''}
        ${(window.__TAURI__ || sgMeter()) ? sgBar('fuel', '⛽ fuel & receipts', 'what each provider has left · what this device routed', `
        



        ${window.__TAURI__ ? `<div class="sg-fuel" style="margin-top:14px"><div class="sg-sec-hint">⛽ <b>fuel</b> — what each provider has left: your top-ups minus what the bots spent (every app). it can go below zero; nothing stops. <span class="sg-dim">prices: oz/prices.json</span></div>
          <div class="sg-fuel-list" role="list" aria-label="fuel per provider"></div></div>` : ''}
        ${sgMeter()}`) : ''}
        ${sgBar('reset', '↺ reset & trash', 'factory reset · this app\'s trash · reset keys · sandbox files · each two presses but the trash', `
        <div class="sg-factory">
          <div class="sg-sec-hint">↺ <b>factory reset</b> — puts oz back to out-of-box.
            <b>KEPT:</b> your API keys · My Music · the time-travel map · everything you authored
            (studio pools, prunes, curations, doctrines, your author roster, custom feeds, saved towns, muzzle list).
            <b>WIPED:</b> bot voices and personas, chats, card state, drafts, and the papers (My View, The Feedline, the newsie's bible and drawer, the reading log). Two presses — the first one counts.</div>
          <button class="sg-reset">↺ factory reset — keep my keys</button>
        </div>
        ${window.__TAURI__ ? `<div class="sg-factory">
          <div class="sg-sec-hint" id="sg-trash-hint">🗑 <b>this app's trash</b> — what you and the bots deleted, kept in the sandbox. One press moves it to the Mac's Trash (put it back from Finder). <b>Saved chats stay.</b></div>
          <button class="sg-trash" aria-label="empty this app's trash" aria-describedby="sg-trash-hint">🗑 …</button>
        </div>` : ''}
        <div class="sg-factory">
          <div class="sg-sec-hint">🔑 <b>reset keys</b> — the exact opposite of the button above: it wipes
            <b>only</b> your API and search keys and leaves every setting, paper and pool alone.
            <b>oz cannot give a key back</b> — you re-paste it from the provider. Two presses.</div>
          <button class="sg-keys">🔑 reset keys — wipe my API keys</button>
        </div>
        <div class="sg-factory">
          <div class="sg-sec-hint">🗂️ <b>delete sandbox files</b> — the only one that reaches <b>disk</b>.
            Everything in the sandbox: files you dragged in, files a bot wrote, code,
            docs, the papers. They go to <b>this app's trash</b> (🗑 above), and from there to the Mac's Trash when you empty it.
            Settings and keys are untouched. Two presses.</div>
          <button class="sg-sandbox">🗂️ delete sandbox files — off disk, for good</button>
        </div>`)}
      </div>

      <div class="sg-panel sg-gearpage" data-panel="hil" hidden>
        

























        ${sgBar('about', 'about you' + (sgGet('toto_userName') ? ' · ' + sgGet('toto_userName') : ''), 'name · pronouns · who i am · life · what i\'m doing · anything else', `
        <p class="sg-sec-hint">🧠 the human in the loop — who every bot is talking to, and where. all optional. feeds your custom injection.</p>
        ${sgField('toto_userName', 'name', 'optional')}
        ${sgField('toto_userPronouns', 'pronouns', 'they/them')}
        ${sgField('toto_userWho', 'who i am', 'background, identity, history…', 2)}
        ${sgField('toto_userLife', 'life context', 'situation, health, constraints…', 2)}
        ${sgField('toto_userDoing', "what i'm doing", 'the current mission, in a line or two.', 2)}
        ${sgField('toto_userElse', 'anything else', 'how to treat you, preferences, pet peeves — whatever helps.', 2)}`)}
        ${sgBar('where', 'where' + (function () { try { const m = JSON.parse(sgGet('oz_geo_manual') || 'null'); return m && m.name ? ' · ' + m.name : ' · auto' } catch (_) { return '' } })(), 'your city, for weather · air · sun · moon', `
        ${sgLocationField()}`)}
        ${sgChromeField(_P) ? sgBar('bars', '🪟 top bars' + (window.OZ_CHROME ? ' · ' + window.OZ_CHROME.mode() : ''), 'auto-hide · hide on scroll · never hide', `
        ${sgChromeField(_P)}`) : ''}
        ${window.__TAURI__ ? sgBar('secrets', '🗝 secrets', 'kept in this Mac\'s Keychain, never shown to a bot', `
        ${window.__TAURI__ ? `<div class="sg-factory" id="sg-secrets" style="margin-top:14px">
          <div class="sg-sec-hint" id="sg-sec-hint">🗝 <b>secrets</b> — saved in this Mac's Keychain, <b>never shown to a bot</b>. A bot writes the label as a token (<code>{{me.phone}}</code>) and the app puts the value in as the tool runs. Bank, SSN and card numbers are not kept here (the form card holds those in memory only).</div>
          <div class="sg-sec-list" role="list" aria-label="saved secrets"></div>
          <div class="ls-row" style="gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px">
            <input class="sg-sec-label" aria-label="secret label" placeholder="me.phone" style="flex:1 1 120px" autocomplete="off" spellcheck="false">
            <select class="sg-sec-tier" aria-label="secret kind"><option value="profile">📇 me (dob, phone, address…)</option><option value="key">🗝 password or key</option></select>
            <input class="sg-sec-value" type="text" aria-label="secret value, shown" placeholder="the value" style="flex:2 1 160px" autocomplete="off" spellcheck="false">
            <button type="button" class="sg-sec-eye" aria-label="hide the value" aria-pressed="false">👁</button>
            <button type="button" class="sg-sec-save" aria-label="save this secret">🗝 save</button>
          </div>
          <div class="sg-sec-chunks" aria-live="polite" aria-label="the value, read back in chunks" style="font:600 20px/1.4 Menlo,ui-monospace,monospace;letter-spacing:.06em;margin-top:4px;min-height:1.4em"></div>
        </div>` : ''}`) : ''}
      </div>

      <div class="sg-panel" data-panel="bot" hidden>
        <p class="sg-sec-hint">${mini ? "🤖 Monaco's helpers — autocomplete, Box Bot (it types Squiggy's drafts · ✓ check · fix button), Teach, Fix &amp; the back up. each its OWN model + how it behaves. autocomplete is light (model + your style); the three that talk get a full persona + a context/prune policy. keys live in <b>API</b> · your local in <b>yocal</b>." : '🤖 each agent: its own name, voice, persona, model + injection. same custom injection — change one, change both.'}</p>
        ${mini ? sgMcSubbar('mc_auto') : sgSubbar(_P && _P.houseBot ? _P.houseBot : 'toto')}
        <div class="sg-botfields sg-gearpage"></div>
        ${deluxe && !mini ? '<div class="sg-nav"><button class="sg-go" data-go="injection">💉 injection config</button><button class="sg-go" data-go="axe">🪓 woodshop</button></div>' : ''}
      </div>

      ${noYocal ? '' : `<div class="sg-panel" data-panel="yocal" hidden>
        <p class="sg-sec-hint">🔧 your local engine — yocal (words), on this Mac. no key, no cloud, nothing leaves the machine.</p>
        <div class="sg-engines"></div>
      </div>`}

      ${mini ? '' : `<div class="sg-panel" data-panel="safe" hidden>
        



        <div class="sg-safe"></div>
      </div>`}

      <div class="sg-close-row"><button class="sg-close-btn" type="button">✕ close</button></div>
    </div>
    <div class="sg-foot"><button class="sg-save">save</button></div>
   </div>`
  
  ov.addEventListener('click', e => { if (e.target === ov && window.OZ_SETTINGS) window.OZ_SETTINGS.close() })
  wireSettings(ov, mini)
  return ov
}

function wireSettings(card, mini) {

  
  card.querySelectorAll('input[name="oz-chrome-mode"]').forEach(r => r.addEventListener('change', () => { if (r.checked && window.OZ_CHROME) window.OZ_CHROME.setMode(r.value) }))

  
  
  
  
  
  
  
  
  
  const secC = () => window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
  async function secPaint() {
    const L = card.querySelector('.sg-sec-list'), c = secC(); if (!L || !c || !c.invoke) return
    let rows = []; try { rows = await c.invoke('secret_list', {}) } catch (err) { L.textContent = '⚠ ' + ((err && err.message) || err); return }
    L.innerHTML = rows.length ? rows.map(r => '<div role="listitem" class="ls-row" style="gap:6px;align-items:center"><span style="flex:1 1 auto"><code>{{' + sgEsc(r.label) + '}}</code> ' + (r.tier === 'key' ? '🗝' : '📇') + '</span><button type="button" class="sg-sec-copy" data-l="' + sgEsc(r.label) + '" aria-label="copy ' + sgEsc(r.label) + ', clears in a minute">📋</button><button type="button" class="sg-sec-forget" data-l="' + sgEsc(r.label) + '" aria-label="forget ' + sgEsc(r.label) + '">🗑</button></div>').join('') : '<div class="sg-dim">none saved yet</div>'
  }
  const chunk = v => String(v || '').replace(/\s+/g, '').replace(/(.{3,4})(?=.)/g, '$1 · ')
  card.addEventListener('input', e => { if (e.target.closest('.sg-sec-value')) { const k = card.querySelector('.sg-sec-chunks'); if (k) k.textContent = chunk(e.target.value) } })
  card.addEventListener('click', async e => {
    const eye = e.target.closest('.sg-sec-eye'), sv = e.target.closest('.sg-sec-save'), cp = e.target.closest('.sg-sec-copy'), fg = e.target.closest('.sg-sec-forget')
    if (!eye && !sv && !cp && !fg) return
    e.stopPropagation(); const c = secC(); if (!c || !c.invoke) return
    const box = card.querySelector('.sg-sec-value'), chunks = card.querySelector('.sg-sec-chunks')
    if (eye) { const hide = box.type !== 'password'; box.type = hide ? 'password' : 'text'; eye.setAttribute('aria-pressed', hide ? 'true' : 'false'); eye.setAttribute('aria-label', hide ? 'show the value' : 'hide the value'); box.setAttribute('aria-label', hide ? 'secret value, hidden' : 'secret value, shown'); if (chunks) chunks.hidden = hide; return }
    if (sv) {
      const label = card.querySelector('.sg-sec-label').value.trim(), tier = card.querySelector('.sg-sec-tier').value
      try { await c.invoke('secret_set', { label, tier, value: box.value }); box.value = ''; if (chunks) chunks.textContent = ''; card.querySelector('.sg-sec-label').value = ''; sv.textContent = '✓ saved {{' + label + '}}'; setTimeout(() => { sv.textContent = '🗝 save' }, 2500); secPaint() }
      catch (err) { sv.textContent = '⚠ ' + ((err && err.message) || err).replace(/^refused: /, '') }
      return
    }
    if (cp) { try { await c.invoke('secret_copy', { label: cp.dataset.l }); cp.textContent = '✓'; setTimeout(() => { cp.textContent = '📋' }, 60000) } catch (err) { cp.textContent = '⚠' } return }
    if (fg) {
      if (fg.dataset.armed !== '1') { fg.dataset.armed = '1'; fg.textContent = '🗑?'; fg.setAttribute('aria-label', 'press again to forget ' + fg.dataset.l); setTimeout(() => { if (fg.isConnected && fg.dataset.armed === '1') { fg.dataset.armed = ''; fg.textContent = '🗑' } }, 5000); return }
      try { await c.invoke('secret_forget', { label: fg.dataset.l }) } catch (_) {}
      secPaint()
    }
  })
  secPaint()

  
  
  async function sgFuelPaint(focusId) {
    const L = card.querySelector('.sg-fuel-list'), c = secC(); if (!L || !c || !c.invoke) return
    let F; try { F = await c.invoke('fuel_state', {}) } catch (err) { L.textContent = '⚠ ' + ((err && err.message) || err); return }
    const W = {}; (F.wallets || []).forEach(w => { W[w.provider] = w })
    ;(PROVIDERS || []).forEach(p => { if (!W[p.id] && !p.noKey && p.id !== 'local' && p.id !== 'ollama' && sgGet('toto_' + p.id + '_key')) W[p.id] = { provider: p.id, loaded: 0, spent: 0, left: 0, unpriced: 0, day: 0, week: 0, month: 0, topups: 0 } })
    const name = id => { const p = (PROVIDERS || []).find(x => x.id === id) || {}; return p.name || p.label || id }, $ = n => '$' + Math.abs(Number(n) || 0).toFixed(2)
    const rows = Object.values(W)
    if (!rows.length) { L.innerHTML = '<div class="sg-dim">no keys and no spend yet: save a key above, then top it up here.</div>'; return }
    L.innerHTML = rows.map(w => {
      const neg = w.left < 0, pct = w.loaded > 0 ? Math.max(0, Math.min(100, Math.round(w.left / w.loaded * 100))) : 0, id = sgEsc(w.provider), nm = sgEsc(name(w.provider))
      const left = neg ? '−' + $(w.left) + ' below zero' : $(w.left) + ' left'
      return '<div role="listitem" class="sg-fuel-row" style="margin-top:10px;padding:10px;border-radius:10px;border:1px solid ' + (neg ? '#c0392b' : 'rgba(128,128,128,.35)') + '">'
        + '<div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><b style="font-size:1.1em">' + nm + '</b><span style="font-size:1.25em;font-weight:700;color:' + (neg ? '#e74c3c' : 'inherit') + '">' + (neg ? '🔴 ' : '⛽ ') + left + '</span><span class="sg-dim">of ' + $(w.loaded) + ' loaded</span></div>'
        + '<div aria-hidden="true" style="height:10px;border-radius:5px;background:rgba(128,128,128,.25);margin:6px 0;overflow:hidden"><div style="height:100%;width:' + pct + '%;background:' + (neg ? '#e74c3c' : pct < 20 ? '#f39c12' : '#2ecc71') + '"></div></div>'
        + '<div class="sg-dim">spent today ' + $(w.day) + ' · this week ' + $(w.week) + ' · this month ' + $(w.month) + (w.unpriced ? ' · ' + w.unpriced + ' calls with no price yet' : '') + '</div>'
        + '<div style="display:flex;gap:8px;margin-top:8px;align-items:center"><input class="sg-in sg-fuel-amt" data-fuel="' + id + '" type="number" step="0.01" inputmode="decimal" placeholder="amount in $" aria-label="top-up amount for ' + nm + ', in dollars" style="max-width:10em">'
        + '<button type="button" class="sg-fuel-add" data-fuel="' + id + '" aria-label="add a top-up for ' + nm + '" style="font-size:1.05em;padding:6px 14px;border-radius:999px;cursor:pointer">＋ top up</button>'
        + '<span class="sg-fuel-said sg-dim" data-fuel="' + id + '" role="status" aria-live="polite"></span></div></div>'
    }).join('')
    L.querySelectorAll('.sg-fuel-add').forEach(b => b.addEventListener('click', async () => {
      const id = b.dataset.fuel, inp = L.querySelector('.sg-fuel-amt[data-fuel="' + id + '"]'), said = L.querySelector('.sg-fuel-said[data-fuel="' + id + '"]'), amt = Number(inp && inp.value)
      if (!inp || !isFinite(amt) || amt === 0) { if (said) said.textContent = 'type an amount first (a negative one corrects a mistake)'; if (inp) inp.focus(); return }
      b.disabled = true
      try { const r = await c.invoke('fuel_topup', { provider: id, amount: amt }); await sgFuelPaint(id); const s2 = card.querySelector('.sg-fuel-said[data-fuel="' + id + '"]'); if (s2) s2.textContent = '✓ added ' + (r.added.amount < 0 ? '−' : '') + '$' + Math.abs(r.added.amount).toFixed(2) }
      catch (err) { if (said) said.textContent = '⚠ ' + ((err && err.message) || err); b.disabled = false }
    }))
    if (focusId) { const f = L.querySelector('.sg-fuel-add[data-fuel="' + focusId + '"]'); if (f) f.focus() }
  }
  sgFuelPaint()
  
  
  
  
  card.addEventListener('click', async e => {
    const b = e.target.closest('.sg-pull'); if (!b) return
    e.stopPropagation(); const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); if (!c || !c.invoke) return
    b.disabled = true
    try {
      const r = await c.invoke('keys_pull'), got = []
      for (const [id, val] of Object.entries((r && r.keys) || {})) {
        const k = 'toto_' + id + '_key'; if (!val || sgGet(k) === val) continue
        sgSet(k, val); got.push(id + '…' + String(val).slice(-4))
        card.querySelectorAll('[data-k="' + k + '"]').forEach(el => { el.value = val })
      }
      b.textContent = got.length ? '✓ ' + got.length + ' key' + (got.length === 1 ? '' : 's') + ' from the desk: ' + got.join(' · ') : (r && r.why) ? '📥 ' + r.why : '📥 already the same as the desk'
    } catch (err) { b.textContent = '⚠ ' + ((err && err.message) || err) }
    b.disabled = false
  })
  
  
  
  const sgCore = () => window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
  const sgMB = n => n >= 1048576 ? (n / 1048576).toFixed(n >= 104857600 ? 0 : 1) + ' MB' : n >= 1024 ? Math.round(n / 1024) + ' KB' : n + ' bytes'
  async function sgTrashSize() {
    const b = card.querySelector('.sg-trash'), c = sgCore(); if (!b || !c || !c.invoke) return
    try { const r = await c.invoke('trash_size'); b.textContent = r.bytes ? '🗑 ' + sgMB(r.bytes) + (r.kept ? ' · ' + r.kept + ' saved chat' + (r.kept === 1 ? '' : 's') + ' stay' : '') : '🗑 empty' + (r.kept ? ' · ' + r.kept + ' saved chat' + (r.kept === 1 ? '' : 's') + ' kept' : ''); b.disabled = !r.bytes }
    catch (err) { b.textContent = '🗑 ?'; b.title = String((err && err.message) || err) }
  }
  sgTrashSize()
  card.addEventListener('click', async e => {
    const b = e.target.closest('.sg-trash'); if (!b) return
    e.stopPropagation(); const c = sgCore(); if (!c || !c.invoke) return
    b.disabled = true; b.textContent = '🗑 moving…'
    try { const r = await c.invoke('trash_empty'); b.textContent = r.moved ? '✓ ' + sgMB(r.bytes) + ' moved to the Mac\'s Trash' + (r.kept ? ' · ' + r.kept + ' saved chat' + (r.kept === 1 ? '' : 's') + ' kept' : '') : '🗑 empty'; if (r.to) b.title = r.to }
    catch (err) { b.textContent = '⚠ ' + ((err && err.message) || err); b.disabled = false }
  })
  card.addEventListener('click', async e => {
    const b = e.target.closest('.sg-reset'); if (!b) return
    e.stopPropagation()
    const F = window.OZ_FACTORY
    if (!F) { b.textContent = 'factory.js not loaded — nothing done'; return }
    if (b.dataset.armed !== '1') {
      const n = F.peek().length
      b.dataset.armed = '1'
      b.textContent = `↺ press again to wipe ${n} setting${n === 1 ? '' : 's'} and the papers — keys kept`
      setTimeout(() => { if (b.dataset.armed === '1') { b.dataset.armed = ''; b.textContent = '↺ factory reset — keep my keys' } }, 6000)
      return
    }
    
    
    b.dataset.armed = ''
    let n
    try { n = await F.reset() } catch (err) { b.textContent = '⚠ ' + ((err && err.message) || err); return }
    b.textContent = `✓ reset — ${n} wiped, your keys kept, a copy in the sandbox trash. reloading…`
    setTimeout(() => { try { location.reload() } catch (_) {} }, 900)
  })
  
  
  
  
  card.addEventListener('click', e => {
    const b = e.target.closest('.sg-keys'); if (!b) return
    e.stopPropagation()
    const F = window.OZ_FACTORY
    if (!F || !F.resetKeys) { b.textContent = 'factory.js not loaded — nothing done'; return }
    if (b.dataset.armed !== '1') {
      const n = F.peekKeys().length
      if (!n) { b.textContent = '🔑 no keys saved — nothing to wipe'
                setTimeout(() => { b.textContent = '🔑 reset keys — wipe my API keys' }, 3000); return }
      b.dataset.armed = '1'
      b.textContent = `🔑 press again to wipe ${n} key${n === 1 ? '' : 's'} — you re-paste them from the provider`
      setTimeout(() => { if (b.dataset.armed === '1') { b.dataset.armed = ''; b.textContent = '🔑 reset keys — wipe my API keys' } }, 6000)
      return
    }
    const n = F.resetKeys()
    b.dataset.armed = ''
    b.textContent = `✓ ${n} key${n === 1 ? '' : 's'} wiped — paste a new one above to wake the bots`
  })
  card.addEventListener('click', async e => {
    const b = e.target.closest('.sg-sandbox'); if (!b) return
    e.stopPropagation()
    const FS = window.OZ_FS
    if (!FS || !FS.wipeSandbox) { b.textContent = 'fs.js not loaded — nothing done'; return }
    if (b.dataset.armed !== '1') {
      const n = FS.peekSandbox().length
      if (!n) { b.textContent = '🗂️ the sandbox is already empty'
                setTimeout(() => { b.textContent = '🗂️ delete sandbox files — off disk, for good' }, 3000); return }
      b.dataset.armed = '1'
      
      
      
      b.textContent = `🗂️ press again to move ${n} file${n === 1 ? '' : 's'} to this app's trash`
      setTimeout(() => { if (b.dataset.armed === '1') { b.dataset.armed = ''; b.textContent = '🗂️ delete sandbox files — off disk, for good' } }, 6000)
      return
    }
    b.dataset.armed = ''
    b.textContent = '🗂️ deleting…'
    const n = await FS.wipeSandbox()
    b.textContent = `✓ ${n} file${n === 1 ? '' : 's'} gone from ~/Documents/0z/monaco-gp/sandbox`
  })

  
  
  
  
  
  
  
  const sgRow = card.querySelector('.sg-tabs')
  const sgPick = tab => {
    if (sgRow) sgRow.dataset.on = tab || ''
    card.querySelectorAll('.sg-tab').forEach(x => { const on = x.dataset.tab === tab; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false') })
    card.querySelectorAll('.sg-panel').forEach(p => { p.hidden = p.dataset.panel !== tab })
  }
  card._sgPick = sgPick
  
  card.addEventListener('change', e => {
    const el = e.target, bar = el && el.closest && el.closest('details.abar'); if (!bar || el.tagName !== 'SELECT') return
    const t = bar.querySelector('summary > span'); if (!t) return
    const said = el.value ? el.value.split('/').pop() : ((el.selectedOptions[0] || {}).textContent || '').split(' \u2014 ')[0]
    if (/_model$/.test(el.dataset.k || '') && bar.dataset.bar === 'model') t.textContent = 'model · ' + said
    else if (/^toto_inj_histmode_/.test(el.dataset.k || '')) t.textContent = 'context · ' + said
    else if (/^toto_inj_selfcheck_(?!who_)/.test(el.dataset.k || '')) t.textContent = 'self-check · ' + said
    else if (el.dataset.k === 'oz_fleet_on') t.textContent = '🚀 fleet · ' + (el.value === '0' ? 'off' : 'on')   
  })
  
  card.addEventListener('toggle', e => { if (!e.target.matches || !e.target.matches('details.abar')) return; try { sessionStorage.setItem('oz_gear_open_app', JSON.stringify(Array.from(card.querySelectorAll('.sg-panel details.abar[open]')).map(d => d.dataset.bar))) } catch (_) {} }, true)
  card.querySelectorAll('.sg-tab').forEach(t => t.addEventListener('click', e => {
    e.preventDefault()
    if (sgRow && sgRow.dataset.on === t.dataset.tab) { sgPick(''); return }
    sgPick(t.dataset.tab)
    
    
    if (t.dataset.tab === 'yocal' && window.ozEngines) { const eng = card.querySelector('.sg-engines'); if (eng) window.ozEngines.renderInto(eng, 'all') }
    
    
    if (t.dataset.tab === 'safe' && window.OZ_SAFE) { const sf = card.querySelector('.sg-safe'); if (sf) window.OZ_SAFE.renderInto(sf) }
  }))
  
  if (!sgHasKey()) { sgPick('api'); const mk = card.querySelector('details.abar[data-bar="keys"]'); if (mk) mk.open = true } else sgPick('')
  wireLocation(card)
  
  const mc = card.querySelector('.sg-meter-copy')
  if (mc) mc.addEventListener('click', () => { try { navigator.clipboard.writeText(JSON.stringify(window.OZ_METER.export(), null, 2)); const o = mc.textContent; mc.textContent = '✓ copied'; setTimeout(() => mc.textContent = o, 1500) } catch (_) {} })
  
  const eng = card.querySelector('.sg-engines')
  if (eng && window.ozEngines) window.ozEngines.renderInto(eng, 'all')

  
  
  const closeGear = () => {
    const gearBtn = document.querySelector('.tb-btn[data-card="gear"]'); if (gearBtn) gearBtn.classList.remove('active')
    if (window.toggleCard) window.toggleCard('gear', false)
  }
  card.querySelectorAll('.sg-x, .sg-close-btn').forEach(b => b.addEventListener('click', closeGear))

  
  const info = card.querySelector('.sg-info')
  const tip = card.querySelector('.sg-tip')
  info.addEventListener('click', () => sgSet('toto2_byok_tip', tip.classList.toggle('open') ? 'on' : 'off'))

  
  
  const _P = window.OZ_PROFILE
  
  const _firstBot = mini ? 'mc_auto' : ((_P && _P.houseBot) || (_P && _P.agents && _P.agents[0]) || 'toto')
  sgRenderBot(card, _firstBot, mini)
  card.querySelectorAll('.sg-pill[data-bot]').forEach(p => p.addEventListener('click', () => {
    commitFields(card.querySelector('.sg-botfields'))
    card.querySelectorAll('.sg-pill[data-bot]').forEach(x => x.classList.toggle('on', x === p))
    sgRenderBot(card, p.dataset.bot, mini)
  }))
  
  card.querySelectorAll('.sg-go').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.go === 'injection') { if (window.toggleCard) window.toggleCard('injection', true) }
    else document.querySelector('.tb-btn[data-card="axe"]')?.click()
  }))

  
  const save = card.querySelector('.sg-save')
  
  
  
  
  card.querySelectorAll('.sg-key').forEach(el => el.addEventListener('input', () => { card._lastKey = el.dataset.k }))
  save.addEventListener('click', () => {
    try {
      const prov = k => (/^toto_(.+)_key$/.exec(String(k || '')) || [])[1] || ''
      const changed = Array.from(card.querySelectorAll('.sg-key')).filter(el => el.value.trim() && el.value !== sgGet(el.dataset.k)).map(el => el.dataset.k)
      const typed = card._lastKey && (card.querySelector('.sg-key[data-k="' + card._lastKey + '"]') || {}).value
      const winner = (typed && String(typed).trim()) ? card._lastKey : changed[changed.length - 1]
      if (winner && prov(winner)) sgSet('toto_default_provider', prov(winner))
    } catch (_) {}
    commitFields(card)
    mirrorKeys()   
    if (window.pulse) window.pulse('ctx')   
    if (!sgHasKey()) {   
      save.textContent = 'add a key to enter oz ↑'; save.classList.add('sg-saved')
      setTimeout(() => { save.textContent = 'save'; save.classList.remove('sg-saved') }, 1800)
      
      try { if (window.OZ_PROFILE && window.OZ_PROFILE.lean && sgHasKey() && !document.querySelector('.tb-btn[data-card="newsie"], .tb-btn[data-agent="newsie"]')) setTimeout(() => location.reload(), 900) } catch (_) {}
      return
    }
    save.textContent = 'saved ✓'; save.classList.add('sg-saved')
    setTimeout(() => {
      const gearBtn = document.querySelector('.tb-btn[data-card="gear"]')   
      if (gearBtn) gearBtn.classList.remove('active')
      if (window.toggleCard) window.toggleCard('gear', false)
    }, 450)
  })
}



function wireLocation(card) {
  const search = card.querySelector('.sg-loc-search')
  if (!search) return
  const results = card.querySelector('.sg-loc-results')
  const current = card.querySelector('.sg-loc-current')
  const refresh = () => { if (window.OZ_CLOCK) window.OZ_CLOCK.refresh() }

  function setLoc(lat, lon, name) {
    sgSet('oz_geo_manual', JSON.stringify({ lat, lon, name }))
    localStorage.removeItem('oz_geo')
    current.textContent = '📍 ' + name
    results.innerHTML = ''; search.value = ''
    refresh()
  }

  
  card.querySelector('.sg-loc-here').addEventListener('click', () => {
    localStorage.removeItem('oz_geo_manual'); localStorage.removeItem('oz_geo')
    current.textContent = 'auto-detected from your connection'
    refresh()
  })

  
  let t = null
  search.addEventListener('input', () => {
    clearTimeout(t)
    const q = search.value.trim()
    if (q.length < 2) { results.innerHTML = ''; return }
    t = setTimeout(async () => {
      try {
        const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`)
        const hits = (await r.json()).results || []
        results.innerHTML = hits.map((p, i) =>
          `<button type="button" class="sg-loc-hit" data-i="${i}">${sgEsc(p.name)}${p.admin1 ? ', ' + sgEsc(p.admin1) : ''} <span class="sg-dim">${sgEsc(p.country_code || '')}</span></button>`).join('')
        results.querySelectorAll('.sg-loc-hit').forEach((b, i) => b.addEventListener('click', () => {
          const p = hits[i]; setLoc(p.latitude, p.longitude, p.name + (p.admin1 ? ', ' + p.admin1 : ''))
        }))
      } catch (_) { results.innerHTML = '<div class="sg-dim">search unavailable</div>' }
    }, 300)
  })
}


let _sgOverlay = null, _sgResize = null


function sgSizeBody(ov) {
  if (!ov) return
  const head = ov.querySelector('.sg-modal-head'), foot = ov.querySelector('.sg-foot'), body = ov.querySelector('.sg-body')
  if (!body) return
  const avail = ov.clientHeight - 40   
  body.style.maxHeight = Math.max(140, avail - (head ? head.offsetHeight : 0) - (foot ? foot.offsetHeight : 0)) + 'px'
}
window.OZ_SETTINGS = {
  open(opts) {
    if (_sgOverlay) return
    _sgOverlay = buildSettings(opts); document.body.appendChild(_sgOverlay)
    requestAnimationFrame(() => sgSizeBody(_sgOverlay))
    _sgResize = () => sgSizeBody(_sgOverlay); window.addEventListener('resize', _sgResize)
    if (window.markActive) window.markActive('gear', true)
  },
  close() {
    if (_sgResize) { window.removeEventListener('resize', _sgResize); _sgResize = null }
    if (_sgOverlay) { _sgOverlay.remove(); _sgOverlay = null }
    if (window.markActive) window.markActive('gear', false)
  },
  isOpen() { return !!_sgOverlay },
}

;(function () {
  const orig = window.toggleCard
  window.toggleCard = function (id, on) {
    if (id === 'gear') { on ? window.OZ_SETTINGS.open() : window.OZ_SETTINGS.close(); return }
    return orig ? orig.apply(this, arguments) : undefined
  }
})()












;(function bootGate() {
  return   
   
  const P = window.OZ_PROFILE
  if (P && P.cards && P.cards.length === 1 && P.cards[0] === 'scroll') return   
  
  
  
  
  try { if (new URLSearchParams(location.search).has('game')) return } catch (_) {}
  if (sgHasKey()) return
  window.OZ_SETTINGS.open()
  const b = document.querySelector('.tb-btn[data-card="gear"]')
  if (b) b.classList.add('active')
})()











document.addEventListener('click', function (e) {
  var a = e.target && e.target.closest && e.target.closest('[data-fupm]')
  if (!a) return
  e.preventDefault()
  try { if (window.OZ_SETTINGS && window.OZ_SETTINGS.close) window.OZ_SETTINGS.close() } catch (_) {}
  try { document.querySelectorAll('.sg-overlay').forEach(function (o) { o.remove() }) } catch (_) {}
  if (window.toggleCard) window.toggleCard('fupm', true)
})
