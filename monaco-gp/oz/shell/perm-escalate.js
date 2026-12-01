














;(function () {
  'use strict'
  if (window.OZ_ESCALATE) return

  function requestEscalation(bot, targetTier, reason) {
    var P = window.OZ_PERM, H = window.OZ_HIL
    if (!P || !H) { console.error('perm-escalate: OZ_PERM or OZ_HIL not found'); return null }

    var current = P.tier(bot)
    if (P.rank(targetTier) <= P.rank(current)) {        
      console.warn('perm-escalate: "' + targetTier + '" is not above "' + current + '"')
      return null
    }

    var label = bot + ' asks for ' + targetTier + ' (now ' + current + ')' + (reason ? ': ' + reason : '')
    return H.ask(bot, {
      label: label,
      
      run: function () { try { P.grantCeiling(bot, targetTier) } catch (e) { console.error('perm-escalate: grant failed', e) } },
      
      deny: function () {},
      irreversible: false,                               
      persist: { tool: 'perm-escalate', call: { action: 'grantCeiling', bot: bot, targetTier: targetTier, reason: reason } },
    })
  }

  window.OZ_ESCALATE = { request: requestEscalation }
})()
