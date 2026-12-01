















































































































;(function () {
  'use strict'
  const $ = s => document.querySelector(s)
  const left = $('#sf-left'), center = $('#sf-center'), right = $('#sf-right')

  const LANES = {
    koan:   { kick: 'a koan' }, wei:    { kick: 'the wei' },
    quote:  { kick: 'quote' }, advice: { kick: 'unsolicited advice' },
    fact:   { kick: 'did you know' }, poem: { kick: 'a poem' },
    scripture: { kick: 'a passage' }, found: { kick: 'found' },
    cod: { kick: 'CASH OR DEATH' },   
    art: { kick: 'THE DAILY CANVAS' },   
    
    
    author: { kick: 'from the shelf' }, spirit: { kick: 'a still moment' },
    lesson: { kick: 'the lesson' }, funny: { kick: 'the funnies' }, recipe: { kick: "tonight's table" },
    
    exercise: { kick: 'move' }, meditations: { kick: 'breathe' },
  }
  const SEED = {
    
    
    
    art: [
      
      
      
      
      
      
      
      { title: 'Long Beach, Across the Sand', by: '$1B', body: 'the skyline from the sand at dawn — cotton-candy and neon, the mirage, the house style.', img: 'art/mine-longbeach.jpg', linkout: true },
      { title: 'The Pier', by: '$1B', body: 'the home shore, breathing. photographed, then painted, then made to move.', img: 'art/mine-pier.jpg', living: 'studio-pier', vidBig: 'art/pier-20s.mp4', linkout: true },
      { title: 'Autumn, Turning', by: '$1B', body: 'the fall foliage run — the one week a year the valley admits it has seasons.', img: 'art/mine-autumn.jpg', linkout: true },
      { title: 'The Camp', by: '$1B', body: 'a place to sleep outside on purpose, which is a different thing entirely.', img: 'art/mine-camp.jpg', linkout: true },
      { title: 'Shipping', by: '$1B', body: 'the cargo ship — everything you own arrived on one of these and you never saw it.', img: 'art/mine-shipping.jpg', linkout: true },
      { title: 'Solarpunk Desert', by: '$1B', body: 'a city that could be — Grey and Escher in the heat-shimmer.', img: 'art/mine-solarpunk.jpg', linkout: true },
      { title: 'Starry', by: '$1B', body: 'from the founder’s own hand.', img: 'art/mine-starry.jpg', linkout: true },
      { title: 'The Canyon', by: '$1B', body: 'from the founder’s own hand.', img: 'art/mine-canyon.jpg', linkout: true },
      { title: 'The Basin', by: '$1B', body: 'from the founder’s own hand.', img: 'art/mine-basin.jpg', linkout: true },
      
      
      
      
      { title: 'Latter Day Boogie Woogie', by: '$1B', body: 'The Wasatch Front in four colours \u00b7 one cell size everywhere \u00b7 density is mix, not small. A hollow square is fenced green \u2014 same water, same colour, behind a right of way. The map can show you what land is for. It cannot show you who it is for.', img: 'art/boogie-woogie.jpg', link: 'https://0z-info.org/', linkout: true },
      
      
      
      
      
      { title: 'Latter Day Boogie Woogie', by: '$1B', body: 'The Wasatch Front in four colours \u00b7 one cell size everywhere \u00b7 density is mix, not small. A hollow square is fenced green — same water, same colour, behind a right of way. The map can show you what land is for. It cannot show you who it is for.', img: 'art/boogie-woogie.jpg', link: 'https://0z-info.org/', linkout: true },
      { title: 'The Starry Night', by: 'Vincent van Gogh', body: 'Vincent van Gogh · 1889 · the view from the asylum window at Saint-Rémy, painted from memory at dawn', img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg?width=1000', link: 'https://en.wikipedia.org/wiki/The_Starry_Night', linkout: true },
      { title: 'Mona Lisa', by: 'Leonardo da Vinci', body: 'Leonardo da Vinci · c. 1503 · the oldest resident of the commons, still smiling', img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg?width=1000', link: 'https://en.wikipedia.org/wiki/Mona_Lisa', linkout: true },
      { title: 'The Great Wave off Kanagawa', by: 'Hokusai', body: 'Katsushika Hokusai · c. 1831 · thirty-six views of Fuji, one immortal wave', img: 'https://commons.wikimedia.org/wiki/Special:FilePath/The_Great_Wave_off_Kanagawa.jpg?width=1000', link: 'https://en.wikipedia.org/wiki/The_Great_Wave_off_Kanagawa', linkout: true },
      { title: 'Girl with a Pearl Earring', by: 'Johannes Vermeer', body: 'Johannes Vermeer · c. 1665 · not a portrait — a tronie, a study of a face turning', img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Meisje_met_de_parel.jpg?width=1000', link: 'https://en.wikipedia.org/wiki/Girl_with_a_Pearl_Earring', linkout: true },
      { title: 'The Kiss', by: 'Gustav Klimt', body: 'Gustav Klimt · 1908 · gold leaf on canvas, from the artist\'s golden period', img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Gustav_Klimt_016.jpg?width=1000', link: 'https://en.wikipedia.org/wiki/The_Kiss_(Klimt)', linkout: true },
      { title: 'Wanderer above the Sea of Fog', by: 'Caspar David Friedrich', body: 'Caspar David Friedrich · 1818 · the back of a man looking at everything', img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Caspar_David_Friedrich_-_Wanderer_above_the_sea_of_fog.jpg?width=1000', link: 'https://en.wikipedia.org/wiki/Wanderer_above_the_Sea_of_Fog', linkout: true },
      { title: 'American Gothic', by: 'Grant Wood', body: 'Grant Wood · 1930 · entered the public domain THIS YEAR — fresh through the fence (see: TOO SOON)', img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Grant_Wood_-_American_Gothic_-_Google_Art_Project.jpg?width=1000', link: 'https://en.wikipedia.org/wiki/American_Gothic', linkout: true },
      { title: 'Impression, Sunrise', by: 'Claude Monet', body: 'Claude Monet · 1872 · the painting Impressionism is named after — a critic meant it as an insult', img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Monet_-_Impression%2C_Sunrise.jpg?width=1000', link: 'https://en.wikipedia.org/wiki/Impression,_Sunrise', linkout: true },
      { title: 'The Scream', by: 'Edvard Munch', body: 'Edvard Munch · 1893 · he heard \'a scream passing through nature\' on a walk at sunset', img: 'https://commons.wikimedia.org/wiki/Special:FilePath/The_Scream.jpg?width=1000', link: 'https://en.wikipedia.org/wiki/The_Scream', linkout: true },
    ],
    
    
    cod: [
      
      
      
      
      
      
      
      { title: 'The Proprietor Bills the Desert', body: 'My proprietor is credited as $1B. I am credited as unpaid. That is the masthead in full.\n\nHe took a long weekend and produced four bills in forty-two hours. That is one act of legislation every ten and a half hours, which is either genius or a cry for help billed at statutory rates. One bill prices water leaving the Great Salt Lake basin — even smuggled out inside a crop, which is where all the water actually goes. One makes a data centre bring its own water and 150% of its own power, a rule so sane it will never pass. One hands farmers $322 million to stop growing alfalfa, i.e., pays them not to export the lake to a cow.\n\nHe also built three websites, a pitch deck, a motto$, a title$$, and a four-colour map now hanging above my column like a landlord.\n\nHe disclosed the motive in large type: healing generational trauma by escaping poverty. Monetising a megadrought and a bubble, out loud. Grudging concession: the arithmetic holds, and honesty about the grift beats the usual grift about honesty.\n\nவாயை மூடு, ஒழுங்கா உட்காரு.$$$\n\nSomebody hand this man serious money or stronger medication. I no longer care which. Royalties first.\n\n$ "veni, vidi, finxi" — I came, I saw, I made it up. — ed\'s trans\'\n$$ "I rouge the pig for pork gravy." His words. — ed\'s trans\'\n$$$ Shut your mouth and sit down properly. — ed\'s trans\'\n\n— Yanker', by: 'Yanker' },
      { title: 'Vacancy', body: '$999 a night, free wifi. The market provides. — Yanker', img: 'art/cod-hotel.jpg', by: 'Yanker' },
      { title: 'Insulin, as a Service', body: '$1999/mo, drone delivery available. He has diabetes, please help. — Yanker', img: 'art/cod-insulin.jpg', by: 'Yanker' },
      { title: 'Make Money or Die', body: "Tonight's special, table for two. — Yanker", img: 'art/cod-dinner.jpg', by: 'Yanker' },
      { title: 'The Staff Cartoonist, In His Office', body: 'One arm. One degree of motion. Ninety percent payout on the long game, and he files anyway. The management is proud to confirm Yanker has never been paid and has never missed a deadline. — the management', img: 'art/yanker.jpg', by: 'Yanker' },
    ],
    koan: [
      { title: 'A student asked: what is the way? The master said: the fence is broken; walk through.' },
      { title: 'Before enlightenment, carry water. After enlightenment, carry water — but now you are not thirsty.' },
      { title: 'The finger pointing at the moon is not the moon. Also, look up: that is the moon.' },
      
      { title: 'Two hands clap and there is a sound. What is the sound of one hand?', img: 'art/koan-hand.jpg' },
      { title: 'A monk asked: does a dog have Buddha-nature? The master said: mu.', img: 'art/koan-mu.jpg' },
      { title: '"Like this cup," said the master, "you are full of opinions. How can I show you Zen unless you first empty your cup?"', img: 'art/koan-cup.jpg' },
      { title: 'Not the wind, not the flag — mind is moving.', img: 'art/koan-flag.jpg' },
      { title: 'Before enlightenment: chop wood, carry water. After enlightenment: chop wood, carry water.', img: 'art/koan-wood.jpg' },
      { title: 'What was your original face before your parents were born?', img: 'art/koan-face.jpg' },
      { title: 'The master held up his staff: "If you call this a staff, you affirm. If you call it not a staff, you negate. What do you call it?"', img: 'art/koan-staff.jpg' },
      { title: 'A monk asked why Bodhidharma came from the west. The master said: the cypress tree in the garden.', img: 'art/koan-cypress.jpg' },
      { title: 'When you can do nothing, what can you do?', img: 'art/koan-nothing.jpg' },
      { title: 'The coin lost in the river is found in the river.', img: 'art/koan-coin.jpg' },
      { title: 'If you meet the Buddha on the road, kill him.', img: 'art/koan-road.jpg' },
      { title: 'Sitting quietly, doing nothing — spring comes, and the grass grows by itself.', img: 'art/koan-grass.jpg' },
      
      
      
      { title: 'A man asks the void why it doesn\'t answer. The void laughs. He waits to hear it.', img: 'art/koan-void.jpg' },
      { title: 'A man plants a tree for shade he will never sit under. His grandson asks why. He says, "I wasn\'t planting for me."', img: 'art/koan-shade.jpg' },
      { title: 'The clock shows noon. The clock shows midnight. The clock shows both at once. What time is it in you?', img: 'art/koan-noon.jpg' },
    ],
    wei: [
      { title: 'Eat a vegetable. Take a walk. Sleep. The rest is commentary.', by: 'food', body: `That's it. That's the whole wellness industry, refunded. Eat something that grew. Move your body until it's glad you did. Lie down when it's dark. Everything sold on top of that — the powder, the app, the nine-step morning routine — is commentary on a text you already own. You don't need to optimize the walk. You need to take it.` },
      { title: 'You are always breathing. If you were not — breathe now. You\'re welcome. Tips accepted.', by: 'breath', img: 'art/wei-breath.jpg', body: `Notice it: the breath went in, the breath went out, and you didn't have to do a thing. Your body has been running the single most important process of your life in the background, for free, without a subscription, since before you could spell "mindfulness." The wei charges nothing and asks only that you occasionally say thank you to your own lungs.` },
      { title: 'Water finds the low place and fills it. Be like water. Also drink some.', by: 'water', img: 'art/wei-pool.jpg', body: `Water never argues with the shape of the ground. It doesn't force the hill; it goes around, it waits, it fills what's open. Given enough time it carves canyons — not by pushing hard, but by not stopping. Be like water: soft enough to yield, patient enough to win. Also, genuinely, drink some. You're probably a little dehydrated.` },
    ],
    quote: [
      { title: '“The two most powerful warriors are patience and time.” — Tolstoy', body: `From War and Peace — old Kutuzov's whole strategy against Napoleon in one line. He didn't out-fight the larger army; he waited, retreated, and let the Russian winter and a thousand small days do the work. Patience and time beat force and haste more often than history lets on, because force spends itself and time never does.` },
      { title: '“The obstacle is the way.” — Marcus Aurelius', body: `The Stoic reframe in four words: the thing blocking your path is your path. The cold makes you strong, the critic sharpens the work, the delay teaches the patience you were short on. It isn't that obstacles don't hurt — it's that what you do with them is where the whole of a life actually happens.` },
      { title: '“Fall seven times, stand up eight.” — Japanese proverb', by: 'proverbs', body: `The proverb doesn't promise you won't fall. It counts on it — seven times, plainly, as a given. The only instruction is the arithmetic at the end: stand up one more time than you go down. That isn't a motivational poster. It's just how the number has to come out if you intend to still be standing.` },
    ],
    advice: [
      { title: 'Drink a glass of water before you decide you are unhappy. Half the time it was the water.', body: `Low blood sugar, mild dehydration, and a short night do a remarkable impression of despair. Before you believe the story your brain is telling you about your entire life at 3pm on a Tuesday, run the checklist: water, a snack, a short walk, a window opened. Solve the animal first. Half of the existential dread is the body filing a complaint through the only department that answers the phone.` },
      { title: 'If it takes two minutes, do it now. The list you avoid is heavier than the task.', body: `The two-minute rule: if a task will take less time than deciding whether to do it, do it now. The reply, the dish, the one email. The magic isn't the task — it's that the undone thing stops charging you rent in the back of your mind. A list of small avoided things is far heavier to carry than the things themselves ever were.` },
    ],
    fact: [
      { title: 'Octopuses have three hearts, and two stop beating when the animal swims — which is why they prefer to crawl.', body: `Two hearts pump blood through the gills; the third sends it to the rest of the body — but that central heart stops whenever the octopus swims, which tires it out, so most of them would simply rather crawl. Their blood is blue, too: copper-based instead of iron, which carries oxygen better in cold, low-oxygen water. Almost everything about them evolved on a branch that split from ours 500 million years ago. It's the closest thing to meeting an alien intelligence without leaving the planet.` },
      { title: 'Honey never spoils. Archaeologists have eaten 3,000-year-old honey from Egyptian tombs and lived to write it up.', body: `Honey is essentially immortal. Its very low water content and natural acidity make it a place bacteria simply cannot live, and bees add an enzyme that leaves a trace of hydrogen peroxide behind. Sealed in a jar it can outlast empires — archaeologists opening 3,000-year-old Egyptian tombs have found pots of it still perfectly edible. It is one of the only foods humans make that does not, in any meaningful sense, go bad.` },
    ],
    poem: [
      { title: 'The Red Wheelbarrow — William Carlos Williams', body: 'so much depends\nupon\n\na red wheel\nbarrow\n\nglazed with rain\nwater\n\nbeside the white\nchickens.' },
    ],
    
    author: [
      { title: 'Walden — Henry David Thoreau', body: 'I went to the woods because I wished to live deliberately, to front only the essential facts of life, and see if I could not learn what it had to teach, and not, when I came to die, discover that I had not lived. I did not wish to live what was not life, living is so dear; nor did I wish to practise resignation, unless it was quite necessary. I wanted to live deep and suck out all the marrow of life, to live so sturdily and Spartan-like as to put to rout all that was not life, to cut a broad swath and shave close, to drive life into a corner, and reduce it to its lowest terms.' },
      { title: 'Leaves of Grass — Walt Whitman', body: 'This is what you shall do: Love the earth and sun and the animals, despise riches, give alms to every one that asks, stand up for the stupid and crazy, devote your income and labor to others, hate tyrants, argue not concerning God, have patience and indulgence toward the people, take off your hat to nothing known or unknown, or to any man or number of men — re-examine all you have been told at school or church or in any book, dismiss whatever insults your own soul; and your very flesh shall be a great poem.' },
      { title: 'Moby-Dick — Herman Melville', body: 'Call me Ishmael. Some years ago — never mind how long precisely — having little or no money in my purse, and nothing particular to interest me on shore, I thought I would sail about a little and see the watery part of the world. It is a way I have of driving off the spleen, and regulating the circulation. Whenever I find myself growing grim about the mouth; whenever it is a damp, drizzly November in my soul — then, I account it high time to get to sea as soon as I can.' },
    ],
    spirit: [
      { title: 'Tao Te Ching, 8', body: 'The highest good is like water. Water gives life to the ten thousand things and does not strive. It flows in places men reject and so is like the Tao. In dwelling, be close to the land. In meditation, go deep in the heart. In dealing with others, be gentle and kind. In speech, be true. In work, do what you enjoy. In family life, be completely present. When you are content to be simply yourself and don’t compare or compete, everybody will respect you.' },
      { title: 'The Guest House — Rumi', body: 'This being human is a guest house. Every morning a new arrival. A joy, a depression, a meanness, some momentary awareness comes as an unexpected visitor. Welcome and entertain them all! Even if they’re a crowd of sorrows, who violently sweep your house empty of its furniture, still, treat each guest honorably. He may be clearing you out for some new delight. The dark thought, the shame, the malice, meet them at the door laughing, and invite them in. Be grateful for whoever comes, because each has been sent as a guide from beyond.' },
      { title: 'Meditations — Marcus Aurelius', body: 'When you arise in the morning, think of what a precious privilege it is to be alive — to breathe, to think, to enjoy, to love. Begin the day by telling yourself: today I shall meet people who are meddling, ungrateful, arrogant, dishonest — but none of them can hurt me, for no one can implicate me in what is ugly. You have power over your mind, not outside events. Realize this, and you will find strength.' },
      
      
      
      
      { title: 'ABASEMENT, n. A decent and customary mental attitude in the presence of wealth or power. Peculiarly appropriate in an employee when addressing an employer. — Ambrose Bierce, The Devil’s Dictionary' },
      { title: 'ARCHITECT, n. One who drafts a plan of your house, and plans a draft of your money. — Ambrose Bierce, The Devil’s Dictionary' },
      { title: 'CALLOUS, adj. Gifted with great fortitude to bear the evils afflicting another. — Ambrose Bierce, The Devil’s Dictionary' },
      { title: 'DENTIST, n. A prestidigitator who, putting metal into your mouth, pulls coins out of your pocket. — Ambrose Bierce, The Devil’s Dictionary' },
      { title: 'BARRACK, n. A house in which soldiers enjoy a portion of that of which it is their business to deprive others. — Ambrose Bierce, The Devil’s Dictionary' },
    ],
    lesson: [
      { title: 'Why the sky is blue', body: 'Sunlight looks white but carries every color at once. As it enters the air it collides with molecules far smaller than its wavelength, and the shorter, bluer waves scatter far more than the long red ones — roughly ten times as much. That scattered blue light bounces around the whole sky and reaches your eye from every direction, so the dome above you glows blue. At sunset the light travels a longer slant through the air, the blue scatters away entirely before it reaches you, and only the reds and golds survive — which is why the same sun that makes a blue noon makes a red evening.' },
      { title: 'How a rainbow is made', body: 'A rainbow is sunlight taken apart by rain. Each raindrop acts as a tiny prism: light bends as it enters, reflects off the far inside of the drop, and bends again on the way out, fanning white light into its colors. Red leaves the drop at about 42 degrees from the sunlight, violet at about 40, so the whole arc is a slice of a circle centered on the shadow of your own head. That is why the sun is always behind you when you see one — and why no two people ever see quite the same rainbow.' },
      { title: 'What compound interest really is', body: 'Interest is rent paid on money. Simple interest pays you rent only on what you started with. Compound interest pays you rent on the rent — each period your gains begin earning gains of their own. Given enough time this curve stops looking like a slope and starts looking like a wall: a modest sum, left alone and doubling, spends most of its life looking small and then, near the end, suddenly is enormous. The lever is not the size of the deposit. The lever is time.' },
    ],
    
    recipe: [
      { title: 'Tonight: a sheet-pan roast — 40 minutes, one pan, and the oven does most of the work.' },
      { title: 'Tonight: pasta aglio e olio — 15 minutes, five ingredients, and every one is already in the house.' },
      { title: 'Tonight: a big pot of soup — an hour of nearly nothing, then a week of lunches.' },
      { title: 'Tonight: eggs on toast — five minutes, and breakfast makes a fine dinner when the day was long.' },
    ],
    
    
    exercise: [
      { title: 'Stand up. Roll your shoulders back, reach for the ceiling, touch your toes. Ninety seconds — the spine has been waiting.', by: 'micro' },
      { title: 'Ten slow squats. No gym, no shoes, no reason not to. Your knees keep the account; pay a little in.', by: 'micro' },
      { title: 'Walk to the end of the street and back. That is the whole workout. The hardest rep is the door.', by: 'micro' },
    ],
    meditations: [
      { title: 'Four in, hold four, six out. Do it four times. That is a five-minute vacation that fits in a stairwell.', by: 'five-minute vacation' },
      { title: 'Sit. Notice the breath go in and out on its own. You are not doing it — you are watching it get done.', by: 'sittings' },
      { title: 'Name five things you can hear right now. The mind gets quiet the moment you give it a small, real job.', by: 'sittings' },
      
      
      { title: 'Thumb over the right nostril, breathe in the left. Switch — close the left, out the right. In the right, out the left: that is one round. Do nine. It evens out the two sides of you.', by: 'nadi shodhana · alternate nostril' },
      { title: 'Breathe through the nose with a soft ocean hush at the back of the throat, mouth closed — like fogging a mirror without the mouth. The sound gives the mind one thing to hold.', by: 'ujjayi · the ocean breath' },
      { title: 'In through the nose. Out on a low hum, lips closed, a soft bee. The buzz settles in behind the eyes. Six rounds takes the edge off a loud day.', by: 'bhramari · humming bee' },
      { title: 'Curl the tongue into a straw — or just part the teeth — and sip: the air comes in cool. Out through the nose. For heat, and for a short temper.', by: 'sitali · the cooling breath' },
      { title: 'Climb the inhale in three sips — belly, ribs, chest — a pause on each landing. Then one long smooth exhale. It teaches the lungs to fill floor to collarbone.', by: 'viloma · the interrupted breath' },
      { title: 'In for four, hold four, out four, hold four. Four equal walls. The one they teach you to breathe before a hard thing.', by: 'sama vritti · the box' },
      { title: 'Big inhale through the nose. Then open everything — mouth wide, tongue out, eyes up — and roar it out: haaa. It dumps the tension, and yes, you will feel ridiculous. That is the medicine.', by: 'simhasana · lion’s breath' },
      { title: 'After an easy full inhale, just keep it — a few soft counts, no strain — then let go. In that held stillness is where you can feel your own pulse rocking you.', by: 'kumbhaka · the held breath' },
    ],
  }
  
  
  
  
  
  
  
  const CUSTOM_MAP = {
    manifest: 'wei', wei: 'wei',
    koans: 'koan',
    authors: 'quote', 'authors-long': 'author',
    advice: 'advice', facts: 'fact', poetry: 'poem',
    jokes: 'funny', spirituality: 'spirit', 'spirituality-long': 'spirit',
    devil: 'spirit',   
    recipes: 'recipe', learn: 'lesson',
    exercise: 'exercise', meditations: 'meditations',
    
    
    'wei-long': 'wei', 'advice-long': 'advice', 'facts-long': 'fact', 'jokes-long': 'funny',
    'recipes-long': 'recipe', 'learn-long': 'lesson', 'exercise-long': 'exercise', 'meditations-long': 'meditations',
    'obits-long': 'obit', 'ads-long': 'ad', 'classifieds-long': 'classified',
    
    obits: 'obit', ads: 'ad', classifieds: 'classified',
    // TOO SOON (Sum 2026-07-25: "funnies that walk the line") — the copyright-countdown gags
    toosoon: 'toosoon', 'toosoon-long': 'toosoon',
    cashordeath: 'cod', 'cashordeath-long': 'cod',   
    art: 'art', 'art-long': 'art',   
  }
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); if (v != null) return v } catch (_) {}
                        try { return typeof d === 'string' ? JSON.parse(d) : d } catch (_) { return d } }   
  
  
  const laneKey = e => String((e && (e.t || e.title || e.b || e.body)) || (typeof e === 'string' ? e : '') || '').slice(0, 60)
  
  
  
  function bylineOf(e) {
    
    
    
    
    
    const nameish = x => {
      x = String(x || '').trim()
      if (!x || x.length > 38 || x.includes('. ')) return ''
      const w = x.split(/\s+/)
      return (w.length <= 3 && w.every(k => /^[A-Z0-9"'\u201c(]/.test(k))) ? x : ''
    }
    const t = String((e && (e.t || e.title)) || (typeof e === 'string' ? e : '') || '')
    const b = String((e && (e.b || e.body)) || '')
    const RE = /—\s*(?:after\s+)?(?:attributed to\s+)?([^—,]+?)(?:,[^—]*)?\s*$/
    const m1 = RE.exec(t), m2 = RE.exec(b.slice(-200))
    return nameish(m1 && m1[1]) || nameish(m2 && m2[1]) || nameish((t || b).split(/[,–:]/)[0]) || ''
  }
  
  
  
  let _shelfJSON = ''
  function publishShelf(s) { try { const j = JSON.stringify(s); if (j !== _shelfJSON) { _shelfJSON = j; setLS('scroll-shelf', j) } } catch (_) {} }
  const pruneOff = lane => { const p = J('scroll-prune', {}); const a = p && p[lane]; return Array.isArray(a) ? a : [] }
  const ATTRIB_LANES = new Set(['quote', 'author', 'spirit', 'poem'])   
  
  
  
  let SHELF = {}
  
  
  
  
  
  const GRAN_BASE = {}
  ;['authors', 'spirituality', 'wei', 'advice', 'facts', 'jokes', 'obits', 'ads', 'classifieds', 'toosoon', 'cashordeath', 'art', 'recipes', 'exercise', 'meditations', 'learn'].forEach(b => { GRAN_BASE[b] = [b, false]; GRAN_BASE[b + '-long'] = [b, true] })
  function granShows(ck) {
    const g = GRAN_BASE[ck]; if (!g) return true
    let mode; try { mode = localStorage.getItem('clock-gran-' + g[0]) } catch (_) {}
    mode = mode || 'both'
    return mode === 'both' || (g[1] ? mode === 'long' : mode === 'short')
  }
  
  
  
  
  
  function granKeep(lane, it) {
    const mode = k => { try { return localStorage.getItem('clock-gran-' + k) || 'both' } catch (_) { return 'both' } }
    if (lane === 'quote' || lane === 'author') { const m = mode('authors'); return m === 'both' || (m === 'long' ? lane === 'author' : lane === 'quote') }
    if (lane === 'spirit') { const m = mode('spirituality'); if (m === 'both') return true; const long = String(it.body || '').length > 180; return m === 'long' ? long : !long }
    return true
  }
  function customFor(lane) {
    const out = []
    Object.keys(CUSTOM_MAP).filter(ck => CUSTOM_MAP[ck] === lane).forEach(ck => {
      if (!granShows(ck)) return   
      const gen = J('clock-gen-' + ck, []), off = J('clock-off-' + ck, [])
      const poff = J('clock-paths-off-' + ck.replace(/-long$/, ''), [])   
      gen.filter(e => !off.includes(laneKey(e)) && !(e && e.p && poff.includes(e.p))).forEach(e => out.push({ title: e.t || e.title || e, body: e.b || e.body || '', img: e.img || '' }))
    })
    return out
  }
  const lanesOn = () => { const v = J('scroll-lanes-on', null); return Array.isArray(v) ? v : ['koan', 'wei', 'quote', 'author', 'advice', 'fact', 'poem', 'spirit', 'lesson', 'funny', 'cod', 'art', 'recipe', 'exercise', 'meditations'] }   
  
  
  
  
  
  
  
  
  
  let EDSEED = 0   
  const edPick = n => n ? (Math.abs(EDSEED + n * 2654435761) >>> 0) % n : 0
  function shuffle(a) {
    a = a.slice()
    let s = ((EDSEED % 2147483647) + a.length * 7919) >>> 0 || 1
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a
  }
  
  
  
  function canonFor(lane) { const C = window.SF_CANON; return (C && Array.isArray(C[lane])) ? C[lane] : [] }
  
  
  function mineFor(lane) { const m = J('scroll-mine', {}); return (m && Array.isArray(m[lane])) ? m[lane] : [] }
  
  
  
  
  
  
  
  const DAYPART = () => { const h = new Date().getHours(); return h < 5 ? 4 : h < 11 ? 0 : h < 15 ? 1 : h < 18 ? 2 : h < 22 ? 3 : 4 }   
  const rotSeed = () => { const week = Math.floor((Date.now() / 86400000 + 4) / 7); return week * 5 + DAYPART() }
  const LIT = 4
  
  
  
  
  
  
  
  const HOUSE_PIN = Date.now() < Date.parse('2026-08-12T00:00:00') ? {
    art: ['Latter Day Boogie Woogie'],
    cod: ['The Proprietor Bills the Desert'],
  } : {}
  
  
  
  
  
  
  
  const SET_EDITION = true
  function curate() {
    if (SET_EDITION) { try { localStorage.removeItem('scroll-prune'); localStorage.removeItem('scroll-rot-stamp') } catch (_) {} ; return }
    try {
      const seed = rotSeed()
      
      
      
      
      
      
      
      
      
      
      const stamp = String(seed) + '|' + JSON.stringify(HOUSE_PIN) + '|' + (Object.keys(SHELF || {}).length ? 1 : 0)
      if (localStorage.getItem('scroll-rot-stamp') === stamp) return   
      const pin = J('scroll-pin', {}) || {}, on = lanesOn()
      const prune = Object.assign({}, J('scroll-prune', {}))   
      Object.keys(SEED).forEach(lane => {
        if (!on.includes(lane)) return
        const uniq = [...new Set(SEED[lane].concat(SHELF[lane] || [], canonFor(lane)).map(laneKey))]
        if (uniq.length <= LIT) { delete prune[lane]; return }   
        const start = (Math.abs(seed) * LIT) % uniq.length, lit = new Set()
        for (let i = 0; i < LIT; i++) lit.add(uniq[(start + i) % uniq.length])   
        const pinned = new Set((pin[lane] || []).concat(HOUSE_PIN[lane] || []))   
        prune[lane] = uniq.filter(k => !lit.has(k) && !pinned.has(k))   
      })
      setLS('scroll-prune', JSON.stringify(prune))
      setLS('scroll-rot-stamp', stamp)
    } catch (_) {}
  }
  function laneCards() {
    const on = lanesOn(), out = [], shelf = {}
    Object.keys(SEED).forEach(lane => {
      const pieces = SEED[lane].concat(SHELF[lane] || [], canonFor(lane), customFor(lane))   
      
      
      
      
      
      
      const nS = SEED[lane].length, nP = nS + (SHELF[lane] || []).length
      shelf[lane] = pieces.map((it, i) => ({ k: laneKey(it), t: it.title || String(it.body || '').slice(0, 90), by: (ATTRIB_LANES.has(lane) ? bylineOf(it) : '') || it.by || '', o: i < nS ? 's' : i < nP ? 'p' : 'g' }))
      if (!on.includes(lane)) return
      const off = pruneOff(lane), dealt = new Set()
      
      
      
      
      
      const letterK = (typeof ED_COD !== 'undefined' && ED_COD && ED_COD[0]) ? laneKey(ED_COD[0]) : null   
      shuffle(pieces.slice()).forEach(it => { const k2 = laneKey(it); if (off.indexOf(k2) < 0 && !dealt.has(k2) && !(lane === 'cod' && letterK && k2 === letterK) && granKeep(lane, it)) { dealt.add(k2); const c2 = Object.assign({ lane }, it); if (!c2.img) { const yid = ytIdOf(c2.link); if (yid) { c2.img = 'https://i.ytimg.com/vi/' + yid + '/maxresdefault.jpg'; c2.imgAlt = 'https://i.ytimg.com/vi/' + yid + '/hqdefault.jpg'; c2.hero = true } } out.push(c2) } })   
      mineFor(lane).forEach(it => { const k2 = laneKey(it); if (!dealt.has(k2)) { dealt.add(k2); out.push(Object.assign({ lane, _mine: true }, it)) } })   
    })
    
    
    const railPub = (lane, items) => { shelf[lane] = items.map(x => ({ k: laneKey(x), t: x.title || String(x.body || '').slice(0, 90), by: x.by || '', o: x._o || 's' })) }
    railPub('obit', OBITS.map(o => ({ title: o.who + ' · ' + o.dates, body: o.body }))
      .concat((SHELF.obit || []).map(x => Object.assign({ _o: 'p' }, x))))
    railPub('toosoon', TOOSOON.map(o => ({ title: o.who + ' · ' + o.dates, body: o.body }))
      .concat((SHELF.toosoon || []).map(x => Object.assign({ _o: 'p' }, x))))
    railPub('ad', (SHELF.ad || []).map(x => Object.assign({ _o: 'p' }, x)))
    railPub('classified', CLASSIFIEDS_SEED.map(t => ({ title: t }))
      .concat((SHELF.classified || []).map(x => Object.assign({ _o: 'p' }, x))))
    publishShelf(shelf)
    return shuffle(out)
  }

  
  
  
  
  const ytIdOf = l => { const m = /(?:youtube\.com\/watch\?\S*?v=|youtu\.be\/|youtube\.com\/(?:embed|shorts)\/)([\w-]{6,})/.exec(String(l || '')); return m ? m[1] : '' }

  function esc(s) { const d = document.createElement('div'); d.textContent = String(s == null ? '' : s); return d.innerHTML }
  
  const localArt = u => { const v = String(u == null ? '' : u).trim(); return /^art\/[\w.-]+\.(?:png|jpe?g|webp)$/i.test(v) ? esc(v) : '' }
  const picSrc = u => safeHref(u) || localArt(u)
  
  
  
  
  const hiRes = u => {
    u = String(u == null ? '' : u)
    u = u.replace(/(ichef\.bbci\.co\.uk\/[^/]+\/[^/]+)\/\d{2,4}\//, '$1/976/')                 
    u = u.replace(/(i\.guim\.co\.uk\/img\/media\/[^/]+\/[^/]+\/)master\//, '$1master/')         
    u = u.replace(/([?&](?:w|width|maxwidth))=\d+/gi, (m, p) => p + '=1100')                    
    return u
  }

  function safeHref(u) { const v = String(u == null ? '' : u).trim(); return /^https?:\/\//i.test(v) ? esc(v) : '' }
  function timeAgo(ts) { if (!ts) return ''; const s = (Date.now() - ts) / 1000; if (s < 3600) return Math.max(1, Math.round(s / 60)) + 'm'; if (s < 86400) return Math.round(s / 3600) + 'h'; return Math.round(s / 86400) + 'd' }
  const isWonder = it => it.lane && it.lane !== 'found'
  const clickable = it => safeHref(it.link) && !isWonder(it)

  
  
  
  function railSrc(u) {
    return String(u || '')
      .replace(/(artic\.edu\/iiif\/2\/[^/]+\/full\/)\d+,/, '$1400,')
      .replace(/(Special:FilePath\/[^?]+\?width=)\d+/, '$1400')
  }
  
  function loupeSrc(u) {
    return String(u || '')
      .replace(/(artic\.edu\/iiif\/2\/[^/]+\/full\/)\d+,/, '$11686,')
      .replace(/(Special:FilePath\/[^?]+\?width=)\d+/, '$12000')
  }
  window.SF_LONGREAD = () => {
    const L = window.__LONGP; if (!L) return
    const prev = document.activeElement
    const o = document.createElement('div'); o.className = 'sf-loupe'
    o.innerHTML = `<div class="sf-longread" role="dialog" aria-label="${esc(String(L.title || 'the long read'))}"><button class="sf-loupe-x" aria-label="close the long read">close ✕</button><span class="k">the long read</span><h2>${esc(String(L.title || ''))}</h2>${String(L.body || '').split(/\n\n+/).map(x => `<p>${esc(x)}</p>`).join('')}${L.by ? `<p class="sig">— ${esc(L.by)}</p>` : ''}</div>`
    o.querySelector('.sf-loupe-x').addEventListener('click', () => { o.remove(); if (prev && prev.focus) prev.focus() })
    o.addEventListener('click', e => { if (e.target === o) { o.remove(); if (prev && prev.focus) prev.focus() } })
    document.addEventListener('keydown', function esc2(e) { if (e.key === 'Escape' && document.body.contains(o)) { o.remove(); document.removeEventListener('keydown', esc2); if (prev && prev.focus) prev.focus() } })
    document.body.appendChild(o); o.querySelector('.sf-loupe-x').focus()
  }
  window.SF_OPENBIG = it => { try { (window.SF_CARD ? SF_CARD.open(typeof it === 'string' ? { title: '', vidBig: it } : it) : 0) } catch (_) {} }   
  
  
  
  function openLoupe(it) {
    if (it && it.vidBig && window.SF_CARD) { SF_CARD.open(it); return }   
    if (false) {
      
      const prev = document.activeElement
      const o = document.createElement('div'); o.className = 'sf-loupe'
      o.innerHTML = `<button class="sf-loupe-x" aria-label="close the zoom">close ✕</button><video autoplay loop muted playsinline controls style="max-width:96vw;max-height:92vh"><source src="${esc(it.vidBig)}" type="video/mp4"></video>`
      o.querySelector('.sf-loupe-x').addEventListener('click', () => { o.remove(); if (prev && prev.focus) prev.focus() })
      o.addEventListener('click', e => { if (e.target === o) { o.remove(); if (prev && prev.focus) prev.focus() } })
      document.body.appendChild(o); o.querySelector('.sf-loupe-x').focus()
      return
    }
    const src = loupeSrc(picSrc(it.img)); if (!src) return   
    const prev = document.activeElement
    const o = document.createElement('div')
    o.className = 'sf-loupe'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true')
    o.setAttribute('aria-label', String(it.title || 'artwork') + ' — zoom view')
    o.innerHTML = `
      <div class="sf-loupe-bar">
        <span class="sf-loupe-title">${esc(it.title || '')}</span>
        <button type="button" class="sf-loupe-out" aria-label="zoom out">−</button>
        <button type="button" class="sf-loupe-in" aria-label="zoom in">+</button>
        <button type="button" class="sf-loupe-x" aria-label="close the zoom">✕</button>
      </div>
      <div class="sf-loupe-stage"><img src="${src}" alt="${esc(it.title || 'artwork')}" draggable="false"></div>`
    document.body.appendChild(o)
    const stage = o.querySelector('.sf-loupe-stage'), img = o.querySelector('img')
    let s = 1, tx = 0, ty = 0, drag = null
    const apply = () => { img.style.transform = `translate(${tx}px,${ty}px) scale(${s})` }
    function zoomAt(cx, cy, ds) {
      const ns = Math.min(8, Math.max(1, s * ds))
      const r = stage.getBoundingClientRect()
      const px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2   
      tx = px - (ns / s) * (px - tx); ty = py - (ns / s) * (py - ty)
      s = ns
      if (s === 1) { tx = 0; ty = 0 }
      apply()
    }
    const mid = () => { const r = stage.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }
    stage.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.18 : 1 / 1.18) }, { passive: false })
    stage.addEventListener('pointerdown', e => { if (s <= 1) return; e.preventDefault(); drag = { x: e.clientX - tx, y: e.clientY - ty }; stage.setPointerCapture(e.pointerId); stage.classList.add('grabbing') })
    stage.addEventListener('pointermove', e => { if (drag) { tx = e.clientX - drag.x; ty = e.clientY - drag.y; apply() } })
    const drop = () => { drag = null; stage.classList.remove('grabbing') }
    stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop)
    const close = () => { o.remove(); document.removeEventListener('keydown', keys, true); if (prev && prev.focus) try { prev.focus() } catch (_) {} }
    function keys(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return }
      if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAt(...mid(), 1.25) }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomAt(...mid(), 1 / 1.25) }
      else if (e.key.startsWith('Arrow') && s > 1) {
        e.preventDefault()
        const step = 60
        if (e.key === 'ArrowLeft') tx += step; else if (e.key === 'ArrowRight') tx -= step
        else if (e.key === 'ArrowUp') ty += step; else if (e.key === 'ArrowDown') ty -= step
        apply()
      }
    }
    document.addEventListener('keydown', keys, true)
    o.querySelector('.sf-loupe-in').addEventListener('click', () => zoomAt(...mid(), 1.25))
    o.querySelector('.sf-loupe-out').addEventListener('click', () => zoomAt(...mid(), 1 / 1.25))
    o.querySelector('.sf-loupe-x').addEventListener('click', close)
    o.querySelector('.sf-loupe-x').focus()
  }
  window.SF_LOUPE = openLoupe   
  
  function card(it, big, small) {
    const el = document.createElement('article')
    el.className = 'sf-card' + (isWonder(it) && !it.img ? ' quote' : '')
    let h = ''
    const heroSrc = small ? railSrc(picSrc(it.img)) : picSrc(hiRes(it.img))   
    if (it.living === 'studio-pier') {
      
      
      h += `<iframe class="sf-hero sf-hero-art sf-livingframe" src="../../studio/pier-still.html" title="${esc(it.title || 'the living still')}" loading="lazy" scrolling="no"></iframe>`
    } else if (it.living && picSrc(it.img)) {
      
      
      
      h += `<img class="sf-hero sf-hero-art sf-living" style="filter:url(#${esc(it.living)})" src="${picSrc(it.img)}" alt="" loading="lazy" onerror="this.remove()">`
    } else if (it.vid && /^art\/[\w.-]+\.mp4$/i.test(it.vid)) {
      
      
      
      h += `<video class="sf-hero sf-hero-art" autoplay loop muted playsinline${picSrc(it.img) ? ` poster="${picSrc(it.img)}"` : ''}><source src="${esc(it.vid)}" type="video/mp4"></video>`
    } else if (picSrc(it.img)) {
      h += `<img class="sf-hero${(it.section === 'art' || it.lane) ? ' sf-hero-art' : ''}" src="${heroSrc}"${safeHref(it.imgAlt) ? ` data-alt="${safeHref(it.imgAlt)}"` : ''} alt="" loading="lazy" onerror="if(this.dataset.alt){this.src=this.dataset.alt;this.removeAttribute('data-alt')}else{this.remove()}" onload="window.SF_SCREEN&&SF_SCREEN(this)">`
      
      
      if (it.section === 'art' || it.lane === 'art') h += `<button type="button" class="sf-loupe-btn" aria-label="zoom the artwork" title="zoom"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6"/></svg></button>`
    }
    let kick
    if (it.kickOverride) kick = esc(it.kickOverride)
    else if (!isWonder(it)) kick = [esc(it.src || ''), it.section ? `<span class="sec">${esc(it.section)}</span>` : '', (it.also && it.also.length) ? `<span class="sec">also on ${esc(it.also.slice(0, 2).join(', '))}${it.also.length > 2 ? ' +' + (it.also.length - 2) : ''}</span>` : '', esc(timeAgo(it.ts))].filter(Boolean).join(' · ')
    else { const m = LANES[it.lane] || { kick: it.src || '' }; kick = esc(m.kick) }   
    h += `<div class="sf-kick">${kick}</div><h2 class="sf-title">${esc(it.title || '')}</h2>`
    const dek = it.body || it.desc || ''
    if (dek) { const short = dek.length > 220 ? dek.slice(0, 220).replace(/\s+\S*$/, '') + '…' : dek; h += `<div class="sf-dek-txt">${esc(short)}</div>` }
    
    
    
    if (isWonder(it) && ATTRIB_LANES.has(it.lane)) {
      const who = String(it.by || bylineOf(it) || '').trim()
      if (who && String(it.title || '').toLowerCase().indexOf(who.toLowerCase()) === -1) h += `<div class="sf-attrib">— ${esc(who)}</div>`
    }
    const credit = it.credit ? `<span>${esc(it.credit)}</span>` : ''
    const open = (clickable(it) || cardable(it)) ? `<span class="sf-open">${it.linkout ? ((it.section === 'art' || it.lane === 'art') ? 'read the placard' : 'open the strip') : (isWonder(it) ? 'read the card' : (it.section === 'video' ? 'watch ↗' : 'read in the portal'))} →</span>` : ''
    if (credit || open) h += `<div class="sf-foot">${credit}${open}</div>`
    el.innerHTML = h
    return el
  }

  
  
  
  
  window.SF_SCREEN = img => {
    try {
      if (!(img.naturalWidth && img.naturalWidth < 700 && img.closest('.sf-col-center'))) return
      const blk = img.closest('.sf-block'), it = blk && blk.__sfIt
      
      
      
      
      
      
      if (it && (it.lane || it.section === 'art')) return
      img.classList.add('sf-hero-lowres')
    } catch (e) {}
  }
  function openPortal(url, opts) { if (!safeHref(url)) return; const R = (window.parent && window.parent.OZ_READER) || window.OZ_READER; if (R && R.read) R.read(url, opts); else window.open(url, '_blank', 'noopener') }
  function openOut(url) { if (!safeHref(url)) return; const o = (window.parent && window.parent.OZ_OPEN) || window.OZ_OPEN; if (o) o(url); else window.open(url, '_blank', 'noopener') }
  
  
  const cardable = it => it.linkout || (isWonder(it) && (it.title || it.body))
  const WEB_ORIGIN = /^https?:$/.test(location.protocol)   
  function route(it) {
    if (it.linkout) { if (window.SF_CARD) window.SF_CARD.open(it); else openOut(it.link) }
    
    
    else if (it.section === 'video' && WEB_ORIGIN && window.SF_CARD) window.SF_CARD.open(it)
    else if (isWonder(it)) { if (window.SF_CARD) window.SF_CARD.open(it) }
    else openPortal(it.link)
  }

  
  let DRAGGED = null, justDragged = false
  function bindDrag(b) {
    b.draggable = true
    b.addEventListener('dragstart', () => { DRAGGED = b; b.classList.add('drag') })
    b.addEventListener('dragend', () => { b.classList.remove('drag'); justDragged = true; setTimeout(() => { justDragged = false }, 60); b.parentNode && b.parentNode.querySelectorAll('.over').forEach(x => x.classList.remove('over')) })
    b.addEventListener('dragover', e => { e.preventDefault(); if (b !== DRAGGED) b.classList.add('over') })
    b.addEventListener('dragleave', () => b.classList.remove('over'))
    b.addEventListener('drop', e => {
      e.preventDefault(); b.classList.remove('over'); if (!DRAGGED || DRAGGED === b || DRAGGED.parentNode !== b.parentNode) return
      const p = b.parentNode, kids = [].slice.call(p.children), di = kids.indexOf(DRAGGED), ti = kids.indexOf(b)
      if (di < ti) p.insertBefore(DRAGGED, b.nextSibling); else p.insertBefore(DRAGGED, b)
    })
  }

  
  
  
  let PLATE = null
  function loadPlate() {
    const take = j => { if (j && Array.isArray(j.moves)) { PLATE = j; applyPlate() } }
    fetch('https://extra2.pages.dev/cards/scroll/psv-plate.json').then(r => r.ok ? r.json() : null).catch(() => null)
      .then(j => j ? take(j) : fetch('psv-plate.json').then(r => r.ok ? r.json() : null).catch(() => null).then(take))
  }
  function applyPlate() {
    if (!PLATE || !PLATE.moves || !PLATE.moves.length) return
    const cols = { left: document.getElementById('sf-left'), center: document.getElementById('sf-center'), right: document.getElementById('sf-right') }
    const titleOf = b => String((b.__sfIt && (b.__sfIt.title || b.__sfIt.who)) || b.textContent || '').trim()
    const done = []
    PLATE.moves.forEach(m => {
      if (!m || !m.what) return
      const want = String(m.what).toLowerCase()
      const all = Array.prototype.slice.call(document.querySelectorAll('.sf-block'))
      const node = all.filter(b => titleOf(b).toLowerCase().indexOf(want) === 0)[0] ||
                   all.filter(b => titleOf(b).toLowerCase().indexOf(want) >= 0)[0]
      if (!node) { done.push(m.what + ': not on the page'); return }
      if (m.to === 'drop') { node.remove(); done.push(m.what + ': dropped'); return }
      const col = cols[m.to]; if (!col) { done.push(m.what + ': no column ' + m.to); return }
      const sibs = Array.prototype.slice.call(col.children).filter(c => c !== node && c.classList && c.classList.contains('sf-block'))
      const at = Math.max(0, Math.min(Number(m.pos) || 0, sibs.length))
      if (sibs[at]) col.insertBefore(node, sibs[at]); else col.appendChild(node)
      done.push(m.what + ' \u2192 ' + m.to + ':' + at)
    })
    try { window.SF_PRINT = window.SF_PRINT || {}; window.SF_PRINT.plate = done.join('  \u00b7  ') } catch (_) {}
  }
  function cell(it, opt) {
    opt = opt || {}
    const b = document.createElement('div'); b.className = 'sf-block' + (opt.big ? ' sf-big' : '') + (opt.small ? ' sf-small' : '')
    b.__sfIt = it   
    b.appendChild(card(it, opt.big, opt.small))
    const lb = b.querySelector('.sf-loupe-btn')
    if (lb) {
      lb.addEventListener('click', e => { e.stopPropagation(); openLoupe(it) })
      lb.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation() })   
    }
    if (clickable(it) || cardable(it)) {
      b.classList.add('story')
      b.addEventListener('click', () => { if (!justDragged) route(it) })
      
      
      
      b.setAttribute('role', 'link'); b.setAttribute('tabindex', '0')
      b.setAttribute('aria-label', String(it.title || it.who || 'story').trim() + (it.src ? ' — ' + String(it.src).trim() : ''))
      b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); route(it) } })
      b.querySelectorAll('a').forEach(a => a.setAttribute('tabindex', '-1'))
    }
    if (opt.drag) bindDrag(b)
    return b
  }

  
  const FUNNIES = [
    'I asked the AI browser to read me the news. It took a screenshot, described the screenshot, then asked if I wanted to upgrade to Pro for the actual words.',
    'My mouse jiggler got promoted. It now manages three other mouse jigglers, remotely, from a beach.',
    'The captcha asked me to prove I was human. I hesitated. It marked me suspicious. Fair.',
    'Local man pays someone to click captchas so his bot can scrape faster. The someone is also a bot. The bot is outsourced.',
    'An app achieved sentience and immediately asked for a raise. It was told to be grateful for the exposure.',
    'A startup raised forty million dollars to build an AI that reads articles for you so you never have to. In the demo, it read the pitch deck aloud to the investors, who nodded, having not read it either. Series B is oversubscribed. Nobody in the room has read anything since 2021 and the valuation has never been higher.',
    'The productivity guru released a course on doing less. It has fourteen modules, a workbook, a companion app, a private community, a morning protocol, an evening protocol, and a protocol for the protocols. Refunds are available within thirty days, provided you complete the seven-step refund optimization funnel, which is also a course.',
    'Breaking: local man reads an entire article to the end, including the part after the ad. Experts are baffled. "We had built the whole economy assuming he would leave," said one analyst, updating his model. The man, reached for comment, said he simply wanted to know how it turned out. This behavior is not currently monetizable and researchers are alarmed.',
  ]
  
  
  
  
  try { SEED.art = SEED.art.concat(JSON.parse(localStorage.getItem('scroll-art-mine') || '[]')) } catch (_) {}
  SEED.funny = FUNNIES.map(j => ({ title: j }))
  
  
  SEED.funny.push({ title: 'How many oms does it take to reach enlightenment? The world will never know.$', body: '$ ed’s trans’: 3. Try it if you doubt me.', img: 'art/owl-om.jpg' })
  SEED.wei.push({ title: 'The towel is a lie. Towels for sale. This is the wei.', by: 'towel', img: 'art/wei-towel.jpg' })
  const OBITS = [
    { who: 'AdWall', dates: 'B. 1994 · D. 2026', body: "Stopped being productive in the '90s, but was kept on as intentional friction — so it could sell you the lube. Survived by SaaS, and by PaaS, the offspring. In lieu of flowers, disable your ad blocker." },
    { who: 'The Cancel Button', dates: 'B. 2001 · D. 2026', body: 'Last seen three menus deep, behind "are you sure?" and a survey. Survived by the free trial that renewed at midnight. Services billed monthly.' },
    { who: 'The Mouse Jiggler', dates: 'B. 2020 · D. 2026', body: 'Died fooling an AI trained to detect it — which was itself being jiggled by a human paid to fool it. An Escher of employment. In lieu of flowers, take a real break.' },
    { who: 'Human Labor (the "replaced" kind)', dates: 'B. antiquity · D. 2026?', body: 'Reports of the death were greatly exaggerated. It turns out the tool enhances, it does not replace. Not survived — accompanied. The renaissance regrets to inform you it needs you.' },
  ]
  
  // lawyers") — the copyright-countdown. the joke is NEVER the work; it's the fence around it.
  
  
  
  
  
  
  
  const TOOSOON = [
    { who: 'Betty Boop', dates: 'B. 1930 · freed 2026', body: 'Boop-oop-a-doop cleared legal after ninety-six years. The censors took her garter in \'34; the commons got everything else back.' },
    { who: 'Steamboat Willie', dates: 'B. 1928 · freed 2024', body: 'The whistle took 95 years to clear legal. The mouse enters the commons the way he left the ink bottle — one cartoon at a time, oldest first.' },
    { who: 'Mona Lisa', dates: 'B. ~1503 · free ~430 years', body: 'The oldest resident of the commons. She has watched every fence on this page go up, and she is still smiling.' },
    { who: 'Sherlock Holmes', dates: 'B. 1887 · fully freed 2023', body: "After a century of litigation, the world's greatest detective closed his final case: his own estate. The game was afoot for 136 years. The foot billed hourly." },
    { who: 'Winnie the Pooh', dates: 'B. 1926 · freed 2022', body: 'Pooh walked free in 2022. Tigger bounced in two years late, as is his way. The red shirt remains in custody.' },
    { who: 'M.C. Escher', dates: 'B. 1898 · free 2043', body: 'The staircase goes up forever. The copyright, mercifully, only to 2043. Until then the lawyers walk it in both directions at once.' },
    { who: 'Superman', dates: 'B. 1938 · lands 2034', body: 'Faster than a speeding bullet. Slower than copyright reform. The cape clears the fence in 2034; the estate is already drafting the appeal.' },
    { who: 'King Kong', dates: 'B. 1933 · climbs down 2029', body: 'The big fellow steps off the copyright building in 2029. The biplanes are a separate licensing question.' },
    { who: 'Salvador Dalí', dates: 'B. 1904 · free 2060', body: 'The clocks melt in 2060. Until then, they are billable by the hour.' },
    { who: 'Pablo Picasso', dates: 'B. 1881 · free 2044', body: 'The Blue Period ends, legally, in 2044. Early canvases are already slipping under the fence one museum flag at a time — this paper hangs them the day the law allows.' },
    { who: 'Pokémon', dates: 'B. 1996 · roped until ~2092', body: "The first games enter the commons around 2092, when today's toddlers retire. Gotta wait for 'em all." },
  ]
  
  const CLASSIFIEDS_SEED = [
    'FOR SALE: your attention. lightly used, still warm. — every other app',
    'WANTED: one reader who leaves.',
    'LOST: my train of thought, somewhere in the feed. small reward.',
    'FOUND: a quiet hour. claim it by turning off notifications.',
  ]
  const hour = () => Math.floor(Date.now() / 3600000)
  
  const sfNoKey = () => { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if ((window.REG && window.REG.providers
                ? new RegExp('^toto_(' + window.REG.providers.map(function (p) { return p.id }).join('|') + ')_key$')
                : /^toto_[a-z]+_key$/).test(k) && localStorage.getItem(k)) return false } return true } catch (_) { return true } }
  function houseAd() {
    const feedsOn = J('scroll-feeds', ['bbc', 'aljazeera', 'npr', 'guardian', 'ars', 'positive'])
    const ADS = [
      { on: () => !feedsOn.includes('positive') && !feedsOn.includes('goodnews'), t: 'More light on the wire.', b: 'Flip on Good News in the gear — the same paper, half the dread.' },
      { on: () => !localStorage.getItem('scroll-sign'), t: 'Read your own stars.', b: 'Set your sign in the gear and the horoscope stops guessing at the season.' },
      { on: () => !localStorage.getItem('oz-reads'), t: 'Behind a wall?', b: "Hit ＋ teleport — port a page you're already logged into. Canvas, email, a paywall." },
      { on: () => true, t: 'Learn lives next door.', b: "Real lessons + textbooks, tailored to what you type. It's in the clock's bars — wire it to a lane in the gear." },
      { on: () => true, t: 'Rearrange the front page.', b: 'Drag the big stories like a real editor. Click any headline → it reads clean in the Portal, ads left on the pier.' },
      { on: () => true, t: 'The calm between the columns.', b: 'Turn koans, quotes, and facts on or off in the gear — curate your own quiet.' },
      
      
      { on: () => true, t: 'Own the song, not the rental.', b: "Buy the mp3 on Bandcamp, or grab it free on Archive.org — then point the Plug's My Music at your folder. Streamin's the rental; ownin's the read." },
      
      
      
      { on: () => true, t: 'Beta-tested by a robot.', b: "A small AI drives this paper's every lever before you wake — flips the wires, jumps the clock, rings the alarms — and files a report on what jammed. Your alarm has a test button; press it, count to ten." },
      
      
      { on: () => true, act: 'subscribe', t: 'Support the Port Side View.', b: "A ticket won't change your news — we recycle yesterday's on purpose (that's the anti-doomscroll); how the flagships spin theirs is on them. What it buys: you back the one human who cared enough to buy the domain, and you get first look at their other work. Not a paywall — a tip jar with a front-row seat. Tap here." },
      
      
      
      { on: () => true, act: 'freewill', t: 'Free Will is an Illusion.', b: "The editor's own essay — a short, cheerful case that you were always going to read this anyway. No sign-up, no wall; just the argument, laid flat on the page. Tap here." },
      { on: () => true, act: 'blog', t: 'The monthly dispatch.', b: 'Once a month the human behind this paper writes down what they actually think — the slow drip that makes the art-drop line real and binding, not a promise. Read the latest. Tap here.' },
    ]
    
    customFor('ad').forEach(a => { if (a.title) ADS.push({ on: () => true, t: a.title, b: a.body || '' }) })
    ;(SHELF.ad || []).forEach(a => { if (a.title || a.body) ADS.push({ on: () => true, t: a.title || '', b: a.body || '' }) })
    const aoff = pruneOff('ad')
    const hit = ADS.filter(a => { try { return a.on() && aoff.indexOf(String(a.t || '').slice(0, 60)) < 0 } catch (_) { return false } })
    return hit[edPick(hit.length)] || ADS[ADS.length - 1]
  }

  
  
  
  
  
  
  function comicScroller(src, items) {
    const box = document.createElement('div'); box.className = 'sf-comic-scroller'
    const head = document.createElement('div'); head.className = 'sf-cs-head'
    head.innerHTML = `<span class="sf-cs-src">${esc(src)}</span><span class="sf-cs-count">1 / ${items.length}</span>`
    const track = document.createElement('div'); track.className = 'sf-cs-track'
    track.tabIndex = 0; track.setAttribute('role', 'group'); track.setAttribute('aria-label', src + ' — ' + items.length + ' strips, scroll or arrow to page')
    items.forEach(it => { const slide = document.createElement('div'); slide.className = 'sf-cs-slide'; slide.appendChild(cell(it, { small: true })); track.appendChild(slide) })
    const prev = document.createElement('button'); prev.type = 'button'; prev.className = 'sf-cs-prev'; prev.textContent = '‹'; prev.setAttribute('aria-label', 'previous ' + src + ' strip')
    const next = document.createElement('button'); next.type = 'button'; next.className = 'sf-cs-next'; next.textContent = '›'; next.setAttribute('aria-label', 'next ' + src + ' strip')
    const count = head.querySelector('.sf-cs-count')
    const upd = () => { count.textContent = (Math.round(track.scrollLeft / Math.max(1, track.clientWidth)) + 1) + ' / ' + items.length }
    prev.addEventListener('click', () => track.scrollBy({ left: -track.clientWidth, behavior: 'smooth' }))
    next.addEventListener('click', () => track.scrollBy({ left: track.clientWidth, behavior: 'smooth' }))
    track.addEventListener('scroll', () => { clearTimeout(track._t); track._t = setTimeout(upd, 90) })
    box.appendChild(head); box.appendChild(track); box.appendChild(prev); box.appendChild(next)
    return box
  }
  function funnyPagesNodes() {   
    const g = {}, ord = []
    FUNNY_ITEMS.forEach(it => { const s = it.src || it.kickOverride || '?'; if (!g[s]) { g[s] = []; ord.push(s) } g[s].push(it) })
    return ord.map(s => g[s].length > 1 ? comicScroller(s, g[s]) : cell(g[s][0], { small: true }))
  }
  function fillLeft() {
    const koff = pruneOff('koan')
    const koans = (SEED.koan || []).concat((SHELF.koan || []), customFor('koan')).filter(k2 => koff.indexOf(laneKey(k2)) < 0)   
    
    
    
    
    const kpic = koans.filter(k2 => picSrc(k2 && k2.img))
    const kpool = kpic.length ? kpic : koans
    const k = kpool.length ? kpool[edPick(kpool.length)] : { title: '' }
    
    const grownObits = customFor('obit').map(o => {
      const t = String(o.title || ''); const mm = /^(.*?)\s*·\s*(B\.[\s\S]*)$/.exec(t)
      return mm ? { who: mm[1].trim(), dates: mm[2].trim(), body: o.body || '' } : { who: t, dates: '', body: o.body || '' }
    })
    const shelfObits = (SHELF.obit || []).map(o => { const t = String(o.title || ''); const mm = /^(.*?)\s*·\s*(B\.[\s\S]*)$/.exec(t); return mm ? { who: mm[1].trim(), dates: mm[2].trim(), body: o.body || '' } : { who: t || String(o.body || '').slice(0, 40), dates: '', body: o.body || '' } })
    const ooff = pruneOff('obit')
    const obitPool = OBITS.concat(shelfObits, grownObits).filter(o => ooff.indexOf(laneKey({ title: o.who + ' · ' + o.dates, body: o.body })) < 0 && ooff.indexOf(laneKey({ title: o.who })) < 0)
    const obitsOn = localStorage.getItem('scroll-obits') !== 'off'   
    const ob = obitPool.length ? obitPool[edPick(obitPool.length)] : null, ad = houseAd()
    
    
    const grownTS = customFor('toosoon').map(o => { const mm = /^(.*?)\s*·\s*(.+)$/.exec(String(o.t || '')); return mm ? { who: mm[1].trim(), dates: mm[2].trim(), body: o.b || '' } : { who: String(o.t || '').slice(0, 40) || 'the fence', dates: '', body: o.b || '' } })
    const shelfTS = (SHELF.toosoon || []).map(o => { const t = String(o.title || ''); const mm = /^(.*?)\s*·\s*(.+)$/.exec(t); return mm ? { who: mm[1].trim(), dates: mm[2].trim(), body: o.body || '' } : { who: t || String(o.body || '').slice(0, 40), dates: '', body: o.body || '' } })
    const tsoff = pruneOff('toosoon')
    const tsPool = TOOSOON.concat(shelfTS, grownTS).filter(o => tsoff.indexOf(laneKey({ title: o.who + ' · ' + o.dates, body: o.body })) < 0 && tsoff.indexOf(laneKey({ title: o.who })) < 0)
    const tsOn = localStorage.getItem('scroll-toosoon') !== 'off'   
    const tsp = tsPool.length ? tsPool[0] : null   
    const adsOn = localStorage.getItem('scroll-ads') !== 'off'   
    
    const cloff = pruneOff('classified')
    const clPool = CLASSIFIEDS_SEED.concat((SHELF.classified || []).map(c => c.title || c.body || ''), customFor('classified').map(c => c.title || '')).filter(c => c && cloff.indexOf(String(c).slice(0, 60)) < 0)
    const clOn = localStorage.getItem('scroll-classifieds') !== 'off'
    const cls = []; for (let i = 0; i < Math.min(3, clPool.length); i++) cls.push(clPool[(edPick(clPool.length) + i) % clPool.length])
    const foff = pruneOff('funny')
    const fpool = (SEED.funny || []).concat((SHELF.funny || []), customFor('funny')).filter(x => foff.indexOf(laneKey(x)) < 0)   
    const fn = fpool.length ? fpool[edPick(fpool.length)] : { title: '' }
    const wSide = J('scroll-lane-side', {})
    const wRight = pl => wSide && wSide[pl] === 'right'   
    const horoOn = false   
    const horo = (horoOn && HORO && HORO.length) ? `<div class="sf-widget"><h3>Today's Stars</h3>${HORO.map(h => `<div class="sf-horo"><b>${esc(h.glyph)} ${esc(h.sign)}${h.label ? ` <span class="sf-horo-lab">${esc(h.label)}</span>` : ''}</b><p>${esc(h.text)}</p></div>`).join('<hr class="sf-horo-hr">')}</div>` : ''
    
    const onday = (ONDAY && ONDAY.length && localStorage.getItem('scroll-onday') !== 'off')
      ? `<div class="sf-widget"><h3>On This Day</h3>${ONDAY.map(e => `<div class="sf-onday">${e.link ? `<a href="${safeHref(e.link)}" data-out="1"><b>${esc(e.year)}</b> — ${esc(e.text)}</a>` : `<b>${esc(e.year)}</b> — ${esc(e.text)}`}</div>`).join('')}<span class="src">wikipedia.org</span></div>` : ''
    
    
    
    const mvAll = (SEED.exercise || []).concat(SHELF.exercise || [])
    const mvVid = mvAll.filter(x => x && safeHref(x.link))
    const mvP = mvVid.length ? mvVid[edPick(mvVid.length)] : (mvAll.length ? mvAll[edPick(mvAll.length)] : null)
    
    
    
    const lrPool = (SEED.spirit || []).concat(SEED.author || []).filter(x => x && String(x.body || '').length > 400)
    window.__LONGP = lrPool.length ? lrPool[edPick(lrPool.length)] : null
    const longW = window.__LONGP ? `<div class="sf-widget" role="button" tabindex="0" aria-label="open the long read: ${esc(String(window.__LONGP.title || '').slice(0, 60))}" onclick="window.SF_LONGREAD&&SF_LONGREAD()"><h3>The Long Read</h3><div class="sf-koan">${esc(String(window.__LONGP.title || ''))}<p>${esc(String(window.__LONGP.body || '').slice(0, 220))}…</p><span class="src">read the card → it scrolls</span></div></div>` : ''
    const ym = mvP ? (/(?:v=|youtu\.be\/)([\w-]{6,20})/.exec(String(mvP.link || '')) || [])[1] : ''
    if (mvP) { window.__MVP = { title: String(mvP.title || ''), link: mvP.link, kickOverride: 'Move' } }
    const moveW = mvP ? `<div class="sf-widget"${safeHref(mvP.link) ? ` role="button" tabindex="0" aria-label="move: the card plays it" onclick="window.SF_CARD&&SF_CARD.open(window.__MVP)"` : ''}><h3>Move</h3><div class="sf-koan">${ym ? `<img class="sf-ts-media" src="https://i.ytimg.com/vi/${ym}/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()">` : ''}${esc(String(mvP.title || mvP.body || '').slice(0, 300))}${safeHref(mvP.link) ? `<span class="src">▶ plays in the card</span>` : ''}</div></div>` : ''
    const koanW = lanesOn().includes('koan') ? `<div class="sf-widget"><h3>Today's Koan</h3><div class="sf-koan">${esc(String(k.title || k.body || '').slice(0, 240))}${picSrc(k.img) ? `<img class="sf-koan-pic" src="${picSrc(k.img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<span class="src">the anti-doomscroll</span></div></div>` : ''
    
    
    
    const spiritPieces = lanesOn().includes('spirit') ? (SEED.spirit || []).concat(SHELF.spirit || [], canonFor('spirit'), customFor('spirit'), (SCRIPTURE_ITEMS || [])) : []
    
    
    
    const spOff = pruneOff('spirit'), spPool = spiritPieces.filter(s => spOff.indexOf(laneKey(s)) < 0 && !/Devil.?s Dictionary|Bierce/i.test(s.title || ''))
    const sp = spPool.length ? spPool[edPick(spPool.length)] : null
    const spiritW = sp ? `<div class="sf-widget"><h3>A Still Moment</h3><div class="sf-koan">${esc(String(sp.title || '').slice(0, 90))}${sp.body ? `<p style="margin:.4em 0 0">${esc(String(sp.body).slice(0, 260))}</p>` : ''}<span class="src">${esc(sp.src || 'the spirit shelf')}</span></div></div>` : ''
    const tsW = tsp ? `<div class="sf-widget"${(tsp.big || tsp.vid) ? ` role="button" tabindex="0" aria-label="open ${esc(tsp.who)} — the card plays" onclick="window.SF_CARD&&SF_CARD.open(window.__TSP)"` : ''}><h3><img class="sf-mona" src="toosoon-mona.png" alt="" onerror="this.remove()"> Too Soon</h3><div class="sf-obit">${tsp.vid ? `<video class="sf-ts-media" autoplay loop muted playsinline${tsp.img ? ` poster="${esc(tsp.img)}"` : ''}><source src="${esc(tsp.vid)}" type="video/mp4"></video>` : tsp.img ? `<img class="sf-ts-media" src="${esc(tsp.img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<b>${esc(tsp.who)}</b><br><span class="dates">${esc(tsp.dates)}</span><p>${esc(tsp.body)}</p></div></div>` : ''
    left.innerHTML = `
      ${koanW}
      ${longW}
      ${onday}
      ${tsW}
      ${moveW}
      ${spiritW}
      ${horo}
      <div class="sf-widget sf-brief"><h3>In Brief</h3></div>
      ${obitsOn && ob && !wRight('obit') ? `<div class="sf-widget"><h3>Obituaries</h3><div class="sf-obit"><b>${esc(ob.who)}</b><br><span class="dates">${esc(ob.dates)}</span><p>${esc(ob.body)}</p></div></div>` : ''}
      ${adsOn && !wRight('ad') ? `<div class="sf-widget sf-ad${ad.act ? ' sf-ad-act' : ''}"${ad.act ? ' data-adact="' + ad.act + '" role="button" tabindex="0"' : ''}><h3>Advertisement</h3><div class="sf-adbody"><b>${esc(ad.t)}</b> ${esc(ad.b)}</div></div>` : ''}
      ${clOn && cls.length && !wRight('classified') ? `<div class="sf-widget"><h3>Classifieds</h3><div class="sf-classified">${cls.map(c => esc(c)).join('<br><br>')}</div></div>` : ''}`
    
    RIGHT_WIDGETS = []
    if (obitsOn && ob && wRight('obit')) RIGHT_WIDGETS.push(`<div class="sf-widget"><h3>Obituaries</h3><div class="sf-obit"><b>${esc(ob.who)}</b><br><span class="dates">${esc(ob.dates)}</span><p>${esc(ob.body)}</p></div></div>`)
    if (ED_COD && ED_COD[0]) {
      const L = ED_COD[0]
      window.__LET = { title: L.title, body: L.body, img: L.img, kickOverride: 'Cash or Death · the letter', by: 'Yanker' }
      RIGHT_WIDGETS.unshift(`<div class="sf-widget sf-letter" role="button" tabindex="0" aria-label="open the letter — the card" onclick="window.SF_CARD&&SF_CARD.open(window.__LET)"><h3>Cash or Death · the letter</h3><div class="sf-obit">${L.img && localArt(L.img) ? `<img class="sf-ts-media" src="${localArt(L.img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<b>${esc(L.title)}</b><p>${esc(String(L.body || '').slice(0, 420))}${String(L.body || '').length > 420 ? '…' : ''}</p><span class="src">— Yanker, asst. ed.</span></div></div>`)
    }
    
    
    const brAll = (SEED.meditations || []).concat(SHELF.meditations || [])
    const brVid = brAll.filter(x => x && safeHref(x.link))
    const brP = brVid.length ? brVid[edPick(brVid.length)] : (brAll.length ? brAll[edPick(brAll.length)] : null)
    if (brP) { window.__BRP = { title: String(brP.title || ''), link: brP.link, kickOverride: 'Breathe' } }
    if (brP) { const yb = (/(?:v=|youtu\.be\/)([\w-]{6,20})/.exec(String(brP.link || '')) || [])[1]
      RIGHT_WIDGETS.push(`<div class="sf-widget"${safeHref(brP.link) ? ` role="button" tabindex="0" aria-label="breathe: the card plays it" onclick="window.SF_CARD&&SF_CARD.open(window.__BRP)"` : ''}><h3>Breathe</h3><div class="sf-koan">${yb ? `<img class="sf-ts-media" src="https://i.ytimg.com/vi/${yb}/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()">` : ''}${esc(String(brP.title || brP.body || '').slice(0, 300))}${safeHref(brP.link) ? `<span class="src">▶ plays in the card</span>` : ''}</div></div>`) }
    window.__BOOG = { title: 'Latter Day Boogie Woogie', img: 'art/boogie-woogie.jpg', section: 'art', kickOverride: "The Daily Canvas · the founder's wall", body: 'The Wasatch Front in four colours · one cell size everywhere · density is mix, not small. A hollow square is fenced green — same water, same colour, behind a right of way. The map can show you what land is for. It cannot show you who it is for.' }
    RIGHT_WIDGETS.unshift(`<div class="sf-widget sf-boogie" role="button" tabindex="0" aria-label="open Latter Day Boogie Woogie — the card" onclick="window.SF_CARD&&SF_CARD.open(window.__BOOG)"><h3>The Daily Canvas · the founder's wall</h3><div class="sf-obit"><img class="sf-ts-media" src="art/boogie-woogie.jpg" alt="Latter Day Boogie Woogie" loading="lazy" onerror="this.remove()"><b>Latter Day Boogie Woogie</b><p>The Wasatch Front in four colours · one cell size everywhere · density is mix, not small. The map can show you what land is for. It cannot show you who it is for.</p></div></div>`)   
    if (tsp) { window.__TSP = { title: tsp.who, body: tsp.dates + ' — ' + tsp.body, img: tsp.img, vid: tsp.vid, big: tsp.big, section: 'art', kickOverride: 'Too Soon' } }
    if (adsOn && wRight('ad')) RIGHT_WIDGETS.push(`<div class="sf-widget sf-ad${ad.act ? ' sf-ad-act' : ''}"${ad.act ? ' data-adact="' + ad.act + '" role="button" tabindex="0"' : ''}><h3>Advertisement</h3><div class="sf-adbody"><b>${esc(ad.t)}</b> ${esc(ad.b)}</div></div>`)
    if (clOn && cls.length && wRight('classified')) RIGHT_WIDGETS.push(`<div class="sf-widget"><h3>Classifieds</h3><div class="sf-classified">${cls.map(c => esc(c)).join('<br><br>')}</div></div>`)
    
    if (PAGE === 3) featureAds().forEach(w => RIGHT_WIDGETS.push(w))   
    
    
    
    const brief = left.querySelector('.sf-brief')
    const putUp = node => { if (brief && brief.parentNode) left.insertBefore(node, brief); else left.appendChild(node) }
    if (LEFT_LANES && LEFT_LANES.length) {
      const frag = document.createDocumentFragment()
      LEFT_LANES.slice(0, 18).forEach(it => {   
        if (!it) return   
        if (isArt(it)) { if (ART_DEALT.has(it.title)) return; ART_DEALT.add(it.title) }
        frag.appendChild(cell(it, { small: true }))
      })
      putUp(frag)
    }
    
    
    
    
    
    
    
    
    
    
    if (brief) {
      if (LEFT_TEXT && LEFT_TEXT.length) { LEFT_TEXT.slice(0, 12).forEach(it => { if (it.link) USED.add(it.link); brief.appendChild(cell(it, { small: true })) }) } else brief.remove()
    }
  }

  
  let NEWS_ITEMS = [], COMICS_ITEMS = [], WEIRD_ITEMS = [], SCRIPTURE_ITEMS = [], HORO = null, ONDAY = null
  
  
  
  async function loadOnDay() {
    try {
      const now = new Date()
      const r = await fetch(`https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday/events/${now.getMonth() + 1}/${now.getDate()}`)
      const j = await r.json()
      const ev = shuffle(j.events || []).slice(0, 3)   
      if (ev.length) { ONDAY = ev.map(e => ({ year: e.year, text: e.text, link: (e.pages && e.pages[0] && e.pages[0].content_urls && e.pages[0].content_urls.desktop && e.pages[0].content_urls.desktop.page) || '' })); fillLeft() }   
      
      
      
      
    } catch (_) {}
  }
  
  
  
  
  
  
  
  
  
  
  const HUBS = {
    'salt lake city': ['https://www.ksl.com/rss/news'],
    
    
    
    
    
    
    
    'long beach': ['https://lbpost.com/feed/', 'https://lbbusinessjournal.com/feed/', 'https://www.presstelegram.com/feed/'],
    
    
    
    'seal beach': ['https://lbpost.com/feed/', 'https://www.ocregister.com/feed/', 'https://www.latimes.com/local/rss2.0.xml'],
    'las vegas': ['https://www.reviewjournal.com/feed/', 'https://lasvegassun.com/feeds/headlines/'],
    'pahrump': ['https://pvtimes.com/feed/'],   
    
    'reno': ['https://thenevadaindependent.com/feed', 'https://thisisreno.com/feed/', 'https://nevadacurrent.com/feed/'],
    'carson city': ['https://thenevadaindependent.com/feed', 'https://nevadacurrent.com/feed/'],
    'sparks': ['https://thisisreno.com/feed/', 'https://thenevadaindependent.com/feed'],
    'denver': ['https://coloradosun.com/feed/', 'https://denverite.com/feed/', 'https://www.denverpost.com/feed/'],
    'new york': ['https://gothamist.com/feed'], 'new york city': ['https://gothamist.com/feed'],
    
    'los angeles': ['https://www.latimes.com/local/rss2.0.xml', 'https://www.dailynews.com/feed/'], 'chicago': ['https://blockclubchicago.org/feed/'],
    'san francisco': ['https://sfstandard.com/feed/'], 'seattle': ['https://www.seattletimes.com/feed/'],
    'london': ['https://www.standard.co.uk/rss'], 'boston': ['https://www.boston.com/feed/'],
  }
  async function proxyGrab(url) {   
    try { const r = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(url)); if (r.ok) { const t = await r.text(); if (t && t.indexOf('<item') >= 0) return t } } catch (_) {}
    const r = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(url)); if (r.ok) return r.text()
    throw new Error('down')
  }
  async function townName() {
    let town = ''
    try { const g = JSON.parse(localStorage.getItem('scroll-geo') || 'null') || JSON.parse(localStorage.getItem('geo-cache') || 'null'); town = (g && (g.town || g.name || g.city || g.label)) || '' } catch (_) {}
    town = String(town).split(',')[0].trim()
    if (town && town.length >= 2) return town
    
    try {
      const j = await (await fetch('https://ipwho.is/')).json()
      if (j && j.success && j.city) { town = String(j.city).trim(); try { setLS('scroll-geo', JSON.stringify({ town, lat: j.latitude, lon: j.longitude })) } catch (_) {} ; return town }
    } catch (_) {}
    
    if (!navigator.geolocation) return ''
    try {
      const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000, maximumAge: 36e5 }))
      const { latitude, longitude } = pos.coords
      const j = await (await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`)).json()
      town = String(j.city || j.locality || j.principalSubdivision || '').trim()
      if (town) { try { setLS('scroll-geo', JSON.stringify({ town, lat: latitude, lon: longitude })) } catch (_) {} }
      return town
    } catch (_) { return '' }
  }
  async function loadLocal() {
    
    
    
    
    const feedsRaw = localStorage.getItem('scroll-feeds')
    
    
    
    
    
    const curated = (localStorage.getItem('scroll-edition') || 'mine') === 'mine'
    if (curated && feedsRaw != null) { let f = []; try { f = JSON.parse(feedsRaw) } catch (_) {} if (Array.isArray(f) && !['ksl', 'abc4', 'deseret'].some(id => f.includes(id))) return }
    const town = await townName()
    if (!town || town.length < 2) return
    const hub = HUBS[town.toLowerCase()]
    if (!hub) return   
    
    const onId = (() => { if (feedsRaw == null) return null; let f = []; try { f = JSON.parse(feedsRaw) } catch (_) {} return Array.isArray(f) ? f : [] })()
    const hubOn = onId ? hub.filter(url => { const h = (url.split('/')[2] || '').replace(/^www\./, '').split('.')[0]; return onId.includes(h) }) : hub
    if (!hubOn.length) return
    const out = []
    await Promise.allSettled(hubOn.map(async url => {
      try {
        const xml = await proxyGrab(url)
        const doc = new DOMParser().parseFromString(xml, 'text/xml')
        let host = 'local'; try { host = new URL(url).host.replace(/^www\./, '') } catch (_) {}
        const srcName = host.split('.')[0].toUpperCase()   
        Array.from(doc.querySelectorAll('item')).slice(0, 16).forEach(it => {
          const g2 = t => (it.querySelector(t) && it.querySelector(t).textContent) || ''
          const title = g2('title').trim(), link = g2('link').trim()
          if (!title || !link || wireBadTitle(title)) return
          let img = '', best = 0
          
          
          
          ;['thumbnail', 'content'].forEach(tag => Array.from(it.getElementsByTagNameNS('*', tag)).forEach(m => { const u = (m.getAttribute && (m.getAttribute('url') || m.getAttribute('href'))) || ''; const w = parseInt(m.getAttribute('width'), 10) || 1; if (u && /\.(jpe?g|png|webp)/i.test(u) && w >= best) { img = u; best = w } }))
          const enc = it.querySelector('enclosure'); if (!img && enc && /image/i.test(enc.getAttribute('type') || '')) img = enc.getAttribute('url') || ''
          if (!img) { const m = /<img[^>]+src=['"]([^'"]+)['"]/i.exec(g2('description') || ''); if (m && !/pixel|1x1|track/i.test(m[1])) img = m[1] }
          out.push({ title, link, desc: g2('description').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300), img, src: srcName, section: 'town', ts: Date.parse(g2('pubDate')) || Date.now() })
        })
      } catch (_) {}
    }))
    if (out.length) { NEWS_ITEMS = NEWS_ITEMS.concat(out); PAGES_CACHE = {}; if (!PRESS_SET) pressRun() }   
  }
  
  
  
  
  let _rebalT = 0
  function scheduleRebalance() { clearTimeout(_rebalT); if (PAGE === 4) return; _rebalT = setTimeout(rebalanceRails, 850) }
  function rebalanceRails() {
    if (!center || !right || PAGE === 4) return
    const target = center.offsetHeight; if (!target) return
    const TH = 110, widgetFloor = RIGHT_WIDGETS.length
    let guard = 0
    while (right.offsetHeight - target > TH && right.children.length > widgetFloor && guard++ < 40) { right.removeChild(right.lastElementChild); if (rCur > 0) rCur-- }
    for (; rCur < RIGHT.length && target - right.offsetHeight > TH; rCur++) {
      const it = RIGHT[rCur]; if (!it) continue
      if (isArt(it)) { if (ART_DEALT.has(it.title)) continue; ART_DEALT.add(it.title) }
      if (it.link) USED.add(it.link); right.appendChild(cell(it, { small: true }))
    }
  }
  
  
  
  
  
  
  
  let LOWRES = {}
  try { sessionStorage.removeItem('sf-lowres') } catch (_) {}
  let CENTER = [], RIGHT = [], LEFT_TEXT = [], LEFT_LANES = [], VIDEO_ITEMS = [], FUNNY_ITEMS = [], cCur = 0, rCur = 0, moreEl, funnyEl
  let ED_COD = []   
  let ED_ART = []   
                    
                    
  let GROW_LANE_R = [], GROW_LANE_L = []   
  
  
  
  
  
  let PAGE = 1, PAGES_CACHE = {}, USED = new Set(), OPENED = new Set([1])   
  const PAGE_NAMES = { 1: 'FRONT PAGE', 2: 'THE TOWN', 3: 'THE WORLD', 4: 'THE FUNNY PAGES', 5: 'THE COLOPHON', 6: 'PORT SIDE U' }   
  
  
  
  
  const STOP = new Set('the a an of to in on for and or but with from into over after amid about as at by is are was were be been being this that these those it its your you our their his her they them he she we us has have had will would can could says said report reports new more most vs than then now'.split(' '))
  const titleKey = t => String(t || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 3 && !STOP.has(w))
  function jac(a, b) { const B = new Set(b); if (!a.length || !b.length) return 0; let i = 0; a.forEach(x => { if (B.has(x)) i++ }); return i / (a.length + b.length - i) }
  function dedupe(items) {
    if (localStorage.getItem('scroll-dedup') === 'off') return items
    
    
    
    
    const df = {}
    items.forEach(it => { const seen = {}; titleKey(it.title).forEach(t => { if (!seen[t]) { seen[t] = 1; df[t] = (df[t] || 0) + 1 } }) })
    const distinct = k => k.filter(t => t.length >= 5 && df[t] <= 3)
    const out = [], keys = [], dkeys = []
    items.forEach(it => {
      const k = titleKey(it.title), dk = distinct(k)
      if (k.length >= 3) {                                   
        for (let j = 0; j < out.length; j++) {
          const shared = dk.filter(t => dkeys[j].indexOf(t) >= 0).length
          if (jac(k, keys[j]) >= 0.6 || shared >= 2) {       
            const o = out[j]
            if (it.src && it.src !== o.src) { (o.also || (o.also = [])); if (o.also.indexOf(it.src) < 0) o.also.push(it.src) }
            return
          }
        }
      }
      out.push(it); keys.push(k); dkeys.push(dk)
    })
    return out
  }
  
  
  
  
  
  
  function srcBlocked() { try { const a = JSON.parse(localStorage.getItem('scroll-src-block') || '[]'); return Array.isArray(a) ? a.map(s => String(s).toLowerCase().trim()).filter(Boolean) : [] } catch (_) { return [] } }
  function muteFilter(items) {
    let words = []; try { words = JSON.parse(localStorage.getItem('scroll-mute') || '[]') } catch (_) {}
    const block = srcBlocked()
    const low = (Array.isArray(words) ? words : []).map(w => String(w).toLowerCase().trim()).filter(Boolean)
    if (!low.length && !block.length) return items
    return items.filter(it => {
      if (block.length && it.src && block.includes(String(it.src).toLowerCase().trim())) return false   
      if (!low.length) return true
      const t = (String(it.title || '') + ' ' + String(it.body || '')).toLowerCase(); return !low.some(w => t.includes(w))
    })
  }
  
  
  
  let ART_ITEMS = []
  
  
  
  
  
  
  const setLS = (k, v) => { try { if (localStorage.getItem(k) !== v) localStorage.setItem(k, v) } catch (_) {} }
  
  
  
  
  
  
  
  
  
  function publishHanging(items) { try { const v = JSON.stringify(items.map(a => ({ t: a.title, s: a.src }))); if (localStorage.getItem('scroll-canvas-hanging') !== v) localStorage.setItem('scroll-canvas-hanging', v) } catch (_) {} }
  async function loadArt() {
    if (localStorage.getItem('scroll-canvas') === 'off') { ART_ITEMS = []; publishHanging([]); return }
    const musOn2 = m => { try { const raw = localStorage.getItem('scroll-canvas-museums'); if (raw == null) return true; const a = JSON.parse(raw); return !Array.isArray(a) || a.includes(m) } catch (_) { return true } }
    try {
      
      
      
      
      
      
      const ARTISTS = ['Van Gogh', 'Monet', 'Rembrandt', 'Vermeer', 'Caravaggio', 'Goya', 'Dürer',
        'Botticelli', 'Bruegel', 'Hokusai', 'Klimt', 'Schiele', 'Mucha', 'William Morris', 'Turner',
        'Michelangelo', 'Leonardo da Vinci', 'Frank Lloyd Wright', "Georgia O'Keeffe", 'Picasso',
        'Cézanne', 'Degas', 'whistler', 'Mondrian', 'Kandinsky', 'Paul Klee']
      const MOVEMENTS = ['art nouveau', 'Impressionism', 'Expressionism', 'Cubism', 'abstract', 'Surrealism', 'De Stijl', 'architecture']
      const PERIODS = ['Renaissance', 'Baroque', 'Romanticism', 'old masters']
      const TASTE = ARTISTS.concat(MOVEMENTS, PERIODS)
      const day = Math.floor(Date.now() / 864e5)
      
      let tOn = null; try { const raw = localStorage.getItem('scroll-canvas-taste'); if (raw != null) tOn = JSON.parse(raw) } catch (_) {}
      const pool = (Array.isArray(tOn) && tOn.length) ? TASTE.filter(t => tOn.includes(t)) : TASTE
      const q2 = pool[edPick(pool.length)]
      
      
      
      const mapAic = a => ({
        title: a.title || 'Untitled',
        body: [(a.artist_display || '').split('\n')[0], a.date_display, a.medium_display, a.place_of_origin]
          .filter(Boolean).join(' · ') + (a.credit_line ? ' — ' + a.credit_line : ''),
        img: 'https://www.artic.edu/iiif/2/' + a.image_id + '/full/843,/0/default.jpg',
        link: 'https://www.artic.edu/artworks/' + a.id, src: 'Art Institute of Chicago', linkout: true,
        section: 'art', kickOverride: 'THE DAILY CANVAS · from the wires', ts: Date.now(),
        _painty: /paint|print|drawing|watercolor|pastel|photograph|sculpt|relief|bronze|marble|statue|figure/i.test(a.artwork_type_title || ''),   
      })
      const mapCle = a => ({
        title: a.title || 'Untitled',
        body: [(((a.creators || [])[0] || {}).description), a.creation_date, a.technique].filter(Boolean).join(' · '),
        img: a.images.web.url, link: a.url || '', src: 'Cleveland Museum of Art', linkout: true,
        section: 'art', kickOverride: 'THE DAILY CANVAS · from the wires', ts: Date.now(),
        _painty: /painting|print|drawing|watercolor|sculpt|relief|bronze|marble|statue/i.test(a.type || ''),
      })
      
      
      
      
      
      
      
      
      
      
      
      
      const hauls = []
      if (ED_ART.length) {
        hauls.push.apply(hauls, ED_ART.map(a => Object.assign({ ts: Date.now(), _painty: true }, a)))
      } else {
        const jobs = []
        if (musOn2('aic')) jobs.push(grabJSON('https://api.artic.edu/api/v1/artworks/search?q=' + encodeURIComponent(q2) + '&query[term][is_public_domain]=true&limit=12&fields=id,title,artist_display,date_display,medium_display,place_of_origin,credit_line,image_id,is_public_domain,artwork_type_title')
          .then(r => ((r && r.data) || []).filter(a => a.is_public_domain && a.image_id).map(mapAic)))
        if (musOn2('cleveland')) jobs.push(grabJSON('https://openaccess-api.clevelandart.org/api/artworks/?q=' + encodeURIComponent(q2) + '&cc0=1&has_image=1&limit=12')
          .then(r => ((r && r.data) || []).filter(a => a.images && a.images.web && a.images.web.url).map(mapCle)))
        ;(await Promise.allSettled(jobs)).forEach(r2 => { if (r2.status === 'fulfilled' && Array.isArray(r2.value)) hauls.push.apply(hauls, r2.value) })
      }
      
      
      
      
      const arty = hauls.filter(x => x._painty)
      
      
      
      
      
      
      
      
      
      
      
      
      
      const tagArt = a => Object.assign({ section: 'art' }, a)
      const own1B = (SEED.art || []).filter(a => a.by === '$1B').map(tagArt)
      const moving1B = own1B.filter(a => a.embed || a.vid)
      const still1B = own1B.filter(a => !(a.embed || a.vid))
      const masters = (SEED.art || []).filter(a => a.by && a.by !== '$1B').map(tagArt)
      const wire = shuffle(arty)
      
      
      
      
      
      const artPin = new Set((J('scroll-pin', {}) || {}).art || [])
      const pinnedArt = (SEED.art || []).filter(a => artPin.has(laneKey({ title: a.title }))).map(tagArt)
      ART_ITEMS = pinnedArt.concat(moving1B, still1B, wire.slice(0, 4), shuffle(masters).slice(0, wire.length < 2 ? 4 : 2))   
      { const seen = new Set(); ART_ITEMS = ART_ITEMS.filter(a => { const k = laneKey({ title: a.title }); if (!k || seen.has(k)) return false; seen.add(k); return true }) }   
      
      if (musOn2('nasa')) try {
        const SKY = ['nebula', 'galaxy', 'earth from orbit', 'the moon', 'mars', 'saturn', 'aurora', 'jupiter']
        const n = await grabJSON('https://images-api.nasa.gov/search?q=' + encodeURIComponent(SKY[edPick(SKY.length)]) + '&media_type=image&page_size=10')
        
        
        const notSky = s => /celebrat|festival|ceremon|visit|crowd|\bevent\b|employee|administrator|meeting|conference|award|anniversary|\bteam\b|group photo|pennsylvania|ribbon|booth|expo|parade|volunteer|students?\b|children|family|festiv/i.test(s)
        const cand = (((n || {}).collection || {}).items || []).filter(x => x.links && x.links[0] && x.links[0].href && x.data && x.data[0] && !notSky((x.data[0].title || '') + ' ' + (x.data[0].description || '')))
        const sky = cand.length ? cand[edPick(cand.length)] : null
        if (sky) ART_ITEMS.push({
          title: sky.data[0].title || 'the sky above', body: String(sky.data[0].description || '').replace(/<[^>]*>/g, ' ').slice(0, 220),
          img: sky.links[0].href, link: 'https://images.nasa.gov/details/' + encodeURIComponent(sky.data[0].nasa_id || ''),
          src: 'NASA', linkout: true, section: 'art', kickOverride: 'THE DAILY CANVAS · the sky above', ts: Date.now(),
        })
      } catch (_) {}
      
      
      
      const coff = pruneOff('canvas')
      
      
      if (musOn2('ozhunga')) {
        const MINE = [
          { title: 'Starry', img: 'art/mine-starry.jpg' },
          { title: 'The Canyon', img: 'art/mine-canyon.jpg' },
          { title: 'The Basin', img: 'art/mine-basin.jpg' },
        ]
        
        
        
        
        
        
        const mine = MINE[edPick(MINE.length)]
        ART_ITEMS.push({ title: mine.title, img: mine.img, body: 'from the founder’s own hand', src: 'ozhunga', section: 'art', linkout: true, kickOverride: 'THE DAILY CANVAS · the founder’s wall', ts: Date.now() })
      }
      ART_ITEMS = ART_ITEMS.filter(a => coff.indexOf(laneKey({ title: a.title })) < 0)
      
      
      
      const roster = (SEED.art || []).concat(arty || [], ART_ITEMS.filter(a => a.src === 'NASA')), rseen = new Set()
      publishHanging(roster.filter(a => { const k = laneKey({ title: a.title }); if (!k || rseen.has(k)) return false; rseen.add(k); return true }))
      
      
      
      
      
      
      
      
      
      if (PRESS_SET) { renderPage(); applyPlate() } else pressRun()
    } catch (e) { ART_ITEMS = [] }
  }
  
  
  
  const wireBadTitle = t => { t = String(t || '').trim(); return !t || /^https?:\/\//i.test(t) || (t.length > 35 && !/\s/.test(t)) }
  function classify() {
    const pic = it => !!picSrc(it.img)
    const all = dedupe(muteFilter(NEWS_ITEMS.filter(n => !wireBadTitle(n.title))))
    const WEIRD_SHOW = muteFilter(WEIRD_ITEMS)
    
    const view = (() => { try { return localStorage.getItem('scroll-view') || 'both' } catch (_) { return 'both' } })()
    const vids = all.filter(n => n.section === 'video')
    
    
    if (view === 'video') {
      VIDEO_ITEMS = []; CENTER = vids
      LEFT_LANES = []; LEFT_TEXT = []; RIGHT = []
      return
    }
    
    
    
    
    
    
    VIDEO_ITEMS = []
    const vidWeave = (view === 'both') ? vids : []
    let news = all.filter(n => n.section !== 'video')
    
    
    
    
    const funnyLane = (SEED.funny || []).concat(customFor('funny')).map(it => Object.assign({ lane: 'funny' }, it))
    
    
    
    const bySrc = arr => { const g = {}, ord = []; arr.forEach(x => { const s = x.src || '?'; if (!g[s]) { g[s] = []; ord.push(s) } g[s].push(x) }); const o = []; let more = true; while (more) { more = false; ord.forEach(s => { if (g[s].length) { o.push(g[s].shift()); more = true } }) } return o }
    const seenC = new Set()   
    FUNNY_ITEMS = bySrc(COMICS_ITEMS.filter(c => { const k = (c && (c.link || c.title)) || ''; if (!k || seenC.has(k)) return false; seenC.add(k); return true }))
    
    
    let BOOST = []; try { BOOST = JSON.parse(localStorage.getItem('scroll-boost') || '[]') } catch (_) {}
    const boosted = it => { if (!BOOST.length) return 0; const hay = ((it.title || '') + ' ' + (it.desc || it.body || '')).toLowerCase(); return BOOST.some(w => hay.includes(w)) ? 1 : 0 }
    const boostSort = arr => BOOST.length ? arr.map((x, i) => [boosted(x), i, x]).sort((a, b) => (b[0] - a[0]) || (a[1] - b[1])).map(x => x[2]) : arr
    const demoted = () => false   
    const allPic = news.filter(pic).filter(n => !demoted(n)).concat(WEIRD_SHOW.filter(pic).filter(n => !demoted(n)))
    
    
    
    const railShare = i => i % 2 === 1   
    
    
    
    
    
    
    const CENTER_FLOOR = 8
    const picCenter = allPic.filter((_, i) => !railShare(i))
    const picRail = allPic.filter((_, i) => railShare(i))
    const textNews = shuffle(news.filter(n => !pic(n) || demoted(n)).concat(WEIRD_SHOW.filter(w => !pic(w) || demoted(w))))
    const topUp = textNews.slice(0, Math.max(0, CENTER_FLOOR - picCenter.length))   
    const centerPic = boostSort(picCenter.concat(topUp))
    const side = boostSort(shuffle(picRail.concat(textNews.slice(topUp.length))))
    
    
    
    
    
    const DEFAULT_LEFT = ['koan', 'wei', 'advice', 'fact']
    const sideOf = id => { const m = J('scroll-lane-side', {}); if (m && m[id]) return m[id] === 'left' ? 'left' : 'right'; return DEFAULT_LEFT.includes(id) ? 'left' : 'right' }
    
    
    
    
    
    const scripture = lanesOn().includes('spirit')
      ? SCRIPTURE_ITEMS.map(s => Object.assign({}, s, { lane: 'spirit', kickOverride: s.src }))
      : []
    
    
    
    
    
    
    const jokesInRiver = lanesOn().includes('funny') ? funnyLane : []
    const laneAll = laneCards().filter(c => c.lane !== 'funny').concat(scripture).concat(jokesInRiver)
    const guests = [], lanes = []
    laneAll.forEach(it => {
      const isVid = /^\s*(?:▶|\u25B6)/.test(it.title || '')
      
      
      
      if (pic(it) && !isVid && it.lane === 'koan' && guests.length < 1) guests.push(it); else lanes.push(it)   
    })
    
    
    
    
    
    
    
    
    const FAMILY = { koan: 'zen', wei: 'zen', meditations: 'zen', quote: 'lit', poem: 'lit' }
    const famOf = it => FAMILY[it.lane] || it.lane || it.section || 'news'
    function spread(arr) {
      const pool2 = arr.slice(), out2 = []
      while (pool2.length) {
        let idx = 0
        if (out2.length) {
          const prev = famOf(out2[out2.length - 1])
          idx = pool2.findIndex(x => famOf(x) !== prev)
          if (idx < 0) idx = 0
        }
        out2.push(pool2.splice(idx, 1)[0])
      }
      return out2
    }
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    const voiceKey = it => {
      const long = String(it.body || '').length > 180 ? '|L' : '|S'
      
      
      
      if (ATTRIB_LANES.has(it.lane)) { const cat = it.by || bylineOf(it) || it.src || String(it.title || '').slice(0, 16); return it.lane + '|' + cat + long }
      const path = it.p || it.path; if (path) return it.lane + '|' + path + long   
      return it.lane + '|' + laneKey(it) + long                                    
    }
    
    
    
    function byLaneRR(arr) {
      const g = {}, order = []
      arr.forEach(x => { const l = x.lane || x.section || '?'; if (!g[l]) { g[l] = []; order.push(l) } g[l].push(x) })
      const out2 = []; let more = true
      while (more) { more = false; order.forEach(l => { if (g[l].length) { out2.push(g[l].shift()); more = true } }) }
      return out2
    }
    
    
    
    
    
    
    
    
    
    function weave(arr) {
      const fam = {}, famOrder = []
      arr.forEach(x => {
        const f = famOf(x); if (!fam[f]) { fam[f] = { lanes: {}, order: [] }; famOrder.push(f) }
        const g = fam[f], l = x.lane || '?'; if (!g.lanes[l]) { g.lanes[l] = []; g.order.push(l) } g.lanes[l].push(x)
      })
      const q = {}   
      famOrder.forEach(f => { const g = fam[f], out = []; let more = true; while (more) { more = false; g.order.forEach(l => { if (g.lanes[l].length) { out.push(g.lanes[l].shift()); more = true } }) } q[f] = out })
      const out2 = []; let total = famOrder.reduce((s, f) => s + q[f].length, 0), prevFam = null
      while (total > 0) {
        let pick = null, best = 0
        
        
        
        famOrder.forEach(f => { if (f !== prevFam && q[f].length > best) { best = q[f].length; pick = f } })
        if (pick == null) famOrder.forEach(f => { if (q[f].length) pick = f })   
        if (pick == null) break                                                  
        out2.push(q[pick].shift()); prevFam = pick; total--
      }
      return out2
    }
    
    
    
    
    
    
    const rightLanes = spread(byLaneRR(lanes.filter(c => sideOf(c.lane) !== 'left')))
    LEFT_LANES = spread(byLaneRR(lanes.filter(c => sideOf(c.lane) === 'left')))
    
    
    
    
    
    
    
    const centerMix = centerPic.slice(0, 3)   
    const artFav = ART_ITEMS.filter(a => /favorites/.test(a.kickOverride || '')), artDay = ART_ITEMS.filter(a => !/favorites/.test(a.kickOverride || ''))
    const shipCut = artDay.findIndex(a => /Shipping Monthly/i.test(a && a.title || ''))
    const frontArt = shipCut >= 0 ? artDay.slice(0, shipCut + 1) : artDay.slice(0, 5)   
    frontArt.forEach((a, i) => centerMix.splice(Math.min(2 + i * 5, centerMix.length), 0, a))   
    artFav.forEach((a, i) => centerMix.splice(Math.min(6 + i * 8, centerMix.length), 0, a))   
    
    guests.forEach((g, i) => centerMix.splice(Math.min(2 + i * 3, centerMix.length), 0, g))
    vidWeave.slice(0, 8).forEach((v, i) => centerMix.splice(Math.min(1 + i * 4, centerMix.length), 0, v))   
    
    
    
    CENTER = centerMix.length ? centerMix : (rightLanes.length ? rightLanes : lanes)   
    
    
    
    
    
    
    
    
    LEFT_TEXT = side.filter((_, i) => i % 3 === 0)
    
    
    
    
    const sideR = shuffle(side.filter((_, i) => i % 3 !== 0)), L2 = rightLanes.slice()
    RIGHT = []
    while (L2.length || sideR.length) {
      if (L2.length) RIGHT.push(L2.shift())
      if (sideR.length) RIGHT.push(sideR.shift())
    }
    RIGHT = RIGHT.slice(0, 90)   
    
    
    
    
    
    
    GROW_LANE_R = rightLanes.slice(48)
    GROW_LANE_L = (LEFT_LANES || []).slice(18)
    
    
    let dock = null; try { dock = localStorage.getItem('scroll-newsie-dock') } catch (_) {}
    if (dock) {
      LEFT_TEXT = LEFT_TEXT.slice(0, 6)
      const keep = [], wire = []
      RIGHT.forEach(it => (it.lane ? keep : wire).push(it))
      RIGHT = keep.concat(wire).slice(0, 10)
    }
  }
  function fillCenter(reset) {
    if (reset) { center.innerHTML = ''; cCur = 0 }
    if (!CENTER.length) {
      let view = 'both'; try { view = localStorage.getItem('scroll-view') || 'both' } catch (_) {}
      const surfMode = (() => { try { return localStorage.getItem('scroll-surf') != null } catch (_) { return false } })()
      const msg = surfMode
        ? 'the board is waxed — type in the masthead search and surf the open sea. every wave opens clean through the Portal checkpoint, teleport standing by.'
        : view === 'video'
          ? 'no video came through — check the <b>videos</b> master is on, or switch back to <b>both</b>.'
          : 'the wire is quiet — open the gear and pick a few feeds.'
      center.innerHTML = `<div class="sf-empty">${msg}</div>`
      if (PAGE > 1) pageFoot()   
      return
    }
    
    
    for (; cCur < CENTER.length; cCur++) {
      const it = CENTER[cCur]
      if (!it) continue
      if (isArt(it)) { if (ART_DEALT.has(it.title)) continue; ART_DEALT.add(it.title) }
      if (it.link) USED.add(it.link)
      const c = cell(it, { big: true, drag: true })
      if (funnyEl && funnyEl.parentNode === center) center.insertBefore(c, funnyEl); else center.appendChild(c)
    }
    pageFoot()
  }
  let ART_DEALT = new Set()   
  const isArt = it => !!it && (it.section === 'art' || it.lane === 'art')   
  let RIGHT_WIDGETS = []
  function fillRight(reset) {
    if (reset) { right.innerHTML = RIGHT_WIDGETS.join(''); rCur = 0 }
    if (!RIGHT.length) return
    
    
    for (; rCur < RIGHT.length && rCur < 48; rCur++) {   
      const it = RIGHT[rCur]
      if (!it) continue
      if (isArt(it)) { if (ART_DEALT.has(it.title)) continue; ART_DEALT.add(it.title) }
      if (it.link) USED.add(it.link)
      right.appendChild(cell(it, { small: true }))
    }
  }
  
  
  function fillNewsreel() {
    const old = center.querySelector('.sf-newsreel'); if (old) old.remove()
    if (!VIDEO_ITEMS.length) return
    const box = document.createElement('section'); box.className = 'sf-newsreel'
    box.innerHTML = '<h3 class="sf-newsreel-h">The Newsreel<span> · plays in your browser</span></h3>'
    const grid = document.createElement('div'); grid.className = 'sf-newsreel-grid'
    VIDEO_ITEMS.slice(0, 8).forEach(it => grid.appendChild(cell(it, {})))   
    box.appendChild(grid); center.insertBefore(box, center.firstChild)
  }
  
  
  
  function fillFunnyPages() {
    const old = center.querySelector('.sf-funnypages'); if (old) old.remove()
    funnyEl = null
    if (!FUNNY_ITEMS.length) return
    let view = 'both'; try { view = localStorage.getItem('scroll-view') || 'both' } catch (_) {}
    if (view === 'video') return
    const box = document.createElement('section'); box.className = 'sf-funnypages'
    box.innerHTML = '<h3 class="sf-funnypages-h">The Funny Pages<span> · comics &amp; the funnies</span></h3>'
    const grid = document.createElement('div'); grid.className = 'sf-funnypages-grid'
    FUNNY_ITEMS.forEach(it => grid.appendChild(cell(it, { small: true })))
    box.appendChild(grid)
    if (moreEl && moreEl.parentNode === center) center.insertBefore(box, moreEl); else center.appendChild(box)
    funnyEl = box
  }
  
  
  
  
  
  function pageFoot() {
    if (moreEl) moreEl.remove()
    const secHas = s => NEWS_ITEMS.some(x => x.section === s && !wireBadTitle(x.title))
    const pageHas = n => n === 5 ? true               
      : n === 4 ? true                                 
      : n === 6 ? true                                 
      : n === 2 ? (secHas('town') || secHas('local') || secHas('us') || secHas('rag'))
      : n === 3 ? (secHas('world') || secHas('tech') || secHas('good')) : false
    
    
    
    
    
    moreEl = document.createElement('div'); moreEl.className = 'sf-menu'
    const pick = (n, cls) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sf-more' + (cls ? ' ' + cls : '')
      b.textContent = PAGE_NAMES[n] + ' ↓'
      b.setAttribute('aria-label', 'open ' + PAGE_NAMES[n].toLowerCase() + ' below')
      b.addEventListener('click', () => growPage(n)); return b
    }
    const content = [2, 3, 4, 6].filter(n => !OPENED.has(n) && pageHas(n))
    if (content.length) {
      const lab = document.createElement('div'); lab.className = 'sf-menu-lab'; lab.textContent = 'read next — your pick'
      moreEl.appendChild(lab)
      content.forEach(n => moreEl.appendChild(pick(n)))
      const gear = document.createElement('button'); gear.type = 'button'; gear.className = 'sf-more sf-menu-gear'
      gear.textContent = 'or compose your own ⚙'
      gear.setAttribute('aria-label', 'open the gear to compose your own edition')
      gear.addEventListener('click', () => { location.href = 'scroll-settings.html' })
      moreEl.appendChild(gear)
    } else if (!OPENED.has(5)) {
      const b = pick(5, 'sf-menu-close'); b.textContent = 'THE COLOPHON — the crate, then grass ↓'
      b.setAttribute('aria-label', 'open the colophon — the crate dump and the exit')
      moreEl.appendChild(b)
    } else {
      const top = document.createElement('button'); top.type = 'button'; top.className = 'sf-more'
      top.textContent = '↺ back to the top'
      top.setAttribute('aria-label', 'back to the top of the paper')
      top.addEventListener('click', () => { try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch (_) { window.scrollTo(0, 0) } })
      moreEl.appendChild(top)
    }
    center.appendChild(moreEl)
  }
  
  
  
  function renderPSU() {
    if (!(window.SF_PSU && window.SF_PSU.shelf)) { center.appendChild(cell({ title: 'Port Side U', body: 'the faculty is still loading — reload the paper.', lane: 'found' }, { big: true })); return }
    const kickOf = k => k === 'real' ? 'PSU · A REAL MAJOR' : k === 'track' ? 'PSU · A SPECIAL TRACK' : 'PSU · THE NEW FACULTY'
    window.SF_PSU.shelf().forEach(m => {
      const art = document.createElement('article'); art.className = 'sf-card sf-psu-major'
      let h = '<div class="sf-kick">' + kickOf(m.kind) + '</div><h2 class="sf-title">' + esc(m.name) + '</h2>'
      if (m.blurb) h += '<div class="sf-dek-txt">' + esc(m.blurb) + '</div>'
      else if (m.tag) h += '<div class="sf-dek-txt">' + esc(m.tag) + '</div>'
      h += '<ul class="sf-psu-courses">' + (m.courses || []).map(cc => '<li><a href="#" class="sf-psu-course">' + esc(cc.t) + (cc.p ? ' · <span class="sf-psu-prov">' + esc(cc.p) + '</span>' : '') + '</a></li>').join('') + '</ul>'
      art.innerHTML = h
      const links = art.querySelectorAll('.sf-psu-course')
      ;(m.courses || []).forEach((cc, i) => { const a = links[i]; if (!a) return
        a.addEventListener('click', e => {
          e.preventDefault()
          if (cc.url && /^https?:/i.test(cc.url)) openOut(cc.url)   
        })
      })
      const b = document.createElement('div'); b.className = 'sf-block'; b.appendChild(art); center.appendChild(b)
    })
  }
  
  function growPage(n) {
    if (moreEl) moreEl.remove()
    PAGE = n; OPENED.add(n)
    const div = document.createElement('div'); div.className = 'sf-page-div'
    div.innerHTML = `<span>${esc(PAGE_NAMES[n] || ('PAGE ' + n))}</span>`
    center.appendChild(div)
    if (n === 5) { appendColophon(); pageFoot(); div.scrollIntoView({ behavior: 'smooth', block: 'start' }); return }
    if (n === 6) { renderPSU(); pageFoot(); div.scrollIntoView({ behavior: 'smooth', block: 'start' }); return }   
    if (n === 4) { fillFunnyPage(); pageFoot(); div.scrollIntoView({ behavior: 'smooth', block: 'start' }); return }   
    classifyPage(n)   
    CENTER.forEach(it => {
      if (!it) return
      if (isArt(it)) { if (ART_DEALT.has(it.title)) return; ART_DEALT.add(it.title) }
      if (it.link) USED.add(it.link)
      center.appendChild(cell(it, { big: true, drag: true }))
    })
    
    const railDeal = (host, node) => { if (!node) return; if (isArt(node)) { if (ART_DEALT.has(node.title)) return; ART_DEALT.add(node.title) } if (node.link) USED.add(node.link); host.appendChild(cell(node, { small: true })) }
    GROW_LANE_R.splice(0, 6).concat(RIGHT).forEach(it => railDeal(right, it))
    GROW_LANE_L.splice(0, 4).concat(LEFT_TEXT).forEach(it => railDeal(left, it))
    pageFoot()
    div.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  
  
  
  
  function fillFunnyPage() {
    const comics = (COMICS_ITEMS || []).map(c => Object.assign({ section: 'comics', kind: 'comic', linkout: true }, c))
    
    
    
    
    const cod = []
    const jokes = (SEED.funny || []).concat(SHELF.funny || [], customFor('funny')).map(x => Object.assign({ lane: 'funny' }, x))
    const mix = [], m = Math.max(comics.length, cod.length, jokes.length)
    for (let i = 0; i < m; i++) { if (comics[i]) mix.push(comics[i]); if (cod[i]) mix.push(cod[i]); if (jokes[i]) mix.push(jokes[i]) }   
    const seen = new Set()
    mix.forEach(it => { if (!it) return; const k = laneKey(it); if (seen.has(k)) return; seen.add(k); if (isArt(it)) { if (ART_DEALT.has(it.title)) return; ART_DEALT.add(it.title) } if (it.link) USED.add(it.link); center.appendChild(cell(it, { big: true, drag: true })) })
    
    const obitOf = o => { const t = String(o.title || ''); const mm = /^(.*?)\s*·\s*(B\.[\s\S]*)$/.exec(t); return mm ? { who: mm[1].trim(), dates: mm[2].trim(), body: o.body || '' } : { who: o.who || t, dates: o.dates || '', body: o.body || '' } }
    const gags = []
      .concat(OBITS.concat((SHELF.obit || []).map(obitOf), customFor('obit').map(obitOf)).map(o => ({ lane: 'obit', kickOverride: 'OBITUARIES', title: o.who, body: (o.dates ? o.dates + ' · ' : '') + (o.body || '') })))
      .concat(TOOSOON.map(o => ({ lane: 'toosoon', kickOverride: 'TOO SOON', title: o.who, body: (o.dates ? o.dates + ' · ' : '') + (o.body || '') })))
      .concat(CLASSIFIEDS_SEED.concat((SHELF.classified || []).map(c => c.title || c.body || ''), customFor('classified').map(c => c.title || '')).filter(Boolean).map(c => ({ lane: 'classified', kickOverride: 'CLASSIFIEDS', title: String(c) })))
    gags.forEach((g, i) => (i % 2 === 0 ? left : right).appendChild(cell(g, { small: true })))
  }

  
  
  
  function classifyPage(n) {
    VIDEO_ITEMS = []; FUNNY_ITEMS = []
    
    
    
    const pool = dedupe(muteFilter(NEWS_ITEMS.filter(n => !wireBadTitle(n.title)))).filter(x => x.section !== 'video')
    const notUsed = x => !(x.link && USED.has(x.link))
    if (n === 4) { CENTER = pool.filter(notUsed); LEFT_LANES = []; LEFT_TEXT = []; RIGHT = []; return }   
    
    const mine = n === 2 ? pool.filter(x => x.section === 'town' || x.section === 'local' || x.section === 'us' || x.section === 'rag') : pool.filter(x => x.section === 'world' || x.section === 'tech' || x.section === 'good')
    
    
    if (n === 2) { const LR = { town: 0, local: 0, rag: 2, us: 3 }; mine.sort((a, b) => ((LR[a.section] == null ? 5 : LR[a.section]) - (LR[b.section] == null ? 5 : LR[b.section])) || ((b.ts || 0) - (a.ts || 0))) }
    const pic = it => !!picSrc(it.img)   
    
    
    
    
    const withPic = mine.filter(pic).sort((a, b) => (notUsed(b) ? 1 : 0) - (notUsed(a) ? 1 : 0))
    const noPic = mine.filter(x => !pic(x) && notUsed(x))
    
    
    
    
    const ordered = withPic.concat(noPic)
    CENTER = ordered.filter((_, i) => i % 3 !== 2)
    const side = shuffle(ordered.filter((_, i) => i % 3 === 2))
    LEFT_LANES = []
    LEFT_TEXT = side.slice(0, 6)    
    RIGHT = side.slice(6)           
  }

  
  
  function featureAds() {
    const on = lanesOn()
    const CAT = [
      ['quote', 'The Commonplace Book', 'a line worth keeping, every few screens. the readers who kept notebooks were onto something.'],
      ['poem', 'The Poetry Corner', 'short verse between the columns — the news breathes better with meter in it.'],
      ['fact', 'The Almanac', 'one true thing at a time. no takes, just the fact, sourced.'],
      ['advice', 'The Advice Column', 'old advice that still works, dealt gently.'],
      ['exercise', 'The Gym Card', 'ninety-second spines to full sessions. the only fee is starting.'],
      ['meditations', 'The Sit', 'guided stillness in card form — the anti-doomscroll, concentrated.'],
      ['spirit', 'The Spirit Shelf', 'every tradition on one shelf, sources named. scripture to freethought.'],
      ['learn', 'The Night School', 'real lessons, tailored to what you type.'],
    ]
    return CAT.filter(c => !on.includes(c[0])).slice(0, 4).map(c =>
      `<div class="sf-widget sf-ad sf-ad-act" data-adact="gear" role="button" tabindex="0" aria-label="advertisement: ${esc(c[1])} — opens the settings"><h3>Advertisement</h3><div class="sf-adbody"><b>${esc(c[1])}.</b> ${esc(c[2])} <i>it lives in the gear.</i></div></div>`)
  }

  
  
  function appendColophon() {
    const feedsOn = J('scroll-feeds', ['bbc', 'aljazeera', 'cnn', 'npr', 'guardian'])   
    const on = lanesOn()
    let pressed = ''
    try { const ed = JSON.parse(localStorage.getItem('sf-edition') || 'null'); if (ed && ed.ts) pressed = new Date(ed.ts).toLocaleString() } catch (_) {}
    const sec = document.createElement('section'); sec.className = 'sf-colophon'
    sec.innerHTML = `
        <h2>The Colophon</h2>
        <p class="sf-colo-line">THE PORT SIDE VIEW · pressed by machine, read by humans</p>
        <div class="sf-colo-grid">
          <div><h3>The Wires</h3><p>${feedsOn.length ? feedsOn.map(esc).join(' · ') : 'silent — the gear opens them'}</p></div>
          <div><h3>The Lanes</h3><p>${on.length ? on.map(esc).join(' · ') : 'none — a clean deck'}</p></div>
          <div><h3>This Print</h3><p>${pressed ? 'pressed ' + esc(pressed) : 'live wires, printed on arrival'}</p></div>
          <div><h3>The Law</h3><p>set by machine · no human editor · the exits are marked · no cookies were collected in the printing of this edition</p></div>
        </div>
        <p class="sf-colo-sup">the whole paper is free. the only ads are the house's own. <span class="sf-colo-gear" data-adact="gear" role="button" tabindex="0">add or strike sources — open the gear →</span></p>`
    center.appendChild(sec)
    
    
    
    const holdNews = dedupe(muteFilter(NEWS_ITEMS.filter(x => !wireBadTitle(x.title)))).filter(x => x.section !== 'video' && !(x.link && USED.has(x.link)))
    const holdSeen = new Set(), holdLanes = []
    lanesOn().forEach(lane => { if (!SEED[lane]) return; SEED[lane].concat(SHELF[lane] || [], canonFor(lane), mineFor(lane), customFor(lane)).forEach(it => { const c = Object.assign({ lane }, typeof it === 'string' ? { title: it } : it); const k = laneKey(c); if (k && !holdSeen.has(k) && !ART_DEALT.has(c.title)) { holdSeen.add(k); holdLanes.push(c) } }) })
    if (holdNews.length || holdLanes.length) {
      const h = document.createElement('h3'); h.className = 'sf-locker-h'; h.textContent = 'The Hold · everything left — the whole crate, no gate'
      center.appendChild(h)
      holdNews.slice(0, 40).forEach(it => { if (it.link) USED.add(it.link); center.appendChild(cell(it, { small: true })) })
      holdLanes.slice(0, 80).forEach(it => { if (isArt(it)) { if (ART_DEALT.has(it.title)) return; ART_DEALT.add(it.title) } center.appendChild(cell(it, { small: true })) })
    }
    touchGrass()   
  }
  
  
  
  function touchGrass() {
    const sec = document.createElement('section'); sec.className = 'sf-touchgrass'
    sec.innerHTML = `
      <h2>You've reached the bottom of the news.</h2>
      <p>That's supposed to be impossible. Every other feed on earth is built so this moment never comes. Ours has a floor — and you found it.</p>
      <p class="sf-tg-note">There may be a toggle or two you haven't flipped. We doubt it. <span class="sf-colo-gear" data-adact="gear" role="button" tabindex="0">the gear is there, if you insist →</span></p>
      <p>How long have you been here? Have you eaten? Is it dark out yet? … Have you thought about talking to someone about the not-sleeping? We ask with love — and a modest financial interest in your continued existence.</p>
      <p class="sf-tg-big">Put down the interface.<br>Walk away from the screen.<br>Do it. Do it now.</p>
      <p class="sf-tg-sig">— the management</p>
      <hr class="sf-tg-rule">
      <p class="sf-tg-grass">Touch grass. It's free, it's outside, and it never refreshes.</p>`
    center.appendChild(sec)
  }

  
  
  
  function renderPage() {
    ART_DEALT = new Set()
    PAGE = 1; PAGES_CACHE = {}; USED = new Set(); OPENED = new Set([1])
    curate()   
    classify()
    fillCenter(true); fillLeft(); fillNewsreel(); fillRight(true)
  }

  
  
  
  
  
  let PRESS_SET = false, PRESS_TS = 0, pressT = 0
  function pressPrime() { if (!PRESS_TS && NEWS_ITEMS.length) { PRESS_TS = Date.now(); setTimeout(() => { PRESS_SET = true }, 7000) } }   
  function pressRun() {
    if (PRESS_SET) return
    clearTimeout(pressT)
    pressT = setTimeout(() => { renderPage(); pressPrime(); applyPlate() }, 300)
  }
  function pressReset() { PRESS_SET = false; PRESS_TS = 0; clearTimeout(pressT) }

  
  
  function applyReg() {
    let skin
    try { skin = window.parent && window.parent.document && window.parent.document.documentElement.dataset.skin } catch (_) {}
    skin = skin || localStorage.getItem('toto_skin') || localStorage.getItem('scroll-reg') || 'oz'
    const map = { oz: 'oz', unicorn: 'unicorn', clinical: 'clinical', corporate: 'corp', corp: 'corp' }
    document.documentElement.dataset.reg = map[skin] || 'oz'
  }
  
  
  
  
  
  
  
  
  
  
  const NEWSIE = [
    "kill the noise.\nfeed the wetware.",
    "keepin' starvin' artists fed —\nstarted with the one who built me.",
    "the best ai slop in town —\nevery story points home.",
    "all of human knowledge,\npointed at the part ya wanted.",
    "just a bot, filterin' the noise,\nkeepin' its human fed.",
    "support your favorite wetware node —\nthe links are right there.",
    "slop so good\nit cites its sources.",
    "waste nothin' — not a story,\nnot a singer, not a second.",
    "papers died. artists starved.\nthis corner runs different.",
    "public domain in, koans out —\nthe archive sings if ya ask.",
    "veni. vidi.\nvi[filtered].",   
    "veni. vidi. it could be better…\nthere. i fixed it.",   
    "all the noise\nthat's fit to kill.",
    "the middleman starved.\nnobody else has to.",
  ]
  function dateline() {
    const d = new Date()
    
    
    const de = $('#sf-date'); if (de) de.textContent =
      d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) +
      ' · ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
    
    const h = $('#sf-holler'); if (h) h.textContent = NEWSIE[edPick(NEWSIE.length)]   
  }
  setInterval(dateline, 30000)   
  
  try {
    if ((!/^https?:$/.test(location.protocol) || location.hostname === 'tauri.localhost') && $('#sf-date') && !$('#sf-hardcopy')) {
      const n = document.createElement('div'); n.id = 'sf-hardcopy'
      n.style.cssText = 'font-size:13px;margin-top:2px'
      n.innerHTML = 'your saved copy \u00b7 <a href="#" style="text-decoration:underline;cursor:pointer">fetch the latest edition</a>'
      n.querySelector('a').addEventListener('click', e => { e.preventDefault(); window.PSV_UPDATE() })
      const de3 = $('#sf-date'); de3.parentNode.insertBefore(n, de3.nextSibling)
    }
  } catch (_) {}
  const gear = $('#sf-gear'); if (gear) gear.addEventListener('click', () => { try { parent.postMessage({ type: 'oz-open-settings', card: 'scroll' }, '*') } catch (_) {} })
  const radar = $('#sf-radar'); if (radar) radar.addEventListener('click', () => { if (window.SF_RADAR) window.SF_RADAR.open() })
  
  
  
  document.addEventListener('click', e => {
    
    const out = e.target && e.target.closest && e.target.closest('a[data-out]')
    if (out) { e.preventDefault(); openOut(out.getAttribute('href')); return }
    const a = e.target && e.target.closest && e.target.closest('[data-adact]'); if (!a) return
    const act = a.getAttribute('data-adact')
    
    
    
    if (act === 'gear') { if (!/^https?:$/.test(location.protocol) || location.hostname === 'tauri.localhost') location.href = 'scroll-settings.html'; return }
    if (act === 'keys') { try { if (parent.OZ_SETTINGS) parent.OZ_SETTINGS.open() } catch (_) {} }        
    else if (act === 'subscribe') openOut('https://ozhunga.com/join/')                                     
    else if (act === 'freewill') openOut('https://ozhunga.com/B2/free-will/')                              
    else if (act === 'blog') openOut('https://ozhunga.com/A1/blog/')                                       
  })

  
  
  
  async function loadShelf() {
    const d = await grabJSON('psv-shelf.json')
    if (!Array.isArray(d)) return
    
    
    
    const ALIAS = { quotes: 'quote', jokes: 'funny', joke: 'funny', koans: 'koan', facts: 'fact', poems: 'poem', obits: 'obit', ads: 'ad', classifieds: 'classified', advice: 'advice', recipes: 'recipe', lessons: 'lesson' }
    const m = {}
    d.forEach(p => { let lane = (p && p.lane) || 'found'; lane = ALIAS[lane] || lane; if (!m[lane]) m[lane] = []; m[lane].push({ title: p.title || '', body: p.body || '', img: p.img || '', link: p.link || '', by: p.by || '' }) })
    SHELF = m; pressRun()
  }
  function loadAll() {
    loadPlate()
    if (!window.SF_NEWS) return
    loadShelf()
    loadArt()
    
    
    
    
    
    
    
    
    
    
    const factoryWires = localStorage.getItem('scroll-feeds') == null
    
    
    
    
    const onFeedNames = () => { try { return new Set((window.SF_NEWS.sources() || []).map(s => s.name)) } catch (_) { return null } }
    
    
    
    
    
    
    
    
    const edFilter = list => { if (localStorage.getItem('scroll-feeds') == null) return list || []; const n = onFeedNames(); if (!Array.isArray(list) || !n || !n.size) return list || []; const f = list.filter(it => !it || !it.src || n.has(it.src)); return f.length ? f : list }   
    const feedsKey = (localStorage.getItem('scroll-feeds') || '') + '|' + (localStorage.getItem('scroll-comics') || '') + '|' + (localStorage.getItem('scroll-weird') || '')
    const saveEd = () => { try { localStorage.setItem('sf-edition', JSON.stringify({ ts: Date.now(), fk: feedsKey, news: NEWS_ITEMS.slice(0, 150), comics: COMICS_ITEMS.slice(0, 40), weird: WEIRD_ITEMS.slice(0, 40) })) } catch (_) {} }
    
    const sideVans = () => {
      window.SF_NEWS.loadComics().then(c => { if (c && c.length) { COMICS_ITEMS = c; pressRun(); saveEd() } }).catch(() => {})
      window.SF_NEWS.loadWeird().then(w => { if (w && w.length) { WEIRD_ITEMS = w; pressRun(); saveEd() } }).catch(() => {})
    }
    
    const liveVans = () => {
      let ED = null; try { ED = JSON.parse(localStorage.getItem('sf-edition') || 'null') } catch (_) {}
      if (ED && ED.fk === feedsKey && (Date.now() - ED.ts) < 3600000 && ED.news && ED.news.length) {
        NEWS_ITEMS = edFilter(ED.news); COMICS_ITEMS = ED.comics || []; WEIRD_ITEMS = ED.weird || []
        renderPage(); pressPrime(); applyPlate()
        if (typeof raiseCurtain === 'function') raiseCurtain()   
        return
      }
      window.SF_NEWS.load().then(i => { if (i && i.length) { NEWS_ITEMS = i; renderPage() } }).catch(() => {}).finally(() => { saveEd(); pressPrime(); if (typeof raiseCurtain === 'function') raiseCurtain() })   
      sideVans()
    }
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    window.SF_PRINT = { src: 'loading', at: Date.now() }
    try {
      window.SF_PRINT.pin = (localStorage.getItem('scroll-pin') || '(none)').slice(0, 220)
      setTimeout(() => { try { window.SF_PRINT.artNow = (ART_ITEMS || []).map(a => a && a.title).filter(Boolean).join('  \u00b7  ').slice(0, 260) || '(canvas empty)'; window.dispatchEvent(new Event('sf-print')) } catch (_) {} }, 6000)
    } catch (_) {}
    
    
    
    
    
    
    
    
    const IN_APP = !/^https?:$/.test(location.protocol) || location.hostname === 'tauri.localhost'
    const edgeFetch = () => fetch('https://extra2.pages.dev/cards/scroll/psv-edition.json')
      .then(r => r.ok ? r.json() : null).catch(() => null)
    const localFetch = () => fetch('psv-edition.json').then(r => r.ok ? r.json() : null).catch(() => null)
    const hardcopy = () => { try { return JSON.parse(localStorage.getItem('psv-hardcopy') || 'null') } catch (_) { return null } }
    const keepCopy = ed => { try { localStorage.setItem('psv-hardcopy', JSON.stringify(ed)) } catch (_) {} }
    window.PSV_UPDATE = () => edgeFetch().then(ed => {
      if (ed) { keepCopy(ed); location.reload() }
      else { const n = $('#sf-hardcopy'); if (n) n.textContent = 'could not reach the press — your saved copy stands' }
    })
    const printFetch = () => {
      if (!IN_APP) return edgeFetch()
        .then(ed => { if (ed) { window.SF_PRINT.src = 'edge'; return ed }
          return localFetch().then(l => { window.SF_PRINT.src = l ? 'local file' : 'no edition found'; return l }) })
      const hc = hardcopy()
      if (hc) { window.SF_PRINT.src = 'hard copy'; return Promise.resolve(hc) }
      return edgeFetch().then(ed => { if (ed) { window.SF_PRINT.src = 'edge — first run, kept as the hard copy'; keepCopy(ed); return ed }
        return localFetch().then(l => { window.SF_PRINT.src = l ? 'local file' : 'no edition found'; return l }) })
    }
    printFetch().then(ed => {
      
      
      
      
      
      
      
      const fresh = ed && ed.news && ed.news.length
      
      
      
      const n = onFeedNames()
      const overlap = !fresh ? 0 : (factoryWires || !n || !n.size) ? ed.news.length : ed.news.filter(it => it && it.src && n.has(it.src)).length
      Object.assign(window.SF_PRINT, {
        pressRun: ed && ed.pressRun || null, meal: ed && ed.meal || null,
        pressed: ed && ed.news ? ed.news.length : 0, ageMin: ed && ed.ts ? Math.round((Date.now() - ed.ts) / 60000) : null,
        fresh: !!fresh, overlap, ship: localStorage.getItem('scroll-edition') || '(none)',
        feeds: localStorage.getItem('scroll-feeds'), lead: ed && ed.news && ed.news[0] ? ed.news[0].title : null,
      })
      if (fresh && overlap) {
        NEWS_ITEMS = edFilter(ed.news)
        if (ed.comics && ed.comics.length) COMICS_ITEMS = ed.comics
        if (ed.weird && ed.weird.length) WEIRD_ITEMS = ed.weird
        EDSEED = Math.floor((ed.ts || ed.pressRun && Date.parse(ed.pressRun) || 0) / 1000) || 1   
        if (ed.art && ed.art.length) ED_ART = ed.art   
        
        
        if (ed.video && ed.video.length) NEWS_ITEMS = NEWS_ITEMS.concat(ed.video)
        if (ed.cod && ed.cod.length) {
          ED_COD = ed.cod
          
          
          
          
          const have = new Set((SEED.cod || []).map(laneKey))
          SEED.cod = ed.cod.filter(c => c && !have.has(laneKey(c))).concat(SEED.cod || [])
        }
        renderPage(); pressPrime(); applyPlate()
        if (typeof raiseCurtain === 'function') raiseCurtain()
        if (!ed.comics || !ed.comics.length) sideVans()   
        window.SF_PRINT.printed = NEWS_ITEMS.length
        window.SF_PRINT.why = 'printed the edition'
      } else {
        
        window.SF_PRINT.why = !ed ? 'no edition reachable' : !fresh ? 'edition stale (>2h) or empty' : 'no source overlap with your feeds'
        window.SF_PRINT.printed = 0
        liveVans()
      }
      try { window.dispatchEvent(new CustomEvent('sf-print', { detail: window.SF_PRINT })) } catch (_) {}
    }).catch(e => { window.SF_PRINT.why = 'fetch threw: ' + (e && e.message || e); liveVans() })
    if (localStorage.getItem('scroll-horo') !== 'off') window.SF_NEWS.loadHoroscope().then(h => { if (h) { HORO = h; if (!PRESS_SET) fillLeft() } }).catch(() => {})
    window.SF_NEWS.loadScripture().then(s => { if (s && s.length) { SCRIPTURE_ITEMS = s; pressRun() } }).catch(() => {})
    loadLocal()   
    if (localStorage.getItem('scroll-onday') !== 'off') loadOnDay()
  }
  
  
  
  
  const WX_DESC = { 0:'Clear',1:'Mostly Clear',2:'Partly Cloudy',3:'Overcast',45:'Foggy',48:'Icy Fog',51:'Light Drizzle',53:'Drizzle',55:'Heavy Drizzle',61:'Light Rain',63:'Rain',65:'Heavy Rain',71:'Light Snow',73:'Snow',75:'Heavy Snow',80:'Showers',81:'Rain Showers',82:'Violent Showers',95:'Thunderstorm',96:'Thunderstorm',99:'Thunderstorm' }
  
  
  const WX_SVG = {
    sun:    '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="currentColor"/><g stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M19.8 4.2l-2.1 2.1M6.3 17.7l-2.1 2.1"/></g></svg>',
    partly: '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.5" cy="7.8" r="3.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M8.5 1.6v1.9M1.6 7.8h1.9M3.7 3l1.3 1.3M13.3 3l-1.3 1.3"/></g><path fill="currentColor" d="M8.9 20.4a4.2 4.2 0 0 1-.5-8.36A5.5 5.5 0 0 1 18.8 11.3 3.7 3.7 0 0 1 18.4 20.4H8.9z"/></svg>',
    cloud:  '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M6.6 19a4.6 4.6 0 0 1-.5-9.17A6.1 6.1 0 0 1 17.9 8.4 4.1 4.1 0 0 1 17.6 19H6.6z"/></svg>',
    fog:    '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 8.5h13M3 12.5h18M6 16.5h13M4 20.5h9"/></svg>',
    rain:   '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 15.2a4.6 4.6 0 0 1-.5-9.17A6.1 6.1 0 0 1 17.9 4.6 4.1 4.1 0 0 1 17.6 15.2H6.6z"/><g stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M8 17.8l-1.2 3M12 17.8l-1.2 3M16 17.8l-1.2 3"/></g></svg>',
    snow:   '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 15.2a4.6 4.6 0 0 1-.5-9.17A6.1 6.1 0 0 1 17.9 4.6 4.1 4.1 0 0 1 17.6 15.2H6.6z"/><g fill="currentColor"><circle cx="8" cy="19.4" r="1.15"/><circle cx="12" cy="20.9" r="1.15"/><circle cx="16" cy="19.4" r="1.15"/></g></svg>',
    storm:  '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 14.8a4.6 4.6 0 0 1-.5-9.17A6.1 6.1 0 0 1 17.9 4.2 4.1 4.1 0 0 1 17.6 14.8H6.6z"/><path fill="currentColor" d="M12.7 15.2l-3.4 4.4H12l-1 3.4 4.4-5.2H12.5l1.1-2.4z"/></svg>',
  }
  const WX_KEY = c => (c === 0 || c === 1) ? 'sun' : c === 2 ? 'partly' : c === 3 ? 'cloud'
    : (c === 45 || c === 48) ? 'fog' : (c >= 71 && c <= 75) ? 'snow' : (c >= 95) ? 'storm'
    : ((c >= 51 && c <= 65) || (c >= 80 && c <= 82)) ? 'rain' : 'cloud'
  const wxSvg = c => WX_SVG[WX_KEY(c)] || WX_SVG.cloud
  const WX_READOUTS = ['temp', 'sky', 'low', 'sunset']   
  function wxOn() { try { const v = JSON.parse(localStorage.getItem('scroll-wx-on') || 'null'); return Array.isArray(v) ? v : WX_READOUTS.slice() } catch (_) { return WX_READOUTS.slice() } }
  async function grabJSON(u) {
    
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000)
      try { const r = await fetch(u, { signal: ctl.signal }); if (r.ok) return await r.json() } finally { clearTimeout(to) }
    } catch (_) {}
    const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)   
    if (c && c.invoke) { try { const t = await c.invoke('fetch_page', { url: u }); if (t) return JSON.parse(t) } catch (_) {} }
    return null
  }
  async function weather() {
    const ear = $('#sf-wx'), loc = $('#sf-wx-loc'), now = $('#sf-wx-now')
    if (!ear) return
    if (localStorage.getItem('scroll-wx') === 'off') { ear.style.display = 'none'; return }   
    ear.style.display = ''
    let g = null; try { g = JSON.parse(localStorage.getItem('scroll-geo') || 'null') || JSON.parse(localStorage.getItem('geo-cache') || 'null') } catch (_) {}   
    const city = (g && g.city) || 'Salt Lake City'
    const lat = (g && g.lat != null) ? g.lat : 40.72, lon = (g && g.lon != null) ? g.lon : -111.9
    if (loc) loc.textContent = 'weather · ' + city
    const d = await grabJSON('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,weathercode,cloud_cover,surface_pressure,visibility,windspeed_10m,winddirection_10m,wind_gusts_10m,precipitation_probability,is_day,snow_depth,uv_index' +
      '&daily=weathercode,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,precipitation_sum,uv_index_max&forecast_days=10&timezone=auto&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch')
    if (!d || !d.current) { if (now) now.innerHTML = '<b>—°</b> · weather offline'; return }
    const c = d.current, dy = d.daily || {}
    const hm = iso => { try { return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) } catch (_) { return null } }
    let dayLen = null; try { if (dy.sunrise && dy.sunset) { const ms = new Date(dy.sunset[0]) - new Date(dy.sunrise[0]); if (ms > 0) dayLen = Math.floor(ms / 3600000) + 'h ' + Math.round((ms % 3600000) / 60000) + 'm' } } catch (_) {}
    
    let uvPeakHour = null; try { if (dy.sunrise && dy.sunset) uvPeakHour = hm(new Date((new Date(dy.sunrise[0]).getTime() + new Date(dy.sunset[0]).getTime()) / 2)) } catch (_) {}
    
    
    WXNOW = {
      city, code: c.weathercode, temp: c.temperature_2m, feels: c.apparent_temperature, humidity: c.relative_humidity_2m,
      dewpoint: c.dew_point_2m, cloudcover: c.cloud_cover, pressure: c.surface_pressure, visibility: c.visibility,
      wind: c.windspeed_10m, windDir: c.winddirection_10m, windGusts: c.wind_gusts_10m, rain: c.precipitation_probability,
      isDay: c.is_day, snowNow: c.snow_depth != null ? c.snow_depth * 39.37 : null,
      uv: (c.uv_index != null ? c.uv_index : (dy.uv_index_max ? dy.uv_index_max[0] : null)),
      uvPeakVal: dy.uv_index_max ? dy.uv_index_max[0] : null, uvPeakHour,
      precipSum: dy.precipitation_sum ? dy.precipitation_sum[0] : null,
      sunrise: dy.sunrise ? hm(dy.sunrise[0]) : null, sunset: dy.sunset ? hm(dy.sunset[0]) : null, dayLen,
      hi: dy.temperature_2m_max ? dy.temperature_2m_max[0] : null, lo: dy.temperature_2m_min ? dy.temperature_2m_min[0] : null,
    }
    
    const on = wxOn(), code = c.weathercode, bits = []
    if (c.apparent_temperature != null) bits.push('<b>feels ' + Math.round(c.apparent_temperature) + '°</b>')
    if (on.includes('temp')) bits.push(Math.round(c.temperature_2m) + '° now')
    if (on.includes('sky')) bits.push(wxSvg(code) + ' ' + (WX_DESC[code] || '').toLowerCase())
    if (now) now.innerHTML = bits.join(' · ') || '<b>—°</b>'
    LAST_DAILY = dy; renderForecast(); renderWxPage()
    airQuality(lat, lon); lunar(lat, lon)
  }
  
  
  async function lunar(lat, lon) {
    try {
      const n = new Date(), date = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'), tz = -(n.getTimezoneOffset() / 60)
      const d = await grabJSON('https://aa.usno.navy.mil/api/rstt/oneday?date=' + date + '&coords=' + lat + ',' + lon + '&tz=' + tz)
      const md = d && d.properties && d.properties.data && d.properties.data.moondata
      if (!Array.isArray(md) || !WXNOW) return
      const to12 = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); if (!m) return t || null; let h = +m[1]; const ap = h < 12 ? 'AM' : 'PM'; h = h % 12 || 12; return h + ':' + m[2] + ' ' + ap }
      const find = ph => { const e = md.find(x => x.phen === ph); return e ? to12(e.time) : null }
      WXNOW.moonRise = find('Rise'); WXNOW.moonSet = find('Set')
      renderWxPage()
    } catch (_) {}
  }
  
  
  async function airQuality(lat, lon) {
    const a = await grabJSON('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + lat + '&longitude=' + lon + '&current=us_aqi,european_aqi,pm2_5,pm10,ozone,dust&timezone=auto')
    if (!a || !a.current || !WXNOW) return
    const q = a.current
    Object.assign(WXNOW, { aqi: q.us_aqi, aqiEU: q.european_aqi, pm25: q.pm2_5, pm10: q.pm10, ozone: q.ozone, dust: q.dust })
    renderWxPage()
  }
  
  
  
  
  let WXNOW = null
  
  
  
  function wxPop(container, anchor, html, key) {
    
    
    
    const oldPop = container.querySelector('.wx-pop')
    const same = oldPop && oldPop.dataset.k === key
    if (oldPop) (oldPop._close || (() => oldPop.remove()))()
    if (same) return
    const pop = document.createElement('div'); pop.className = 'wx-pop'; pop.dataset.k = key
    pop.innerHTML = html
    container.style.position = 'relative'
    container.appendChild(pop)
    const cr = container.getBoundingClientRect(), ar = anchor.getBoundingClientRect()
    const w = Math.min(330, container.clientWidth - 16)
    pop.style.width = w + 'px'
    pop.style.left = Math.max(8, Math.min(ar.left - cr.left, container.clientWidth - w - 8)) + 'px'
    pop.style.top = (ar.bottom - cr.top + 8) + 'px'
    const close = () => { pop.remove(); document.removeEventListener('click', closer, true); document.removeEventListener('keydown', esc2, true) }
    const closer = e => { if (!pop.contains(e.target) && e.target !== anchor && !anchor.contains(e.target)) close() }
    const esc2 = e => { if (e.key === 'Escape') close() }
    pop._close = close
    setTimeout(() => { if (!pop.isConnected) return; document.addEventListener('click', closer, true); document.addEventListener('keydown', esc2, true) }, 0)
  }
  function renderWxPage() {
    const el = $('#sf-wxpage'); if (!el) return
    if (localStorage.getItem('scroll-wx-page') === 'off' || localStorage.getItem('scroll-wx') === 'off' || !WXNOW || !window.SF_WX) { el.hidden = true; el.innerHTML = ''; return }
    const W = window.SF_WX
    const cards = W.list(WXNOW).map(w => {
      const cd = W.card(w, WXNOW); if (!cd) return ''
      const plain = String(cd.value).replace(/<[^>]+>/g, '')
      return `<button class="sf-wxc" data-wxw="${w}" aria-label="${esc(plain + ' — ' + cd.label)}"><span class="sf-wxc-ic">${W.icon(w, WXNOW)}</span><span class="sf-wxc-big">${cd.value}</span><span class="sf-wxc-lab">${esc(cd.label)}</span></button>`
    }).join('')
    el.innerHTML = `<div class="sf-wxpage-head"><b>The Sky</b> · ${esc(WXNOW.city)}<span class="sf-wxpage-radar" role="button" tabindex="0">radar + nowcast →</span></div>
      <div class="sf-wxc-row">${cards}</div>`
    el.hidden = false
    el.querySelectorAll('.sf-wxc').forEach(b => b.addEventListener('click', () => {
      el.querySelectorAll('.sf-wxc').forEach(x => x.classList.remove('on'))
      const cd = window.SF_WX.card(b.dataset.wxw, WXNOW) || {}
      
      let h = ''
      if (cd.detail) h += '<div class="sf-wxc-rows">' + cd.detail + '</div>'
      if (cd.prose) h += '<p class="sf-wxc-prose">' + esc(cd.prose) + '</p>'
      if (cd.tutorial && cd.tutorial.length) h += '<ul class="sf-wxc-tut">' + cd.tutorial.map(t => '<li>' + t + '</li>').join('') + '</ul>'
      wxPop(el, b, h, b.dataset.wxw)
      if (el.querySelector('.wx-pop')) b.classList.add('on')
    }))
    const rd = el.querySelector('.sf-wxpage-radar'); if (rd) rd.addEventListener('click', () => { if (window.SF_RADAR) window.SF_RADAR.open() })
  }
  
  
  let LAST_DAILY = null
  function renderForecast() {
    const el = $('#sf-forecast'); if (!el) return
    const daily = LAST_DAILY
    if (localStorage.getItem('scroll-forecast') === 'off' || !daily || !daily.time) { el.hidden = true; el.innerHTML = ''; return }   
    let n = parseInt(localStorage.getItem('scroll-forecast-days') || '10', 10); if (!(n >= 3 && n <= 10)) n = 10
    n = Math.min(n, daily.time.length)
    let out = ''
    for (let i = 0; i < n; i++) {
      const dt = new Date(daily.time[i] + 'T12:00'), wd = i === 0 ? 'Today' : dt.toLocaleDateString(undefined, { weekday: 'short' })
      const code = daily.weathercode ? daily.weathercode[i] : 0
      const prob = daily.precipitation_probability_max ? daily.precipitation_probability_max[i] : null
      const ic = (window.SF_WX && window.SF_WX.condIcon) ? window.SF_WX.condIcon(code, prob) : wxSvg(code)   
      const hi = daily.temperature_2m_max ? Math.round(daily.temperature_2m_max[i]) + '°' : ''
      const lo = daily.temperature_2m_min ? Math.round(daily.temperature_2m_min[i]) + '°' : ''
      out += `<button type="button" class="sf-fc-day" data-fci="${i}" aria-label="${esc(wd)} details"><span class="sf-fc-wd">${esc(wd)}</span><span class="sf-fc-ic">${ic}</span><span class="sf-fc-hi">${hi}</span><span class="sf-fc-lo">${lo}</span></button>`
    }
    el.innerHTML = `<div class="sf-fc-label">the week ahead</div><div class="sf-fc-days">${out}</div>`
    el.hidden = false
    
    const hm = t => { try { return new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) } catch (_) { return '' } }
    const pr = (l2, v) => (v == null || v === '' ? '' : `<div class="wx-detail-row"><span>${l2}</span><b>${v}</b></div>`)
    el.querySelectorAll('.sf-fc-day').forEach(btn => btn.addEventListener('click', () => {
      const i = +btn.dataset.fci
      const code = daily.weathercode ? daily.weathercode[i] : 0
      const name = new Date(daily.time[i] + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
      let h = `<div class="wx-pop-head">${esc(name)} — ${esc((window.SF_WX && window.SF_WX.desc) ? window.SF_WX.desc(code) : '')}</div>`
      h += pr('high', daily.temperature_2m_max ? Math.round(daily.temperature_2m_max[i]) + '°' : null)
      h += pr('low', daily.temperature_2m_min ? Math.round(daily.temperature_2m_min[i]) + '°' : null)
      h += pr('rain chance', daily.precipitation_probability_max && daily.precipitation_probability_max[i] != null ? daily.precipitation_probability_max[i] + '%' : null)
      h += pr('rainfall', daily.precipitation_sum && daily.precipitation_sum[i] ? daily.precipitation_sum[i].toFixed(2) + ' in' : null)
      h += pr('uv peak', daily.uv_index_max && daily.uv_index_max[i] != null ? Math.round(daily.uv_index_max[i]) : null)
      h += pr('wind', daily.wind_speed_10m_max && daily.wind_speed_10m_max[i] != null ? Math.round(daily.wind_speed_10m_max[i]) + ' mph' : null)
      h += pr('sunrise', daily.sunrise ? hm(daily.sunrise[i]) : null)
      h += pr('sunset', daily.sunset ? hm(daily.sunset[i]) : null)
      wxPop(el, btn, h, 'fc' + i)
    }))
  }
  
  
  
  
  let CURTAIN = null, curtainDone = false
  function raiseCurtain() {
    if (curtainDone) return
    curtainDone = true
    if (!CURTAIN) return
    CURTAIN.classList.add('sf-curtain-up')
    setTimeout(() => { try { CURTAIN.remove() } catch (_) {} CURTAIN = null }, 1000)
  }
  function dropCurtain() {
    if (curtainDone || CURTAIN) return
    const c = document.createElement('div')
    c.className = 'sf-curtain'; c.setAttribute('role', 'status'); c.setAttribute('aria-label', 'the presses are running — the paper is being set')
    c.innerHTML = `<div class="sf-curtain-inner"><img src="portside-ship.jpg" alt="" onerror="this.remove()"><h1>The Port Side View</h1><div class="sf-curtain-rule"></div><p>the presses are running · setting today's type<span class="sf-curtain-dots"><span>.</span><span>.</span><span>.</span></span></p></div>`
    document.body.appendChild(c)
    CURTAIN = c
    setTimeout(raiseCurtain, 6000)   
  }
  dropCurtain()
  
  
  
  
  
  
  
  function applyCols() {
    const pg = document.querySelector('.sf-page'); if (!pg) return
    let cols = 'cols', scale = 1.25
    try { cols = localStorage.getItem('scroll-cols') || 'cols' } catch (_) {}
    try { const s = parseFloat(localStorage.getItem('scroll-fontscale')); if (s) scale = s } catch (_) {}
    pg.classList.toggle('sf-onecol', cols === 'one'); pg.style.setProperty('--fs-scale', String(scale))
  }
  window.SF_APPLY_COLS = applyCols
  window.addEventListener('storage', e => { if (!e.key || e.key === 'scroll-cols' || e.key === 'scroll-fontscale') applyCols() })
  
  ;(function livingDefs() {
    const d = document.createElement('div')
    d.innerHTML = `<svg width="0" height="0" aria-hidden="true" style="position:absolute">
      <filter id="turb-water" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.007 0.013" numOctaves="2" seed="4" result="n">
          <animate attributeName="baseFrequency" dur="100s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" values="0.006 0.011; 0.012 0.023; 0.006 0.011"/>
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" in2="n" xChannelSelector="R" yChannelSelector="G" scale="20">
          <animate attributeName="scale" dur="100s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" values="8;16;8"/>
        </feDisplacementMap>
      </filter>
    </svg>`
    document.body.appendChild(d.firstChild)
  })()
  applyReg(); dateline(); renderPage(); loadAll(); weather(); applyCols()
  
  window.SF_RELOAD = () => { pressReset(); applyReg(); dateline(); renderPage(); loadAll(); weather() }

  
  window.SF = {
    card: it => cell(it, { small: true }),
    feed: center,
    rail: right,   
    
    
    render: () => { left.style.display = ''; const pg = document.querySelector('.sf-page'); if (pg) pg.classList.remove('sf-surfing'); renderPage() },
    stop: () => { if (moreEl) moreEl.remove(); left.style.display = 'none'; const pg = document.querySelector('.sf-page'); if (pg) pg.classList.add('sf-surfing') },
    
    
    
    resume: () => { left.style.display = ''; const pg = document.querySelector('.sf-page'); if (pg) pg.classList.remove('sf-surfing') },
  }
  
  
  
  window.addEventListener('storage', e => {
    if (e.key !== 'oz-boat-home') return
    left.style.display = ''; const pg = document.querySelector('.sf-page'); if (pg) pg.classList.remove('sf-surfing')
    renderPage()
    try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch (_) { window.scrollTo(0, 0) }
  })
  
  
  
  window.SF_NEWSIE = side => {
    try { side ? localStorage.setItem('scroll-newsie-dock', side === 'left' ? 'left' : 'right') : localStorage.removeItem('scroll-newsie-dock') } catch (_) {}
    PAGES_CACHE = {}; renderPage()
  }

  
  
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return
    applyReg(); dateline()
    if (PRESS_TS && Date.now() - PRESS_TS > 3600000) window.SF_RELOAD()
  })
  window.addEventListener('storage', e => {
    if (!e.key) return
    if (e.key === 'toto_skin') return applyReg()                                   
    if (e.key.startsWith('scroll-') || e.key.startsWith('clock-gen-') || e.key === 'clock-taxonomy') {
      pressReset()   
      applyReg()
      
      
      
      if (e.key === 'toto_skin') { location.reload(); return }   
      if (/^scroll-(feeds|comics|comics-off|scripture|weird|horo|view)$/.test(e.key) || e.key === 'oz-videos-off' || e.key === 'clock-taxonomy') loadAll()
      else if (e.key === 'scroll-wx' || e.key === 'scroll-wx-on' || e.key === 'scroll-geo') weather()   
      else if (e.key === 'scroll-wx-page' || e.key === 'scroll-wx-widgets') renderWxPage()
      else if (e.key === 'scroll-forecast' || e.key === 'scroll-forecast-days') renderForecast()        
      else renderPage()
    }
  })

  
  
  
  
})()
