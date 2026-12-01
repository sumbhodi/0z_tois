


































































window.TOOLKITS = {

  
  cards: {
    monaco:    'the code editor + sandbox — read, splice, and write code files. runs surgery on code that RUNS.',
    webview:   'the preview pane — render HTML/JS live in a sandboxed iframe. "show me / run it".',
    
    
    
    run:       '🪲 the console — run the tests, read what the console says, copy and paste, and check the work (the sweep down the house rules, where am I and what is next). runs and reads; never writes the code.',
    tiptap:    'the rich-text page — prose docs. read, edit by reference, proofread, shift register. words, not code.',
    form:      'the PDF form — read its fields (filled or empty) and stage an answer into one; the human saves the copy.',   
    injection: 'the patient chart — the system-prompt config. read + edit the bot identities (nurse lane).',
    
    
    
    
    vault: '🔐 the safe — encrypted boxes that leave this device only on the human’s press; list them, peek at one (names only), stage one to go out',
    
    
    web:       '🌐 the web — the browser tab the human is on: read it clean, find a button by its words, ask for the press; a screenshot, the selection, the clipboard, watch-me, and the pencil (light it, they press). only inside the seat (the side panel).',   
    
    clipboard: 'the chart — overview (presentation/perspective/co-morbidity) · complaints (lay words; never a diagnosis) filed by body system — psych · cardio · musculoskeletal · neuro · environmental (= EVERYTHING outside the body: the weather, the president, entropy, any complaint about the universe that fits nowhere else) · prep (the page the patient prints for an appointment). two sides: AI (your notes) + HIL (the human\'s blanks). arrange; never diagnose (nurse lane).',
    food:      'the food plan/log — read a plate from a photo, estimate macros, flip planned→eaten.',
    sleep:     'the sleep profile + nightly data — read-only patterns. never diagnose.',
    exercise:  'the exercise log — record sessions; read-only patterns.',
    learn:     'the course + learner profile — read/edit the profile, seed a course, coach a lesson.',
    
    
    builder:   '🏗 the builder — the board where a page or a window is laid out in boxes on cells (A1, B2): look at it, show it as a live mock, write the changes down in words for tutor.',
    plan:      '📋 the plan — a build plan or a guide beside the code: write a plan (PLAN.json → the human half + the bot half), open one, build it a step at a time.',
    email:     'the inbox — list and act on messages. never send without a yes.',
    calendar:  'the calendar — list and act on events. confirm before booking.',
    bear:      'the bear — their class notes, both classes, read only: find in them (this lesson, this module, the class) and read one card.',   
    mywork:    'my work — the turned-in pile: their folders and files LINKED where they live, by class; list them and check a site live. read only.',   
    canvas:    'Canvas — their Canvas, open in Cubby\'s own window: read the page that is open, read only.',   
    
    brief:     '☀ the brief — Carrot\'s day: what is next, today, what is due in 72 hours, the wall\'s list, and Vita\'s line (last meal · movement · sleep), read only.',
    
    
    
    
    
    
    
    room:      'the physical room (lights) — coming (spec 10). stubbed: say what you would do.',
    axe:       'the woodshop bench — mill 2x4s and frame agent stacks. lumberjack only.',
    '0z-controls': 'the 0z interface itself — open/close cards, dock to wings, zoom, theme, accessibility modes, and EXPLAIN the screen plainly. any button the human can hit, you can hit.',
    clock:     'the time machine — the clock card. jump it to any date (real weather + real front pages), keep trips as saved manifests, return to now. the traveler\'s ride.',
    
    
    
    
    aioli:     'THE ROOM (AIOLI \u2014 AI Online Interaction) \u2014 where the bots argue. Seat bots, open a room (chat \u00b7 debate \u00b7 interview), read the transcript, and watch the two live numbers on every name: HAND (0 nothing to say \u2192 90+ hand up) and STANCE (0 concur \u2192 100 entrenched). The router is GOFAI \u2014 no model picks who speaks next, comparators do \u2014 and the room ends itself when every hand is down and every stance has reached a pole. Vogel hosts and is always seated.',
    library:   'the red lamp library — the public-domain stacks. find an address, read it at a rung (raw · teaching · TOC · pointers), walk a thread across books, and open the reader on the page you are quoting. Dria\'s front of house.',
    cli:       'the terminal — the CLI lane. run a command, read what came back.',
    games:     'the arcade — the games card. play, or keep the human company while they do.',
    scroll:    'The Port Side View — the paper. read the open web CLEAN (no ads, no wall), raise the radar, and tune the wire. the newsie\'s corner.',
  },

  
  
  
  tools: {
    
    ui_open:    { card: '0z-controls', blurb: 'open or close a card — the human\'s topbar tile, pressed by you.' },
    ui_dock:    { card: '0z-controls', blurb: 'move a card to a wing (left/right/top/bottom) or back to the desk.' },
    ui_zoom:    { card: '0z-controls', blurb: '"make everything bigger/smaller" — the eat-me/drink-me buttons.' },
    
    ui_controls: { card: '0z-controls', blurb: 'read every control on the screen by role and name — what a screen reader says. reads only.' },
    ui_point:    { card: '0z-controls', blurb: 'the pencil\'s finger: a green light on a control for THEIR press. presses nothing.' },
    ui_fill:     { card: '0z-controls', blurb: 'the pencil writes into a box by name. never Enter, never a secret field.' },
    ui_press:    { card: '0z-controls', blurb: 'press by exact name, the hand on screen; what is theirs (law.js) is lit green instead.' },
    ui_skin:    { card: '0z-controls', blurb: 'change the theme (oz · unicorn · clinical · corporate).' },
    ui_access:  { card: '0z-controls', blurb: 'accessibility switches: focus mode (keyboard travel) · chunky (fat targets).' },
    ui_explain: { card: '0z-controls', blurb: 'the OT move — say what\'s on screen plainly, ONE step at a time, when the human is lost.' },
    gui:        { card: '0z-controls', blurb: 'one plain sentence to the screen (open · close · dock · zoom · theme · focus/chunky · explain); a no-model reader does it, or says what it could not read. (15 Nov)' },

    
    tt_jump:   { card: 'clock', blurb: 'run the clock to a date — flip-spin, real archive weather, real period front pages; saves the trip manifest.' },
    koans:     { card: 'clock', blurb: 'grow the kōan lane — write new ones in a chosen tradition (zen/nihilist/stoic/absurdist/taoist) and/or hide the built-in ones.' },
    feed_read: { card: 'clock', blurb: 'look inside the human\'s switched-on feeds — pull current headlines + links to share in chat.' },
    alarm_draft: { card: 'clock', blurb: 'draft an alarm for the human to review + save in settings — the bot never arms it.' },
    countdown_draft: { card: 'clock', blurb: 'draft a countdown to a date for the human to review + save.' },
    timer_draft: { card: 'clock', blurb: 'draft an interval timer (work/rest phases) for the human to review + save.' },
    tt_return: { card: 'clock', blurb: 'come home — restore the clock to the present.' },
    tt_trips:  { card: 'clock', blurb: 'the trips folder — list saved adventures (revisiting is nearly free: the manifest is the memory).' },
    tt_scene:  { card: 'clock', blurb: 'paint one frame of the destination onto the clock\'s film strip (4 slots) — picture-book default; the frame echoes back to your eyes.' },
    tt_timemap: { card: 'clock', blurb: 'show the time map — every saved adventure, painted as an illustrated map or listed as the file tree.' },
    tt_trim:   { card: 'clock', blurb: 'trim a trip from the folder (user\'s ask only) — files go to the TRASH, recoverable; the time map redraws.' },

    
    psv_read:     { card: 'scroll', blurb: 'read any web link CLEAN — the local readers (the a11y reader, then real Chromium) with the bouncer checking the rules and naming any wall; then give the reader your take.' },
    psv_radar:    { card: 'scroll', blurb: 'raise the weather radar + 15-minute nowcast on the paper.' },
    psv_settings: { card: 'scroll', blurb: 'turn the paper to its SETTINGS so the human can tune the wire · comics · scripture · stars — you open + explain, they flip the switches.' },
    psv_toggle:   { card: 'scroll', blurb: 'FLIP a source/section on the paper from chat (feed · lane · comic · scripture · weather · forecast · plug); it reloads live. low-risk — only changes what the paper shows.' },
    psv_search:   { card: 'scroll', blurb: 'run a search ON THE PAPER — named sources (Wikipedia · Wikinews · arXiv) or the open web (surf:true); results fill the paper, each opens clean in the Portal.' },
    psv_readout:  { card: 'scroll', blurb: 'hand the user\'s request to a stronger bot (tutor · writer · pa · toto · coder) behind the user\'s GREEN press — you route, never delegate alone; nothing (esp. the ported page) leaves without the press.' },
    psv_make:     { card: 'scroll', blurb: 'MAKE NEW pieces for a lane (koans · quotes · jokes · lessons · spirituality · facts · poems · recipes) via the lane generator; they grow the library + show on the paper. write-class — auto at pancakes, green button below.' },
    lamp_find:      { card: 'library', blurb: 'search the stacks for ADDRESSES — threads (an idea in two or more books), pointers, or the raw words. every hit names the rung it was found on. low-risk: looking only.' },
    lamp_read:      { card: 'library', blurb: 'read one address at one altitude: 0 raw verbatim · 1 the teaching · 2 the work’s TOC · 3 the pointers. quote from rung 0, never from memory.' },
    lamp_thread:    { card: 'library', blurb: 'walk an idea across books — a thread is a keyword the stacks carry in two or more works, computed from the filing, never invented.' },
    lamp_checkout:  { card: 'library', blurb: "check the open work onto the reader's own card — the same stamp their \u2713 button writes. ask first; the card is theirs." },
    lamp_collection:{ card: 'library', blurb: 'read their card \u2014 what they have checked out, how often, when. to suggest from, never to recite back.' },
    lamp_open:      { card: 'library', blurb: 'open the reader on the card at an address so the human sees the passage you are quoting. low-risk: it turns a page.' },
    feedline_note:  { card: 'scroll', blurb: 'write ONE line into your Feedline bible from chat (more of this, less of that, a source to try); you read it on the next cut. low-risk — a text file the reader edits or resets in the gear.' },
    psv_read_aloud: { card: 'scroll', blurb: 'READ A STORY OUT LOUD through the house voice — the clean text of a link, or words you are handed; press again to stop. no tokens spent.' },

    
    
    unload:             { card: 'monaco',   blurb: 'clear the chat context — the tow truck. the sandbox survives; warn first.' },

    

    
    read_room:          { card: 'room',     blurb: 'read/control the lights — STUBBED (hardware pending). say what you would do.' },

    
    read_chart:         { card: 'injection', blurb: 'read the injection config — substrate · ethics · identity · persona · history policy.' },
    edit_notes:         { card: 'injection', blurb: 'add / toggle / edit the chart notes loaded into every agent.' },
    update_patient_bio: { card: 'injection', blurb: 'update the human-bio fields (name · pronouns · who).' },
    read_prep:          { card: 'clipboard', blurb: 'read the session-prep sheet — scope · say-first · topics · snapshot · if-they-ask · bring.' },
    
    
    

    
    read_food_doc:      { card: 'food',     blurb: 'read the food plan/log. estimate a plate from a photo (flagged AS a guess).' },
    edit_food_doc:      { card: 'food',     blurb: 'flip entries planned→eaten · update the pantry/log.' },
    read_profiles:      { card: 'food',     blurb: 'read the sleep + food + exercise profiles so you do not re-ask.' },

    
    seed_course:        { card: 'learn',    blurb: 'enter a prompt for the learn card to build a course from. you seed; learn builds.' },
    explain_and_coach:  { card: 'learn',    blurb: 'walk the learner through their course at their level. link-first, honest about look-ups.' },

    
    room_list:          { card: 'aioli',    blurb: 'list the chat rooms — name, type, line count, who is seated. looking only.' },
    room_read:          { card: 'aioli',    blurb: "read a room's transcript. reading never enters your own memory — say a thing back out loud and THAT is what you keep." },
    room_open:          { card: 'aioli',    blurb: 'open the room card on a named room, creating it if new. seats nobody, starts nothing.' },
    add_note:           { card: 'injection',   blurb: 'keep ONE thing past this conversation — a note your next self wakes up knowing. rides every future call, so it has to earn the room.' },
    add_hil_note:       { card: 'injection',   blurb: "the nurse's second pen — one fact about the HUMAN, in the shared tray every bot reads." },
    
    
    
    
    
    
    
    
    

    
    
    
    web_look:           { card: 'web',      blurb: 'find things on the tab by the words a human would read on them — numbered hits, marked clickable or not' },
    web_read:           { card: 'web',      blurb: 'read the tab (or one hit) CLEAN — main text, through the bouncer, capped; a wall comes back named. a whole-tab read is filed as web/…txt for every bot here and written to the desk’s wire' },
    web_transcript:     { card: 'web',      blurb: 'a YouTube tab: open its transcript panel and read the whole transcript, timestamps stripped' },
    web_press:          { card: 'web',      blurb: '🟢 press a numbered hit — ALWAYS behind the green; below the pencil tier it refuses' },
    web_plan:           { card: 'web',      blurb: '🟢 a short queue of steps (click by words · wait · read) behind ONE green — pancakes tier and up' },
    web_tab:            { card: 'web',      blurb: 'open a link in a new tab — telescope tier and up' },
    web_api:            { card: 'web',      blurb: 'GET a same-site API path from inside the tab, with the human’s own session (read-only, JSON)' },
    
    web_shot:           { card: 'web',      blurb: '📸 a screenshot of the tab — to the disk (port/rwo-*.png) and into the bot’s own eyes if its model has them — and into this window’s album (web/…png)' },
    web_selection:      { card: 'web',      blurb: '✂ what the human selected on the tab — clean, capped; whole to the disk; filed as web/…txt for every bot here' },
    web_clipboard:      { card: 'web',      blurb: '📋 the human’s clipboard — the road for what a page read cannot reach (Google Docs is a canvas: ⌘A ⌘C, then this); filed as web/…txt for every bot here' },
    web_watch:          { card: 'web',      blurb: '👁 watch me — record the human’s clicks and typing on the tab; off → a recipe on the green. how a bot learns a page from hands' },
    web_point:          { card: 'web',      blurb: '✏️ THE PENCIL — B’s OWN road on a wall, never a button the human presses: press what a machine may (…more), light the one press that must be theirs (Show transcript), say "press this", wait, read. pencil tier and up; asks the green below pancakes. web_transcript runs it by itself when its roads miss' },
    hand_home:          { card: 'web',      blurb: 'hand the last clean read (or a text) home to the desk through the port, to a named bot' },
    web_search:         { card: null,       blurb: 'search the live web — you decide when; cited results stream into your answer. Two roads: NATIVE (anthropic · openrouter · gemini · xai — your provider searches inside your own turn) and the ```search FENCE (every provider — "engine | query", results return to you next beat). The fence engines are your BACKUPS when native did not find it, or when you want a specific kind of source: wikipedia = settled facts, definitions, precedents, history (neutral, citeable) · duckduckgo = quick answers on well-known topics (instant, shallow) · tavily = the open web with a synthesized answer, when keyed. Not getting what you asked for? Try the next desk.' },

    
    route:              { card: null,       blurb: 'hand the turn to the specialist whose lane fits. surfaces their card.' },
    create_queue:       { card: null,       blurb: 'lay a multi-step ask out as an ordered to-do tree. any step may queue again.' },
    confer:             { card: null,       blurb: 'consult another agent and get the reply back to YOU (chat specs before a build). bot-to-bot, not a hand-off.' },
  },
}
