






;(function () {
  'use strict'
  const LINE = 'Try not to think of a white bear.'
  const css = '.cubby-open{position:fixed;left:50%;top:38%;transform:translate(-50%,8px);z-index:9000;max-width:min(90vw,720px);text-align:center;' +
    'font:500 clamp(22px,3.2vw,34px)/1.35 Georgia,"Times New Roman",serif;color:#14140f;background:rgba(255,255,255,.97);border-radius:14px;' +
    'padding:22px 30px;box-shadow:0 10px 36px rgba(0,0,0,.28);opacity:0;transition:opacity .6s ease,transform .6s ease;pointer-events:none}' +
    '.cubby-open.show{opacity:1;transform:translate(-50%,0)}' +
    '@media (prefers-reduced-motion:reduce){.cubby-open{transition:none;transform:translate(-50%,0)}}'
  function show () {
    const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s)
    const t = document.createElement('div'); t.className = 'cubby-open'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); t.textContent = LINE
    document.body.appendChild(t)
    
    
    
    setTimeout(() => t.classList.add('show'), 200)
    setTimeout(() => t.classList.remove('show'), 1900)
    setTimeout(() => { t.remove(); s.remove() }, 2600)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show()
})()
