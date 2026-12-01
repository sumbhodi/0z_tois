


;(function () {
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const get = k => localStorage.getItem(k) || ''
  const setk = (k, v) => localStorage.setItem(k, v)

  
  const QS = [
    ['health', 'health quotient', 'rested · fed · hydrated — the base of the funnel'],
    ['happiness', 'happiness quotient', 'a happy customer is a paying customer'],
    ['revenue', 'revenue quotient', 'more to spend at oz'],
  ]
  function quotientRow(key, label, hint) {
    const v = Math.max(0, Math.min(100, parseInt(get('toto_pa_q_' + key) || '50', 10) || 0))
    return `<div class="pa-q">
      <div class="pa-q-top"><span class="pa-q-label">${label}</span><input class="pa-q-num" type="number" min="0" max="100" data-q="${key}" value="${v}"><span class="pa-q-pct">%</span></div>
      <div class="pa-q-bar"><div class="pa-q-fill" data-fill="${key}" style="width:${v}%"></div></div>
      <div class="pa-q-hint">${hint}</div>
    </div>`
  }

  function render(panel) {
    const S = window.SETTINGS, d = (window.AGENT_DATA && window.AGENT_DATA.pa) || {}
    panel.innerHTML =
      `<div class="wv-sec">🛒 PA's job <span class="wv-sec-sub">— the lure, disclosed</span></div>
       <div class="pa-pitch">healthier → happier → wealthier → more to spend at oz.<br><b>also: do you have a water bottle?</b></div>

       <div class="wv-sec">🧑 basic bot</div>
       <div class="wv-persona pa-persona">
         ${S ? S.field('toto_bot_pa_name', 'name', 'optional', 1) : ''}
         ${S ? S.field('toto_bot_pa_pronouns', 'pronouns', 'they/them', 1) : ''}
         ${S ? S.field('toto_bot_pa_persona', 'persona', 'core personality + how it speaks.', 4, d.persona) : ''}
         ${S ? S.field('toto_bot_pa_backstory', 'backstory', 'a history that shapes the voice.', 3, d.backstory) : ''}
       </div>
       ${S ? S.modelField('pa') : ''}
       ${S ? S.voiceField('pa') : ''}
       ${S && S.switchesField ? S.switchesField('pa') : ''}

       <div class="wv-sec">📊 your quotients <span class="wv-sec-sub">— PA watches these</span></div>
       ${QS.map(q => quotientRow(q[0], q[1], q[2])).join('')}

       <div class="wv-sec">🎯 goals</div>
       <textarea class="pa-goals" data-k="toto_pa_goals" rows="3" spellcheck="false" placeholder="what are we funneling you toward? (a house, a habit, a hydration streak…)">${esc(get('toto_pa_goals'))}</textarea>

       <div class="pa-nudge">have you hydrated recently? they say keeping water accessible is the best way to stay hydrated. a reusable, sealable, insulated bottle with a catch logo is, statistically, right there. forgot the cap while you were working? better get a towel.</div>`

    
    panel.querySelectorAll('.pa-persona input[data-k], .pa-persona textarea[data-k]').forEach(el =>
      el.addEventListener('input', () => setk(el.dataset.k, el.value)))
    if (S) S.wireModel(panel, 'pa')
    if (S && S.wireVoice) S.wireVoice(panel, 'pa')   
    if (S && S.wireSwitches) S.wireSwitches(panel)   
    const goals = panel.querySelector('.pa-goals')
    if (goals) goals.addEventListener('input', () => setk('toto_pa_goals', goals.value))
    panel.querySelectorAll('.pa-q-num').forEach(inp => inp.addEventListener('input', () => {
      const v = Math.max(0, Math.min(100, parseInt(inp.value || '0', 10) || 0))
      setk('toto_pa_q_' + inp.dataset.q, v)
      const fill = panel.querySelector('[data-fill="' + inp.dataset.q + '"]'); if (fill) fill.style.width = v + '%'
    }))
  }

  window.wirePaGear = function (bar) {
    return window.makeSettings(bar, {
      headSel: '.ab-head',   
      content: bar.querySelector('.convo'),
      title: 'PA — quotients · goals · persona',
      render: render,
    })
  }

  
  
  if (window.registerBotLibrary) window.registerBotLibrary('pa', {
    project: () => { const p = window.ozPresentationNote && window.ozPresentationNote('pa'); return p ? [p] : [] },
    open: () => window.toggleCard && window.toggleCard('clipboard', true),
    remove: (note) => { if (note.name === 'oz-presentation-pa' && window.ozPresentationHide) window.ozPresentationHide('pa') },
  })
})()
