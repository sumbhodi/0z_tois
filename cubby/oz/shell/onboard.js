








































































;(function () {
  'use strict'

  const K = 'oz_onboarded'
  const isOn = fn => { try { return fn() } catch (_) { return false } }
  const STATE = {
    keyboard: () => isOn(() => window.OZ_KBD && window.OZ_KBD.on()),
    chunky:   () => document.body.classList.contains('chunky'),
    bigger:   () => isOn(() => parseFloat(localStorage.getItem('toto_zoom') || '1') >= 1.3),
    airy:     () => document.body.classList.contains('dyslexia-air'),
    clinical: () => (document.documentElement.dataset.skin === 'clinical'),
  }
  const FLIP = {
    keyboard: on => { if (window.OZ_KBD) window.OZ_KBD.set(on) },
    chunky:   on => { document.body.classList.toggle('chunky', on); try { localStorage.setItem('oz_chunky', on ? '1' : '0') } catch (_) {} },
    bigger:   on => { try { localStorage.setItem('toto_zoom', on ? '1.3' : '1') } catch (_) {} if (window.zoomBy) window.zoomBy(0) },
    airy:     on => { document.body.classList.toggle('dyslexia-air', on); try { localStorage.setItem('oz_air', on ? '1' : '0') } catch (_) {} },
    clinical: on => { if (window.setSkin) window.setSkin(on ? 'clinical' : 'oz') },
  }
  const ROWS = [
    ['keyboard', '⌖ keyboard or switch', 'no mouse — arrows walk, G grabs, Esc climbs out'],
    ['chunky',   '▮ steadier targets',   'fatter buttons and sliders — for shaky-hand days'],
    ['bigger',   '⊕ bigger everything',  'the whole app grows (the 🍓 buttons adjust it any time)'],
    ['airy',     'a i r y   l e t t e r s', 'extra space between letters and lines — easier reading'],
    ['clinical', '□ plain + high contrast', 'the clinical look — black on white, nothing fancy'],
  ]

  
  
  
  
  STATE.peaksaas = () => (document.documentElement.dataset.skin === 'corporate')
  FLIP.peaksaas = on => {
    if (window.setSkin) window.setSkin(on ? 'corporate' : 'oz')
    try { localStorage.setItem('toto_zoom', on ? '0.8' : '1') } catch (_) {}
    if (window.zoomBy) window.zoomBy(0)
  }

  function open() {
    if (document.getElementById('oz-onboard')) return
    const o = document.createElement('div'); o.id = 'oz-onboard'
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'how do you drive?')
    o.innerHTML = `<div class="oz-ob-box">
      <h2>how do you drive?</h2>
      <p>tap what fits — everything is a toggle, nothing is permanent, and this door reopens any time
      (ask your bot to "open my setup", or press ? for the key map).</p>
      <div class="oz-ob-rows">${ROWS.map(([id, big, small]) =>
        `<button class="oz-ob-row" data-ob="${id}" aria-pressed="false"><span class="oz-ob-big">${big}</span><span class="oz-ob-small">${small}</span></button>`).join('')}
        <button class="oz-ob-row oz-ob-saas" data-ob="peaksaas" aria-pressed="false" aria-label="Peak SaaS skin — the corporate look at 80 percent">
          <span class="oz-ob-saas-glyphs" aria-hidden="true"><span class="ob-washer"></span><span class="ob-dial-wrap"><span class="ob-dial-lbl">NORMAL</span><span class="ob-dial"></span></span></span>
          <span class="oz-ob-fineprint">Peak SaaS Skin</span>
        </button>
      </div>
      <button class="oz-ob-done">that's me — let's go</button></div>`
    document.body.appendChild(o)
    const paint = () => o.querySelectorAll('[data-ob]').forEach(b => {
      const on = STATE[b.dataset.ob]()
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false')
    })
    o.addEventListener('click', e => {
      const b = e.target.closest('[data-ob]')
      if (b) { FLIP[b.dataset.ob](!STATE[b.dataset.ob]()); paint(); return }
      if (e.target.closest('.oz-ob-done')) { try { localStorage.setItem(K, '1') } catch (_) {} o.remove() }
    })
    paint()
    const done = o.querySelector('.oz-ob-done'); if (done) setTimeout(() => done.focus(), 50)
  }

  try { if (localStorage.getItem('oz_air') === '1') document.body.classList.add('dyslexia-air') } catch (_) {}   

  window.OZ_ONBOARD = { open }
  
  let seen = null; try { seen = localStorage.getItem(K) } catch (_) {}
  if (!seen) setTimeout(open, 600)   
})()
