





















    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    if (!studied && chat.reads && chat.reads.length) {
      const use = window.TOOL_USE || {}
      const want = chat.reads
        .map(r => String(r).toLowerCase().replace(/[|,]/g, '').trim())
        .filter(Boolean)
        .filter(r => use[r] && use[r].klass === 'read' && typeof use[r].run === 'function')
        .slice(0, 3)
      if (want.length) {
        studied = true
        const out = []
        for (const t of want) {
          const b = ui.turn('use'); b.push('📖 studying ' + t + ' (free — nothing changed)'); b.seal('read')
          try { out.push(t + ' says:\n' + String(await use[t].run({}) || '').slice(0, 2000)) }
          catch (e) { out.push(t + ' could not be read: ' + ((e && e.message) || e)) }
        }
        
        
        const relay = await chatPhase(agentId, base.concat([
          { role: 'assistant', content: chat.text },
          { role: 'user', content: 'STUDY RESULT — you asked to look first, so JS looked for you. This was FREE: no tool fired, nothing on the card changed, and you have NOT used your move.\n\n'
            + out.join('\n\n')
            + '\n\nNow do the actual job. If it needs tools, name the card in a ```cards fence and plan every step in the que — including the write.' }
        ]), ui, signal, count)
        
        
        
        
        
        
        
        if (!relay.error) chat = Object.assign({}, relay, {
          cards: (relay.cards && relay.cards.length) ? relay.cards : chat.cards,
          reads: []
        })
      }
    }
