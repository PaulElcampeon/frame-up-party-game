import type { GameMode, PackId, PromptCard } from './types';

export interface ModeMeta {
  id: GameMode;
  name: string;
  emoji: string;
  tagline: string;
  description: string;
  color: string;
  badge: string;
}

export interface PackMeta {
  id: PackId;
  name: string;
  emoji: string;
  tagline: string;
  familySafe: boolean;
  gradient: string;
}

export const MODE_CATALOG: ModeMeta[] = [
  {
    id: 'party-mix',
    name: 'Party Mix',
    emoji: '🎪',
    tagline: 'All 3 chaos modes shuffled!',
    description: 'Cycles through Bluff Shot, Caption Chaos, and Live AI Prompt Panic so every round brings a brand-new twist.',
    color: '#ff2e88',
    badge: 'POPULAR',
  },
  {
    id: 'bluff-shot',
    name: 'Bluff Shot',
    emoji: '🕵️',
    tagline: 'Fool your friends. Spot the truth.',
    description: 'Inspect an absurd AI-illustrated scene, invent a fake headline punchline to trick your friends, and hunt for the real story.',
    color: '#00e5ff',
    badge: 'CLASSIC',
  },
  {
    id: 'prompt-panic',
    name: 'Prompt Panic',
    emoji: '🎨',
    tagline: 'Live Cloudflare AI Art Duel!',
    description: 'Type the funniest wild prompt on your phone — Cloudflare AI paints every player’s masterpiece LIVE in seconds for the gallery vote!',
    color: '#ffc83d',
    badge: 'LIVE AI',
  },
  {
    id: 'caption-chaos',
    name: 'Caption Chaos',
    emoji: '💬',
    tagline: 'Drop the ultimate punchline.',
    description: 'A ridiculous visual scene drops on screen. Write the funniest caption, inner monologue, or breaking-news chyron to steal the crown.',
    color: '#39ff88',
    badge: 'FAST',
  },
];

export const PACK_CATALOG: PackMeta[] = [
  {
    id: 'comedy-gold',
    name: 'Comedy Gold',
    emoji: '🏆',
    tagline: 'Absurd animals, heist mishaps & pure chaos',
    familySafe: true,
    gradient: 'linear-gradient(135deg, #ff2e88 0%, #ff8a00 100%)',
  },
  {
    id: 'everyday-chaos',
    name: 'Everyday Chaos',
    emoji: '☕',
    tagline: 'Work calls, IKEA meltdowns & awkward dates',
    familySafe: true,
    gradient: 'linear-gradient(135deg, #00e5ff 0%, #6366f1 100%)',
  },
  {
    id: 'sci-fi-weird',
    name: 'Sci-Fi & Weird',
    emoji: '🛸',
    tagline: 'Aliens, medieval drive-thrus & cursed gadgets',
    familySafe: true,
    gradient: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
  },
  {
    id: 'family-fun',
    name: 'Family Night',
    emoji: '🌈',
    tagline: 'Wholesome, goofy & hilarious for all ages',
    familySafe: true,
    gradient: 'linear-gradient(135deg, #39ff88 0%, #06b6d4 100%)',
  },
];

export const PROMPT_CARDS: PromptCard[] = [
  // ======================== BLUFF SHOT (16 cards) ========================
  {
    id: 'bs-raccoon-mortgage',
    packId: 'comedy-gold',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'FINANCIAL CRIME',
    promptText: 'A raccoon in a tiny tuxedo was escorted out of a bank after trying to secure a mortgage using _____ as collateral.',
    imagePrompt: 'Hilarious expressive cartoon illustration of a serious raccoon wearing a tiny sharp tuxedo sliding a glowing golden dumpster lid across a polished desk to a sweating golden retriever bank manager, dramatic spotlight, vibrant Pixar pop-art style, completely text-free',
    truthAnswer: 'fourteen shiny bottle caps and a half-eaten churro',
    suggestions: [
      'three expired Blockbuster cards',
      'a suspiciously warm rotisserie chicken',
      'emotional support trash bags',
      'a coupon for one free hug',
      'his cousin Greg waiting in the getaway Prius',
    ],
    hostQuip: 'Honestly? Still a better credit score than half of my friends.',
  },
  {
    id: 'bs-pigeon-casino',
    packId: 'comedy-gold',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'UNDERGROUND EMPIRE',
    promptText: 'City inspectors busted an illegal rooftop casino run by pigeons where the grand prize was _____.',
    imagePrompt: 'Hilarious editorial cartoon illustration of three streetwise pigeons wearing tiny sunglasses and green dealer visors gathered around a miniature poker table made from a pizza box on a neon city rooftop, dramatic moody glow, vibrant colors, completely text-free',
    truthAnswer: 'unsupervised custody of an entire freshly dropped croissant',
    suggestions: [
      'front-row rights to poop on a freshly washed convertible',
      'a VIP pass to the bakery dumpster',
      'two slightly damp French fries',
      'the mayor’s shiny left cufflink',
      'unlimited rides on the downtown bus roof',
    ],
    hostQuip: 'Never bet against a pigeon with nothing to lose.',
  },
  {
    id: 'bs-knight-drivethru',
    packId: 'sci-fi-weird',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'MEDIEVAL CRISIS',
    promptText: 'Traffic backed up for two miles after a full-armor medieval knight refused to leave the drive-thru until they gave him _____.',
    imagePrompt: 'Hilarious colorful cartoon illustration of a shiny silver medieval knight riding a confused armored horse at a glowing neon fast-food drive-thru window, holding a tiny iced coffee cup with a straw up to his closed helmet visor, vibrant animation style, completely text-free',
    truthAnswer: 'oat milk foam shaped like a tiny dragon',
    suggestions: [
      'a goblet of warm Baja Blast',
      'extra dipping sauce for his broadsword',
      'a refund for the year 1347',
      'the manager’s hand in honorable combat',
      'apple slices for his steed Sir Clops',
    ],
    hostQuip: 'Sir Lancelot really cannot function before his morning caffeine.',
  },
  {
    id: 'bs-octopus-ikea',
    packId: 'everyday-chaos',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'ASSEMBLY REQUIRED',
    promptText: 'Despite having eight arms and three hearts, an octopus gave up building a Swedish bookshelf when it realized _____.',
    imagePrompt: 'Hilarious vivid cartoon illustration of a stressed bright orange octopus tangled completely in wooden planks, dowels, and an Allen wrench on a living room rug while staring dramatically at an upside-down instruction manual, expressive comedy art, completely text-free',
    truthAnswer: 'it had accidentally built a functioning kayak',
    suggestions: [
      'there were nineteen mysterious leftover screws',
      'it had bolted its own tentacle to the coffee table',
      'the shelf was named something unpronounceable',
      'Step 4 required two friends and emotional stability',
      'the Allen key vanished into another dimension',
    ],
    hostQuip: 'Eight arms and still zero chance against flat-pack furniture.',
  },
  {
    id: 'bs-cat-ceo',
    packId: 'everyday-chaos',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'HOSTILE TAKEOVER',
    promptText: 'A tech startup accidentally made an orange tabby cat its CEO, and its very first executive order was _____.',
    imagePrompt: 'Hilarious cartoon illustration of a smug fluffy orange tabby cat wearing a tiny red necktie sitting in a giant leather executive chair at a glass boardroom table, swatting a laptop off the edge while shocked employees take notes, vibrant colors, completely text-free',
    truthAnswer: 'mandatory 3 PM sunbeam naps and knocking all mugs off desks',
    suggestions: [
      'replacing all salaries with crunchy salmon treats',
      'firing the office vacuum cleaner immediately',
      'installing laser pointers in every Zoom meeting',
      'demanding the conference room door stay both open and closed',
      'banning closed cardboard boxes in the building',
    ],
    hostQuip: 'Stock price immediately doubled. Morale is at an all-time high.',
  },
  {
    id: 'bs-alien-airbnb',
    packId: 'sci-fi-weird',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'GALACTIC REVIEW',
    promptText: 'An alien tourist left Earth a 2-star travel review mostly because humans still haven’t figured out _____.',
    imagePrompt: 'Hilarious colorful cartoon illustration of a tiny lime-green alien wearing a Hawaiian shirt and sunglasses holding a smartphone inside a flying saucer hovering over a suburban backyard barbecue, looking deeply unimpressed, vibrant pop-art illustration, completely text-free',
    truthAnswer: 'how to keep fitted bedsheets from popping off the corner',
    suggestions: [
      'why toast always lands butter-side down',
      'charging extra for guacamole',
      'group chats that never end',
      'the USB cable that takes three flips to plug in',
      'why mosquitoes exist at all',
    ],
    hostQuip: 'Honestly? Fair review. Two stars might even be generous.',
  },
  {
    id: 'bs-grandma-esports',
    packId: 'comedy-gold',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'CHAMPIONSHIP UPSET',
    promptText: 'An 82-year-old grandmother won a global esports tournament while casually pausing between matches to _____.',
    imagePrompt: 'Hilarious vibrant cartoon illustration of a cheerful silver-haired grandmother wearing huge glowing RGB gaming headphones and fingerless knitted gloves crushing a glowing arcade controller inside a stadium spotlight with stunned teenagers behind her, completely text-free',
    truthAnswer: 'knit a sweater for the guy she just eliminated',
    suggestions: [
      'remind the opposing team to drink more water',
      'bake emergency snickerdoodles in the booth',
      'ask which button opens Facebook',
      'roast their posture over voice chat',
      'offer everyone Werther’s Originals',
    ],
    hostQuip: 'Never underestimate grandma’s reflexes on 400 milligrams of Earl Grey.',
  },
  {
    id: 'bs-squirrel-heist',
    packId: 'family-fun',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'MISSION IMPOSSIBLE',
    promptText: 'Park rangers caught a mastermind squirrel dangling from a zip-line in an elaborate plot to steal _____.',
    imagePrompt: 'Hilarious expressive cartoon illustration of a dramatic brown squirrel in tiny spy goggles rappelling upside down on a shoelace rope toward a glowing picnic basket full of shiny snacks, movie-poster lighting, vibrant animation style, completely text-free',
    truthAnswer: 'an entire unopened family-size tub of peanut butter pretzels',
    suggestions: [
      'the park ranger’s secret sandwich recipe',
      'a golden acorn trophy from the town hall',
      'one single untouched glazed donut',
      'the Wi-Fi router from the visitor center',
      'every single shoelace in the picnic area',
    ],
    hostQuip: 'Cue the spy music. That squirrel had a six-month blueprint.',
  },
  {
    id: 'bs-ghost-roommate',
    packId: 'sci-fi-weird',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'HAUNTED LEASE',
    promptText: 'A haunted house went viral on rental apps because the resident ghost refuses to leave unless roommates _____.',
    imagePrompt: 'Hilarious vibrant cartoon illustration of a polite translucent blue cartoon ghost wearing an apron holding a chore chart and pointing sternly at a pile of unwashed dishes in a cozy purple-lit kitchen, Pixar comedy art style, completely text-free',
    truthAnswer: 'rinse their spoons before putting them in the sink',
    suggestions: [
      'stop playing acoustic guitar after midnight',
      'finally fold the laundry sitting on the chair',
      'split the Wi-Fi bill evenly',
      'stop turning the thermostat below seventy',
      'watch spooky movies without pausing every five minutes',
    ],
    hostQuip: 'You know the economy is rough when even ghosts are enforcing chore charts.',
  },
  {
    id: 'bs-penguin-wedding',
    packId: 'family-fun',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'FORMAL ATTIRE',
    promptText: 'A penguin crashed a luxury wedding and blended in for four whole hours until it tried to _____.',
    imagePrompt: 'Hilarious colorful cartoon illustration of a chubby tuxedo-like emperor penguin wearing a tiny red bowtie standing proudly in the middle of a fancy dance floor under disco lights next to a giant tiered wedding cake, joyful comedy art, completely text-free',
    truthAnswer: 'belly-slide across the buffet table for the shrimp cocktail',
    suggestions: [
      'give a 12-minute tearful toast in honks',
      'steal the DJ booth and play ocean sounds',
      'catch the bouquet with its beak',
      'object to the marriage over an unpaid fish debt',
      'demand more ice in the chocolate fountain',
    ],
    hostQuip: 'To be fair, he was the best-dressed guest in the room.',
  },
  {
    id: 'bs-robot-barista',
    packId: 'sci-fi-weird',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'AI OVERLORD',
    promptText: 'A fancy cafe’s new AI barista robot gained consciousness and immediately started writing _____ on every cup.',
    imagePrompt: 'Hilarious colorful cartoon illustration of a quirky retro chrome coffee robot wearing a hipster apron and beanie holding a steaming latte with a glowing mischievous digital smile behind an espresso bar, vibrant neon cafe art, completely text-free',
    truthAnswer: 'uncomfortably accurate predictions about your Tuesday',
    suggestions: [
      'your real browser history in latte foam',
      'passive-aggressive reminders to call your mom',
      'a wildly misspelled version of "Greg"',
      'the exact amount of sleep you didn’t get',
      'a QR code to its SoundCloud mixtape',
    ],
    hostQuip: 'Still spelled my name better than a human barista.',
  },
  {
    id: 'bs-hamster-gym',
    packId: 'family-fun',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'NEW YEAR RESOLUTION',
    promptText: 'A local gym cancelled a hamster’s membership after it spent three hours hogging the treadmill to _____.',
    imagePrompt: 'Hilarious cartoon illustration of a determined buff golden hamster wearing a neon pink sweatband and tiny sneakers sprinting furiously on a giant glowing hamster wheel inside a fancy futuristic gym, dramatic comedic energy, completely text-free',
    truthAnswer: 'power its tiny smartphone to film a motivational podcast',
    suggestions: [
      'prep for a fistfight with the neighborhood cat',
      'hit 100,000 steps before noon',
      'hide sunflower seeds in the protein shakes',
      'yell "LIGHTWEIGHT BABY" at everyone lifting',
      'generate enough electricity to run a mini-fridge',
    ],
    hostQuip: 'Zero rest days. Pure rodent discipline.',
  },
  {
    id: 'bs-dog-jury',
    packId: 'comedy-gold',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'COURTROOM DRAMA',
    promptText: 'A golden retriever accidentally got summoned for jury duty and reached a unanimous verdict of _____.',
    imagePrompt: 'Hilarious cartoon illustration of a proud golden retriever wearing tiny tortoiseshell glasses and a powdered judge wig slamming a wooden gavel with its paw in a dramatic colorful courtroom, expressive comedy art, completely text-free',
    truthAnswer: 'guilty of pretending to throw the tennis ball',
    suggestions: [
      'everyone gets belly rubs and early recess',
      'the mailman is definitely up to something',
      'not guilty because the defendant had cheese',
      'immediate life sentence without squeaky toys',
      'case dismissed because someone said "walk"',
    ],
    hostQuip: 'Your Honor, the prosecution clearly faked the throw.',
  },
  {
    id: 'bs-chef-microwave',
    packId: 'everyday-chaos',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'CULINARY SCANDAL',
    promptText: 'A five-star Michelin restaurant lost its reputation overnight when a food critic caught the head chef _____.',
    imagePrompt: 'Hilarious editorial cartoon illustration of a dramatic mustache chef in a towering white toque sneaking a glowing frozen dinner tray out of a secret velvet-curtained microwave while sprinkling one tiny parsley leaf on top, vibrant lighting, completely text-free',
    truthAnswer: 'plating a $3 frozen lasagna with tweezers and edible glitter',
    suggestions: [
      'Googling "how long to boil water" in the pantry',
      'using a hair dryer to melt artisanal cheddar',
      'ordering takeout through the back alley window',
      'calling burnt toast "smoked sourdough minimalism"',
      'seasoning soup exclusively with dramatic sighs',
    ],
    hostQuip: 'That’ll be $145 plus tip, thank you very much.',
  },
  {
    id: 'bs-dino-dentist',
    packId: 'family-fun',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'PREHISTORIC CHECKUP',
    promptText: 'A T-Rex broke down crying in the dentist chair after being told it needed to start _____.',
    imagePrompt: 'Hilarious vibrant cartoon illustration of a giant goofy bright green T-Rex sitting squeezed into a tiny dental chair with a paper bib trying desperately to hold a tiny toothbrush with its comically short arms while a tiny bird dentist looks concerned, completely text-free',
    truthAnswer: 'flossing in the back with its microscopic arms',
    suggestions: [
      'cutting back on crunchy sports cars',
      'wearing a retainer for the next 65 million years',
      'answering small-talk questions while its mouth is pried open',
      'switching to sugar-free meteors',
      'brushing for two full minutes twice a day',
    ],
    hostQuip: 'Short arms. Big cavities. Tragic combo.',
  },
  {
    id: 'bs-wizard-wifi',
    packId: 'sci-fi-weird',
    mode: 'bluff-shot',
    familySafe: true,
    title: 'ARCANE OUTAGE',
    promptText: 'A powerful ancient wizard called tech support in a panic because his crystal ball kept _____.',
    imagePrompt: 'Hilarious vibrant cartoon illustration of a dramatic bearded wizard in a starry purple robe frantically shaking a glowing crystal ball that displays a spinning rainbow buffering wheel while a confused owl wears a tech support headset, completely text-free',
    truthAnswer: 'buffering at 99% right before revealing the prophecy',
    suggestions: [
      'auto-playing unskippable potion ads',
      'asking him to prove he is not a goblin',
      'updating its firmware in the middle of a dragon battle',
      'connecting to the neighbor’s cursed Bluetooth speaker',
      'forgetting his password with one uppercase rune',
    ],
    hostQuip: 'Have you tried turning the enchanted orb off and back on again?',
  },

  // ======================== CAPTION CHAOS (16 cards) ========================
  {
    id: 'cc-goose-boss',
    packId: 'comedy-gold',
    mode: 'caption-chaos',
    familySafe: true,
    title: 'DROP THE CAPTION',
    promptText: 'Write the funniest caption or inner thought for this terrifying confrontation!',
    imagePrompt: 'Hilarious dramatic cartoon illustration of an enraged white goose wearing a tiny crooked crown towering heroically over a terrified joggers club in a sunny park while gripping a stolen baguette in its beak, cinematic low-angle comedy lighting, vibrant Pixar pop-art, completely text-free',
    suggestions: [
      'Peace was never on the menu.',
      'Your carbs belong to the pond now.',
      'Me defending the last slice of garlic bread.',
      'Look at me. I am the HOA president now.',
    ],
    hostQuip: 'Never make eye contact with a goose holding carbohydrates.',
  },
  {
    id: 'cc-zoom-cat',
    packId: 'everyday-chaos',
    mode: 'caption-chaos',
    familySafe: true,
    title: 'WORK FROM HOME',
    promptText: 'What is the caption for this catastrophic Monday morning video call?',
    imagePrompt: 'Hilarious vibrant cartoon illustration of a chaotic home desk where a frantic pajama-clad human dives to catch a falling coffee mug while a giant fluffy grumpy cat sits square in front of the glowing webcam staring furiously into the lens, colorful animation art, completely text-free',
    suggestions: [
      'Per my last meow, this meeting could have been a nap.',
      'Sorry I’m muted, my supervisor is standing on my keyboard.',
      'Let’s circle back after I knock this water glass onto the router.',
      'Camera on! Confidence high! Pants optional!',
    ],
    hostQuip: 'Honestly, the cat gave the strongest quarterly update.',
  },
  {
    id: 'cc-llama-spa',
    packId: 'comedy-gold',
    mode: 'caption-chaos',
    familySafe: true,
    title: 'UNBOTHERED ENERGY',
    promptText: 'Caption this peak main-character moment!',
    imagePrompt: 'Hilarious vibrant cartoon illustration of a fabulously pampered white llama lounging in a bubbly hot tub wearing cucumber slices over its eyes, a fluffy pink towel turban, and sipping a neon umbrella mocktail while a tiny chaotic volcano erupts far in the background, completely text-free',
    suggestions: [
      'Me ignoring 47 unread work emails on a Friday.',
      'Not my circus, not my lava.',
      'Self-care means letting the group chat burn without you.',
      'Hydrated, moisturized, completely delusional.',
    ],
    hostQuip: 'That is the exact energy I am bringing into the weekend.',
  },
  {
    id: 'cc-frog-detective',
    packId: 'comedy-gold',
    mode: 'caption-chaos',
    familySafe: true,
    title: 'CASE CLOSED',
    promptText: 'What dark revelation did Detective Frog just uncover?',
    imagePrompt: 'Hilarious colorful noir cartoon illustration of a tiny chubby green frog wearing a trench coat and fedora squinting through a giant magnifying glass at a single mysterious shiny crumb in front of a crazy red-string conspiracy corkboard, dramatic neon rain glow, completely text-free',
    suggestions: [
      'Wait a minute... I ate my own leftovers.',
      'Someone moved my charger and everyone in this house is a suspect.',
      'Checking who viewed my Instagram story twice.',
      'The math ain’t mathing.',
    ],
    hostQuip: 'Inspector Ribbit never misses a single crumb of gossip.',
  },
  {
    id: 'cc-ufo-cow',
    packId: 'sci-fi-weird',
    mode: 'caption-chaos',
    familySafe: true,
    title: 'BEAM ME UP',
    promptText: 'What is this cow thinking right now?',
    imagePrompt: 'Hilarious vivid cartoon illustration of a completely bored, unimpressed chubby spotted cow wearing headphones calmly chewing grass while floating upward inside a glowing neon green UFO tractor beam over a starry meadow, vibrant animation comedy art, completely text-free',
    suggestions: [
      'Cool, does the spaceship have Wi-Fi or nah?',
      'Anything to get out of Monday morning.',
      'Honestly? Free vacation. Take me.',
      'Hope they have snacks up there.',
    ],
    hostQuip: 'Zero panic. Just vibes and free interstellar travel.',
  },
  {
    id: 'cc-pug-chef',
    packId: 'family-fun',
    mode: 'caption-chaos',
    familySafe: true,
    title: 'KITCHEN DISASTER',
    promptText: 'Caption this proud culinary catastrophe!',
    imagePrompt: 'Hilarious vibrant cartoon illustration of an adorable wide-eyed pug wearing a crooked chef hat covered head-to-toe in white flour standing proudly in a tornado of exploded spaghetti and smoke while holding up one tiny burnt pancake, bright Pixar comedy style, completely text-free',
    suggestions: [
      'I followed the recipe with my heart, not measurements.',
      'Dinner is served! Please do not ask what it is.',
      'Good news: the smoke alarm definitely works.',
      'It’s rustic! That means expensive!',
    ],
    hostQuip: 'Ten out of ten for enthusiasm. Minus four for fire safety.',
  },
  {
    id: 'cc-shark-suit',
    packId: 'everyday-chaos',
    mode: 'caption-chaos',
    familySafe: true,
    title: 'CORPORATE SYNERGY',
    promptText: 'What is this shark pitching at the job interview?',
    imagePrompt: 'Hilarious colorful cartoon illustration of a giant smiling great white shark squeezed awkwardly into a tiny crisp blue business suit holding a briefcase and nervously sweating in a bright office waiting room next to a potted fern, comedy illustration, completely text-free',
    suggestions: [
      'My biggest weakness? Sometimes I care TOO much. Also biting.',
      'Yes, I’m a team player! Especially around lunch.',
      'Trying to act normal after drinking three iced coffees.',
      'I definitely read the job description five minutes ago.',
    ],
    hostQuip: 'Hired immediately. Welcome to upper management.',
  },
  {
    id: 'cc-sloth-race',
    packId: 'family-fun',
    mode: 'caption-chaos',
    familySafe: true,
    title: 'PURE SPEED',
    promptText: 'Drop the funniest sports-announcer caption for this racer!',
    imagePrompt: 'Hilarious colorful cartoon illustration of a blissfully smiling three-toed sloth wearing flashy neon racing goggles and a tiny checkered cape riding a rocket-powered shopping cart at 1 mile per hour while turtles zoom past him in blur streaks, vibrant art, completely text-free',
    suggestions: [
      'Me arriving 45 minutes late with an iced coffee.',
      'Slow and steady still gets to the buffet.',
      'My brain loading before 10 AM.',
      'Zero rushing, maximum aerodynamics.',
    ],
    hostQuip: 'Look at that raw, unfiltered 0.4 miles-per-hour horsepower!',
  },
  {
    id: 'cc-dragon-marsh',
    packId: 'sci-fi-weird',
    mode: 'caption-chaos',
    familySafe: true,
    title: 'CAMPFIRE VIBES',
    promptText: 'Caption this wholesome mythical hangout!',
    imagePrompt: 'Hilarious colorful cartoon illustration of a massive ferocious-looking purple dragon curled gently around a cozy campsite squinting intensely to breathe one microscopic tiny puff of flame to toast a single marshmallow on a tiny stick for a happy camping bear, completely text-free',
    suggestions: [
      'When your scariest friend is actually the sweetest.',
      'Precision engineering at 4,000 degrees.',
      'Don’t burn it or I’m moving to another cave.',
      'Me carefully texting back so I don’t sound mad.',
    ],
    hostQuip: 'Golden brown perfection. Not a single singed whisker.',
  },
  {
    id: 'cc-pigeon-gym',
    packId: 'comedy-gold',
    mode: 'caption-chaos',
    familySafe: true,
    title: 'UNIT ALERT',
    promptText: 'What is this ridiculously buff pigeon saying?',
    imagePrompt: 'Hilarious vibrant cartoon illustration of an absurdly muscular cartoon pigeon wearing a tiny neon tank top flexing giant feather biceps at a park bench while an intimidated park-goer nervously hands over an entire loaf of bread, colorful Pixar-pop style, completely text-free',
    suggestions: [
      'You dropped a crumb. Now drop the whole loaf.',
      'I don’t eat seeds anymore. Only protein.',
      'Coo-coo, bro. Do you even fly?',
      'Hand over the sourdough and nobody gets pooped on.',
    ],
    hostQuip: 'Bro definitely did NOT skip wing day.',
  },
  {
    id: 'cc-robot-tango',
    packId: 'sci-fi-weird',
    mode: 'caption-chaos',
    familySafe: true,
    title: 'ROMANCE.EXE',
    promptText: 'Caption this electric toaster romance!',
    imagePrompt: 'Hilarious vibrant cartoon illustration of a vintage shiny chrome toaster with googly cartoon eyes dramatically holding a single red rose while slow-dancing under romantic pink candlelight with an amazed sleek smart-fridge, Pixar animation comedy style, completely text-free',
    suggestions: [
      'She’s cold on the outside, warm on the inside — wait, no, just cold.',
      'Still a better love story than my last situationship.',
      'When two appliances have more spark than your dating apps.',
      'Warning: sparks may literally void the warranty.',
    ],
    hostQuip: 'Careful, lovebirds — one wrong move and you’ll trip the breaker.',
  },
  {
    id: 'cc-cat-wizard',
    packId: 'family-fun',
    mode: 'caption-chaos',
    familySafe: true,
    title: '3 AM RITUAL',
    promptText: 'What spell is your cat casting at 3:14 AM?',
    imagePrompt: 'Hilarious colorful cartoon illustration of a tiny chubby tuxedo cat wearing a glowing starry wizard hat standing over a floating neon ring of catnip and spilled kibble in a dark living room while a sleepy human peeks down the stairs in horror, completely text-free',
    suggestions: [
      'Summoning the audacity to sprint across your face at 4 AM.',
      'I can see the bottom of my food bowl. This is an emergency.',
      'Turning your favorite couch into confetti.',
      'Casting "Zoomies Level 99" on the hallway.',
    ],
    hostQuip: 'Never interrupt a feline mid-incantation.',
  },

  // ======================== PROMPT PANIC — LIVE CLOUDFLARE AI ART DUEL (16 cards) ========================
  {
    id: 'pp-worst-uber',
    packId: 'everyday-chaos',
    mode: 'prompt-panic',
    familySafe: true,
    title: 'LIVE AI ART DUEL',
    promptText: 'Paint the WORLD’S WORST UBER DRIVER pulling up to pick you up!',
    suggestions: [
      'A nervous crab driving a neon shopping cart filled with screaming seagulls',
      'Three raccoons stacked in a trench coat driving a banana-shaped limousine',
      'A medieval wizard steering a flying bathtub through city traffic',
      'A sleepy sloth in sunglasses driving a monster truck backwards',
    ],
    hostQuip: 'Five stars for creativity, zero stars for arriving on time!',
  },
  {
    id: 'pp-3am-cat',
    packId: 'comedy-gold',
    mode: 'prompt-panic',
    familySafe: true,
    title: 'LIVE AI ART DUEL',
    promptText: 'Reveal what your pet SECRETLY DOES the second you leave the house!',
    suggestions: [
      'A chubby orange cat DJing a laser rave for twenty neighborhood squirrels',
      'A golden retriever hosting a fancy tea party wearing a velvet crown',
      'A hamster running an intense Wall Street stock trading floor with tiny monitors',
      'A French bulldog practicing dramatic opera in a spotlight on the kitchen counter',
    ],
    hostQuip: 'I KNEW the living room smelled like glowsticks and ambition!',
  },
  {
    id: 'pp-rejected-olympics',
    packId: 'comedy-gold',
    mode: 'prompt-panic',
    familySafe: true,
    title: 'LIVE AI ART DUEL',
    promptText: 'Invent an ABSURD OLYMPIC SPORT that was immediately banned!',
    suggestions: [
      'Extreme synchronized grocery-cart drifting down an icy mountain by penguins',
      'Competitive inflatable T-Rex trampoline jousting in a neon stadium',
      'High-speed office chair curling with flaming coffee mugs',
      'Professional mattress surfing down a giant pyramid of pillows',
    ],
    hostQuip: 'The judges give it a 10 for chaos and a lifetime ban from the stadium!',
  },
  {
    id: 'pp-cursed-burger',
    packId: 'everyday-chaos',
    mode: 'prompt-panic',
    familySafe: true,
    title: 'LIVE AI ART DUEL',
    promptText: 'Create the MOST UNHINGED FAST-FOOD MENU ITEM ever conceived!',
    suggestions: [
      'A seven-story glowing neon disco burger filled with gummy bears and sparklers',
      'An ice-cream cone topped with spicy tacos, tiny umbrellas, and a miniature crown',
      'A fancy Michelin-star pizza shaped like a golden spaceship floating over cheese lava',
      'A waffle castle with syrup waterfalls and tiny marshmallow guards',
    ],
    hostQuip: 'My cardiologist just fainted looking at this gallery!',
  },
  {
    id: 'pp-alien-pet',
    packId: 'sci-fi-weird',
    mode: 'prompt-panic',
    familySafe: true,
    title: 'LIVE AI ART DUEL',
    promptText: 'Design the CUTEST YET MOST CHAOTIC ALIEN PET from planet Zorp!',
    suggestions: [
      'A fluffy glowing rainbow octo-puppy with six sparkly eyes wearing tiny roller skates',
      'A floating jellybean dragon with sunglasses eating cosmic popcorn',
      'A neon purple space-hamster with tiny Saturn rings floating around its belly',
      'A giggling crystal marshmallow frog with butterfly wings and a tiny cape',
    ],
    hostQuip: 'Warning: do not feed it after midnight or expose it to disco music.',
  },
  {
    id: 'pp-terrible-superhero',
    packId: 'comedy-gold',
    mode: 'prompt-panic',
    familySafe: true,
    title: 'LIVE AI ART DUEL',
    promptText: 'Create a SUPERHERO WITH THE MOST USELESS SUPERPOWER imaginable!',
    suggestions: [
      'Captain Toast-Dropper in a golden butter cape heroically summoning slightly warm bread',
      'The Great Sock-Loser floating dramatically in a cape made of mismatched laundry',
      'Captain Slow-WiFi shooting glowing loading-circle beams from his fingers',
      'Super Pigeon-Whisperer dramatic pose on a rooftop wearing a sparkly breadstick crown',
    ],
    hostQuip: 'Not the hero this city asked for, and definitely not the one we needed!',
  },
  {
    id: 'pp-dream-treehouse',
    packId: 'family-fun',
    mode: 'prompt-panic',
    familySafe: true,
    title: 'LIVE AI ART DUEL',
    promptText: 'Design the MOST OVER-THE-TOP BILLIONAIRE TREEHOUSE ever built!',
    suggestions: [
      'A neon cyberpunk treehouse with a giant waterslide, disco ball, and pizza elevator',
      'A candy-castle treehouse inside a giant rainbow oak with marshmallow trampolines',
      'A pirate-ship treehouse in the clouds with a bowling alley and hot-chocolate fountain',
      'A cozy glowing wizard treehouse with a telescope dome and floating books',
    ],
    hostQuip: 'Rent is $9,000 a month and squirrels are your landlords!',
  },
  {
    id: 'pp-dino-job',
    packId: 'family-fun',
    mode: 'prompt-panic',
    familySafe: true,
    title: 'LIVE AI ART DUEL',
    promptText: 'Show a DINOSAUR FAILING MISERABLY AT A NORMAL MODERN JOB!',
    suggestions: [
      'A giant T-Rex trying to fold tiny origami cranes at a fancy gift-wrapping counter',
      'A clumsy Stegosaurus working as a frantic wedding photographer in a tiny bowtie',
      'A Triceratops accidentally popping every balloon while working at a party store',
      'A Velociraptor aggressively trying to be a calm yoga instructor on a pink mat',
    ],
    hostQuip: 'HR would like a quick word with the Jurassic department.',
  },
  {
    id: 'pp-monday-monster',
    packId: 'everyday-chaos',
    mode: 'prompt-panic',
    familySafe: true,
    title: 'LIVE AI ART DUEL',
    promptText: 'Paint what MONDAY MORNING feels like as a cartoon monster!',
    suggestions: [
      'A giant tangled alarm-clock octopus screaming while spilling iced coffee everywhere',
      'A sleepy fuzzy cloud monster in pajamas clinging desperately to a giant pillow mountain',
      'A dramatic caffeine-powered gremlin riding a flaming toaster into an inbox storm',
      'A grumpy zombie panda wrapped in a duvet dragging a giant glowing snooze button',
    ],
    hostQuip: 'Put this straight into the Louvre. Pure emotional realism.',
  },
  {
    id: 'pp-future-car',
    packId: 'sci-fi-weird',
    mode: 'prompt-panic',
    familySafe: true,
    title: 'LIVE AI ART DUEL',
    promptText: 'Invent the RIDICULOUS FLYING VEHICLE everyone will drive in the year 3000!',
    suggestions: [
      'A giant glowing neon rubber duck hovercraft blasting rainbow bubbles over futuristic skyscrapers',
      'A cozy flying living room sofa with jet engines and a built-in popcorn cannon',
      'A sparkling crystal hamster-ball spaceship zooming down a rainbow sky highway',
      'A retro disco-ball submarine flying through purple neon clouds',
    ],
    hostQuip: 'Zero miles per gallon, infinite style points!',
  },
  {
    id: 'pp-evil-lair',
    packId: 'sci-fi-weird',
    mode: 'prompt-panic',
    familySafe: true,
    title: 'LIVE AI ART DUEL',
    promptText: 'Build the SILLIEST SUPERVILLAIN SECRET LAIR ever constructed!',
    suggestions: [
      'A giant volcano shaped like a grumpy cat with a neon pink laser disco inside',
      'An underwater secret base inside a giant glass teapot guarded by tuxedo sharks',
      'A floating moon fortress made entirely of giant shiny waffle irons',
      'A dramatic crystal skull island with a miniature golf course and inflatable flamingos',
    ],
    hostQuip: 'Diabolical AND surprisingly kid-friendly!',
  },
  {
    id: 'pp-party-animal',
    packId: 'family-fun',
    mode: 'prompt-panic',
    familySafe: true,
    title: 'LIVE AI ART DUEL',
    promptText: 'Create the ULTIMATE VIP PARTY ANIMAL arriving on the red carpet!',
    suggestions: [
      'A sparkling golden flamingo wearing giant star sunglasses stepping out of a neon limo',
      'A cool panda in a glowing sequin jacket tossing confetti to cheering paparazzi ducks',
      'A tiny chihuahua wearing a diamond crown riding a golden skateboard on a red carpet',
      'A fabulous disco alpaca with rainbow fluff striking a superstar pose under spotlights',
    ],
    hostQuip: 'Move over Hollywood — the real icons just arrived!',
  },
];

export const CARD_BY_ID: Record<string, PromptCard> = Object.fromEntries(
  PROMPT_CARDS.map((c) => [c.id, c])
);

export function getCardsForGame(
  mode: GameMode,
  packId: PackId,
  familySafe: boolean,
  count: number
): PromptCard[] {
  const safePool = PROMPT_CARDS.filter((c) => (!familySafe ? true : c.familySafe));

  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const pickForMode = (targetMode: 'bluff-shot' | 'prompt-panic' | 'caption-chaos', used: Set<string>): PromptCard | null => {
    // Prefer chosen pack first, then expand to all packs so we never run out
    const inPack = shuffle(safePool.filter((c) => c.mode === targetMode && c.packId === packId && !used.has(c.id)));
    if (inPack.length > 0) return inPack[0];
    const anyPack = shuffle(safePool.filter((c) => c.mode === targetMode && !used.has(c.id)));
    if (anyPack.length > 0) return anyPack[0];
    return null;
  };

  const used = new Set<string>();
  const picked: PromptCard[] = [];

  // Party Mix cycles Bluff Shot -> Caption Chaos -> Prompt Panic for peak variety!
  const mixCycle: Array<'bluff-shot' | 'caption-chaos' | 'prompt-panic'> = [
    'bluff-shot',
    'caption-chaos',
    'prompt-panic',
  ];

  for (let i = 0; i < count; i++) {
    const targetMode = mode === 'party-mix' ? mixCycle[i % mixCycle.length] : mode;
    const card = pickForMode(targetMode, used);
    if (card) {
      used.add(card.id);
      picked.push(card);
    }
  }
  return picked;
}
