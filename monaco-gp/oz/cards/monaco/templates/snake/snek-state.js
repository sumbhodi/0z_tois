























































(function () {

  var KEY = 'snek_saved_state'
  var iframe = document.querySelector('.handheld iframe')
  var saved = false

  
  window.addEventListener('message', function (e) {
    if (!e.data || e.data.type !== 'snek-state') return
    localStorage.setItem(KEY, JSON.stringify(e.data.gs))
    saved = true
  })

  
  if (iframe) {
    iframe.addEventListener('load', function () {
      var raw = localStorage.getItem(KEY)
      if (!raw) return
      try {
        var gs = JSON.parse(raw)
        
        setTimeout(function () {
          iframe.contentWindow.postMessage({ type: 'snek-restore', gs: gs }, '*')
        }, 200)
      } catch (err) {   }
    })
  }

})()
