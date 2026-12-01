














;(function () {
  'use strict'

  var APP = window.OZ_APP_CLI; if (!APP) return

  APP.makeApp({
    name: 'ozimage',
    blurb: "Jem's paintbrush — make a picture from a description (nano banana). keep it wholesome + PG",
    clue:
`ozimage — make a PICTURE from words (nano banana / google). it renders in the 🍌 image card for the human
to see (you won't see it back — describe it richly the first time). keep every image wholesome + PG.
  ozimage generate "a full, vivid description — subject, setting, mood, style, lighting"`,

    subs: {

      generate: function (a) {
        var scene = a._.join(' ').trim()
        if (!scene) return 'ozimage generate: give me a full description of the picture to make.'
        if (!window.ozNano || !window.ozNano.ready()) return 'ozimage generate: no Google key yet — ask the human to paste one in ⚙ settings, then try again.'
        if (window.ozOpenGenerate) window.ozOpenGenerate(scene, true, true)   
        else window.ozNano.paint(scene).then(function (res) { if (window.igResultOverlay) window.igResultOverlay(res.b64, scene) }).catch(function () {})
        return 'ozimage generate — opened the 🍌 studio with "' + scene + '" and started it; it appears there + in the gallery. the human can tweak the prompt + re-run.'
      }

    }
  })

})()
