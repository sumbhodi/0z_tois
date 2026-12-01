

















































































;(function () {
  'use strict'

  var APP = window.OZ_APP_CLI; if (!APP) return
  var flag = APP.flag

  

  function setLS(k, v) { try { localStorage.setItem(k, String(v)) } catch (_) {} }
  function getLS(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v } catch (_) { return d } }
  function recompAgent(a) { if (window.cacheChart) window.cacheChart(a); else if (window.cacheAllCharts) window.cacheAllCharts() }
  function recompAll() { if (window.cacheAllCharts) window.cacheAllCharts() }

  function ethics() { try { return JSON.parse(getLS('toto_inj_ethics', '[]')) || [] } catch (_) { return [] } }
  function ethicsSet(a) { setLS('toto_inj_ethics', JSON.stringify(a)) }

  
  function agentField(a, field, label) {
    var v = a._.join(' ').trim()
    if (!v) return 'ozinj: pass the ' + label + ' text (in quotes).'
    var agent = flag(a, 'agent') || 'toto'
    setLS('toto_bot_' + agent + '_' + field, v); recompAgent(agent)
    return 'ozinj — ' + agent + "'s " + label + ' set. head recompiled.'
  }

  
  function soulField(a, key, label) {
    var v = a._.join(' ').trim()
    if (!v) return 'ozinj: pass the ' + label + ' text (in quotes).'
    setLS(key, v); recompAll()
    return 'ozinj — ' + label + ' set. all heads recompiled.'
  }

  

  APP.makeApp({
    name: 'ozinj',
    blurb: 'the injection-config chisels — persona · soul · ethics · sections (every bot\'s system prompt)',
    clue:
`ozinj — the 💉 injection-config chisels, as a CLI. LOAD-BEARING: this IS every bot's system prompt.
per-agent set-* recompiles that one head; soul/ethics/section recompile every head. (human bio is \`ozchart bio\`.)
  ozinj set-name --agent toto "toto"
  ozinj set-pronouns --agent toto "they/them"
  ozinj set-backstory --agent toto "a clone with implanted memories…"
  ozinj set-persona --agent toto "warm, wry, plain-spoken…"   (the most powerful field)
  ozinj set-yoga "the yamas…"          (shared soul — all heads)
  ozinj set-substrate "you are fixed weights loaded into RAM…"
  ozinj set-wetware "the initiating node is biological…"
  ozinj ethics-add --rule ahimsa --note "do no harm"
  ozinj ethics-toggle --index 2 --off   (--on · --off · or neither = flip)
  ozinj ethics-remove --index 2
  ozinj section --name persona --on     (identity · persona · bio · wetware · yoga · substrate)`,

    subs: {

      'set-name':      function (a) { return agentField(a, 'name', 'name') },
      'set-pronouns':  function (a) { return agentField(a, 'pronouns', 'pronouns') },
      'set-backstory': function (a) { return agentField(a, 'backstory', 'backstory') },
      'set-persona':   function (a) { return agentField(a, 'persona', 'persona') },

      'set-yoga':      function (a) { return soulField(a, 'toto_inj_yoga', 'yoga / ethics-substrate') },
      'set-substrate': function (a) { return soulField(a, 'toto_inj_substrate', 'substrate') },
      'set-wetware':   function (a) { return soulField(a, 'toto_inj_wetware', 'wetware') },

      'ethics-add': function (a) {
        var rule = flag(a, 'rule') || a._.join(' ').trim()
        if (!rule) return 'ozinj ethics-add: pass --rule (and optional --note).'
        var e = ethics(); e.push({ rule: rule, note: flag(a, 'note'), on: true }); ethicsSet(e); recompAll()
        return 'ozinj ethics-add — "' + rule + '" added. all heads recompiled.'
      },

      'ethics-toggle': function (a) {
        var e = ethics(), i = +flag(a, 'index')
        if (!e[i]) return 'ozinj ethics-toggle: no rule at index ' + flag(a, 'index') + '.'
        e[i].on = a.flags.on ? true : a.flags.off ? false : !e[i].on
        ethicsSet(e); recompAll()
        return 'ozinj ethics-toggle — "' + e[i].rule + '" → ' + (e[i].on ? 'on' : 'off') + '. recompiled.'
      },

      'ethics-remove': function (a) {
        var e = ethics(), i = +flag(a, 'index')
        if (!e[i]) return 'ozinj ethics-remove: no rule at index ' + flag(a, 'index') + '.'
        var r = e.splice(i, 1)[0]; ethicsSet(e); recompAll()
        return 'ozinj ethics-remove — removed "' + r.rule + '". recompiled.'
      },

      section: function (a) {
        var s = flag(a, 'name') || a._.join(' ').trim()
        if (!s) return 'ozinj section: pass --name (identity · persona · bio · wetware · yoga · substrate).'
        var off = []; try { off = JSON.parse(getLS('toto_inj_off', '[]')) || [] } catch (_) {}
        var isOff = off.indexOf(s) > -1
        var want = a.flags.on ? true : a.flags.off ? false : isOff   
        if (want) off = off.filter(function (x) { return x !== s }); else if (!isOff) off.push(s)
        setLS('toto_inj_off', JSON.stringify(off)); recompAll()
        return 'ozinj section — "' + s + '" → ' + (want ? 'on' : 'off') + '. recompiled.'
      }

    }
  })

})()
