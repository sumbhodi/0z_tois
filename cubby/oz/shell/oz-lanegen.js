



















































































































;(function () {
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); if (v != null) return v } catch (_) {}
                        try { return typeof d === 'string' ? JSON.parse(d) : d } catch (_) { return d } }   
  const S = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (_) {} }
  const G = k => { try { return localStorage.getItem(k) || '' } catch (_) { return '' } }
  const key = s => String((s && s.t) || s || '').slice(0, 60)

  const VOICE = {
    koans:       p => `a kōan in the ${p || 'zen buddhist'} tradition — a tiny scene, exchange, or question that stops the mind. no moral stated, ever. if the tradition is nihilist/stoic/absurdist/taoist, let ITS masters speak in ITS terms.`,
    meditations: () => 'gentle plain instruction, one breath of an idea, warm and unhurried. NEVER therapese — no "journey", no "trauma", no "healing space".',
    manifest:    () => 'manifestation lines. follow the doctrine below EXACTLY if one is given; otherwise classic manifestation/affirmation cliché, played straight.',
    bible:       () => 'REAL public-domain scripture (KJV wording), quoted exactly, with book chapter:verse — chosen to match the books/genres below. never invent a verse.',
    devil:       () => 'REAL entries from Ambrose Bierce\'s The Devil\'s Dictionary (public domain), quoted exactly in the form: WORD, n. definition. we are mapping the WHOLE book — exclude every entry already listed. if no unquoted entries remain in your memory, output an EMPTY gen block.',
    exercise:    () => 'one-line movement prompts, level first (seated · gentle · hard), doable in a minute or ten. NEVER include a link and NEVER a play/video marker — those belong to real videos only; your lines are done right here.',
    recipes:     () => 'simple, real, home-cook recipes to the preference below — pantry-real, nothing fussy, honest food (the short form is a one-line meal idea; the long form is the full recipe: ingredients + steps).',
    
    torah:       () => 'REAL Torah verses (public-domain KJV wording of Genesis–Deuteronomy), quoted exactly with book chapter:verse. never invent. none left new → EMPTY gen block.',
    quran:       () => 'REAL Qur\'an verses in standard public-domain English translation, quoted with surah:ayah. never invent or paraphrase loosely. none left new → EMPTY gen block.',
    vedas:       () => 'REAL lines from the Vedas and Upanishads in public-domain translation, cited by text and verse. never invent. none left new → EMPTY gen block.',
    gita:        () => 'REAL Bhagavad Gita verses in public-domain translation, cited chapter.verse. never invent. none left new → EMPTY gen block.',
    thelema:     () => 'REAL lines from Crowley\'s Book of the Law (public domain) or The Satanic Temple\'s published Seven Tenets, quoted exactly, attributed. never invent. none left new → EMPTY gen block.',
    freethought: () => 'REAL, verifiable quotations from famous atheist/agnostic/humanist thinkers (Ingersoll, Russell, Sagan, Epicurus, Huxley, Twain…), exact wording, attributed "— <Author>". mark shaky attributions "attributed to". none left new → EMPTY gen block.',
    authors:     () => 'REAL quotations or PASSAGES (up to 3–4 sentences) from the listed authors\' published works — exact wording, attributed "— <Author>, <Work>" when known. PREFER THE DEEP CUTS: skip each author\'s most-famous poster lines and go further into the works — passages with real theological or philosophical weight are especially welcome. NEVER invent, paraphrase, or trim into misquotation; a line you cannot place with confidence, drop SILENTLY — no commentary inside the fence, ever. exclude everything already listed. nothing new left → EMPTY gen block.',
    spirituality: () => 'REAL lines from the toggled traditions below, quoted exactly in public-domain wording and cited (book chapter:verse · surah:ayah · text and verse · attributed). every line tradition-true; never invent scripture. nothing new left → EMPTY gen block.',
    learn:       () => 'one-line LESSONS — each line TEACHES one real thing: a concept, a definition, a why, complete in one sentence a curious twelve-year-old could follow. real, standard-textbook-checkable facts ONLY — never invent, never guess a number. teach the fact itself, never recommend a website or service, and NEVER mention Khan Academy. the doctrine box below is the subject to teach; no doctrine → a spread of delightful fundamentals across fields.',
    jokes:       () => 'ORIGINAL short jokes in the paper\'s dry, wry newsroom voice — one or two lines, a clean setup and a real turn. observational, a little absurd, aware of tech and modern life. NEVER mean, never a slur, never punching down; poke the powerful and the silly, not the vulnerable. no knock-knocks, no groaner puns unless the pun genuinely lands. PG-13 at most. the doctrine box below, if given, is the topic to riff on.',
    
    wei:         () => 'the WEI — the wellness industry, refunded. plain, deflationary, warm, a little funny. eat a vegetable, take a walk, sleep, drink some water; the rest is commentary. one real, kind, common-sense truth about living well, developed honestly — NEVER therapese, never a supplement, never a nine-step routine, never a moral tacked on. the joke is always on the industry, never on the reader.',
    advice:      () => 'plain, grounded, useful advice with a wry human warmth — the kind a good friend gives, not a life coach. solve the animal first (water, food, sleep, a walk); the two-minute rule; do the small thing now. one real idea, developed, honest about the trade-off. never glib, never a platitude, never "manifest your best life".',
    facts:       () => 'ONE genuinely true, verifiable, delightful thing — real science, history, nature, or the mind, standard-reference-checkable. the octopus-has-three-hearts register: a hook, then the real why. NEVER invent or guess a number; a fact you cannot stand behind, drop silently. no moral, no "isn\'t nature amazing" — just the true thing, told well.',
    poetry:      () => 'REAL public-domain poems (poet died 70+ years ago — Dickinson, Whitman, Frost, Williams, Hopkins, Blake, Keats, Rossetti, Dunbar, Hughes where public-domain…), quoted EXACTLY, titled "<Poem> — <Poet>", line breaks preserved. never invent a poem, never misquote, never trim mid-line into nonsense. prefer whole short poems or complete stanzas. nothing new left → EMPTY gen block.',
    
    obits:       () => 'satirical OBITUARIES for the dead ideas of the internet age — the ad-wall, the cancel button hidden three menus deep, the free trial that renewed at midnight, the mouse jiggler, the engagement algorithm, DRM. dry, affectionate, newsroom-wry; mourn the CONCEPT, never a real person. the TITLE line is "<Name> · B. <year> · D. <year>"; the passage is a 1–2 sentence eulogy that ends on a small twist ("survived by…", "in lieu of flowers, …").',
    ads:         () => 'HOUSE ADVERTISEMENTS for the paper itself and its quiet virtues — no ad-tech, no tracking, reading to the end, owning your media, turning things off, porting past a paywall you already pay for. a punchy TITLE headline + one warm line of body. never sell a real product; the joke is always on SaaS and enshittification, never on the reader.',
    classifieds: () => 'tiny satirical CLASSIFIED ads in the old newsprint style — FOR SALE / WANTED / LOST / FOUND. ONE line each, dry and a little absurd, about attention, focus, quiet, and the modern web ("FOR SALE: your attention, lightly used, still warm"). never mean, never a real person, never a real product.',
  }
  const ART = {   
    koans: p => ({
      'zen buddhist': 'A sumi-e ink painting on warm cream paper — minimal confident strokes, generous empty space, a small red seal stamp',
      nihilist:  'A stark charcoal drawing — vast empty black, one small pale subject, unsentimental',
      stoic:     'A weathered roman marble relief sketch, sepia and stone grey, dignified',
      absurdist: 'A quiet surrealist ink-and-wash — one impossible thing rendered calmly',
      taoist:    'A flowing brush landscape, mist and water, the subject small within it',
    })[p || 'zen buddhist'] || 'A sumi-e ink painting on warm cream paper — minimal confident strokes, generous empty space',
    manifest: () => 'A soft dreamy pastel watercolor, golden hour light, gentle and hopeful',
    jokes: () => 'A single-panel newspaper cartoon in clean black ink on cream newsprint, a light wash of one muted color, gentle caricature — the scene of the joke rendered simply, with NO caption or lettering drawn anywhere in the image',
  }

  const pocket = (dataUrl, maxW, q) => new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => {
      const s = Math.min(1, maxW / img.width)
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      res(c.toDataURL('image/jpeg', q))
    }
    img.onerror = () => rej(new Error('no decode'))
    img.src = dataUrl
  })

  
  
  
  
  window.LANE_GEN = async function (laneId, n, withArt, note, opts) {
    note = note || (() => {})
    opts = opts || {}
    const voiceId = opts.voice || laneId          
    const long = !!opts.long                       
    if (!window.engineRaw) throw new Error('the engine is not loaded')
    n = Math.min(20, Math.max(1, +n || 5))
    const path = voiceId === 'koans' ? (G('clock-path-koans') || 'zen buddhist') : ''
    const authors = voiceId === 'authors' ? J('clock-authors', '["Twain"]') : []
    const filter = G('clock-filter-' + laneId)
    const interests = G('clock-interests')
    
    const SPIRIT_SUBS = ['bible', 'torah', 'quran', 'vedas', 'gita', 'thelema', 'freethought', 'manifest']
    const spiritOn = voiceId === 'spirituality' ? (J('clock-spirit-on', JSON.stringify(SPIRIT_SUBS))) : []
    const seeds = voiceId === 'spirituality'
      ? spiritOn.flatMap(sub => J('clock-seeds-' + sub, '[]'))
      : J('clock-seeds-' + laneId, '[]')
    const pool = J('clock-gen-' + laneId, '[]')
    const never = J('clock-never-' + laneId, '[]')   
    
    const fb = J('clock-fb', '{}')
    const mine = new Set(seeds.map(key).concat(pool.map(key)))
    const liked = [], disliked = []
    Object.keys(fb).forEach(k => { if (mine.has(k)) (fb[k] > 0 ? liked : disliked).push(k) })

    
    
    
    const rostered = voiceId === 'authors' && authors.length
    const excludes = (rostered
      ? pool.map(key).filter(k => authors.some(a => k.toLowerCase().includes(a.toLowerCase())))
      : seeds.concat(pool.map(key))).concat(never).slice(0, 16)

    
    
    
    
    if (voiceId === 'learn') {
      const brief = [
        `write ${n} short teaching ARTICLES for the "learn" card of a clock.`,
        filter ? 'the SUBJECT to teach (obey this):\n' + filter : 'no subject given — pick delightful, deep ideas across fields: a strange true thing from science, history, philosophy, math, or the mind.',
        interests ? 'lean toward the reader\'s interests when it fits: ' + interests : '',
        'each article has TWO parts:',
        '  · a CLICKBAIT title — a curiosity gap, playful, a little outrageous, the kind you have to click. but never a lie: the essay under it delivers, honestly.',
        '  · a real ESSAY — 4 to 7 short paragraphs, ~250–450 words, teaching ONE idea deeply. real names, real experiments, real dates; NEVER invent a fact or a number. no moral tacked on. warm, plain, a little wry. the register of a great science journalist, not a textbook.',
        'no markdown headings inside the body, no bullet lists, no links, and never recommend a website or service (never mention Khan Academy). plain paragraphs separated by ONE blank line.',
        liked.length ? 'titles the reader LIKED — more in this spirit:\n' + liked.slice(0, 5).map(s => '- ' + s).join('\n') : '',
        excludes.length ? 'titles already written — pick DIFFERENT ideas, no repeats:\n' + excludes.map(s => '- ' + s).join('\n') : '',
        'output ONLY this fenced block — each article a TITLE line starting "# ", then its paragraphs, articles split by a line of exactly "===":\n```gen\n# <clickbait title>\n<paragraph>\n\n<paragraph>\n===\n# <next title>\n<paragraphs>\n```',
      ].filter(Boolean).join('\n')
      let full = ''
      const res = await window.engineRaw({
        agentId: 'timetravel', slim: false, nopace: true,
        extra: brief,
        messages: [{ role: 'user', content: filter ? `${n} articles on: ${filter}` : `${n} fresh, deep articles, please` }],
        onChunk: c => { full += c },
      })
      if (res && res.error) throw new Error(res.error)
      const m = /```gen\s*\n([\s\S]*?)```/.exec(full)
      const chunks = (m ? m[1] : '').split(/\n=+\s*\n/).map(s => s.trim()).filter(Boolean)
      let made = 0
      for (const chunk of chunks) {
        if (made >= n) break
        const nl = chunk.indexOf('\n')
        const t = chunk.slice(0, nl < 0 ? undefined : nl).replace(/^#+\s*/, '').trim().slice(0, 90)
        const b = (nl < 0 ? '' : chunk.slice(nl + 1)).trim()
        if (!t || b.length < 120) continue                          
        if (/khan academy/i.test(t + b)) continue                   
        if (never.includes(key(t))) continue
        if (pool.some(p => key(p) === key(t)) || seeds.some(s => key(s) === key(t))) continue
        pool.push({ t, b }); made++
        note(`${made}/${n} written`)
      }
      if (!made) throw new Error('no new articles came back — try again')
      S('clock-gen-learn', pool)
      return { made, painted: 0 }
    }

    
    
    
    
    if (long) {
      const brief = [
        rostered
          ? `write ${n} NEW passages — REAL excerpts by ${authors.join(' and ')} ONLY. no other author, no matter what earlier lines look like.`
          : voiceId === 'spirituality'
            ? `write ${n} NEW passages — real cited excerpts from these traditions only: ${spiritOn.join(' · ')}.`
            : `write ${n} NEW entries for the "${laneId}" section of a broadsheet — each a short teaser plus a real passage.`,
        'the voice: ' + (VOICE[voiceId] ? VOICE[voiceId](path) : ''),
        filter ? 'the doctrine/filter — this OVERRIDES everything above about content:\n' + filter : '',
        interests ? 'the reader\'s interests, when relevant: ' + interests : '',
        liked.length ? 'passages the reader LIKED — more in this spirit:\n' + liked.slice(0, 5).map(s => '- ' + s).join('\n') : '',
        disliked.length ? 'passages the reader DISLIKED — never like these:\n' + disliked.slice(0, 5).map(s => '- ' + s).join('\n') : '',
        excludes.length ? 'already used — pick DIFFERENT ones, no repeats:\n' + excludes.map(s => '- ' + s).join('\n') : '',
        'each entry has TWO parts:',
        '  · a TITLE line — a short teaser or the SOURCE (the work + author for a quote/passage; the title + poet for a poem; a 4–9 word hook for advice/wei/facts). never clickbait-lie.',
        voiceId === 'recipes'
          ? '  · a RECIPE — the DISH NAME is the title; the body is a short INGREDIENT list (one per line, real quantities) then a few NUMBERED steps, home-cook simple. NO life story, no preamble — just the recipe (this is the honest opposite of a noisy recipe site).'
          : '  · a PASSAGE — 2 to 5 sentences (a poem: the whole short poem or a complete stanza), ~40–130 words, complete and true. EXACT wording for quotes/scripture/poems, cited; for advice/wei/facts, one real idea developed, warm and plain, no moral tacked on.',
        'no markdown headings, no bullet lists, no links. output ONLY this fenced block — a TITLE line, then the passage, entries split by a line of exactly "===":\n```gen\n<title>\n<passage>\n===\n<next title>\n<passage>\n```',
      ].filter(Boolean).join('\n')
      let full = ''
      const res = await window.engineRaw({
        agentId: 'timetravel', slim: false, nopace: true,
        extra: brief,
        messages: [{ role: 'user', content: rostered ? `${n} real passages by ${authors.join(' and ')} — only them, please` : `${n} ${laneId} passages, please` }],
        onChunk: c => { full += c },
      })
      if (res && res.error) throw new Error(res.error)
      const mm = /```gen\s*\n([\s\S]*?)```/.exec(full)
      const chunks = (mm ? mm[1] : '').split(/\n=+\s*\n/).map(s => s.trim()).filter(Boolean)
      let made = 0
      for (const chunk of chunks) {
        if (made >= n) break
        const nl = chunk.indexOf('\n')
        const t = chunk.slice(0, nl < 0 ? undefined : nl).replace(/^#+\s*/, '').trim().slice(0, 90)
        const b = (nl < 0 ? '' : chunk.slice(nl + 1)).trim()
        if (!t || b.length < 40) continue                       
        if (never.includes(key(t))) continue
        if (pool.some(p => key(p) === key(t)) || seeds.some(s => key(s) === key(t))) continue
        pool.push({ t, b }); made++
        note(`${made}/${n} written`)
      }
      if (!made) throw new Error('no new passages came back — try again')
      S('clock-gen-' + laneId, pool)
      return { made, painted: 0 }
    }

    const brief = [
      rostered
        ? `write ${n} NEW entries — REAL lines by ${authors.join(' and ')} ONLY. no other author may appear, no matter what any earlier lines look like.`
        : voiceId === 'spirituality'
          ? `write ${n} NEW entries — real cited lines from these traditions only: ${spiritOn.join(' · ')}.`
          : `write ${n} NEW one-line entries for the "${laneId}" lane of a clock's wisdom bar.`,
      'the voice: ' + VOICE[voiceId](path),
      filter ? 'the doctrine/filter — this OVERRIDES everything above about content:\n' + filter : '',
      interests ? 'the user\'s interests, when relevant: ' + interests : '',
      liked.length ? 'lines the user LIKED — more like these:\n' + liked.slice(0, 5).map(s => '- ' + s).join('\n') : '',
      disliked.length ? 'lines the user DISLIKED — never like these:\n' + disliked.slice(0, 5).map(s => '- ' + s).join('\n') : '',
      excludes.length ? (rostered ? 'already used — EXCLUDE these:\n' : 'existing lines — match register, never repeat or near-repeat:\n') + excludes.map(s => '- ' + s).join('\n') : '',
      'each entry: ONE line, under 160 characters, complete in itself.',
      'output ONLY a fenced block, one entry per line, nothing else:\n```gen\n<entry>\n```',
    ].filter(Boolean).join('\n')

    let full = ''
    const res = await window.engineRaw({
      agentId: 'timetravel', slim: false, nopace: true,   
      extra: brief,
      messages: [{ role: 'user', content: rostered ? `${n} real lines by ${authors.join(' and ')} — only them, please` : `${n} new ${laneId} lines, please` }],
      onChunk: c => { full += c },
    })
    if (res && res.error) throw new Error(res.error)
    const m = /```gen\s*\n([\s\S]*?)```/.exec(full)
    const maxLen = voiceId === 'authors' ? 520 : 320   
    let lines = (m ? m[1] : '').split('\n').map(s => s.trim().replace(/^[-•]\s*/, '')).filter(s => s.length > 8 && s.length < maxLen)
    lines = lines.filter(l => !never.includes(key(l)))   
    if (voiceId === 'exercise') lines = lines.map(l => l.replace(/^[\u25B6\uFE0F\s]+/, ''))   
    if (voiceId === 'learn') lines = lines.filter(l => !/khan/i.test(l))   
    
    
    
    
    if (voiceId === 'authors' && authors.length) {
      const lev = (a, b) => {
        const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
        for (let j = 0; j <= b.length; j++) d[0][j] = j
        for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
          d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
        return d[a.length][b.length]
      }
      const chipFor = sig => {
        const s = sig.trim().toLowerCase()
        return authors.find(a => {
          const al = a.toLowerCase()
          if (s.includes(al) || al.includes(s)) return true
          return lev(s.split(/\s+/).pop(), al.split(/\s+/).pop()) <= 2
        }) || null
      }
      const before = lines.length
      lines = lines.map(l => {
        const mm = /—\s*(?:after\s+)?(?:attributed to\s+)?([^—,]+?)((?:,[^—]*)?)\s*$/.exec(l)
        if (!mm) return null
        const chip = chipFor(mm[1])
        if (!chip) return null
        return l.slice(0, mm.index) + '— ' + chip + mm[2]   
      }).filter(Boolean)
      if (!lines.length && before) throw new Error('nothing came back by the toggled authors — try again')
    }
    
    if (!lines.length && m) throw new Error('no new ones found — the well looks dry')
    if (!lines.length) throw new Error('nothing usable came back — try again')

    const paint = withArt && ART[voiceId] && window.ozNano && window.ozNano.ready()
    let made = 0, painted = 0
    for (let i = 0; i < lines.length && made < n; i++) {
      const l = lines[i]
      if (pool.some(p => key(p) === key(l)) || seeds.some(s => key(s) === key(l))) continue
      let entry = l
      if (paint && pool.filter(p => p && p.img).length + painted < 25) {
        try {
          note(`painting ${painted + 1}…`)
          const b64 = await window.ozNano.generate(ART[voiceId](path) + '. The subject, rendered simply and quietly: ' + l + ' No text anywhere.')
          entry = { t: l, img: await pocket('data:image/png;base64,' + b64, 384, 0.7) }
          painted++
        } catch (_) {   }
      }
      pool.push(entry); made++
      note(`${made}/${n} made`)
    }
    S('clock-gen-' + laneId, pool)
    return { made, painted }
  }

  
  
  window.MOVE_VIDS = async function (q, force) {
    try { if (localStorage.getItem('oz-videos-off') === '1') return [] } catch (_) {}   
    q = String(q || '').trim().slice(0, 60)
    if (!q) return []
    let cache = null
    try { cache = JSON.parse(localStorage.getItem('clock-move-vids') || 'null') } catch (_) {}
    if (!force && cache && cache.q === q && Date.now() - cache.at < 6 * 3600000) return cache.items
    const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
    if (!(c && c.invoke)) return (cache && cache.items) || []
    try {
      const html = await c.invoke('fetch_page', { url: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q + ' workout') })
      const vids = []
      const rx = /"videoRenderer":\{"videoId":"([^"]+)".*?"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/g
      let mv
      while ((mv = rx.exec(html)) && vids.length < 4) {
        let title = mv[2]
        try { title = JSON.parse('"' + mv[2] + '"') } catch (_) {}
        vids.push({ title: '▶️ ' + title, desc: 'found for "' + q + '" — opens the real video', link: 'https://www.youtube.com/watch?v=' + mv[1], src: 'video', credit: 'youtube.com', lane: true, laneId: 'exercise' })
      }
      if (vids.length) { try { localStorage.setItem('clock-move-vids', JSON.stringify({ q, at: Date.now(), items: vids })) } catch (_) {} }
      return vids.length ? vids : ((cache && cache.items) || [])
    } catch (e) { console.warn('[move] video search failed', e); return (cache && cache.items) || [] }
  }

  
  
  
  
  
  
  
  
  
  const OPENSTAX = {
    'calculus': ['Calculus', 'calculus-volume-1', '1-introduction'], 'physics': ['University Physics', 'university-physics-volume-1', '1-introduction'],
    'organic chemistry': ['Organic Chemistry', 'organic-chemistry', '1-why-this-chapter'], 'chemistry': ['Chemistry 2e', 'chemistry-2e', '1-introduction'],
    'microbiology': ['Microbiology', 'microbiology', '1-introduction'], 'biology': ['Biology 2e', 'biology-2e', '1-introduction'],
    'anatomy': ['Anatomy & Physiology', 'anatomy-and-physiology-2e', '1-introduction'], 'astronomy': ['Astronomy 2e', 'astronomy-2e', '1-introduction'],
    'psychology': ['Psychology 2e', 'psychology-2e', '1-introduction'], 'sociology': ['Introduction to Sociology 3e', 'introduction-sociology-3e', '1-introduction'],
    'economics': ['Principles of Economics 3e', 'principles-economics-3e', '1-introduction'], 'statistics': ['Introductory Statistics 2e', 'introductory-statistics-2e', '1-introduction'],
    'algebra': ['College Algebra 2e', 'college-algebra-2e', 'preface'], 'trigonometry': ['Algebra and Trigonometry 2e', 'algebra-and-trigonometry-2e', 'preface'],
    'precalculus': ['Precalculus 2e', 'precalculus-2e', 'preface'], 'python': ['Introduction to Python Programming', 'introduction-python-programming', '1-introduction'],
    'computer science': ['Introduction to Computer Science', 'introduction-computer-science', '1-introduction'],
    'world history': ['World History Volume 1', 'world-history-volume-1', '1-introduction'], 'us history': ['U.S. History', 'us-history', '1-introduction'],
    'history': ['U.S. History', 'us-history', '1-introduction'], 'philosophy': ['Introduction to Philosophy', 'introduction-philosophy', '1-introduction'],
    'government': ['American Government', 'american-government-4e', '1-introduction'], 'business': ['Introduction to Business', 'introduction-business', '1-introduction'],
    'writing': ['Writing Guide with Handbook', 'writing-guide-with-handbook', ''],
  }
  
  const LIBRE = {
    'chemistry': 'chem', 'organic chemistry': 'chem', 'biology': 'bio', 'microbiology': 'bio', 'anatomy': 'bio',
    'calculus': 'math', 'algebra': 'math', 'linear algebra': 'math', 'trigonometry': 'math', 'precalculus': 'math', 'geometry': 'math',
    'statistics': 'stats', 'physics': 'phys', 'astronomy': 'phys', 'psychology': 'socialsci', 'sociology': 'socialsci',
    'economics': 'socialsci', 'government': 'socialsci', 'philosophy': 'human', 'history': 'human', 'writing': 'human',
    'art': 'human', 'grammar': 'human', 'python': 'eng', 'programming': 'eng', 'coding': 'eng', 'computer science': 'eng',
    'engineering': 'eng', 'business': 'biz', 'finance': 'biz',
  }
  
  
  
  
  
  
  const LEARN_SRC = ['wikibooks', 'wikiversity', 'libretexts', 'openstax', 'mit']
  window.LEARN_SOURCES = LEARN_SRC
  const learnOn = () => {
    let on = J('clock-learn-on', 'null') || ['lessons', ...LEARN_SRC]
    if (on.includes('wire')) { on = [...new Set(on.filter(x => x !== 'wire').concat(LEARN_SRC))]; S('clock-learn-on', on) }
    return on
  }
  window.LEARN_ON = learnOn
  window.LEARN_WIRE = async function (q, force) {
    q = String(q || '').trim().slice(0, 60)
    const on = learnOn().filter(x => LEARN_SRC.includes(x))
    if (!on.length) return []
    const sig = (q || '~lottery') + '|' + on.slice().sort().join(',')   
    let cache = null
    try { cache = JSON.parse(localStorage.getItem('clock-learn-items') || 'null') } catch (_) {}
    if (!force && cache && cache.v === 7 && cache.sig === sig && Date.now() - cache.at < 6 * 3600000) return cache.items
    const items = []
    
    
    
    const SUBJECTS = [...new Set(Object.keys(OPENSTAX).concat(Object.keys(LIBRE)))]
    const draw = (list, n) => { const d = list.slice(); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]] } return d.slice(0, n) }
    
    
    const open = async (host, mark, what, wsrc) => {
      const terms = q ? [q] : draw(SUBJECTS, 3)
      const per = q ? 3 : 1
      for (const term of terms) {
        const r = await fetch(`https://${host}/w/api.php?action=query&list=search&format=json&origin=*&srlimit=12&srsearch=` + encodeURIComponent(term))
        if (!r.ok) throw new Error(r.status)
        const hits = (((await r.json()).query || {}).search || [])
        const meta = /\b(contributing|print version|references|cover|about|courses|talk)\b/i
        const ranked = hits.filter(h => h.title.includes('/') && !meta.test(h.title))
          .concat(hits.filter(h => !h.title.includes('/') && !meta.test(h.title)))
        
        
        
        
        
        let picks = ranked.filter(h => (h.wordcount || 0) >= 150)
        if (!picks.length) picks = ranked
        if (!q) picks = picks.filter(h => h.title.split('/')[0].toLowerCase().includes(term.toLowerCase()))
        picks.slice(0, per).forEach(h => items.push({
          title: `${mark} ${h.title.replace(/\//g, ' › ')} — ${what}`,
          desc: (h.snippet || '').replace(/<[^>]*>/g, '').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 300) || `real open material on "${term}"`,
          link: `https://${host}/wiki/` + encodeURIComponent(h.title.replace(/ /g, '_')),
          src: 'learn', credit: host.replace('en.', ''), lane: true, laneId: 'learn', wsrc,
        }))
      }
    }
    if (on.includes('wikibooks')) { try { await open('en.wikibooks.org', '📖', 'textbook chapter', 'wikibooks') } catch (e) { console.warn('[learn] wikibooks failed', e) } }
    if (on.includes('wikiversity')) { try { await open('en.wikiversity.org', '🎓', 'lesson page', 'wikiversity') } catch (e) { console.warn('[learn] wikiversity failed', e) } }
    const ql = q.toLowerCase()
    const hit = map => Object.keys(map).filter(k => ql.includes(k) || k.includes(ql)).sort((a, b) => b.length - a.length)[0]   
    
    
    const bolt = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
    if (on.includes('libretexts') && bolt && bolt.invoke) {
      
      
      const runs = q ? (hit(LIBRE) ? [[hit(LIBRE), q, 3]] : []) : draw(Object.keys(LIBRE), 3).map(k => [k, k, 1])
      for (const [k, term, per] of runs) {
        try {
          const raw = await bolt.invoke('fetch_page', { url: `https://${LIBRE[k]}.libretexts.org/@api/deki/site/search?q=${encodeURIComponent(term)}&limit=10&dream.out.format=json` })
          let pages = JSON.parse(raw).page || []
          if (!Array.isArray(pages)) pages = [pages]
          const lessons = pages.filter(p => p && p['uri.ui'] && /Bookshelves|Courses/.test(p['uri.ui']))
          lessons.sort((a, b) => (/^\d/.test(String(b.title)) ? 1 : 0) - (/^\d/.test(String(a.title)) ? 1 : 0))   
          lessons.slice(0, per).forEach(p => items.push({ title: `📚 ${p.title} — LibreTexts lesson`, desc: `a real page off the ${LIBRE[k]} library shelves, matched to "${term}"`, link: p['uri.ui'], src: 'learn', credit: LIBRE[k] + '.libretexts.org', lane: true, laneId: 'learn', wsrc: 'libretexts' }))
        } catch (e) { console.warn('[learn] libretexts failed', e) }
      }
    }
    if (on.includes('openstax')) {
      
      const picks = q ? (hit(OPENSTAX) ? [hit(OPENSTAX)] : [])
                      : draw([...new Map(Object.keys(OPENSTAX).map(k => [OPENSTAX[k][1], k])).values()], 3)
      picks.forEach(k => items.push({ title: `📚 ${OPENSTAX[k][0]} — the full textbook, opens at page one`, desc: `OpenStax's real book on ${k} — the reader lands on content, read the whole thing free`, link: OPENSTAX[k][2] ? `https://openstax.org/books/${OPENSTAX[k][1]}/pages/${OPENSTAX[k][2]}` : 'https://openstax.org/details/books/' + OPENSTAX[k][1], src: 'learn', credit: 'openstax.org', lane: true, laneId: 'learn', wsrc: 'openstax' }))
    }
    
    
    
    if (on.includes('mit') && bolt && bolt.invoke) {
      const runs = q ? [[q, 3]] : draw(SUBJECTS, 3).map(t => [t, 1])
      for (const [term, per] of runs) {
        try {
          const raw = await bolt.invoke('fetch_post', {
            url: 'https://open.mit.edu/api/v0/search/',
            body: JSON.stringify({ query: { bool: { must: [{ query_string: { query: term } }], filter: [{ term: { object_type: 'course' } }, { term: { platform: 'ocw' } }] } }, size: 8 }),
          })
          const hits = ((JSON.parse(raw).hits || {}).hits || [])
          let took = 0
          for (const h of hits) {
            if (took >= per) break
            const s = h._source || {}
            const slug = ((s.runs || [])[0] || {}).slug || ''
            if (!slug.startsWith('courses/')) continue
            items.push({ title: `🎓 MIT ${s.coursenum ? s.coursenum + ': ' : ''}${s.title} — the real course, actually free`, desc: `MIT OpenCourseWare on "${term}" — lectures, notes, problem sets; no login, no funnel`, link: `https://ocw.mit.edu/${slug}/`, src: 'learn', credit: 'ocw.mit.edu', lane: true, laneId: 'learn', wsrc: 'mit' })
            took++
          }
        } catch (e) { console.warn('[learn] mit failed', e) }
      }
    }
    if (items.length) { try { localStorage.setItem('clock-learn-items', JSON.stringify({ v: 7, sig, q, at: Date.now(), items })) } catch (_) {} }
    return items.length ? items : ((cache && cache.items) || [])
  }

  
  
  
  
  
  
  window.TT_PAPERS = async function (dateStr, future) {
    if (!window.engineRaw) throw new Error('the engine is not loaded')
    const brief = [
      `write 5 front-page HEADLINES for the morning paper of ${dateStr}.`,
      future
        ? "this date is in the FUTURE: extrapolate real published trends and concepts into a morning paper that could happen — confident, no hedging inside the headlines. never a specific real person's death or harm."
        : "this date is in the PAST: lead with the real stories of that day and its season where you know them, in the wire-service register of the period. no inventions dressed as fact — a quiet day runs the era's ongoing stories.",
      'each: ONE line, a headline, 30–110 characters, no dateline, no surrounding quotes.',
      'output ONLY a fenced block, one headline per line, nothing else:\n```gen\n<headline>\n```',
    ].join('\n')
    let full = ''
    const res = await window.engineRaw({
      agentId: 'timetravel', slim: false, nopace: true,   
      extra: brief,
      messages: [{ role: 'user', content: `the morning edition for ${dateStr}, please — five headlines` }],
      onChunk: c => { full += c },
    })
    if (res && res.error) throw new Error(res.error)
    const m = /```gen\s*\n([\s\S]*?)```/.exec(full)
    return (m ? m[1] : '').split('\n').map(s => s.trim().replace(/^[-•]\s*/, ''))
      .filter(s => s.length > 12 && s.length < 160).slice(0, 5)
  }

  
  const PER = { hour: 3600000, day: 86400000, week: 604800000 }
  async function tick() {
    for (const lane of Object.keys(VOICE)) {
      const per = G('clock-cad-' + lane)
      if (!PER[per]) continue
      const last = +G('clock-cadlast-' + lane) || 0
      if (Date.now() - last < PER[per]) continue
      try { localStorage.setItem('clock-cadlast-' + lane, String(Date.now())) } catch (_) {}
      try {
        const r = await window.LANE_GEN(lane, +G('clock-cadn-' + lane) || 5, G('clock-art-' + lane) === '1', () => {})
        console.log('[lanegen] cadence', lane, r)
      } catch (e) { console.warn('[lanegen] cadence', lane, 'failed', e) }
    }
  }
  setTimeout(tick, 90000)             
  setInterval(tick, 15 * 60000)       
})()
