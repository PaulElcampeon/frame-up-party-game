import { MODE_CATALOG, PACK_CATALOG, PROMPT_CARDS } from '../shared/catalog';
import type { PackId } from '../shared/types';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderRobotsTxt(siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  return `User-agent: *
Allow: /
Allow: /api/art/
Disallow: /api/rooms
Disallow: /api/media/
Disallow: /ws/

Sitemap: ${base}/sitemap.xml
`;
}

export function renderLlmsTxt(siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  return `# FRAME UP!

> Free multiplayer browser and mobile movie-night party game — no app download or sign-up required.

## Summary
FRAME UP! lets 2 to 10 friends play together on phones, tablets, laptops, or a living-room TV using a 4-letter room code or scannable QR code (or play solo anytime vs free Computer opponents).

## Game Modes
- **Party Mix** (${base}/modes): Rotates Bluff Shot, Caption Chaos, and Prompt Panic every round.
- **Bluff Shot** (${base}/modes/bluff-shot): Visual bluffing party game (like Fibbage). Study an illustrated scene, write a fake headline punchline to fool friends, and spot the real absurd story.
- **Prompt Panic** (${base}/modes/prompt-panic): Live art studio duel. Every player types a funny scene prompt on their phone and custom artwork is painted live for an anonymous gallery vote.
- **Caption Chaos** (${base}/modes/caption-chaos): Rapid-fire meme & comic caption battle with Comedy Gold bonus laughs.

## Comedy Packs
- **Comedy Gold** (${base}/packs/comedy-gold): Absurd animals, heist mishaps, and comedy chaos.
- **Everyday Chaos** (${base}/packs/everyday-chaos): Work calls, flat-pack furniture meltdowns, and daily disasters.
- **Sci-Fi & Weird** (${base}/packs/sci-fi-weird): Aliens, medieval drive-thrus, and enchanted tech glitches.
- **Family Night** (${base}/packs/family-fun): Wholesome, goofy fun for all ages.

## Key Links
- Play Free Now: ${base}/
- How to Play: ${base}/how-to-play
- All Game Modes: ${base}/modes
- Comedy Packs: ${base}/packs
- FAQ: ${base}/faq
`;
}

export function renderSitemapXml(siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  const now = new Date().toISOString().slice(0, 10);

  const entries: Array<{
    loc: string;
    priority: string;
    changefreq: string;
    images?: Array<{ loc: string; title: string }>;
  }> = [
    {
      loc: `${base}/`,
      priority: '1.0',
      changefreq: 'weekly',
      images: [
        { loc: `${base}/og-image.jpg`, title: 'FRAME UP! Movie-Night Multiplayer Party Game' },
        { loc: `${base}/api/art/card/bs-raccoon-mortgage?v=2`, title: 'Raccoon Mortgage Heist — Bluff Shot Scene' },
        { loc: `${base}/api/art/card/cc-goose-boss?v=2`, title: 'The Baguette Overlord — Caption Chaos Scene' },
      ],
    },
    { loc: `${base}/how-to-play`, priority: '0.9', changefreq: 'monthly' },
    { loc: `${base}/modes`, priority: '0.9', changefreq: 'monthly' },
    {
      loc: `${base}/modes/bluff-shot`,
      priority: '0.85',
      changefreq: 'monthly',
      images: [
        { loc: `${base}/api/art/card/bs-raccoon-mortgage?v=2`, title: 'Bluff Shot — Raccoon Mortgage Heist' },
        { loc: `${base}/api/art/card/bs-knight-drivethru?v=2`, title: 'Bluff Shot — Drive-Thru Medieval Knight' },
      ],
    },
    { loc: `${base}/modes/prompt-panic`, priority: '0.85', changefreq: 'monthly' },
    {
      loc: `${base}/modes/caption-chaos`,
      priority: '0.85',
      changefreq: 'monthly',
      images: [
        { loc: `${base}/api/art/card/cc-goose-boss?v=2`, title: 'Caption Chaos — Park Goose with Baguette' },
        { loc: `${base}/api/art/card/cc-llama-spa?v=2`, title: 'Caption Chaos — Unbothered Spa Llama' },
      ],
    },
    { loc: `${base}/packs`, priority: '0.8', changefreq: 'monthly' },
    ...PACK_CATALOG.map((p) => {
      const sampleCards = PROMPT_CARDS.filter((c) => c.packId === p.id && c.imagePrompt).slice(0, 2);
      return {
        loc: `${base}/packs/${p.id}`,
        priority: '0.75',
        changefreq: 'monthly',
        images: sampleCards.map((c) => ({
          loc: `${base}/api/art/card/${c.id}?v=2`,
          title: `${p.name} — ${c.title}`,
        })),
      };
    }),
    { loc: `${base}/faq`, priority: '0.8', changefreq: 'monthly' },
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries
  .map((u) => {
    const imgXml = (u.images || [])
      .map(
        (img) => `    <image:image>
      <image:loc>${escapeHtml(img.loc)}</image:loc>
      <image:title>${escapeHtml(img.title)}</image:title>
    </image:image>`
      )
      .join('\n');
    return `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>${imgXml ? `\n${imgXml}` : ''}
  </url>`;
  })
  .join('\n')}
</urlset>`;
}

export function injectMetaTags(
  html: string,
  meta: {
    title: string;
    description: string;
    url: string;
    image: string;
    robots?: string;
  }
): string {
  let out = html;
  const t = escapeHtml(meta.title);
  const d = escapeHtml(meta.description);
  const u = escapeHtml(meta.url);
  const img = escapeHtml(meta.image);

  out = out.replace(/<title>.*?<\/title>/s, `<title>${t}</title>`);
  out = out.replace(/<meta name="description" content=".*?"\s*\/>/, `<meta name="description" content="${d}" />`);
  if (meta.robots) {
    out = out.replace(/<meta name="robots" content=".*?"\s*\/>/, `<meta name="robots" content="${escapeHtml(meta.robots)}" />`);
  }
  out = out.replace(/<link rel="canonical" href=".*?"\s*\/>/, `<link rel="canonical" href="${u}" />`);
  out = out.replace(/<meta property="og:title" content=".*?"\s*\/>/, `<meta property="og:title" content="${t}" />`);
  out = out.replace(/<meta property="og:description" content=".*?"\s*\/>/, `<meta property="og:description" content="${d}" />`);
  out = out.replace(/<meta property="og:url" content=".*?"\s*\/>/, `<meta property="og:url" content="${u}" />`);
  out = out.replace(/<meta property="og:image" content=".*?"\s*\/>/, `<meta property="og:image" content="${img}" />`);
  out = out.replace(/<meta property="og:image:secure_url" content=".*?"\s*\/>/, `<meta property="og:image:secure_url" content="${img}" />`);
  out = out.replace(/<meta name="twitter:title" content=".*?"\s*\/>/, `<meta name="twitter:title" content="${t}" />`);
  out = out.replace(/<meta name="twitter:description" content=".*?"\s*\/>/, `<meta name="twitter:description" content="${d}" />`);
  out = out.replace(/<meta name="twitter:image" content=".*?"\s*\/>/, `<meta name="twitter:image" content="${img}" />`);
  return out;
}

function seoLayout(opts: {
  siteUrl: string;
  path: string;
  title: string;
  description: string;
  breadcrumbs: Array<{ name: string; path: string }>;
  bodyHtml: string;
  extraSchemas?: Array<Record<string, unknown>>;
}): string {
  const base = opts.siteUrl.replace(/\/+$/, '');
  const fullUrl = `${base}${opts.path}`;
  const ogImg = `${base}/og-image.jpg`;

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: opts.breadcrumbs.map((b, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: b.name,
      item: `${base}${b.path}`,
    })),
  };

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [breadcrumbSchema, ...(opts.extraSchemas || [])],
  };

  const breadcrumbHtml = opts.breadcrumbs
    .map((b, i) =>
      i === opts.breadcrumbs.length - 1
        ? `<span>${escapeHtml(b.name)}</span>`
        : `<a href="${escapeHtml(b.path)}">${escapeHtml(b.name)}</a> <span style="opacity:.45;">/</span> `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(opts.title)}</title>
  <meta name="description" content="${escapeHtml(opts.description)}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
  <link rel="canonical" href="${escapeHtml(fullUrl)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:site_name" content="FRAME UP!" />
  <meta property="og:title" content="${escapeHtml(opts.title)}" />
  <meta property="og:description" content="${escapeHtml(opts.description)}" />
  <meta property="og:url" content="${escapeHtml(fullUrl)}" />
  <meta property="og:image" content="${escapeHtml(ogImg)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(opts.title)}" />
  <meta name="twitter:description" content="${escapeHtml(opts.description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImg)}" />
  <meta name="theme-color" content="#0d0a0e" />
  <script type="application/ld+json">${JSON.stringify(graph)}</script>
  <style>
    :root { --bg:#0d0a0e; --card:#18131b; --crimson:#c92a3e; --gold:#eab963; --text:#fbf5e9; --muted:#b5a99d; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; background: radial-gradient(ellipse at 50% -10%, #261820, var(--bg) 60%); color: var(--text); line-height: 1.65; }
    a { color: var(--gold); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 960px; margin: 0 auto; padding: 28px 20px 80px; }
    nav.top { display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap; margin-bottom:26px; padding-bottom:16px; border-bottom:1px solid rgba(245,226,190,0.14); }
    .brand { font-weight:900; font-size:1.25rem; letter-spacing:0.06em; color: var(--text); text-decoration:none !important; }
    .brand span { color: var(--gold); }
    .nav-links { display:flex; align-items:center; gap:16px; font-weight:700; font-size:0.9rem; flex-wrap:wrap; }
    .cta { display:inline-block; background: linear-gradient(180deg, var(--crimson), #a51c2d); color:#fffaf2 !important; padding:10px 20px; border-radius:12px; font-weight:800; box-shadow:0 4px 0 #630f1a; text-decoration:none !important; }
    .crumbs { font-size:0.82rem; color: var(--muted); margin-bottom:18px; }
    h1 { font-size: clamp(1.9rem, 4.8vw, 3rem); line-height:1.1; margin:0 0 12px; }
    h2 { font-size:1.45rem; color: var(--gold); margin-top:34px; }
    h3 { margin: 0 0 8px; }
    .lead { font-size:1.06rem; color: var(--muted); max-width:700px; }
    .grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap:16px; margin-top:20px; }
    .card { background: var(--card); border:1px solid rgba(245,226,190,0.14); border-radius:16px; padding:20px; }
    .scene-card { background: var(--card); border:1px solid rgba(245,226,190,0.14); border-radius:16px; overflow:hidden; }
    .scene-card img { width:100%; aspect-ratio:4/3; object-fit:cover; display:block; }
    .scene-card-body { padding:14px 16px; }
    .badge { display:inline-block; font-size:0.7rem; font-weight:800; letter-spacing:0.1em; padding:3px 10px; border-radius:999px; background:rgba(234,185,99,0.14); color:var(--gold); margin-bottom:8px; }
    .faq-item { background: var(--card); border:1px solid rgba(245,226,190,0.14); border-radius:14px; padding:18px 20px; margin-bottom:12px; }
    .faq-item p { margin: 6px 0 0; color: var(--muted); }
    footer { margin-top:56px; padding-top:22px; border-top:1px solid rgba(245,226,190,0.14); color:var(--muted); font-size:0.86rem; display:flex; justify-content:space-between; flex-wrap:wrap; gap:12px; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="top" aria-label="Main Navigation">
      <a class="brand" href="/">🎬 FRAME <span>UP!</span></a>
      <div class="nav-links">
        <a href="/how-to-play">How to Play</a>
        <a href="/modes">Modes</a>
        <a href="/packs">Packs</a>
        <a href="/faq">FAQ</a>
        <a class="cta" href="/">Play Free Now →</a>
      </div>
    </nav>
    <div class="crumbs" aria-label="Breadcrumb">${breadcrumbHtml}</div>
    ${opts.bodyHtml}
    <footer>
      <span>FRAME UP! — Free Browser &amp; Mobile Movie-Night Party Game</span>
      <span><a href="/">Play</a> · <a href="/how-to-play">How to Play</a> · <a href="/modes">Modes</a> · <a href="/packs">Packs</a> · <a href="/faq">FAQ</a></span>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHowToPlayHtml(siteUrl: string): string {
  return seoLayout({
    siteUrl,
    path: '/how-to-play',
    title: 'How to Play FRAME UP! — Free Browser & Phone Multiplayer Party Game',
    description:
      'Learn how to host and play FRAME UP! in 30 seconds. No app download needed — join by 4-letter room code or QR code on any phone, tablet, laptop, or TV.',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'How to Play', path: '/how-to-play' },
    ],
    extraSchemas: [
      {
        '@type': 'HowTo',
        name: 'How to Host and Play FRAME UP! Party Game',
        description: 'Start a free browser and phone multiplayer party room in under 30 seconds.',
        totalTime: 'PT1M',
        step: [
          { '@type': 'HowToStep', name: 'Open a Screening Room', text: 'Tap Create Party Room to generate a 4-letter room code and scannable QR code, or tap Quick Solo vs Computer.' },
          { '@type': 'HowToStep', name: 'Join on Any Phone', text: 'Friends scan the QR code or enter the 4-letter room code in their phone browser and pick a cast mascot.' },
          { '@type': 'HowToStep', name: 'Bluff, Paint, or Caption', text: 'Submit sneaky fake headlines in Bluff Shot, paint custom scenes in Prompt Panic, or write punchlines in Caption Chaos.' },
          { '@type': 'HowToStep', name: 'Vote & Win the Golden Frame', text: 'Vote for your favorite entry, award Comedy Gold laughs, and climb the Box Office standings to the Awards Podium.' },
        ],
      },
    ],
    bodyHtml: `
      <h1>How to Play FRAME UP! 🎬</h1>
      <p class="lead">Zero downloads, zero sign-ups, instant laughs. Host on a laptop or living-room TV while everyone plays on their phones — or jump straight into Solo vs Computer.</p>
      <div class="grid">
        <div class="card"><div class="badge">STEP 1</div><h3>Create a Room</h3><p>Tap <strong>Create Party Room</strong> to generate a 4-letter room code and scannable QR code. Playing solo? Tap <strong>Quick Solo vs Computer</strong> to jump straight in.</p></div>
        <div class="card"><div class="badge">STEP 2</div><h3>Join on Any Phone</h3><p>Friends scan the QR code or type the 4-letter code in any mobile browser, choose a stage name, and pick one of 8 cast mascots.</p></div>
        <div class="card"><div class="badge">STEP 3</div><h3>Bluff, Paint &amp; Caption</h3><p>Pitch fake headlines in <a href="/modes/bluff-shot">Bluff Shot</a>, create custom art in <a href="/modes/prompt-panic">Prompt Panic</a>, or drop punchlines in <a href="/modes/caption-chaos">Caption Chaos</a>.</p></div>
        <div class="card"><div class="badge">STEP 4</div><h3>Vote &amp; Claim the Crown</h3><p>Select your favorite card, tap 😂 to award bonus Comedy Gold points, lock in your ballot, and celebrate at the Golden Frame Awards Podium.</p></div>
      </div>
      <h2>Scoring Breakdown</h2>
      <div class="card">
        <p>🕵️ <strong>Bluff Shot:</strong> +1,000 pts for spotting the real story (+200 streak bonus), +500 pts for every friend fooled by your fake bluff, and +250 pts per 😂 Comedy Gold laugh.</p>
        <p>🎨 <strong>Prompt Panic &amp; 💬 Caption Chaos:</strong> +600 pts per player vote, +400 pts Round Crown bonus for the top scorer, and +250 pts per 😂 Comedy Gold laugh.</p>
      </div>
      <p style="margin-top:28px;"><a class="cta" href="/">Start a Free Party Room →</a></p>
    `,
  });
}

export function renderModesHtml(siteUrl: string): string {
  const modeLinks: Record<string, string> = {
    'bluff-shot': '/modes/bluff-shot',
    'prompt-panic': '/modes/prompt-panic',
    'caption-chaos': '/modes/caption-chaos',
  };
  const cards = MODE_CATALOG.map((m) => {
    const link = modeLinks[m.id];
    return `<div class="card"><div class="badge">${escapeHtml(m.badge)}</div><h3>${m.emoji} ${escapeHtml(m.name)}</h3><p><strong>${escapeHtml(m.tagline)}</strong></p><p>${escapeHtml(m.description)}</p>${link ? `<p style="margin-top:12px;"><a href="${link}">Explore ${escapeHtml(m.name)} →</a></p>` : ''}</div>`;
  }).join('');
  return seoLayout({
    siteUrl,
    path: '/modes',
    title: 'Game Modes — FRAME UP! Free Browser & Mobile Party Game',
    description:
      'Explore all 4 party modes in FRAME UP!: Party Mix, Bluff Shot visual Fibbage, Prompt Panic live custom art duels, and Caption Chaos meme showdowns.',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Game Modes', path: '/modes' },
    ],
    extraSchemas: [
      {
        '@type': 'ItemList',
        name: 'FRAME UP! Party Game Modes',
        itemListElement: MODE_CATALOG.map((m, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: m.name,
          description: m.description,
        })),
      },
    ],
    bodyHtml: `
      <h1>4 Movie-Night Party Modes 🎬</h1>
      <p class="lead">Switch modes in the lobby anytime. Instant multiplayer on phones, tablets, laptops, and TVs with zero downloads.</p>
      <div class="grid">${cards}</div>
      <p style="margin-top:28px;"><a class="cta" href="/">Play Any Mode Free →</a></p>
    `,
  });
}

export function renderModeDetailHtml(
  siteUrl: string,
  modeSlug: 'bluff-shot' | 'prompt-panic' | 'caption-chaos'
): string {
  const config = {
    'bluff-shot': {
      title: 'Bluff Shot — Free Visual Bluffing Party Game Online (Like Fibbage)',
      metaDesc:
        'Play Bluff Shot free in your browser or on phones! Inspect hilarious illustrated scenes, write sneaky fake headlines to fool friends, and spot the real story.',
      h1: '🕵️ Bluff Shot — Visual Bluffing Party Game',
      lead: 'Love Fibbage and social bluffing games? In Bluff Shot, every round reveals an absurd illustrated scene with a missing headline punchline. Out-bluff your friends and hunt down the one real story.',
      tips: [
        'Match the tone of the real headline — deadpan, specific details fool twice as many friends as random nonsense.',
        'Keep your streak alive! Spotting the real story two rounds in a row adds a +200 Truth Sniper streak bonus.',
        'Even if you guess wrong, writing the funniest bluff can still earn +250 😂 Comedy Gold bonuses from the room.',
      ],
    },
    'prompt-panic': {
      title: 'Prompt Panic — Free Live Art Studio Duel Party Game on Phones',
      metaDesc:
        'Play Prompt Panic free in any browser! Type absurd scene prompts on your phone, watch custom artwork get painted live in seconds, and vote for the funniest masterpiece.',
      h1: '🎨 Prompt Panic — Live Art Studio Duel',
      lead: 'Zero drawing skill required — pure comedic imagination. Every contestant types a wild visual scene on their phone, our darkroom develops every canvas live in seconds, and the room votes on the best masterpiece.',
      tips: [
        'Specific visual details (funny costumes, dramatic lighting, unexpected animals) create the biggest gallery laughs.',
        'Tap any artwork during voting to open the fullscreen zoom viewer before locking in your ballot.',
        'Need quick inspiration? Tap Inspire Me for instant comedy sparks.',
      ],
    },
    'caption-chaos': {
      title: 'Caption Chaos — Free Online Meme & Caption Party Game for Friends',
      metaDesc:
        'Play Caption Chaos free in your browser and on phones! Write the funniest caption, roast, or inner monologue for absurd illustrated scenes and win the Round Crown.',
      h1: '💬 Caption Chaos — Meme & Punchline Showdown',
      lead: 'Fast-paced, laugh-out-loud comedy inspired by Quiplash and classic meme caption games. A ridiculously expressive scene hits the big screen — whoever drops the sharpest punchline takes the crown.',
      tips: [
        'Short, punchy one-liners almost always beat long paragraphs during fast voting rounds.',
        'Write from the character’s inner monologue or frame it like a relatable Monday-morning text.',
        'Don’t forget to tap 😂 on your second-favorite caption so comedy legends get bonus points.',
      ],
    },
  }[modeSlug];

  const samples = PROMPT_CARDS.filter((c) => c.mode === modeSlug).slice(0, 4);
  const sampleHtml = samples
    .map((c) =>
      c.imagePrompt
        ? `<div class="scene-card"><img src="/api/art/card/${escapeHtml(c.id)}?v=2" alt="${escapeHtml(c.title)} — ${escapeHtml(c.promptText)}" loading="lazy" /><div class="scene-card-body"><div class="badge">${escapeHtml(c.title)}</div><p style="margin:0;font-size:0.92rem;color:var(--muted);">${escapeHtml(c.promptText)}</p></div></div>`
        : `<div class="card"><div class="badge">${escapeHtml(c.title)}</div><p style="margin:0;font-weight:700;">${escapeHtml(c.promptText)}</p></div>`
    )
    .join('');

  return seoLayout({
    siteUrl,
    path: `/modes/${modeSlug}`,
    title: config.title,
    description: config.metaDesc,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Game Modes', path: '/modes' },
      { name: modeSlug.replace('-', ' ').replace(/\b\w/g, (m) => m.toUpperCase()), path: `/modes/${modeSlug}` },
    ],
    bodyHtml: `
      <h1>${config.h1}</h1>
      <p class="lead">${escapeHtml(config.lead)}</p>
      <p style="margin-top:20px;"><a class="cta" href="/">Play ${escapeHtml(modeSlug.replace('-', ' ').replace(/\b\w/g, (m) => m.toUpperCase()))} Free →</a></p>
      <h2>Sample Scenes &amp; Prompts</h2>
      <div class="grid">${sampleHtml}</div>
      <h2>Pro Strategy Tips</h2>
      <div class="card">
        <ul style="margin:0;padding-left:20px;color:var(--muted);">
          ${config.tips.map((t) => `<li style="margin-bottom:8px;">${escapeHtml(t)}</li>`).join('')}
        </ul>
      </div>
    `,
  });
}

export function renderPacksHtml(siteUrl: string): string {
  const cards = PACK_CATALOG.map((p) => {
    const count = PROMPT_CARDS.filter((c) => c.packId === p.id).length;
    return `<div class="card"><div class="badge">${count} CURATED PROMPTS</div><h3>${p.emoji} ${escapeHtml(p.name)}</h3><p>${escapeHtml(p.tagline)}</p><p style="margin-top:12px;"><a href="/packs/${p.id}">Preview ${escapeHtml(p.name)} Scenes →</a></p></div>`;
  }).join('');
  return seoLayout({
    siteUrl,
    path: '/packs',
    title: 'Comedy Packs — FRAME UP! Free Browser Party Game',
    description:
      'Browse curated visual comedy packs for game night: Comedy Gold, Everyday Chaos, Sci-Fi & Weird, and Family Night.',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Comedy Packs', path: '/packs' },
    ],
    extraSchemas: [
      {
        '@type': 'ItemList',
        name: 'FRAME UP! Comedy Packs',
        itemListElement: PACK_CATALOG.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: p.name,
          url: `${siteUrl.replace(/\/+$/, '')}/packs/${p.id}`,
        })),
      },
    ],
    bodyHtml: `
      <h1>Curated Comedy Packs 🍿</h1>
      <p class="lead">Every script pack includes custom illustrated scenes, witty prompt sparks, and family-friendly fun for friends, roommates, or family movie night.</p>
      <div class="grid">${cards}</div>
      <p style="margin-top:28px;"><a class="cta" href="/">Pick a Pack &amp; Play Free →</a></p>
    `,
  });
}

export function renderPackDetailHtml(siteUrl: string, packId: PackId): string {
  const pack = PACK_CATALOG.find((p) => p.id === packId) || PACK_CATALOG[0];
  const cards = PROMPT_CARDS.filter((c) => c.packId === pack.id);
  const gridHtml = cards
    .map((c) =>
      c.imagePrompt
        ? `<div class="scene-card"><img src="/api/art/card/${escapeHtml(c.id)}?v=2" alt="${escapeHtml(pack.name)} scene: ${escapeHtml(c.title)}" loading="lazy" /><div class="scene-card-body"><div class="badge">${escapeHtml(c.mode.replace('-', ' ').toUpperCase())}</div><h3>${escapeHtml(c.title)}</h3><p style="margin:0;font-size:0.9rem;color:var(--muted);">${escapeHtml(c.promptText)}</p></div></div>`
        : `<div class="card"><div class="badge">PROMPT PANIC</div><h3>${escapeHtml(c.title)}</h3><p style="margin:0;color:var(--muted);">${escapeHtml(c.promptText)}</p></div>`
    )
    .join('');

  return seoLayout({
    siteUrl,
    path: `/packs/${pack.id}`,
    title: `${pack.name} Pack — FRAME UP! Free Browser Party Game`,
    description: `Preview all ${cards.length} comedy prompts and illustrated scenes in the ${pack.name} pack for FRAME UP!: ${pack.tagline}.`,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Comedy Packs', path: '/packs' },
      { name: pack.name, path: `/packs/${pack.id}` },
    ],
    bodyHtml: `
      <h1>${pack.emoji} ${escapeHtml(pack.name)} Pack</h1>
      <p class="lead">${escapeHtml(pack.tagline)} — ${cards.length} curated prompts ready to play free in your browser.</p>
      <p style="margin-top:18px;"><a class="cta" href="/">Play ${escapeHtml(pack.name)} Free →</a></p>
      <div class="grid">${gridHtml}</div>
    `,
  });
}

export function renderFaqHtml(siteUrl: string): string {
  const faqs = [
    {
      q: 'Is FRAME UP! completely free to play?',
      a: 'Yes! FRAME UP! is 100% free to play in any mobile or desktop browser with no downloads, no accounts, and no paywalls.',
    },
    {
      q: 'Do my friends need to download an app on their phones?',
      a: 'No app needed. Friends simply scan the lobby QR code with their phone camera or visit the site and enter your 4-letter room code.',
    },
    {
      q: 'How many players can join one room?',
      a: 'Between 2 and 10 friends can play together in a single room — or you can play solo anytime using Quick Solo vs Computer.',
    },
    {
      q: 'Can we play FRAME UP! on a living-room TV like Jackbox?',
      a: 'Yes! Choose TV Big Screen when opening a room on a laptop, desktop, or smart TV so the main screen displays the scenes, votes, and awards while everyone enters answers secretly on their phones.',
    },
    {
      q: 'Does FRAME UP! work over Zoom, Discord, or FaceTime?',
      a: 'Absolutely. Share your room link or 4-letter code in chat — everyone plays in sync on their own phone or browser tab from anywhere in the world.',
    },
    {
      q: 'What happens if someone accidentally refreshes their phone mid-game?',
      a: 'FRAME UP! automatically saves a reconnect token in your browser tab so refreshing drops you straight back into your exact seat with your score intact.',
    },
    {
      q: 'Is FRAME UP! family-friendly?',
      a: 'Yes! All curated script packs — including the dedicated Family Night pack — are crafted to be hilarious and family-safe for mixed-age game nights.',
    },
    {
      q: 'What are the differences between Bluff Shot, Prompt Panic, and Caption Chaos?',
      a: 'Bluff Shot is a visual trivia bluffing game where you fool friends with fake headlines; Prompt Panic lets players type wild scene prompts that are painted live into custom art for a gallery vote; Caption Chaos is a rapid-fire meme caption showdown.',
    },
  ];

  return seoLayout({
    siteUrl,
    path: '/faq',
    title: 'FAQ — FRAME UP! Free Browser & Mobile Party Game',
    description:
      'Answers to common questions about FRAME UP!: how to join on phones, TV Big Screen mode, Zoom & Discord play, solo vs Computer mode, and family-friendly packs.',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'FAQ', path: '/faq' },
    ],
    extraSchemas: [
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.a,
          },
        })),
      },
    ],
    bodyHtml: `
      <h1>Frequently Asked Questions 🍿</h1>
      <p class="lead">Everything you need to know about hosting a free movie-night party game in your browser or on phones.</p>
      <div style="margin-top:24px;">
        ${faqs.map((f) => `<div class="faq-item"><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></div>`).join('')}
      </div>
      <p style="margin-top:26px;"><a class="cta" href="/">Open a Free Party Room →</a></p>
    `,
  });
}
