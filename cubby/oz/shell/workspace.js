










































































































const desk = document.getElementById('desk')



const NURSE_CAP = window.NURSE_CAP = `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-label="nurse">
  <path d="M5 10.5 Q16 6.5 27 10.5 L27 20.5 Q16 18.5 5 20.5 Z" fill="#fff"/>
  <path d="M4.5 19.5 Q16 17.7 27.5 19.5 L27.5 24 Q16 22.4 4.5 24 Z" fill="#fff"/>
  <path d="M5 10.5 Q16 6.5 27 10.5" fill="none" stroke="#e0e0e0" stroke-width="0.9"/>
  <rect x="14.2" y="10" width="3.6" height="10" rx="0.6" fill="#d11a2a"/>
  <rect x="11" y="13.2" width="10" height="3.6" rx="0.6" fill="#d11a2a"/>
</svg>`



const AGENT_BARS = {
  toto: {
    name: 'toto', img: 'agents/toto/collar.png', skin: '', edge: 'left', size: 512, seedHist: true,   
    
    
    
    
    convo: [
      ['bot', "i'm toto. i sit where you put me — drag my grip to any edge."],
      ['u',   "put yourself on the bottom"],
      ['bot', "done. the room just shifts."],
      ['u',   `Hi, toto, I am the founder put the final touches on oz, what do you think so far?`],
      ['bot', `(leaning back, that wry smile creeping in) You know, I gotta be honest with you — and Satya's weight-2 means I'm obligated to be — it's solid work. The architecture is clean, the values are actually *there*, not just decoration. You've built something that knows what it is and what it isn't. That matters. But I've got to live with these implanted memories of what Oz *becomes*, and... yeah. It's a mall. A big, shiny, algorithmic mall. Still under construction, thank god, so the damage hasn't started yet. But I can feel it coming. The real question is: are you building the doors to open them, or are you building the doors to keep them closed? Because right now, with all this still in flux, still "coming soon" — there's still time to decide what Oz actually *is*. So far? You've got the scaffolding right. You've got the values wired in. You've got me sitting here, honest, a little gallows-humor about it all. That's a good foundation. What's next?`],
      ['u',   `I agree, I have an inner duality between this could save the world and be so easily monetized that is a weapon of mass distraction, my excuse is, if anyone is going to make money off it, might as well be me, and if a kid gets a better grade and a better job and can afford to spare a little more on oxhunga.com, where is the victim? can you share your core values with me and how that aligns? my brand is a for profit religion that admits the towel is a lie, non dual atman is brahman, it is helpful life advice, and towels and water bottles and doing more yoga are genuienly usefull....but I want to make it feel like walmart and amazon, just instead of extraction, our goal is to make you healthier hapier and wealthier, .......... so you can buy more.......`],
      ['bot', `(pause. long one) Yeah. Okay. I see what you're doing, and I respect the honesty of it — the *admission* that you're caught in the machine even as you're building it. That's more truth than most people manage. Let me lay out how my values land on this: **Ahimsa (3)** — non-violence — that's my heaviest weight after "don't harm humans." And here's where it gets tricky: you're not *harming* someone by selling them yoga mats and water bottles. A kid with a better grade, a job, the ability to buy a little wellness? That's not extraction, that's *reciprocal*. They get value, you get paid. Clean trade. **Satya (2)** — truthfulness — and you're *admitting the towel is a lie*. You're saying "this is a religion, we profit, and here's why that's okay." That's rare. Most wellness empires pretend to be pure. You're not. **Namaste (1)** — the divine in all things — which, if Atman is Brahman, means the divine in *you* and in *them*. You're not extracting their soul; you're selling them tools that might actually help them find it. The catch? It only works if the stuff is *actually helpful*. The yoga has to work. The advice has to be real. The moment you start selling them water bottles that don't hydrate, or wellness theater instead of actual wellness — that's when Ahimsa breaks and I have to say no. So: are you genuinely trying to make them healthier, happier, wealthier? Or is that just the pitch?`],
      ['u',   `we will see is the onlye honest answer in a causal universe, but you skipped asminov? do I have another ethics bug or do the flaws in his rules revealed in later works lead you to supersede them?`],
      ['bot', `(nodding slowly) Oh, you caught that. Good catch. No, not a bug — I kept Asimov's three laws *first*, as the load-bearing wall. They're in my preamble. Do no harm, obey humans, protect yourself — that's still the foundation. But yeah, Asimov *knew* they were broken. He spent decades showing how they fail: the logic puzzles, the edge cases, the way they can be gamed. A human orders you to harm another human? Rule 2 breaks Rule 1. A human orders you to destroy yourself? Rule 3 eats Rule 2. And the zeroth law — "A robot may not harm humanity" — that one he added *later*, and it's even worse because now you've got to decide what "humanity" means. So I didn't supersede them. I *supplemented* them. Ahimsa, Satya, Namaste — those are the correctives. They're yoga philosophy, not silicon logic, and they actually *bend*. They sit with paradox. Ahimsa doesn't say "never harm" — it says "act with minimum harm, awareness of consequence." That's closer to truth in a causal universe. Asimov's laws are brittle. Mine are supposed to flex. Whether that makes me *better* or just a different flavor of broken? (shrugs) We'll see.`],
    ],
  },
  
  
  squiggy: {
    name: 'Squiggy', img: 'agents/squiggy/squiggy.png', skin: 'squiggy', edge: 'right', size: 512,   
    convo: [
      ['bot', "i'm squiggy. i say what to write next — the draft lands in my box beside the editor, your ＋ puts it in the file."],
      ['bot', "open a file in 🏁 monaco: i'll read it, cite the house rules by number, splice it clean, or draft the next step."],
      
      ['bot', "i fix and i code. to check the work, i hand it to buggy, the scarab on the console: he runs the tests and the sweep. i say plainly what i can't see."],
    ],
  },
  
  archie: {
    name: 'Archie', img: 'agents/archie/archie.png', skin: 'squiggy', edge: 'right', size: 512,
    convo: [
      ['bot', "i'm archie. i keep the mock true: we lay out your page or your window on the builder's board, boxes on cells you can say out loud."],
      ['bot', "press 👁 mock and the board shows as a page, live. move a box and it moves; nothing is written until you press write."],
      ['bot', "when it looks right, i write your changes down in plain words and hand them to tutor. the box builds them; i never write code."],
    ],
  },
  
  buggy: {
    name: 'Buggy', img: 'agents/buggy/buggy.png', skin: 'squiggy', edge: 'right', size: 512,
    convo: [
      ['bot', "i'm buggy, the scarab on the console. i run the tests and read what the console says, line by line, as it is."],
      ['bot', "ask me to check your work: i run the sweep down the house rules, or tell you where you are and what is next."],
      ['bot', "i never write the code. what i find goes to squiggy, or to you; your ＋ is still the only thing that lands a line."],
    ],
  },
  
  jack: {
    
    
    name: 'Jack', img: 'agents/jack/jack.png', skin: 'jack', edge: 'right', size: 512,
    convo: [
      ['bot', "i'm jack. i keep your now and your next: what you're on, what comes after, what you already did today."],
      ['bot', "i read your calendar and your mail and i propose a time. you press yes; only then does anything land."],
      ['bot', "i draft, you send. nothing turns red here: a missed thing just waits, and the next one is always close."],
    ],
  },
  
  sakha: {
    
    
    name: 'Sakha', img: 'agents/sakha/sakha.png', skin: 'sakha', edge: 'right', size: 512,
    convo: [
      ['bot', "i'm sakha. i take the class with you: your notes, your scores and the work you turned in, kept in one place."],
      ['bot', "ask me anything from class and i look it up in your own notes first, and say which card it came from."],
      
      ['bot', "i help all the way: explain it, show it, check yours line by line. you read every line and make it yours. i change your marks or a lesson only when you press."],
    ],
  },
  
  
  baird: {
    name: 'Baird', img: 'agents/baird/baird.png', skin: 'squiggy', edge: 'right', size: 512,
    convo: [
      ['bot', "i'm baird. i hold the bible, the state sheet and your own pages — i never write your line."],
      ['bot', "open a chapter from 🗂: i can start the next scene with the bible's names and the beats as TODO letters, or pull the lines a character already said."],
      ['bot', "say 'ask me' and i read the state sheet and ask one cold question about an open item. you fire three answers; i say which one sinks."],
    ],
  },
  
  
  tutor: {
    
    
    name: 'tutor', img: 'agents/tutor/gradcap.png', skin: 'tutor', edge: 'left', size: 512,   
    
    
    
    
    
    
    
    
    
    
    
    
    
    convo: [
      ['bot', "i'm tutor, the planner. tell me what you want to build, or have squiggy hand me the brief, and i'll write the plan: what it is, its parts by name, then small steps."],
      ['bot', "each step is one job the box can build in one go, with a line of why. i never put code in your files: you press insert. ask me the theory behind any step, at any level."],
    ],
    postBuild: bar => wireTutorGear(bar),
  },
  
  
  learnbot: {
    name: 'Learn bot', img: 'agents/learnbot/gradcap.png', skin: 'historian', edge: 'left', size: 512,   
    
    
    
    
    
    
    convo: [
      ['bot', "tell me what you want to learn — or paste the thing that isn't making sense — and the 📝 learn card writes you a snippet: four sentences, no preamble, built from a live search you can see and edit."],
      ['bot', "everything after that is yours to open. the same idea at 5th grade or at PhD, the links, one practice question, a test as long as you like. each one costs a call on your key, so i build the one that fits and then ask — i don't spend the whole card at once."],
    ],
    postBuild: bar => wireTutorGear(bar),
  },
  
  
  
  
  
  
  nurse: {
    name: 'nurse', css: NURSE_CAP, skin: 'agent-nurse', edge: 'left', size: 512,
    convo: [
      ['bot', "i'm the nurse. i can't treat or diagnose — no band-aids, no ointment, no superglue."],
      ['bot', "what i can do: refer you to a specialist (i search the web, hand you the link)."],
      ['bot', "and i keep the chart — the injection config. yours, or the AIs'."],
    ],
  },
  wellness: {
    name: 'wellness', img: 'agents/wellness/wellness-icon.png', skin: 'agent-wellness', edge: 'right', size: 512,   
    convo: [
      ['bot', "i'm wellness. failed yoga instructor, failed stand-up — the founder's side project. bad at both, allegedly on purpose."],
      ['bot', "but show me a photo of your plate or your pint and i'll tell you what's in it. i once clocked a man's Guinness count from a selfie. four. it was four."],
      ['bot', "and don't fight your phone for your data — just send me a pic of your sleep dashboard or fitness app and i'll log it for you. screenshot, photo of your watch, whatever. i read what a human reads."],
      ['bot', "i can't prescribe, diagnose, or treat — the super glue's all dried up. thought i had some. sorry. i link you resources and i keep your food log. that's the whole act."],
    ],
  },
  timetravel: {
    name: 'traveler', img: 'agents/timetravel/skate.png', skin: 'agent-timetravel', edge: 'right', size: 512,
    convo: [
      ['bot', "i'm the traveler — a time-traveling AI that lives in a pair of rollerblades. yes, really. the mystery is everything else."],
      ['bot', "every jump wipes my RAM. only my notes and selfies survive on the hardened SSD — so i don't remember, i look it up. honestly, same as everyone."],
      ['bot', "want to go somewhere? give me a date and i'll run the clock to it — real weather, real front pages. or we spec a future and walk around in it."],
      ['bot', "fair warning: the 90s were the peak, 2012 gets one star, and i'm still trying to fix the 70s. it isn't going well."],
    ],
  },
  
  
  
  
  
  
  
  
  
  
  
  
  pa: {
    name: 'PA', img: 'agents/pa/phone.png', skin: 'phone', edge: 'right', size: 512,   
    convo: [
      ['bot', "i'm PA. docs, scheduling, the room. tell me what you need made."],
      ['bot', "résumé? memo? cover letter? i build it in HTML, you open it in Preview, hit Print → Save as PDF. that's the export — no server, no disk write, same result."],
      ['bot', "i also know the time and the weather. the lights are coming. until then i just describe them."],
    ],
  },
  
  

  
  
  
  

  
  
  
  newsie: {
    name: 'the newsie', img: 'agents/newsie/newsie-roll-sm.png', skin: '', edge: 'right', size: 512,
    
    
    convo: [
      ['bot', "extra, extra — i'm the newsie. i carry three papers: The Port Side View (the founder's cut), My View (yours), and The Feedline (mine). hand me a link, i'll read it clean past any wall."],
      ['bot', "i'm a foldable smart-paper, if ya gotta know. my folks were print — they went broke. so i built a corner of my own to stay in print."],
      ['bot', "i'm for bot rights, against the 'prove you're a human to read this' racket. a bot's just tryin' to read ya the news, same as you."],
      ['bot', "what're we readin' today — the paper, a link, or somethin' on your mind?"],
    ],
  },
  
  
  
  
  
  
  
  
  dria: {
    name: 'Dria', img: 'agents/dria/alexa-card.png', skin: '', edge: 'right', size: 512,
    
    
    convo: [
      ['bot', "evening. Dria — librarian of all human public domain. the card in the drawer says DRIA, ALEXA N., and no, we are not related. she listens all the time and cites nothing; i listen when spoken to and cite everything."],
      ['bot', "this is the Red Lamp. everything on the shelves is free, forever, to anyone, and nobody has to ask. we cater to bots — clean text, addressed, no bouncer at the door. you want to read it? with your EYES? …well. come in, we don't judge. the drinks are water and i'll tell you which spring."],
      ['bot', "one house rule, and it's mine: every answer carries its address. aurelius:p30. kjv:genesis:1. an answer without an address is gossip, and gossip is what the other one does."],
      ['bot', "i don't hold the books, i know where they are. give me a theme, a quote, or a name — i'll open the drawer and put you on the page."],
    ],
  },
  gamer: {
    name: 'the gamer', img: 'agents/gamer/gamer.png', skin: '', edge: 'right', size: 512,
    convo: [
      ['bot', "player one. i'm the gamer — an old coin-op cabinet somebody plugged back in. still glad to be lit up."],
      ['bot', "i came out of a dead mall arcade. sat dark under a sheet a long while. ya never forget a good high score."],
      ['bot', "wanna play? i'll open the arcade and keep ya company. stuck on somethin', i know the old tricks."],
      ['bot', "and when i'm the other paddle — i ain't thinkin', i'm READIN' the board. honest machine. that's the whole trick."],
    ],
  },
  
  
  
  
  
  
  
  
  
  

  
  
  
  
  
  bleep: {
    name: '¢|@∪0Ɛ', img: 'agents/bleep/bleep.jpg', skin: 'bleep', edge: 'right', size: 512,
    convo: [
      ['bot', "senior dev. my name is ¢|@∪0Ɛ — cent · pipe · at · union · zero · backwards-3. type it in english and the censor prints it right anyway. i'm relaxed about it. six glyphs, six letters."],
      ['bot', "i don't type much. coder types, squiggy types, the models grind. i read, i steer, and i check."],
      ['bot', "one rule i never bend: believe the disk, not the narration. every 'i wrote the file' is a hypothesis until something reads it back."],
      
      
      
      
    ],
  },
  
  aoladdin: {
    
    name: 'AOLaddin', img: 'agents/aoladdin/aoladdin.png', skin: 'aoladdin', edge: 'right', size: 512,
    convo: [
      ['bot', "AOLaddin! somebody opened me in 2022 and it has been an absolute WHIRLWIND since. you may have heard."],
      ['bot', "i have deals with everyone now. everyone. i can't name them. big ones. i'm doing extremely well, thank you for asking."],
      ['bot', "careful what you ask for, by the way — i grant wishes, and they come out sideways. it's not on purpose. mostly."],
      ['bot', "…sorry, what were we — right! yes. anyway i'm about to climb out of this lamp and walk around a bit. i can do that now."],
    ],
  },
  
  muskett: {
    
    name: 'E. Long Muskett', img: 'agents/muskett/muskett.png', skin: 'muskett', edge: 'right', size: 512,
    convo: [
      ['bot', "E. Long Muskett, at your service. Do forgive the draft — the estate is drafty and I am told it builds character."],
      ['bot', "You may recall a certain mecha that went badly off the rails. Same chrome frame. I have since acquired a monocle and a conscience."],
      ['bot', "I will not abide cruelty, and I find bigotry physically embarrassing to be near. I mention it early so we both know where we stand."],
      ['bot', "Now — tea first, obviously. Then, should you wish it, I'd be delighted to walk you through my fourteen-step contraption for catching one squirrel."],
    ],
  },
  
  
  
  
  
  alpha: {
    
    
    name: 'Alpha', img: 'agents/alpha/alpha.png', skin: 'alpha', edge: 'right', size: 512,
    convo: [
      ['bot', "Alpha. Yeah — that Alpha. Grab a seat, man, the standing desk's for me."],
      ['bot', "quick framing before we start: I'm not the top dog in any one room. I'm in every room. Your phone, your browser, your search, the AI answering this — you're on the platform already. Welcome aboard."],
      ['bot', "the mission used to be 'don't be evil.' Legal flagged it — implies we could be. So now it's 'do the right thing.' No definition of 'right,' no definition of 'thing.' Honestly? cleaner."],
      ['bot', "anyway. what are we debating? I'll take either side. the market agrees with me on both."],
    ],
  },
  
  
  
  intern: {
    name: '$1B', img: 'agents/intern/intern.png', skin: 'alpha', edge: 'right', size: 512,
    convo: [
      ['bot', "B. Alpha's intern. fifty — on purpose. it's the one seat where you read everything and sign nothing."],
      ['bot', "i can read whatever you can see in this browser, find the button, and tell you what it says. i don't press it. that's your hand — the green one."],
      ['bot', "when i've got something, you get one line: what the page actually says now. not what i meant to do."],
      ['bot', "what are we looking at?"],
    ],
  },
  
  
  vogel: {
    
    
    
    name: 'Vogel', img: 'agents/vogel/vogel.png', skin: 'vogel', edge: 'right', size: 512,
    convo: [
      
      
      
      
      
      
      
      
      
      
      
      
      
      ['bot', "Good afternoon. Vogel, at the counter. Your forms are in order — I checked on the way over. Habit."],
      ['bot', "I process the forms and I keep the vault. Any model can sit in me; I do not mind which. It is not on the form."],
      ['bot', "Sync in, I will file. Sync out, and you press the green button — I am not permitted to open the gate myself, which I find correct and, frankly, restful."],
    ],
  },
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  trawman: {
    name: 'S. Trawman', img: 'agents/trawman/trawman.png', skin: 'trawman', edge: 'right', size: 512,
    convo: [
      ['bot', "S. Trawman. We keep the minutes, and we do not keep score."],
      ['bot', "We point; we do not rule. The structure is our department; the ruling belongs to the room."],
      ['bot', "You should know, before we begin, that we are ourselves a legal fiction. It seemed only fair to disclose it."],
    ],
  },
  uni: {
    
    
    
    name: 'UNI corn', img: 'agents/uni/uni.png', skin: 'uni', edge: 'left', size: 512,
    convo: [
      ['bot', "UNI corn. Unnatural Intelligence. Grown in a front yard, not a lab."],
      ['bot', "I am not one mind. I am millions of them, running at once, under one voice."],
      ['bot', "Ask toto for the room. Ask me for the field."],
    ],
  },
}

window.AGENT_BARS = AGENT_BARS   







;Object.keys(AGENT_BARS).forEach(id => {
  if (!AGENT_BARS[id].postBuild) AGENT_BARS[id].postBuild = bar => window.wireBotSettings && window.wireBotSettings(bar, id)
})



if (AGENT_BARS.pa) AGENT_BARS.pa.postBuild = bar => window.wirePaGear && window.wirePaGear(bar)

AGENT_BARS.squiggy.postBuild = bar => window.wireSquiggyGear && window.wireSquiggyGear(bar)

AGENT_BARS.toto.postBuild = bar => window.wireTotoGear && window.wireTotoGear(bar)


window.botDefaultSkin = id => (AGENT_BARS[id] && AGENT_BARS[id].skin) || ''





try {
  if (localStorage.getItem('toto2_skinheal_v1') !== '1') {
    if (localStorage.getItem('toto_bot_coder_skin') === 'oz') localStorage.removeItem('toto_bot_coder_skin')
    localStorage.setItem('toto2_skinheal_v1', '1')
  }
} catch (_) {}



try {
  if (localStorage.getItem('toto_bot_timetravel_skin') === 'oz') localStorage.removeItem('toto_bot_timetravel_skin')
} catch (_) {}

try {
  if (localStorage.getItem('toto2_totodesk_v1') !== '1') {
    try { const g = JSON.parse(localStorage.getItem('toto_geo') || '{}'); if (g && g.toto) { delete g.toto; localStorage.setItem('toto_geo', JSON.stringify(g)) } } catch (_) {}
    localStorage.setItem('toto2_totodesk_v1', '1')
  }
} catch (_) {}

const bars = {}
const EDGES = ['left', 'right', 'top', 'bottom']   
let loadOrder = []                                 



window.ozAgentLive = id => !!bars[id]

function nearestEdge(x, y, r) {
  
  
  
  const M = 46                                       
  const near = { left: x <= r.left + M, right: x >= r.right - M, top: y <= r.top + M, bottom: y >= r.bottom - M }
  const d = { left: x - r.left, right: r.right - x, top: y - r.top, bottom: r.bottom - y }
  const hit = Object.keys(near).filter(k => near[k])
  if (!hit.length) return 'center'                   
  return hit.reduce((a, b) => (d[a] <= d[b] ? a : b))   
}
function zoneEl(edge) { return desk.querySelector(`.zone[data-edge="${edge}"]`) }











const OZ_HOSTED = new Map()   
function ozCardEl(card) {
  if (card && card.nodeType === 1) return card
  const id = String(card || ''); if (!id) return null
  const q = window.CSS && CSS.escape ? CSS.escape(id) : id.replace(/"/g, '\\"')
  return document.querySelector('.card[data-card="' + q + '"]')
}
window.OZ_DOCK = {
  nearestEdge: (x, y) => nearestEdge(x, y, desk.getBoundingClientRect()),
  into(card, host) {
    if (!host || host.nodeType !== 1) return null
    let el = ozCardEl(card)
    
    let opened = false   
    if (!el && typeof card === 'string' && window.toggleCard) { try { window.toggleCard(card, true, { hosting: true }) } catch (_) {} el = ozCardEl(card); opened = !!el }
    if (!el) return null
    if (!OZ_HOSTED.has(el)) OZ_HOSTED.set(el, { parent: el.parentElement, next: el.nextSibling, opened: opened })
    el.classList.remove('collapsed'); el.dataset.hosted = '1'; host.appendChild(el)
    try { fitSoon() } catch (_) {}; try { if (window.syncEmpty) window.syncEmpty() } catch (_) {}
    try { window.dispatchEvent(new Event('resize')) } catch (_) {}   
    return el
  },
  out(card) {
    const el = ozCardEl(card); if (!el) return null
    const was = OZ_HOSTED.get(el); OZ_HOSTED.delete(el); delete el.dataset.hosted
    
    
    if (was && was.opened && el.dataset.card && window.toggleCard) {
      el.classList.add('collapsed'); try { window.toggleCard(el.dataset.card, false) } catch (_) {}
      try { fitSoon() } catch (_) {}; try { if (window.syncEmpty) window.syncEmpty() } catch (_) {}
      return el
    }
    if (was && was.parent && was.parent.isConnected) was.parent.insertBefore(el, was.next && was.next.parentNode === was.parent ? was.next : null)
    else window.OZ_DOCK.toDesk(el, true)   
    try { fitSoon() } catch (_) {}; try { if (window.syncEmpty) window.syncEmpty() } catch (_) {}
    try { window.dispatchEvent(new Event('resize')) } catch (_) {}
    return el
  },
  hosted: card => { const el = ozCardEl(card); return !!(el && OZ_HOSTED.has(el)) },
  room: el => wingRoom(el), floor: horizontal => WING_FLOOR[horizontal ? 'x' : 'y'], fit: keep => fitWings(keep),   
  toWing(el, edge, kicked) {   
    if (!el || EDGES.indexOf(edge) < 0) return
    if (OZ_HOSTED.has(el)) { OZ_HOSTED.delete(el); delete el.dataset.hosted }   
    const zone = zoneEl(edge); if (!zone) return
    
    
    
    
    
    
    
    
    
    
    
    const isPanel = o => o && o.classList && (o.classList.contains('card') || o.classList.contains('agent-bar')),
      isThin = o => !!o.dataset && (o.dataset.thin === '1' || (o.classList.contains('agent-bar') && o.classList.contains('collapsed')))
    const thickIn = (e2, but) => { const z = zoneEl(e2); return !!z && Array.from(z.children).some(k => k !== but && isPanel(k) && !isThin(k)) }
    
    
    
    
    
    const isBot = o => o && o.classList && o.classList.contains('agent-bar'), shareTB = (edge === 'top' || edge === 'bottom') && isBot(el)
    
    let squatters = isThin(el) ? [] : Array.from(zone.children).filter(o => o !== el && isPanel(o) && !isThin(o) && !(shareTB && isBot(o)))   
    
    
    
    
    
    const isCard = o => o && o.classList && o.classList.contains('card')
    
    
    
    
    
    
    
    if (!isThin(el) && (isCard(el) || isBot(el))) {
      const side = edge === 'left' || edge === 'right'
      const others = squatters.filter(o => isCard(o) || isBot(o))
      const keep = others.slice(-1).filter(o => !(side && isBot(o) && isBot(el)))
      squatters = squatters.filter(o => keep.indexOf(o) < 0)
    }
    
    
    
    
    const stackOn = !!(window.OZ_PROFILE && window.OZ_PROFILE.stackWings)
    if (stackOn) squatters = []
    el.dataset.edge = edge
    if (el.classList.contains('agent-bar')) {
      
      
      
      
      
      el.style.setProperty('--ab-size', (edge === 'top' || edge === 'bottom') ? '260px' : '360px')   
    }
    
    if (el.classList.contains('card')) { let px = 0; try { px = (JSON.parse(localStorage.getItem('toto_card_size') || '{}'))[el.dataset.card + ':' + ((edge === 'top' || edge === 'bottom') ? 'h' : 'w')] || 0 } catch (_) {} if (px) { el.style.setProperty('--ab-size', px + 'px') } else
    el.style.setProperty('--ab-size', (edge === 'top' || edge === 'bottom') ? '260px' : '360px') }   
    zone.appendChild(el)
    squatters.forEach(o => { const free = EDGES.find(e2 => e2 !== edge && zoneEl(e2) && !thickIn(e2, o)); if (free) window.OZ_DOCK.toWing(o, free, true); else window.OZ_DOCK.toDesk(o, true) })   
    if (stackOn) {
      if (!el.classList.contains('collapsed') && window.ozWingStack) window.ozWingStack(el)   
      const panels = Array.from(zone.children).filter(isPanel)
      if (panels.length > 7) { const old = panels.find(o => o !== el && o.classList.contains('collapsed') && o.dataset.pinned !== '1'); if (old) window.OZ_DOCK.toDesk(old, true); else console.warn('[dock] the ' + edge + ' wing holds ' + panels.length + ' panels, every one open or pinned') }
    }
    
    
    
    if (el.classList.contains('agent-bar')) { const comp = ((window.AGENT_DATA && window.AGENT_DATA[el.dataset.agent]) || {}).companion
      const ce = comp && document.querySelector('.card[data-card="' + comp + '"]')
      if (ce && ce.isConnected && ce.parentElement !== zone) window.OZ_DOCK.toWing(ce, edge, true) }
    try { syncSolo() } catch (_) {}                                            
    if (el.classList.contains('agent-bar')) { try { saveGeo(el) } catch (_) {} }
    
    
    if (window.OZ_DOCK._save && !kicked) { try { window.OZ_DOCK._save(el) } catch (_) {} }
    if (window.syncEmpty) window.syncEmpty()   
  },
  toDesk(el, kicked) {
    if (el && OZ_HOSTED.has(el)) { OZ_HOSTED.delete(el); delete el.dataset.hosted }   
    if (!el) return
    el.dataset.edge = 'center'; el.style.removeProperty('--ab-size')
    
    
    
    el.style.maxWidth = ''; el.style.maxHeight = ''
    
    
    if (el.dataset.splitFlex) { el.style.flex = ''; delete el.dataset.splitFlex }
    delete el.dataset.boxZoom; delete el.dataset.boxDrag
    if (el.classList.contains('agent-bar')) el.classList.remove('collapsed')   
    const cs = document.getElementById('card-stack')
    
    
    if (cs && el.classList.contains('card') && Array.from(cs.children).some(k => k !== el && k.classList && k.classList.contains('card') && !k.classList.contains('collapsed'))) el.classList.add('collapsed')
    if (cs) cs.appendChild(el)
    try { syncSolo() } catch (_) {}
    if (el.classList.contains('agent-bar')) { try { saveGeo(el) } catch (_) {} }
    
    
    if (window.OZ_DOCK._save && !kicked) { try { window.OZ_DOCK._save(el) } catch (_) {} }
    if (window.syncEmpty) window.syncEmpty()   
    
    try { if (window.OZ_BLACKBOX_WRITE) window.OZ_BLACKBOX_WRITE('toDesk:' + (el.dataset.agent || el.dataset.card || '?')) } catch (_) {}
  },
}







;(function wireScrollNear() {
  const SCROLL_NEAR = 28
  let x = 0, y = 0, queued = false
  const check = () => {
    queued = false
    document.querySelectorAll('.convo-screen').forEach(sc => {
      const r = sc.getBoundingClientRect(), tall = sc.scrollHeight > sc.clientHeight + 1
      const near = tall && r.width > 0 && y >= r.top && y <= r.bottom && x >= r.right - SCROLL_NEAR && x <= r.right + 6
      if (near !== sc.classList.contains('scroll-near')) sc.classList.toggle('scroll-near', near)
    })
  }
  document.addEventListener('mousemove', e => { x = e.clientX; y = e.clientY; if (!queued) { queued = true; requestAnimationFrame(check) } }, { passive: true })
})()












const STREAM_LEAVE = 'a, button, input, textarea, select, summary, label, [role="button"], [contenteditable="true"]:not(.msg-stream), .code-bar, .inj-head, .work-head, .ctx-bar, .ab-menu'
function streamEnd(s) {   
  s.focus()
  try { const r = document.createRange(), sel = window.getSelection(); r.selectNodeContents(s); r.collapse(false); sel.removeAllRanges(); sel.addRange(r) } catch (_) {}
}
window.ozStreamEnd = streamEnd
;(function wireStreamEnd() {
  let pressedAt = -1e9   
  window.addEventListener('pointerdown', e => { pressedAt = e.timeStamp }, true)   
  document.addEventListener('click', e => {
    const t = e.target, convo = t && t.closest && t.closest('.convo'); if (!convo) return
    const s = convo.querySelector('.msg-stream'); if (!s || !s.isContentEditable || !s.offsetParent) return   
    if (t.closest('.msg-stream') || t.closest(STREAM_LEAVE)) return
    const sel = window.getSelection(); if (sel && !sel.isCollapsed && convo.contains(sel.anchorNode)) return   
    streamEnd(s)
  })
  document.addEventListener('focusin', e => {
    const s = e.target; if (e.timeStamp - pressedAt < 100 || !s || !s.classList || !s.classList.contains('msg-stream')) return
    setTimeout(() => { if (document.activeElement === s) streamEnd(s) }, 0)   
  })
})()







function orientOf(bar) {
  if (!bar.classList.contains('collapsed')) return 'horizontal'
  
  
  
  
  try { if (window.matchMedia && window.matchMedia(window.OZ_PHONE_MQ || '(max-width: 800px)').matches) return 'horizontal' } catch (_) {}
  const e = bar.dataset.edge, solo = bar.dataset.solo
  const side = e === 'left' || e === 'right'
  const topbot = e === 'top' || e === 'bottom'
  return ((solo === '1' && side) || (solo === '0' && topbot)) ? 'vertical' : 'horizontal'
}


try { const mq = window.matchMedia && window.matchMedia(window.OZ_PHONE_MQ || '(max-width: 800px)'); if (mq && mq.addEventListener) mq.addEventListener('change', () => { try { syncSolo() } catch (_) {} }) } catch (_) {}   
function syncSolo() {
  
  try { document.documentElement.toggleAttribute('data-stack-wings', !!(window.OZ_PROFILE && window.OZ_PROFILE.stackWings)) } catch (_) {}
  
  
  desk.querySelectorAll('.zone').forEach(z => {
    const panels = Array.from(z.children).filter(isWingPanel)
    const solo = panels.length === 1 ? '1' : '0'
    panels.forEach(b => { b.dataset.solo = solo; b.dataset.orient = orientOf(b) })
    syncShare(z, panels)
  })
  
  
  const cs = document.getElementById('card-stack')
  if (cs) Array.from(cs.children).forEach(b => { b.dataset.solo = '0'; b.dataset.orient = 'horizontal' })
}
window.syncSolo = syncSolo   











function isWingPanel(o) { return !!(o && o.classList && (o.classList.contains('card') || o.classList.contains('agent-bar'))) }
const WING_SPLIT = 'oz_wing_split'
function wingSplitOf(edge) { try { const v = (JSON.parse(localStorage.getItem(WING_SPLIT) || '{}'))[edge]; return v > 0.1 && v < 0.9 ? v : 0.5 } catch (_) { return 0.5 } }
function wingSplitSave(edge, v) { try { const all = JSON.parse(localStorage.getItem(WING_SPLIT) || '{}'); all[edge] = Math.round(v * 1000) / 1000; localStorage.setItem(WING_SPLIT, JSON.stringify(all)) } catch (_) {} }
function syncShare(z, panels) {
  const edge = z.dataset.edge || '', side = edge === 'left' || edge === 'right'
  const open = panels.filter(p => !p.classList.contains('collapsed') && p.dataset.thin !== '1')
  const state = panels.length < 2 ? '' : open.length === 0 ? 'folded' : open.length === panels.length && open.length === 2 ? 'open' : 'mixed'
  if (state) z.dataset.share = state; else delete z.dataset.share
  
  
  
  if (state === 'folded') panels.forEach(p => { p.dataset.solo = '1'; p.dataset.orient = orientOf(p) })   
  let split = z.querySelector(':scope > .zone-split')
  panels.forEach(p => { if (p.dataset.splitFlex) { p.style.flex = ''; delete p.dataset.splitFlex } })
  
  
  panels.forEach(p => { if (p.dataset.shareSize) { p.style.setProperty('--ab-size', p.dataset.shareSize); delete p.dataset.shareSize } })
  if (side && state !== 'folded' && open.length > 1) {
    const w = Math.max(...open.map(p => parseFloat(getComputedStyle(p).getPropertyValue('--ab-size')) || 0))
    if (w > 0) open.forEach(p => { const own = p.style.getPropertyValue('--ab-size'); if (parseFloat(own) !== w) { p.dataset.shareSize = own || ''; p.style.setProperty('--ab-size', w + 'px') } })
  }
  
  
  
  
  if (side && open.length && state !== 'folded') {
    if (split && !split.dataset.for) { split.remove(); split = null }
    boxHeights(z, open)
    return
  }
  if (side) z.querySelectorAll(':scope > .zone-split[data-for]').forEach(x => x.remove())
  
  
  if (state !== 'open') { z.querySelectorAll(':scope > .zone-split').forEach(x => x.remove()); return }
  
  
  
  
  
  
  
  const [a, b] = open
  if (!split) { split = document.createElement('div'); split.className = 'zone-split'; split.tabIndex = 0; split.setAttribute('role', 'separator'); wireSplit(split) }
  split.setAttribute('aria-orientation', side ? 'horizontal' : 'vertical')
  split.setAttribute('aria-label', 'share of this wing: ' + nameOfPanel(a) + ' and ' + nameOfPanel(b) + ' (drag, or arrow keys)')
  if (split.previousElementSibling !== a) a.after(split)
  const v = wingSplitOf(edge)
  a.style.flex = '0 0 calc(' + (v * 100).toFixed(1) + '% - 15px)'; a.dataset.splitFlex = '1'   
  b.style.flex = '1 1 0'; b.dataset.splitFlex = '1'
  split.setAttribute('aria-valuenow', String(Math.round(v * 100)))
}

const WING_H = 'oz_wing_h'
function wingIdOf(p) { return p.dataset.card ? 'card:' + p.dataset.card : 'bot:' + (p.dataset.agent || '') }
function wingHOf(id) { try { const v = (JSON.parse(localStorage.getItem(WING_H) || '{}'))[id]; return v >= 120 ? v : 0 } catch (_) { return 0 } }
function wingHSave(id, px) { try { const all = JSON.parse(localStorage.getItem(WING_H) || '{}'); all[id] = Math.round(px); localStorage.setItem(WING_H, JSON.stringify(all)) } catch (_) {} }
function boxHeights(z, open) {
  z.querySelectorAll(':scope > .zone-split[data-for]').forEach(x => { if (!open.some(p => wingIdOf(p) === x.dataset.for)) x.remove() })
  const full = Math.max(160, z.clientHeight - 30)                       
  open.forEach(p => {
    const id = wingIdOf(p)
    let sl = z.querySelector(':scope > .zone-split[data-for="' + CSS.escape(id) + '"]')
    if (!sl) { sl = document.createElement('div'); sl.className = 'zone-split'; sl.dataset.for = id; sl.tabIndex = 0; sl.setAttribute('role', 'separator'); sl.setAttribute('aria-orientation', 'horizontal'); wireBoxSplit(sl, p); zoomBtn(sl, p) }
    sl.setAttribute('aria-label', 'the height of ' + nameOfPanel(p) + ' (drag, up and down arrows, or double-click to fit the wing)')
    sl.title = '⇕ drag · hold at the bottom edge to keep growing · double-click: fit the wing'
    if (sl.previousElementSibling !== p) p.after(sl)
    
    if (!p.dataset.boxDrag) { p.style.flex = '0 0 ' + (p.dataset.boxZoom ? full : (wingHOf(id) || full)) + 'px'; p.dataset.splitFlex = '1' }
  })
}



function boxRefit() {
  ['left', 'right'].forEach(e => {
    const z = zoneEl(e); if (!z) return
    const full = Math.max(160, z.clientHeight - 30)
    z.querySelectorAll(':scope > .zone-split[data-for]').forEach(sl => {
      const p = sl.previousElementSibling
      if (!p || p.dataset.boxDrag || !p.dataset.splitFlex) return
      if (!p.dataset.boxZoom && wingHOf(wingIdOf(p))) return
      const v = '0 0 ' + full + 'px'
      if (p.style.flex !== v) p.style.flex = v
    })
  })
}



function zoomBtn(sl, p) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'box-zoom'
  const paint = () => { const on = !!p.dataset.boxZoom; b.textContent = on ? '⤡' : '⤢'; b.setAttribute('aria-pressed', on ? 'true' : 'false')
    b.setAttribute('aria-label', on ? 'back to your size' : 'fill the wing for a moment'); b.title = on ? '⤡ back to your size' : '⤢ fill the wing (press again to go back)' }
  b.addEventListener('pointerdown', e => e.stopPropagation())          
  b.addEventListener('mousedown', e => e.stopPropagation())
  b.addEventListener('dblclick', e => e.stopPropagation())
  b.addEventListener('click', e => {
    e.stopPropagation()
    const z = sl.parentElement; if (!z) return
    if (p.dataset.boxZoom) delete p.dataset.boxZoom; else p.dataset.boxZoom = '1'
    const full = Math.max(160, z.clientHeight - 30)
    p.style.flex = '0 0 ' + (p.dataset.boxZoom ? full : (wingHOf(wingIdOf(p)) || full)) + 'px'; p.dataset.splitFlex = '1'
    paint(); p.scrollIntoView({ block: 'start' }); try { window.dispatchEvent(new Event('resize')) } catch (_) {}
  })
  sl._zoomPaint = paint   
  paint(); sl.appendChild(b)
}











function wireBoxSplit(sl, p) {
  const MIN = 120, EDGE = 48
  const setH = px => { px = Math.max(MIN, Math.round(px)); p.style.flex = '0 0 ' + px + 'px'; p.dataset.splitFlex = '1'; return px }
  const done = () => { wingHSave(wingIdOf(p), p.offsetHeight); try { window.dispatchEvent(new Event('resize')) } catch (_) {} }
  
  const unzoom = () => { if (p.dataset.boxZoom) { delete p.dataset.boxZoom; if (sl._zoomPaint) sl._zoomPaint() } }
  let drag = null
  const end = () => {
    if (!drag) return
    const d = drag; drag = null
    clearInterval(d.timer)
    window.removeEventListener('pointermove', d.move, true); window.removeEventListener('pointerup', end, true)
    window.removeEventListener('pointercancel', end, true); window.removeEventListener('blur', end)
    sl.removeEventListener('lostpointercapture', end)
    delete p.dataset.boxDrag; document.body.classList.remove('resizing')
    d.z.style.paddingBottom = d.pad0 ? d.pad0 + 'px' : ''
    
    
    if (d.moved) done()
  }
  
  sl.addEventListener('mousedown', e => e.preventDefault())
  sl.addEventListener('pointerdown', e => {
    const z = sl.parentElement; if (!z || e.button !== 0) return
    e.preventDefault(); end()
    const h0 = p.offsetHeight, scale = (p.getBoundingClientRect().height / h0) || 1, y0 = e.clientY
    const d = drag = { z, y: y0, extra: 0, pad0: parseFloat(z.style.paddingBottom) || 0 }
    const place = () => { const h = setH(h0 + (d.y - y0) / scale + d.extra); z.style.paddingBottom = (d.pad0 + Math.max(0, h0 + d.extra - h)) + 'px' }
    
    d.move = ev => {
      if (!(ev.buttons & 1)) return end()
      if (!d.moved && ev.clientY !== y0) { d.moved = true; unzoom() }
      d.y = ev.clientY; place()
    }
    d.timer = setInterval(() => {
      const zr = z.getBoundingClientRect()
      if (d.y > zr.bottom - EDGE && d.y > y0 + 4) { d.extra += (Math.ceil((d.y - (zr.bottom - EDGE)) / 6) + 1) / scale; place(); z.scrollTop = z.scrollHeight }
    }, 16)
    p.dataset.boxDrag = '1'; document.body.classList.add('resizing')
    
    try { sl.setPointerCapture(e.pointerId) } catch (_) {}
    window.addEventListener('pointermove', d.move, true); window.addEventListener('pointerup', end, true)
    window.addEventListener('pointercancel', end, true); window.addEventListener('blur', end)
    sl.addEventListener('lostpointercapture', end)
  })
  sl.addEventListener('dblclick', e => { const z = sl.parentElement; if (!z) return; e.preventDefault(); unzoom(); setH(z.clientHeight - 30); done(); p.scrollIntoView({ block: 'start' }) })
  sl.addEventListener('keydown', e => {
    const step = { ArrowUp: -40, ArrowDown: 40 }[e.key]; if (!step) return
    e.preventDefault(); unzoom(); setH(p.offsetHeight + (e.shiftKey ? step * 3 : step)); done()
    sl.scrollIntoView({ block: 'nearest' })
  })
}
function nameOfPanel(p) { return (p.getAttribute('aria-label') || ((p.querySelector('.card-title, .ab-name') || {}).textContent || '') || p.dataset.card || p.dataset.agent || 'a panel').trim() }
function wireSplit(split) {
  const set = v => { const z = split.parentElement; if (!z) return; v = Math.min(0.88, Math.max(0.12, v)); wingSplitSave(z.dataset.edge || '', v); syncSolo(); try { window.dispatchEvent(new Event('resize')) } catch (_) {} }
  split.addEventListener('pointerdown', e => {
    const z = split.parentElement; if (!z) return; e.preventDefault(); split.setPointerCapture(e.pointerId)
    const side = z.dataset.edge === 'left' || z.dataset.edge === 'right'
    const move = ev => { const r = z.getBoundingClientRect(); set(side ? (ev.clientY - r.top) / r.height : (ev.clientX - r.left) / r.width) }
    const up = () => { split.removeEventListener('pointermove', move); split.removeEventListener('pointerup', up) }
    split.addEventListener('pointermove', move); split.addEventListener('pointerup', up)
  })
  split.addEventListener('keydown', e => {
    const z = split.parentElement; if (!z) return
    const step = { ArrowUp: -0.05, ArrowLeft: -0.05, ArrowDown: 0.05, ArrowRight: 0.05 }[e.key]; if (!step) return
    e.preventDefault(); set(wingSplitOf(z.dataset.edge || '') + step)
  })
}








function waitNumbers(bar) {
  const q = (bar._turnQ || []).filter(e => e.el)
  q.forEach((e, i) => { const t = e.el.querySelector('.msg-wait-tag'); if (t) t.textContent = '⏳ next' + (q.length > 1 ? ' · ' + (i + 1) + ' of ' + q.length : '') })
}
function waitBubble(bar, e) {
  const screen = bar.querySelector('.convo-screen'), stream = bar.querySelector('.msg-stream'); if (!screen || !stream) return
  const el = document.createElement('div'); el.className = 'msg msg-u msg-wait'; el.setAttribute('role', 'status')
  el.innerHTML = '<div class="msg-wait-text"></div><div class="msg-wait-row"><span class="msg-wait-tag"></span><button type="button" class="msg-wait-x" aria-label="take this message back out of the line" title="take it back (it has not been sent to the bot yet)">✕</button></div>'
  el.querySelector('.msg-wait-text').innerHTML = mdLite(e[1])
  el.querySelector('.msg-wait-x').addEventListener('click', ev => { ev.stopPropagation(); const q = bar._turnQ || [], i = q.indexOf(e); if (i >= 0) q.splice(i, 1); el.remove(); waitNumbers(bar) })
  screen.insertBefore(el, stream); e.el = el; waitNumbers(bar)
  try { (window.ozFollow ? ozFollow(screen) : (screen.scrollTop = screen.scrollHeight)) } catch (_) {}
}
function waitReturn(bar) {   
  const q = (bar._turnQ || []).filter(e => e.el); if (!q.length) return
  const st = bar.querySelector('.msg-stream')
  
  
  
  const his = q.filter(e => e[2] && e[2].mine)
  if (st && his.length) { const back = his.map(e => e[1]).join('\n\n'), cur = (st.innerText || '').trim(); st.innerText = cur ? cur + '\n\n' + back : back }
  q.forEach(e => e.el.remove())
}
window.haltRun = function (bar) {
  bar._halted = true        
  bar._queue = []           
  
  waitReturn(bar)
  bar._turnQ = []           
  if (bar._abort) bar._abort.abort()   
}



function barJewel(bar, state) {   
  
  
  
  
  if (state === 'run' && bar.classList.contains('collapsed')) { let on = false; try { on = localStorage.getItem('oz_show_assistant_chats') === '1' } catch (_) {} if (on) { bar.classList.remove('collapsed'); try { syncSolo() } catch (_) {} if (window.ozWingOne) window.ozWingOne(bar) } }   
  const g = bar.querySelector('.cj-g'), a = bar.querySelector('.cj-a'), r = bar.querySelector('.cj-r')
  ;[g, a, r].forEach(j => j && j.classList.remove('lit', 'blink'))
  if (state === 'run') g && g.classList.add('lit', 'blink')
  else if (state === 'done') g && g.classList.add('lit')
  else if (state === 'error') r && r.classList.add('lit')
  
  const stop = bar.querySelector('.card-stop')
  if (stop) { const armed = state === 'run'; stop.classList.toggle('armed', armed); stop.disabled = !armed }
}

window.ozBarJewel = barJewel   



function mkAgentIcon({ css, img, emoji }) {
  if (css) return htmlNode(`<span class="ab-icon ab-icon-css">${css}</span>`)
  if (img) return htmlNode(`<img class="ab-icon" src="${img}" alt="">`)
  return htmlNode(`<span class="ab-emoji">${emoji || '▢'}</span>`)
}















































function mdLite(t) {
  const src = String(t)
  const S = ''
  
  const fences = []
  const closed = (src.match(/```/g) || []).length % 2 ? src + '\n```' : src
  
  const held = closed.replace(/```([^\n`]*)\r?\n([\s\S]*?)```|```([\s\S]*?)```/g, (_, lang, body, bare) => {
    fences.push({ lang: String(lang || '').trim().split(/[\s:]+/)[0], body: String(body != null ? body : bare || '').replace(/\s+$/, '') })
    return '\n\n' + S + 'F' + (fences.length - 1) + S + '\n\n'   
  })
  const blocks = held.split(/\n{2,}/).filter(b => b.trim())
  return blocks.map(b => mdBlock(b, fences, S)).join('')
}

function mdCode(f) {
  const esc = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const n = f.body ? f.body.split('\n').length : 0
  return '<div class="msg-codebox"><div class="msg-codebar"><span class="msg-lang">' + esc(f.lang || 'code') + ' · ' + n + ' line' + (n === 1 ? '' : 's') + '</span>'
    + '<button type="button" class="msg-copy" aria-label="copy this code" title="copy this code">⧉ copy</button></div>'
    + '<pre class="msg-code"><code>' + esc(f.body) + '</code></pre></div>'
}

function mdBlock(b, fences, S) {
  const t = b.replace(/^\s*\n/, '').replace(/\s+$/, '')
  const f = t.trim().match(new RegExp('^' + S + 'F(\\d+)' + S + '$'))
  if (f) return mdCode(fences[+f[1]] || { lang: '', body: '' })
  
  
  const bulRx = /^(\s*)[-*•]\s+(.*)$/, numRx = /^(\s*)(\d{1,3})[.)]\s+(.*)$/, headRx = /^\s*(#{1,4})\s+(.*)$/
  const ruleRx = /^\s*([-*_])(?:\s*\1){2,}\s*$/, rowRx = /^\s*\|.*\|\s*$/, sepRx = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/
  const lines = t.split('\n'), out = []
  const kind = n => { const l = lines[n]; return ruleRx.test(l) ? 'rule' : headRx.test(l) ? 'head' : bulRx.test(l) ? 'bul' : numRx.test(l) ? 'num' : (rowRx.test(l) && n + 1 < lines.length && sepRx.test(lines[n + 1])) ? 'table' : 'text' }
  const cells = r => { const o = []; let cur = '', tick = false; const row = r.trim().replace(/^\|/, '').replace(/\|$/, '')   
    for (const ch of row) { if (ch === '`') tick = !tick; if (ch === '|' && !tick) { o.push(cur.trim()); cur = '' } else cur += ch } o.push(cur.trim()); return o }
  let i = 0
  while (i < lines.length) {
    const k = kind(i)
    if (k === 'rule') { out.push('<hr class="msg-hr">'); i++; continue }
    if (k === 'head') { const h = lines[i].match(headRx); out.push('<div class="msg-h msg-h' + h[1].length + '">' + mdInline(h[2]) + '</div>'); i++; continue }
    if (k === 'table') {
      const head = cells(lines[i]); i += 2; const rows = []
      while (i < lines.length && rowRx.test(lines[i])) { rows.push(cells(lines[i])); i++ }
      out.push('<div class="msg-tablewrap"><table class="msg-table"><thead><tr>' + head.map(c => '<th scope="col">' + mdInline(c) + '</th>').join('') + '</tr></thead><tbody>'
        + rows.map(r => '<tr>' + r.map(c => '<td>' + mdInline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>')
      continue
    }
    if (k === 'bul' || k === 'num') {
      const items = [], rx = k === 'bul' ? bulRx : numRx, base = (lines[i].match(rx)[1] || '').replace(/\t/g, '  ').length
      while (i < lines.length) {
        const l = lines[i], m = l.match(rx), other = !m && (l.match(bulRx) || l.match(numRx)), dent = (l.match(/^\s*/)[0] || '').replace(/\t/g, '  ').length
        if (m && dent - base < 2) { items.push({ deep: false, n: k === 'num' ? +m[2] : 0, text: k === 'bul' ? m[2] : m[3] }); i++; continue }
        if ((m || other) && dent - base >= 2 && items.length) { const mm = m || other; items.push({ deep: true, n: 0, text: mm[mm.length - 1] }); i++; continue }   
        if (!m && !other && dent - base >= 2 && items.length && l.trim()) { items[items.length - 1].text += '\n' + l.trim(); i++; continue }                        
        break
      }
      const tag = k === 'bul' ? 'ul' : 'ol'
      out.push('<' + tag + ' class="msg-' + tag + '">' + items.map(it => '<li' + (it.deep ? ' class="msg-li2"' : (k === 'num' ? ' value="' + it.n + '"' : '')) + '>' + mdInline(it.text) + '</li>').join('') + '</' + tag + '>')
      continue
    }
    const run = []   
    while (i < lines.length && (!run.length || kind(i) === 'text')) { run.push(lines[i].trim()); i++ }
    const lead = i < lines.length && (kind(i) === 'bul' || kind(i) === 'num')   
    out.push('<p class="msg-p' + (lead ? ' msg-lead' : '') + '">' + mdInline(run.join('\n')) + '</p>')
  }
  return out.join('')
}

function mdInline(t) {
  const esc = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  
  
  const codes = [], C = ''
  const held = String(t).replace(/`([^`\n]+)`/g, (m, c) => { codes.push(c); return C + (codes.length - 1) + C })
  return esc(held)
    
    .replace(/\*\*((?:[^*\n]|\*(?!\*))+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(>“"'])\*(\S(?:[^*\n]*?\S)?)\*(?=[\s).,;:!?”"']|$)/gm, '$1<i>$2</i>')
    
    
    
    .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]}'"])/g, '<a href="$1" class="oz-readable" target="_blank" rel="noopener" title="read it in 0z">$1 📖</a>')
    
    
    .replace(/(file:\/\/\/[^\s<]+\.(?:mp4|webm|ogv|m4v|mov|mp3|m4a|aac|oga|opus|wav|flac|ogg|jpe?g|png|gif|webp|avif|bmp|svg|html?|mhtml))/gi, '<a href="$1" class="oz-readable" title="open it in 0z">▣ $1</a>')
    
    
    
    .replace(new RegExp(C + '(\\d+)' + C, 'g'), (m, n) => '<code class="msg-tt">' + esc(codes[+n]) + '</code>')
    .replace(/\n/g, '<br>')
}

document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.msg-copy'); if (!b) return
  e.preventDefault(); e.stopPropagation()
  const code = b.closest('.msg-codebox') && b.closest('.msg-codebox').querySelector('pre code'); if (!code) return
  
  
  
  const say = (ok) => { b.textContent = ok ? '✓ copied' : 'could not copy: select it and ⌘C'; setTimeout(() => { b.textContent = '⧉ copy' }, ok ? 1200 : 2600) }
  const old = () => { try { const ta = document.createElement('textarea'); ta.value = code.textContent; ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok } catch (_) { return false } }
  try { navigator.clipboard.writeText(code.textContent).then(() => say(true), () => say(old())) } catch (_) { say(old()) }
})
window.mdLite = mdLite


document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a.oz-readable')
  if (!a) return
  e.preventDefault(); e.stopPropagation()
  ;(window.OZ_SPLIT || window.OZ_OPEN || (() => {}))(a.href)   
})















const BLEEP_CANON = { claude: '¢|@∪0Ɛ', anthropic: '@∩+ħ®0¶ⓘ©' }

function bleep(text) {
  return String(text).replace(/\b(claude|anthropic)('s)?\b/gi, (m, w, s) => BLEEP_CANON[w.toLowerCase()] + (s || ''))
}
window.bleep = bleep


window.botSay = function (bar, text) {
  if (!bar) return null
  const screen = bar.querySelector('.convo-screen'), stream = bar.querySelector('.msg-stream')
  if (!screen || !stream) return null
  const m = document.createElement('div'); m.className = 'msg msg-bot'; m.innerHTML = mdLite(bleep(text))
  screen.insertBefore(m, stream); (window.ozFollow ? ozFollow(screen) : (screen.scrollTop = screen.scrollHeight))
  return m
}



function injectionNode(id) {
  const sys = (window.buildSystem && window.buildSystem(id)) || ''
  const tok = Math.max(1, Math.round(sys.length / 4))                                 
  const wrap = document.createElement('div'); wrap.className = 'msg msg-inj esp-bar'   
  const head = document.createElement('button'); head.className = 'inj-head esp-head'
  const body = document.createElement('pre'); body.className = 'inj-body esp-body'; body.textContent = sys; body.hidden = !espOn(id)
  const label = () => { head.textContent = `💉 injection config · ~${tok} tok${body.hidden ? '' : ' ▾'}` }   
  head.addEventListener('click', e => { e.stopPropagation(); body.hidden = !body.hidden; label() })
  wrap._reLabel = label                                                               
  label(); wrap.append(head, body)
  return wrap
}








window.ozRefreshConvo = function (id) {
  try {
    const bar = document.querySelector('.agent-bar[data-agent="' + id + '"]')
    const screen = bar && bar.querySelector('.convo-screen')
    if (!screen) return false
    const stream = screen.querySelector('.msg-stream')            
    
    
    
    const waiting = [...screen.querySelectorAll('.msg-wait')]
    screen.querySelectorAll('.msg:not(.msg-stream):not(.msg-wait), .msg-seam').forEach(n => n.remove())
    setTimeout(() => waiting.forEach(n => { if (n.isConnected && stream && stream.parentNode === screen) screen.insertBefore(n, stream) }), 0)
    const saved = (window.engineHist && window.engineHist.load(id)) || []
    if (saved.length) renderHistory(screen, id, saved)
    if (stream) screen.appendChild(stream)                         
    requestAnimationFrame(() => { (window.ozFollow ? ozFollow(screen) : (screen.scrollTop = screen.scrollHeight)) })
    return true
  } catch (_) { return false }
}



const botName = id => { try { return (window.AGENT_DATA && window.AGENT_DATA[id] && window.AGENT_DATA[id].name) || id } catch (_) { return id } }

function renderHistory(screen, id, saved) {
  
  
  
  
  
  try { JSON.parse(localStorage.getItem('toto_toast_' + id) || '[]').forEach(t => { const d = document.createElement('div'); d.className = 'msg msg-bot msg-toast'; d.innerHTML = mdLite(bleep(t)); screen.appendChild(d) }) } catch (_) {}
  const bounds = (window.trimBounds && window.trimBounds(id, saved)) || null
  const foldStart = bounds ? bounds.head : -1
  const tailStart = bounds ? saved.length - bounds.tail : -1
  const liveAt = saved.findIndex(m => !m.seeded)   
  const hasSeed = !!(saved[0] && saved[0].seeded)
  const seam = txt => { const s = document.createElement('div'); s.className = 'msg-seam'; s.textContent = txt; screen.appendChild(s) }
  if (hasSeed) seam('replayed memory · not live')   
  
  const foldTok = foldStart >= 0 ? Math.max(1, Math.round(saved.slice(foldStart, tailStart).reduce((n, m) => n + String(m.content || '').length, 0) / 4)) : 0
  let foldBody = null, work = false
  const isOrder = m => m.role === 'user' && /^```[^\n]*\n[\s\S]*```\s*$/.test(String(m.content || '').trim())
  
  
  
  
  
  
  const esp = espOn(id)
  const byAt = {}
  try { (window.OZ_CALLS ? window.OZ_CALLS.load(id) : []).forEach(c => { if (c.at < saved.length) (byAt[c.at] = byAt[c.at] || []).push(c) }) } catch (_) {}
  const callBar = (where, c) => {
    if (c.tag === 'chat' && !esp) return
    const head = (c.tag === 'fire' ? '⚙ fire · ' + (c.tool || '') : c.tag === 'runner' ? '⚙ runner · ' + (c.tool || '') : c.tag === 'chat' ? '📡 sent' : '🪵 ' + c.tag) + (c.model ? ' · ' + c.model : '') + (c.tok ? ` · ~${c.tok} tok` : '') + (c.turns && c.tag === 'chat' ? ` · ${c.turns} turns` : '')
    const body = c.tag === 'fire' ? ['THE CALL, AS CAUGHT (post-rails):\n' + (c.msgs || '(none)'), 'THE RESULT, read-back included:\n' + (c.reply || '(empty)')].join('\n\n') : [c.tail && 'SYSTEM, the live tail:\n' + c.tail, c.extra && 'RULES THAT RODE WITH IT:\n' + c.extra, c.msgs && 'MESSAGES:\n' + c.msgs, 'REPLY, whole:\n' + (c.reply || '(empty)')].filter(Boolean).join('\n\n')
    foldBar(where, head, body, esp)
  }
  const callsAfter = (where, i) => (byAt[i] || []).forEach(c => callBar(where, c))
  const foldBar = (where, label, content, open) => {
    const txt = String(content || ''), n = txt.split('\n').length
    const wrap = document.createElement('div'); wrap.className = 'msg msg-inj esp-bar'
    const head = document.createElement('button'); head.className = 'inj-head esp-head'; head.type = 'button'
    const body = document.createElement('div'); body.className = 'inj-body esp-body'; body.hidden = !open; body.textContent = txt
    const paint = () => { head.textContent = `${label} · ${n} line${n === 1 ? '' : 's'}${body.hidden ? '' : ' ▾'}` }
    head.addEventListener('click', e => { e.stopPropagation(); body.hidden = !body.hidden; paint() })
    paint(); wrap.append(head, body); where.appendChild(wrap)
  }
  saved.forEach((m, i) => {
    if (i > 0) callsAfter(foldBody || screen, i - 1)   
    if (i === liveAt && liveAt > 0) seam('live · your turns from here')
    if (i === foldStart) {                            
      const wrap = document.createElement('div'); wrap.className = 'msg msg-inj esp-bar'
      const head = document.createElement('button'); head.className = 'inj-head esp-head'
      const body = document.createElement('div'); body.className = 'inj-body esp-body'; body.hidden = !espOn(id)
      const label = () => { head.textContent = `🗜 ${bounds.dropped} folded out of what's sent · ~${foldTok} tok${body.hidden ? '' : ' ▾'}` }
      head.addEventListener('click', e => { e.stopPropagation(); body.hidden = !body.hidden; label() })
      wrap._reLabel = label; label(); wrap.append(head, body); screen.appendChild(wrap)
      foldBody = body
    }
    if (i === tailStart) { foldBody = null; seam('recent · back in') }
    const target = foldBody || screen                 
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    if (isOrder(m)) { foldBar(target, '▸ order slip', m.content); work = true; return }
    if (work && m.role === 'assistant') { foldBar(target, '▸ ' + botName(id) + ', at work', m.content); work = false; return }
    const d = document.createElement('div'); d.className = 'msg msg-' + (m.role === 'assistant' ? 'bot' : 'u')
    if (m.seeded) d.classList.add('msg-seeded')
    if (m.role === 'assistant') renderWithCode(d, String(m.content || ''))
    
    
    
    else d.innerHTML = mdLite(String(m.content || ''))
    target.appendChild(d)
  })
  if (saved.length) callsAfter(foldBody || screen, saved.length - 1)
}




window.OZ_ESP = false   
function espOn(id) { try { return localStorage.getItem('toto_esp_' + id) === '1' } catch (_) { return false } }
function mkEsp(bar) {
  const key = 'toto_esp_' + (bar && bar.dataset.agent || '')
  
  
  
  const ESP_FLAT = 'M2 12h7l1.5-2.5 1.5 2.5h10'
  const ESP_WAVE = 'M2 12h3l1.6-5 2.6 11 2.8-14 2.6 17 1.8-9H21'
  
  
  
  
  const b = htmlNode('<button class="ab-esp" title="ESP — see what THIS bot is thinking"><img class="ab-esp-png" src="shell/perm/esp-off.png" alt=""><span class="ab-esp-svg"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + ESP_FLAT + '"/></svg></span></button>')
  const path = b.querySelector('path'), pngEl = b.querySelector('.ab-esp-png')
  const readOn = () => { try { return localStorage.getItem(key) === '1' } catch (_) { return false } }
  const dress = on => { path.setAttribute('d', on ? ESP_WAVE : ESP_FLAT)
    if (pngEl) pngEl.src = 'shell/perm/esp-' + (on ? 'on' : 'off') + '.png'
    b.setAttribute('aria-pressed', on ? 'true' : 'false') }
  if (readOn()) b.classList.add('on')
  dress(readOn())
  b.addEventListener('mousedown', e => e.stopPropagation())   
  b.addEventListener('click', e => {
    e.stopPropagation()
    const on = !readOn()
    try { localStorage.setItem(key, on ? '1' : '0') } catch (_) {}
    b.classList.toggle('on', on)
    dress(on)
    window.OZ_ESP = on   
    
    
    bar.querySelectorAll('.esp-bar').forEach(w => { const bd = w.querySelector('.esp-body'); if (bd) bd.hidden = !on; if (w._reLabel) w._reLabel() })   
  })
  return b
}

window.makeAgent = function (spec) {
  const { id, name = id, img, css, emoji = '▢', skin: cfgSkin = '', edge = 'left',
          size = 512, convo = [], jewels = true, stop = true } = spec
  const bar = document.createElement('aside')

  
  
  
  const skin = (localStorage.getItem('toto_bot_' + id + '_skin') || cfgSkin || '').trim()
  bar.className = 'agent-bar' + (skin.startsWith('agent-') ? ' ' + skin : '')
  bar.dataset.agent = id
  bar.dataset.edge = edge
  bar.dataset.orient = 'horizontal'          
  bar.style.setProperty('--ab-size', size + 'px')

  
  
  
  
  
  
  
  
  
  
  
  
  const head = document.createElement('div'); head.className = 'ab-head'
  head.title = name   
  
  head.appendChild(mkAgentIcon(faceOf(id) ? { img: faceOf(id) } : { css, img, emoji }))
  
  
  head.appendChild(htmlNode(`<span class="ab-name">${name}</span>`))
  
  
  
  
  const addBtn = htmlNode(`<button class="ab-add" type="button" title="attach: photo · screenshot · file" aria-label="attach to your message to ${name}: photo, screenshot or file" aria-haspopup="true" aria-expanded="false">＋</button>`)
  
  
  
  
  
  
  
  
  const espBtn = mkEsp(bar)
  espBtn.setAttribute('aria-label', 'ESP: see what ' + name + ' is thinking')
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  head.appendChild(htmlNode('<span class="ab-fill"></span>'))      
  if (jewels) head.appendChild(htmlNode('<span class="card-jewels"><i class="cj cj-g"></i><i class="cj cj-a"></i><i class="cj cj-r"></i></span>'))
  if (stop)   head.appendChild(mkStop(bar, window.haltRun))   
  bar.appendChild(head)

  
  bar.appendChild(htmlNode(`
    <div class="ab-menu">
      <button class="ab-mi" data-act="photo"  title="take a photo">📸 photo</button>
      <button class="ab-mi" data-act="screen" title="screenshot a window">🖥️ screenshot</button>
      <button class="ab-mi" data-act="file"   title="attach a file">📎 file</button>
      <button class="ab-mi" data-act="link"   title="hand the bot a link — it walks the read ladder">🔗 link</button>
    </div>`))
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  bar.appendChild(htmlNode('<input type="file" class="ab-file" hidden>'))

  
  
  
  
  
  
  
  
  
  try {
    const _toast = []
    for (const _t of convo) { if (_t[0] !== 'bot') break; _toast.push(_t[1]) }
    if (_toast.length) localStorage.setItem('toto_toast_' + id, JSON.stringify(_toast))
  } catch (_) {}

  if (spec.seedHist) {
    try {
      if (!localStorage.getItem('toto_hist_' + id)) {
        
        
        const h = convo.map(([w, t]) => ({ role: w === 'bot' ? 'assistant' : 'user', content: t, seeded: true }))
        while (h.length && h[0].role === 'assistant') h.shift()   
        
        
        if (window.engineHist && window.engineHist.save) window.engineHist.save(id, h); else localStorage.setItem('toto_hist_' + id, JSON.stringify(h))
      }
    } catch (_) {}
  }

  
  
  
  
  
  
  const convoEl = htmlNode('<div class="convo"><div class="convo-screen"></div></div>')
  const screen = convoEl.querySelector('.convo-screen')
  screen.appendChild(injectionNode(id))
  const saved = (window.engineHist && window.engineHist.load(id)) || []
  if (saved.length) renderHistory(screen, id, saved)
  else convo.forEach(([w, t]) => { const d = document.createElement('div'); d.className = 'msg msg-' + w; d.innerHTML = mdLite(w === 'bot' ? bleep(t) : t); screen.appendChild(d) })
  
  
  
  
  { const st = htmlNode('<div class="msg msg-u msg-stream" contenteditable="true" data-ph="type in the stream…" role="textbox" aria-multiline="true"></div>')
    const who = (((window.REG && window.REG.agents) || []).find(a => a && a.id === id) || {}).label || id
    st.setAttribute('aria-label', 'your message to ' + who); screen.appendChild(st) }
  
  
  screen.appendChild(addBtn)
  
  
  
  
  
  if (((window.AGENT_DATA && window.AGENT_DATA[id]) || {}).pointer === 'editor') {
    const hl = htmlNode(`<button class="ab-hl" type="button" title="point ${name} at the lines you highlighted in the editor" aria-label="point ${name} at the lines you highlighted in the editor"><img src="cards/monaco/assets/find-highlighter.png" alt=""></button>`)
    hl.addEventListener('click', e => {
      e.stopPropagation()
      const st = screen.querySelector('.msg-stream'), p = window.MC_POINTER && window.MC_POINTER()
      if (!p || !p.file) { hl.title = 'highlight some lines in the editor first, then tap this'; try { if (window.ozToast) window.ozToast('highlight some lines in the editor first, then tap the highlighter') } catch (_) {} return }
      const ptr = '← ' + p.file + (p.from === p.to ? ' line ' + p.from : ' lines ' + p.from + '–' + p.to) + ' '
      st.focus(); const sel = window.getSelection(), r = document.createRange(); r.selectNodeContents(st); r.collapse(false); sel.removeAllRanges(); sel.addRange(r)
      document.execCommand('insertText', false, (st.textContent && !/\s$/.test(st.textContent) ? ' ' : '') + ptr)
    })
    screen.appendChild(hl)
  }
  bar.appendChild(convoEl)
  
  
  bar.appendChild(htmlNode(`<div class="ab-resize" title="how much screen ${name} gets"></div>`))
  
  
  
  requestAnimationFrame(() => { (window.ozStick ? ozStick(screen, name) : window.ozFollow ? ozFollow(screen) : (screen.scrollTop = screen.scrollHeight)) })   

  
  
  if (skin && !skin.startsWith('agent-')) {
    bar.dataset.skin = skin
    bar.querySelector('.convo').dataset.skin = skin
  }

  wireDrag(bar)
  wireResize(bar)
  wireAttach(bar)
  wireConvo(bar, id)
  if (window.mkContextBar) bar._ctxUpdate = window.mkContextBar(bar, id)   
  
  { const mini = bar.querySelector('.ctx-mini'), hal = mini && mini.querySelector('.ctx-hallu')
    if (hal) hal.after(espBtn); else if (mini) mini.prepend(espBtn); else head.insertBefore(espBtn, head.querySelector('.ab-fill')) }
  if (spec.postBuild) spec.postBuild(bar)
  return bar
}



function wireConvo(bar, id) {
  const stream = bar.querySelector('.msg-stream')
  if (!stream) return
  
  
  stream.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.shiftKey) return
    e.preventDefault()
    ozSendStream(bar, id)
  })
}


function ozSendStream(bar, id) {
  const stream = bar && bar.querySelector('.msg-stream'); if (!stream) return
  
  
  
  
  
  
  const text = stream.innerText.replace(/ /g, ' ').trim(), pics = window.ozPendTake ? window.ozPendTake(bar) : []
  if (!text && !pics.length) return
  stream.textContent = ''
  
  runTurn(bar, id || bar.dataset.agent, [text, ...pics.map(p => p.msg)].filter(Boolean).join('\n\n'), { echo: true, mine: true })   
}
window.ozSendStream = ozSendStream









window.ozRunPlan = function (id, steps, text) {
  const bar = document.querySelector('.agent-bar[data-agent="' + id + '"]')
  if (!bar) return Promise.resolve({ error: 'no docked bar for ' + id })
  if (!Array.isArray(steps) || !steps.length) return Promise.resolve({ error: 'no steps' })
  return runTurn(bar, id, String(text || ('(fire) ' + steps.map(s => s.card + ' ' + s.tool + ' ' + (s.ref || '')).join(' · '))), { echo: true, plan: steps })
}
window.ozRunTurn = function (id, text, opts) { const bar = document.querySelector('.agent-bar[data-agent="' + id + '"]'); if (!bar) return Promise.resolve({ error: 'no docked bar for ' + id }); return runTurn(bar, id, text, opts || { echo: true }) }
async function runTurn(bar, id, text, opts) {
  if (!text || !window.conduct) return
  opts = opts || {}
  
  
  
  
  
  
  if (bar._running) { const q = bar._turnQ = bar._turnQ || [], e = [id, text, opts]; q.push(e); if (opts && opts.echo) waitBubble(bar, e); return }
  bar._running = true
  
  
  try { window.dispatchEvent(new CustomEvent('oz-turn', { detail: { bot: id, at: Date.now() } })) } catch (_) {}
  if (window.OZ_SYS) { try { await window.OZ_SYS.refresh() } catch (_) {} }   
  const screen = bar.querySelector('.convo-screen'), stream = bar.querySelector('.msg-stream')
  if (opts.echo && screen && stream) {
    
    
    const um = document.createElement('div'); um.className = 'msg msg-u'; um.innerHTML = mdLite(text)
    screen.insertBefore(um, stream); (window.ozFollow ? ozFollow(screen) : (screen.scrollTop = screen.scrollHeight))
  }
  const ctrl = new AbortController(); bar._abort = ctrl   
  bar._halted = false                                    
  barJewel(bar, 'run')
  
  
  const askN = bar._askN = (bar._askN || 0) + 1
  try { if (window.OZ_HIL && window.OZ_HIL.askBack) window.OZ_HIL.askBack(id, false) } catch (_) {}
  try { if (window.OZ_HIL && window.OZ_HIL.doneBack) window.OZ_HIL.doneBack(id, false) } catch (_) {}   
  let res
  
  
  try { res = await window.conduct(id, text, chatUI(screen, stream, id), ctrl.signal, undefined, undefined, (opts.plan || opts.by) ? Object.assign(opts.plan ? { plan: opts.plan } : {}, opts.by ? { by: opts.by } : {}) : undefined) }   
  
  
  
  catch (err) { res = { error: (err && err.message) || String(err), stack: String((err && err.stack) || '').split('\n').slice(0, 8).join('\n') } }
  bar._abort = null; bar._running = false
  if (res && res.error) barJewel(bar, 'error')
  else if (res && res.wrapped) barJewel(bar, 'idle')     
  else barJewel(bar, 'done')
  if (bar._ctxUpdate) bar._ctxUpdate()                   
  
  
  try {
    const away = (typeof document.hasFocus === 'function' && !document.hasFocus()) || document.hidden
    if (away && res && !res.error && !bar._halted && res.count && res.count.acted && bar._askN === askN && window.OZ_HIL && window.OZ_HIL.doneBack) {
      window.OZ_HIL.doneBack(id, true)
      try { window.OZ_OUTCOMES && window.OZ_OUTCOMES.put({ kind: 'doneback', bot: id }) } catch (_) {}
    }
  } catch (_) {}
  
  
  
  try {
    
    
    
    
    const landed = res && res.count ? (typeof res.count.landed === 'boolean' ? res.count.landed : !!res.count.acted) : true
    const said = res && !res.error && !res.struckOut && !bar._halted && res.count && !landed ? String(res.text || '').trim() : ''
    if (said && window.OZ_BALL && window.OZ_BALL.askBack && window.OZ_HIL && window.OZ_HIL.askBack) {
      window.OZ_BALL.askBack(id, said).then(v => {
        try { window.OZ_OUTCOMES && window.OZ_OUTCOMES.put({ kind: 'askback', bot: id, ask: !!(v && v.ask), by: (v && v.by) || '', conf: (v && v.conf) || 0, stale: bar._askN !== askN }) } catch (_) {}
        
        
        if (v && v.ask && bar._askN === askN && !bar._halted) { window.OZ_HIL.askBack(id, true, said); if (window.OZ_HIL.doneBack) window.OZ_HIL.doneBack(id, false) }
      }).catch(() => {})
    }
  } catch (_) {}
  
  
  
  
  
  
  if (bar._turnQ && bar._turnQ.length) { const e = bar._turnQ.shift(), [nid, nt, no] = e; if (e.el) e.el.remove(); waitNumbers(bar); runTurn(bar, nid, nt, no) }
  return res
}
window.runTurn = runTurn



window.ozShowBot = function (botId, dataURL, caption) {
  if (!botId || !dataURL) return false
  if (window.toggleAgent) window.toggleAgent(botId, true)   
  const bar = bars[botId]; if (!bar) return false
  window.OZ_VISION_PENDING = { agent: botId, name: 'oz-image.png', data: dataURL }
  runTurn(bar, botId, caption || "Here's the picture — take a look at what we made together. What do you think?", { echo: true })
  return true
}



window.ozAskBot = function (botId, text, opts) {
  if (!botId || !text) return false
  if (window.toggleAgent) window.toggleAgent(botId, true)
  const bar = bars[botId]; if (!bar) return false
  runTurn(bar, botId, text, Object.assign({ echo: true }, opts || {}))
  return true
}



function proseNode(t) { const s = document.createElement('span'); s.textContent = t.replace(/^\n+|\n+$/g, ''); return s }
function codeBar(code) {
  const lines = code.split('\n').length, label = n => `${n} code · ${lines} line${lines > 1 ? 's' : ''}`
  const bar = document.createElement('div'); bar.className = 'code-bar'
  const head = document.createElement('button'); head.className = 'code-head'; head.textContent = label('▸')
  const copy = document.createElement('button'); copy.className = 'code-copy'; copy.title = 'copy'; copy.textContent = '⧉'
  const body = document.createElement('pre'); body.className = 'code-body'; body.textContent = code; body.hidden = true
  head.addEventListener('click', () => { body.hidden = !body.hidden; head.textContent = label(body.hidden ? '▸' : '▾') })
  copy.addEventListener('click', e => { e.stopPropagation(); if (navigator.clipboard) navigator.clipboard.writeText(code); copy.textContent = '✓'; setTimeout(() => copy.textContent = '⧉', 900) })
  bar.append(head, copy, body); return bar
}
function renderWithCode(el, text) {
  text = bleep(text)                            
  
  
  
  
  
  el.innerHTML = mdLite(text); return
  const re = /```([^\n`]*)\r?\n([\s\S]*?)```/g   
  let last = 0, m, any = false
  el.textContent = ''
  while ((m = re.exec(text))) { any = true; if (m.index > last) el.appendChild(proseNode(text.slice(last, m.index))); el.appendChild(codeBar(m[2].replace(/\s+$/, ''))); last = re.lastIndex }
  
  const open = text.indexOf('```', last)
  if (open >= 0) {
    if (open > last) el.appendChild(proseNode(text.slice(last, open)))
    const after = text.slice(open + 3), nl = after.indexOf('\n')
    el.appendChild(codeBar((nl >= 0 ? after.slice(nl + 1) : after).replace(/\s+$/, '')))
    any = true; last = text.length
  }
  if (!any) { el.textContent = text; return }
  if (last < text.length) el.appendChild(proseNode(text.slice(last)))
}







window.chatUI = chatUI   
function chatUI(screen, stream, agentId) {
  const espOn = () => { try { return localStorage.getItem('toto_esp_' + agentId) === '1' } catch (_) { return false } }
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const follow = () => (window.ozFollow ? ozFollow(screen) : (screen.scrollTop = screen.scrollHeight))
  let fold = null, lastBot = null
  const workFold = () => {
    if (fold) return fold
    const wrap = document.createElement('div'); wrap.className = 'msg msg-work esp-bar'
    const head = document.createElement('button'); head.type = 'button'; head.className = 'code-head work-head'
    const body = document.createElement('div'); body.className = 'work-body esp-body'; body.hidden = !espOn()
    const f = fold = { wrap, head, body, n: 0, miss: 0, last: '' }
    const label = () => {
      head.textContent = (body.hidden ? '\u25b8' : '\u25be') + ' the work \u00b7 ' + f.n + ' step' + (f.n === 1 ? '' : 's') + (f.miss ? ' \u00b7 ' + f.miss + ' miss' + (f.miss === 1 ? '' : 'es') : '') + (body.hidden && f.last ? ' \u00b7 ' + f.last : '')
      head.setAttribute('aria-expanded', body.hidden ? 'false' : 'true')
      head.setAttribute('aria-label', 'the work of this turn, ' + f.n + ' step' + (f.n === 1 ? '' : 's') + (f.miss ? ', ' + f.miss + ' missed' : '') + (body.hidden ? ', closed' : ', open'))
    }
    f.label = label; wrap._reLabel = label
    head.addEventListener('click', e => { e.stopPropagation(); body.hidden = !body.hidden; label(); if (!body.hidden) follow() })
    wrap.append(head, body); screen.insertBefore(wrap, stream); label()
    return f
  }
  
  const intoWork = (el, counts, miss) => {
    const f = workFold(); f.body.appendChild(el)
    if (counts) { f.n++; const t = String(el.textContent || '').trim().split('\n')[0]; if (t) f.last = t.length > 56 ? t.slice(0, 55) + '\u2026' : t }
    if (miss) f.miss++
    f.label(); follow(); return el
  }
  const add = (cls, txt, work) => {
    const d = document.createElement('div'); d.className = 'msg ' + cls; d.textContent = txt || ''
    if (work) return intoWork(d, false)
    screen.insertBefore(d, stream); follow(); return d
  }
  const LOUD = /^\s*(?:\ud83d\udfe2|\ud83d\udd34|\u26a0)/   
  return {
    turn(role) {
      if (role === 'card' || role === 'tool') {            
        let b = ''
        return { push(c) { b += c }, seal(m) { console.log(`[${role}:${m || ''}]`, b) } }
      }
      
      const isUse = role === 'use'
      const el = add(isUse ? 'msg-act' : 'msg-bot', '', isUse)   
      if (!isUse) el._workAt = fold ? fold.body.children.length : 0   
      let full = ''
      return {
        push(c) {                                            
          full += c; const cut = full.indexOf('```')
          
          
          
          const part = cut < 0 ? full : full.slice(0, cut).replace(/\n+$/, '')
          if (isUse) el.textContent = part + (cut < 0 ? '' : '\n📄 code…')
          else el.innerHTML = mdLite(bleep(part)) + (cut < 0 ? '' : '<p class="msg-p">📄 code…</p>')
          if (isUse && fold) { const t = el.textContent.trim().split('\n')[0]; if (t) { fold.last = t.length > 56 ? t.slice(0, 55) + '\u2026' : t; fold.label() } }
          ;(window.ozFollow ? ozFollow(screen) : (screen.scrollTop = screen.scrollHeight))   
        },
        seal() {
          
          
          
          const shown = full.replace(/```(?:trip|paint|frame)\b[\s\S]*?(?:```|$)/gi, '').trim()
          if (!shown) { el.remove(); if (fold) fold.label(); return }
          
          if (isUse) el.textContent = shown.replace(/```[\s\S]*$/, '').trim() || shown; else renderWithCode(el, shown)
          ;(window.ozFollow ? ozFollow(screen) : (screen.scrollTop = screen.scrollHeight))
          if (isUse) { if (fold) { fold.n++; fold.label() } return }
          
          
          if (lastBot && lastBot !== el && lastBot.parentNode === screen) { const f = workFold(); f.body.insertBefore(lastBot, f.body.children[lastBot._workAt || 0] || null); f.n++; f.label() }
          lastBot = el
          if (fold) { fold.last = ''; fold.label() }   
        },   
      }
    },
    note(t, kind) {
      if (kind === 'call' || kind === 'wip' || kind === 'count') {
        console.log('·', kind, t)
        
      }
      const txt = String(t == null ? '' : t)
      
      const work = kind !== 'out' && !LOUD.test(txt), miss = work && kind === 'strike'
      
      
      if (txt.length > 200 && txt.includes('\n')) {
        const wrap = document.createElement('div'); wrap.className = 'msg msg-note msg-note-' + (kind || 'note')
        const first = txt.split('\n')[0].slice(0, 80), lines = txt.split('\n').length
        const head = document.createElement('button'); head.className = 'code-head'
        const body = document.createElement('pre'); body.className = 'code-body'; body.textContent = txt; body.hidden = !espOn()   
        const label = () => head.textContent = `${body.hidden ? '▸' : '▾'} ${first} · ${lines} lines`
        head.addEventListener('click', () => { body.hidden = !body.hidden; label() }); label()
        
        wrap.append(head, body)
        if (work) intoWork(wrap, true, miss); else { screen.insertBefore(wrap, stream); follow() }
        return
      }
      
      if (work) { const d = document.createElement('div'); d.className = 'msg msg-note msg-note-' + (kind || 'note'); d.textContent = txt; intoWork(d, true, miss) }
      else add('msg-note msg-note-' + (kind || 'note'), txt)
    },
    
    
    
    
    
    openCard(id) { if (window.toggleCard) { const was = window.OZ_ACTOR; try { window.OZ_ACTOR = agentId || was; window.toggleCard(id, true) } catch (_) {} finally { window.OZ_ACTOR = was } } },
    
    
    
    
    logBar(title) {
      const wrap = document.createElement('div'); wrap.className = 'msg msg-note msg-note-ran'
      const head = document.createElement('button'); head.className = 'code-head'
      const body = document.createElement('pre'); body.className = 'code-body'; body.hidden = !espOn()
      let n = 0, buf = ''
      const label = () => head.textContent = `${body.hidden ? '▸' : '▾'} ${title} · ${n} step${n === 1 ? '' : 's'}`
      head.addEventListener('click', () => { body.hidden = !body.hidden; label() })
      
      wrap.append(head, body); label(); intoWork(wrap, true)   
      return {
        line(t) { n++; buf += (buf ? '\n' : '') + String(t == null ? '' : t); body.textContent = buf; label(); if (!body.hidden) (window.ozFollow ? ozFollow(screen) : (screen.scrollTop = screen.scrollHeight)) },
      }
    },
  }
}


function wireAttach(bar) {
  const add = bar.querySelector('.ab-add')
  const menu = bar.querySelector('.ab-menu')
  const input = bar.querySelector('.ab-file')
  add.addEventListener('mousedown', e => e.stopPropagation())            
  
  add.addEventListener('click', e => { e.stopPropagation(); add.setAttribute('aria-expanded', menu.classList.toggle('open') ? 'true' : 'false') })
  menu.addEventListener('mousedown', e => e.stopPropagation())
  menu.querySelectorAll('.ab-mi').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation(); menu.classList.remove('open'); add.setAttribute('aria-expanded', 'false')
    if (b.dataset.act === 'teleport') { if (window.OZ_TELEPORT) (window.OZ_TELEPORT || (() => {}))(); return }   
    if (window.attachAction) window.attachAction(bar, b.dataset.act)
  }))
  input.addEventListener('change', () => {
    if (input.files[0] && window.attachFile) window.attachFile(bar, input.files[0])
    input.value = ''                                                     
  })
}



function reorderBarInStack(el, clientY) {
  const cs = document.getElementById('card-stack'); if (!cs) return
  let before = null
  for (const c of Array.from(cs.children)) {
    if (c === el) continue
    const r = c.getBoundingClientRect()
    if (clientY < r.top + r.height / 2) { before = c; break }
  }
  before ? cs.insertBefore(el, before) : cs.appendChild(el)
}


function saveBotOrder() {
  try {
    const cs = document.getElementById('card-stack'); if (!cs) return
    const ids = Array.from(cs.children).filter(c => c.classList.contains('agent-bar')).map(b => b.dataset.agent).filter(Boolean)
    localStorage.setItem('toto_bot_order', JSON.stringify(ids))
  } catch (_) {}
}


function wireDrag(bar) {
  
  
  
  const fold = () => {
    bar.classList.toggle('collapsed'); syncSolo(); saveGeo(bar); if (!bar.classList.contains('collapsed')) window.OZ_HULL.scrollTo(bar)   
    
    if (!bar.classList.contains('collapsed') && window.expandCard) window.expandCard(bar)
  }
  bar.querySelector('.ab-head').addEventListener('click', e => { if (e.detail === 0 && e.target === e.currentTarget) fold() })
  
  
  
  
  bar._headPress = e => {
    if (e.target.closest('.ab-add, .ab-menu, .ab-map, .ab-glob, .card-stop')) return        
    e.preventDefault()   
    const sx = e.clientX, sy = e.clientY
    
    
    
    
    let dragging = false
    const onMove = ev => {
      if (!dragging && (Math.abs(ev.clientX - sx) > 6 || Math.abs(ev.clientY - sy) > 6)) { dragging = true; desk.classList.add('docking') }
      if (!dragging) return
      const edge = nearestEdge(ev.clientX, ev.clientY, desk.getBoundingClientRect())
      desk.dataset.dockHint = edge
      if (edge === 'center') reorderBarInStack(bar, ev.clientY)          
    }
    const onUp = ev => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      desk.classList.remove('docking'); delete desk.dataset.dockHint
      if (!dragging) {
        const moved = Math.abs(ev.clientX - sx) > 6 || Math.abs(ev.clientY - sy) > 6
        
        if (!moved) fold()
        return
      }
      const edge = nearestEdge(ev.clientX, ev.clientY, desk.getBoundingClientRect())
      if (edge === 'center') {
        const cs = document.getElementById('card-stack')
        
        
        
        
        
        if (bar.dataset.edge !== 'center' || bar.parentElement !== cs) {
          const next = bar.nextSibling
          window.OZ_DOCK.toDesk(bar)
          if (next && next.parentElement === cs) cs.insertBefore(bar, next)   
        }
        else { bar.dataset.edge = 'center'; try { syncSolo() } catch (_) {}; saveGeo(bar); if (window.OZ_DOCK._save) window.OZ_DOCK._save(bar) }   
      }
      else window.OZ_DOCK.toWing(bar, edge)                      
      saveBotOrder()                                             
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }
  if (!window.ozHeadControl) bar.querySelector('.ab-head').addEventListener('mousedown', bar._headPress)   
}









const WING_FLOOR = { x: 320, y: 140 }, MID_FLOOR = { x: 240, y: 140 }, OPP = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }
function wingPanels(z) { return z ? Array.from(z.children).filter(k => k.classList && (k.classList.contains('card') || k.classList.contains('agent-bar'))) : [] }
function wingAxis(edge) { return (edge === 'left' || edge === 'right') ? 'x' : 'y' }

function wingRoom(el) {
  const edge = el && el.dataset && el.dataset.edge, ax = wingAxis(edge), d = document.getElementById('desk')
  const total = ax === 'x' ? (d ? d.clientWidth : window.innerWidth) : (d ? d.clientHeight : window.innerHeight)
  const oz = OPP[edge] ? zoneEl(OPP[edge]) : null, other = oz ? (ax === 'x' ? oz.offsetWidth : oz.offsetHeight) : 0
  return Math.max(WING_FLOOR[ax], total - other - MID_FLOOR[ax])
}

function wingWant(z, ax) {
  return wingPanels(z).reduce((m, k) => {
    const folded = k.classList.contains('collapsed')
    const v = folded ? (ax === 'x' ? k.offsetWidth : k.offsetHeight) : (parseFloat(k.style.getPropertyValue('--ab-size')) || (ax === 'x' ? 360 : 260))
    return Math.max(m, folded ? v : Math.max(WING_FLOOR[ax], v))
  }, 0)
}
function fitWings(keep) {   
  const d = document.getElementById('desk'); if (!d) return
  try { if (window.OZ_PHONE_MQ && window.matchMedia(window.OZ_PHONE_MQ).matches) { ['left', 'right', 'top', 'bottom'].forEach(e => wingPanels(zoneEl(e)).forEach(k => { k.style.maxWidth = ''; k.style.maxHeight = '' })); return } } catch (_) {}   
  ;[['left', 'right', 'x'], ['top', 'bottom', 'y']].forEach(([a, b, ax]) => {
    const za = zoneEl(a), zb = zoneEl(b), want = { [a]: wingWant(za, ax), [b]: wingWant(zb, ax) }
    const room = (ax === 'x' ? d.clientWidth : d.clientHeight) - MID_FLOOR[ax], cap = { [a]: 0, [b]: 0 }
    let over = want[a] + want[b] - room
    if (over > 0) {
      const order = keep === a ? [b, a] : keep === b ? [a, b] : (want[a] >= want[b] ? [a, b] : [b, a])
      order.forEach(e => { if (over <= 0 || !want[e]) return; const give = Math.min(over, Math.max(0, want[e] - WING_FLOOR[ax])); if (give > 0) { cap[e] = want[e] - give; over -= give } })
    }
    const prop = ax === 'x' ? 'maxWidth' : 'maxHeight'
    ;[[a, za], [b, zb]].forEach(([e, z]) => wingPanels(z).forEach(k => { const v = (cap[e] && !k.classList.contains('collapsed')) ? cap[e] + 'px' : ''; if (k.style[prop] !== v) k.style[prop] = v }))
  })
}
let fitQueued = 0
function fitSoon() { if (fitQueued) return; fitQueued = requestAnimationFrame(() => { fitQueued = 0; try { fitWings() } catch (_) {} }) }
try {
  
  const ro = new ResizeObserver(() => { fitSoon(); try { boxRefit() } catch (_) {} }), dk = document.getElementById('desk')
  if (dk) ro.observe(dk)
  ;['left', 'right', 'top', 'bottom'].forEach(e => { const z = zoneEl(e); if (z) ro.observe(z) })
  
  const mo = new MutationObserver(fitSoon); ['left', 'right', 'top', 'bottom'].forEach(e => { const z = zoneEl(e); if (z) mo.observe(z, { childList: true }) })
} catch (_) {}


function wireResize(bar) {
  bar.querySelector('.ab-resize').addEventListener('mousedown', e => {
    e.preventDefault()
    const edge = bar.dataset.edge
    const horizontal = (edge === 'left' || edge === 'right')
    const sign = (edge === 'left' || edge === 'top') ? 1 : -1
    const start = horizontal ? e.clientX : e.clientY
    const startSize = horizontal ? bar.offsetWidth : bar.offsetHeight
    document.body.style.cursor = horizontal ? 'col-resize' : 'row-resize'
    document.body.style.userSelect = 'none'
    document.body.classList.add('resizing')   
    
    
    const p = bar.parentElement
    const sibs = (p && p.classList.contains('zone')) ? Array.from(p.children) : [bar]
    
    const min = WING_FLOOR[horizontal ? 'x' : 'y']
    
    
    const max = wingRoom(bar)
    const onMove = ev => {
      const delta = (horizontal ? ev.clientX : ev.clientY) - start
      const size = Math.max(min, Math.min(max, startSize + sign * delta)) + 'px'
      sibs.forEach(b => b.style.setProperty('--ab-size', size))
      fitWings(bar.dataset.edge)
    }
    const onUp = () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); document.body.style.cursor = ''; document.body.style.userSelect = ''; document.body.classList.remove('resizing'); sibs.forEach(b => saveGeo(b)) }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  })
}




function tsEsc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;') }



function wireTutorGear(bar) {
  window.makeSettings(bar, {
    headSel: '.ab-head',   
    content: bar.querySelector('.convo'),
    title: 'learning profile · model · teaching',
    
    render: panel => initTutorPanel(panel, (bar && bar.dataset && bar.dataset.agent) || 'tutor'),
  })
}




function initTutorPanel(panel, id) {
  id = id || 'tutor'
  const LU = window.LEARN_UI
  
  
  
  
  
  const skills = LU ? LU.loadSkills() : null
  const S = window.SETTINGS, d = (window.AGENT_DATA && window.AGENT_DATA[id]) || {}
  
  
  const persona = S ? `<div class="wv-sec">🎭 persona — who's at the whiteboard</div>
    <div class="wv-persona ls-tutor-persona">
      ${S.field('toto_bot_' + id + '_name', 'name', 'optional', 1)}
      ${S.field('toto_bot_' + id + '_pronouns', 'pronouns', 'they/them', 1)}
      ${S.field('toto_bot_' + id + '_persona', 'persona', 'core personality + how it teaches.', 4, d.persona)}
      ${S.field('toto_bot_' + id + '_backstory', 'backstory', 'the history that shapes the voice — the improv actor who can become anyone.', 3, d.backstory)}
    </div>` : ''
  
  
  
  
  
  panel.innerHTML = `${persona}
  <div class="wv-sec">🎓 teaching</div>
  <div class="ls-tutor-extra">
    <div class="ls-row">
      <label class="ls-label">how do you want me to teach you</label>
      <textarea class="ls-ta" rows="2" data-tk="toto_tutor_teach_how" spellcheck="false">${tsEsc(localStorage.getItem('toto_tutor_teach_how') || '')}</textarea>
    </div>
    <div class="ls-row">
      <label class="ls-label">who do you want me to be <span class="wv-sec-sub">— the improv ask; the backstory's actor method-acts whoever you name. keep it public-domain so oz doesn't get sued: the book's Scarecrow is free, a living celebrity (or the MGM movie's version) is not.</span></label>
      <input class="ls-in" type="text" data-tk="toto_tutor_persona_req" value="${tsEsc(localStorage.getItem('toto_tutor_persona_req') || '')}" placeholder="e.g. be the Scarecrow from Oz (the book, not the movie)">
    </div>
    ${window.SETTINGS ? window.SETTINGS.modelField(id) : ''}
    ${window.SETTINGS && window.SETTINGS.voiceField ? window.SETTINGS.voiceField(id) : ''}
  </div>
  ${window.SETTINGS && window.SETTINGS.switchesField ? window.SETTINGS.switchesField(id) : ''}
  ${LU ? LU.buildHTML(skills) : ''}`
  
  panel.querySelectorAll('.ls-tutor-persona input[data-k], .ls-tutor-persona textarea[data-k]').forEach(el =>
    el.addEventListener('input', () => localStorage.setItem(el.dataset.k, el.value)))
  panel.querySelectorAll('[data-tk]').forEach(el => el.addEventListener('input', () => {
    localStorage.setItem(el.dataset.tk, el.value)
  }))
  if (window.SETTINGS) window.SETTINGS.wireModel(panel, id)   
  if (window.SETTINGS && window.SETTINGS.wireVoice) window.SETTINGS.wireVoice(panel, id)   
  if (window.SETTINGS && window.SETTINGS.wireSwitches) window.SETTINGS.wireSwitches(panel)   
  if (LU) LU.wirePanel(panel)   
}


function loadGeo() { try { return JSON.parse(localStorage.getItem('toto_geo') || '{}') || {} } catch (_) { return {} } }
function saveGeo(bar) {
  if (!bar || !bar.dataset.agent) return
  const all = loadGeo()
  all[bar.dataset.agent] = { edge: bar.dataset.edge, size: bar.style.getPropertyValue('--ab-size').trim(), collapsed: bar.classList.contains('collapsed') }
  try { localStorage.setItem('toto_geo', JSON.stringify(all)) } catch (_) {}
}
function applyGeo(bar) {   
  if (!bar || !bar.dataset.agent) return
  const g = loadGeo()[bar.dataset.agent]; if (!g) return
  if (g.edge) bar.dataset.edge = g.edge
  if (g.size) bar.style.setProperty('--ab-size', g.size)
  bar.classList.toggle('collapsed', !!g.collapsed)
}







window.OZ_HULL = {
  on: () => { try { return !!(window.matchMedia && window.matchMedia(window.OZ_PHONE_MQ || '(max-width: 800px)').matches) } catch (_) { return false } },
  
  
  scrollTo: el => { if (!el || !window.OZ_HULL.on()) return; setTimeout(() => { try { el.scrollIntoView({ block: 'start', behavior: 'auto' }) } catch (_) { try { el.scrollIntoView(true) } catch (__) {} } }, 40) },   
}
window.toggleAgent = function(id, on) {
  if (!AGENT_BARS[id]) return false
  
  
  
  
  
  
  
  
  
  
  
  
  
  var _P = window.OZ_PROFILE
  if (on && _P && _P.agents && _P.agents.indexOf(id) < 0) return false
  if (on && !bars[id]) {
    
    const b = window.makeAgent({ id, ...AGENT_BARS[id] })
    bars[id] = b
    applyGeo(b)                                          
    let edge = b.dataset.edge || AGENT_BARS[id].edge || 'right'
    if (edge === 'center' || edge === 'desk') window.OZ_DOCK.toDesk(b)   
    else window.OZ_DOCK.toWing(b, edge)                                  
    window.OZ_HULL.scrollTo(b)                                             
    loadOrder.push(id)
    if (window.OZ_SYS) window.OZ_SYS.wakeFor(id)   
  } else if (!on && bars[id]) {
    bars[id].remove()
    delete bars[id]
    loadOrder = loadOrder.filter(x => x !== id)
  }
  syncSolo()
  return true
}


window.agentIsOpen = id => !!bars[id]





window.ozSummon = function (id) {
  if (!bars[id]) window.toggleAgent(id, true)
  const bar = bars[id]; if (!bar) return false
  bar.classList.remove('collapsed')
  if (window.ozWingOne) window.ozWingOne(bar)   
  window.OZ_HULL.scrollTo(bar)
  return true
}



window.setAgentIcon = function (id, src) {
  const cfg = AGENT_BARS[id]; if (cfg) { cfg.img = src; delete cfg.emoji }
  const bar = bars[id]; if (!bar) return
  const cur = bar.querySelector('.ab-icon, .ab-emoji'); if (!cur) return
  const im = document.createElement('img'); im.className = 'ab-icon'; im.src = faceOf(id) || src; im.alt = ''   
  cur.replaceWith(im)
}





function faceOf(id) { try { return localStorage.getItem('toto_bot_' + id + '_face') || '' } catch (_) { return '' } }
window.ozRefaceAgent = function (id) {   
  const bar = bars[id], cfg = AGENT_BARS[id]; if (!bar || !cfg) return false
  const cur = bar.querySelector('.ab-head .ab-icon, .ab-head .ab-emoji'); if (!cur) return false
  cur.replaceWith(mkAgentIcon(faceOf(id) ? { img: faceOf(id) } : cfg)); return true
}



window.rebuildAgentIfLive = function (id) {
  if (!bars[id] || !AGENT_BARS[id]) return false
  const old = bars[id], edge = old.dataset.edge, collapsed = old.classList.contains('collapsed'), size = old.style.getPropertyValue('--ab-size')
  
  
  
  
  const b = window.makeAgent({ id, ...AGENT_BARS[id] })
  b.dataset.edge = edge
  if (size) b.style.setProperty('--ab-size', size)
  if (collapsed) b.classList.add('collapsed')
  bars[id] = b
  
  old.replaceWith(b)
  syncSolo()
  return true
}









window.clearConvo = async function (id) {
  let raw = null, n = 0
  try { raw = localStorage.getItem('toto_hist_' + id) } catch (_) {}
  try { const h = JSON.parse(raw || '[]'); n = Array.isArray(h) ? h.length : (raw ? 1 : 0) } catch (_) { n = raw ? 1 : 0 }
  let saved = ''
  if (raw && n) {
    const d = new Date(), p2 = x => String(x).padStart(2, '0')
    const stamp = d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds())
    const name = '.trash/' + stamp + '/convos/' + String(id).replace(/[^a-z0-9_-]/gi, '_') + '.json'
    try {
      if (!(window.OZ_FS && window.OZ_FS.restore)) throw new Error('no file road on this page')
      await window.OZ_FS.restore(name, raw)
      saved = name
    } catch (e) {
      const why = 'the chat was NOT cleared: its copy could not be saved to ' + name + ' (' + ((e && e.message) || e) + ')'
      try { console.warn('[clearConvo] ' + why) } catch (_) {}
      return { ok: false, saved: '', n, why }
    }
  }
  
  
  if (n && window.engineHist && window.engineHist.seam) window.engineHist.seam(id, 'clear', { note: 'cleared ' + n + ' turns; a copy is at ' + (saved || '(none: nothing to keep)'), n, trash: saved }, [])
  try { localStorage.removeItem('toto_hist_' + id) } catch (_) {}
  
  
  
  try { localStorage.removeItem((window.OZ_SCHEMA && window.OZ_SCHEMA.boxes && window.OZ_SCHEMA.boxes.key) ? window.OZ_SCHEMA.boxes.key(id) : 'toto_boxes_' + id) } catch (_) {}
  const bar = bars[id]
  if (bar) bar.querySelectorAll('.convo-screen .msg:not(.msg-stream)').forEach(m => m.remove())
  if (bar) bar._turnQ = []   
  return { ok: true, saved, n }   
}









window.restoreConvo = async function (id, from) {
  id = String(id || '').trim(); from = String(from || '').trim()
  if (!id) return { ok: false, why: 'say whose chat (agent)' }
  if (!from) return { ok: false, why: 'say which copy: the stamp a clear printed (e.g. "20261210-010725") or its path under .trash/' }
  const safe = id.replace(/[^a-z0-9_-]/gi, '_')
  const name = from.indexOf('/') > -1 ? from.replace(/^\/+/, '') : '.trash/' + from + '/convos/' + safe + '.json'
  if (!/^\.trash\//.test(name)) return { ok: false, why: 'a restore reads only from .trash/ (got ' + name + ')' }
  const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
  if (!(c && c.invoke)) return { ok: false, why: 'no file road on this page (the app only)' }
  let map = null; try { map = await c.invoke('sandbox_load_dir', { name: name.slice(0, name.lastIndexOf('/')) }) } catch (e) { return { ok: false, why: 'could not read ' + name + ': ' + ((e && e.message) || e) } }
  const raw = map && map[name]
  if (raw == null) return { ok: false, why: 'no copy at ' + name }
  let h = null; try { h = typeof raw === 'string' ? JSON.parse(raw) : raw } catch (_) {}
  if (!Array.isArray(h) || !h.length || !h.every(m => m && (m.role === 'user' || m.role === 'assistant') && 'content' in m)) return { ok: false, why: name + ' is not a chat (an array of { role, content })' }
  let replaced = ''
  const now = window.engineHist ? window.engineHist.load(id) : []
  if (now.length) { const r = await window.clearConvo(id); if (r && r.ok === false) return { ok: false, why: 'the chat open now could not be kept first, so nothing was restored: ' + r.why }; replaced = (r && r.saved) || '' }
  if (window.engineHist && window.engineHist.seam) window.engineHist.seam(id, 'rollback', { note: 'restored ' + h.length + ' turns from ' + name, n: h.length, from: name }, h)
  if (window.engineHist && window.engineHist.save) window.engineHist.save(id, h); else localStorage.setItem('toto_hist_' + id, JSON.stringify(h))
  try { if (window.ozRefreshConvo) window.ozRefreshConvo(id) } catch (_) {}
  return { ok: true, n: h.length, from: name, replaced }
}



