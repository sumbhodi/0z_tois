




























































const FUPM = {
  
  
  donate: 'https://square.link/u/7pZIFtbs',

  
  subscribe: 'https://square.link/u/yREg71er',

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  book: 'https://calendar.app.google/T7FUoYap6CLY34o16',

  
  
  hire: 'https://www.linkedin.com/in/james-davis-013764416/',
}


function buildFupm() {
  const card = document.createElement('section')
  card.className = 'card fupm'
  card.dataset.card = 'fupm'

  
  const bookBtn = FUPM.book
    ? `<a class="fupm-go" href="${FUPM.book}" target="_blank" rel="noopener">
         <span class="fupm-way-name">book me</span>
         <span class="fupm-way-sub">$1 a minute. we can do yoga, or just sit there.<br>i'm a really good listener.</span>
       </a>`
    : `<div class="fupm-go fupm-soon" title="still being wired up">
         <span class="fupm-way-name">book me</span>
         <span class="fupm-way-sub">$1 a minute — yoga, or just sit there.<br>i'm a really good listener. <em>(booking soon)</em></span>
       </div>`

  card.innerHTML = `
    <div class="card-head"><span class="card-icon">🦴</span><span class="card-title">FUPM</span>
      



      <button class="fupm-x" title="close" aria-label="close FUPM" onclick="window.toggleCard('fupm', false)">✕</button></div>
    <div class="fupm-body">

      <p class="fupm-open">if you pay me…</p>

      <div class="fupm-ways">

        <a class="fupm-go" href="${FUPM.donate}" target="_blank" rel="noopener">
          <span class="fupm-way-name">tip</span>
          <span class="fupm-way-sub">straight to my real bank</span>
        </a>

        <a class="fupm-go" href="${FUPM.subscribe}" target="_blank" rel="noopener">
          <span class="fupm-way-name">subscribe</span>
          <span class="fupm-way-sub">support oz · $1.99/mo · ends world hunger</span>
        </a>

        ${bookBtn}

      </div>

      <p class="fupm-drumroll">…and if you really mean it —</p>

      <a class="fupm-hire" href="${FUPM.hire}" target="_blank" rel="noopener">
        <span class="fupm-hire-big">HIRE ME NOW</span>
        <span class="fupm-hire-fine">while you can still afford me</span>
      </a>

      <button class="fupm-back" onclick="window.toggleCard('fupm', false)">← back to the bone</button>

    </div>`

  return card
}

window.CARD_BUILDERS = window.CARD_BUILDERS || {}   
window.CARD_BUILDERS.fupm = buildFupm
