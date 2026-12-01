






















;(function () {
  'use strict'
  let app = ''; try { app = (new URLSearchParams(location.search).get('app') || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 40) } catch (_) {}
  window.OZ_APP = app   
  if (!app || window.parent === window) return
  try {
    const P = window.parent
    ;['__TAURI__', 'ozSeat', 'ozFilePath', 'ozSandboxWatch'].forEach(k => { if (window[k] === undefined && P[k] !== undefined) window[k] = P[k] })
  } catch (_) { return }   
  window.OZ_FRAME = app
  document.documentElement.dataset.frame = app

  const LAYOUT = new Set(['toto_geo', 'toto_bot_order', 'toto_card_size', 'toto_zoom', 'oz_chrome_mode'])
  const pre = 'frame:' + app + ':'
  try {
    const S = Storage.prototype, get = S.getItem, set = S.setItem, rm = S.removeItem
    const key = (st, k) => (st === window.localStorage && LAYOUT.has(String(k))) ? pre + k : k
    S.getItem = function (k) { return get.call(this, key(this, k)) }
    S.setItem = function (k, v) { return set.call(this, key(this, k), v) }
    S.removeItem = function (k) { return rm.call(this, key(this, k)) }
  } catch (_) {}
  window.OZ_FRAME_KEYS = { prefix: pre, keys: Array.from(LAYOUT) }
})()
