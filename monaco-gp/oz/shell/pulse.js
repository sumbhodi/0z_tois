



window.PULSE = window.PULSE || {}
window.onPulse = function (ch, fn) { (window.PULSE[ch] = window.PULSE[ch] || []).push(fn) }
window.pulse   = function (ch) { (window.PULSE[ch] || []).forEach(fn => { try { fn() } catch (_) {} }) }
