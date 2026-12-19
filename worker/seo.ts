import { MODE_CATALOG, PACK_CATALOG, PROMPT_CARDS } from '../shared/catalog';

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
Disallow: /api/
Disallow: /ws/

Sitemap: ${base}/sitemap.xml
`;
}

export function renderSitemapXml(siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  const now = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: `${base}/`, priority: '1.0', changefreq: 'weekly' },
    { loc: `${base}/how-to-play`, priority: '0.9', changefreq: 'monthly' },
    { loc: `${base}/modes`, priority: '0.9', changefreq: 'monthly' },
    { loc: `${base}/packs`, priority: '0.8', changefreq: 'monthly' },
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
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
  }
): string {
  let out = html;
  const t = escapeHtml(meta.title);
  const d = escapeHtml(meta.description);
  const u = escapeHtml(meta.url);
  const img = escapeHtml(meta.image);

  out = out.replace(/<title>.*?<\/title>/s, `<title>${t}</title>`);
  out = out.replace(/<meta name="description" content=".*?"\s*\/>/, `<meta name="description" content="${d}" />`);
  out = out.replace(/<link rel="canonical" href=".*?"\s*\/>/, `<link rel="canonical" href="${u}" />`);
  out = out.replace(/<meta property="og:title" content=".*?"\s*\/>/, `<meta property="og:title" content="${t}" />`);
  out = out.replace(/<meta property="og:description" content=".*?"\s*\/>/, `<meta property="og:description" content="${d}" />`);
  out = out.replace(/<meta property="og:url" content=".*?"\s*\/>/, `<meta property="og:url" content="${u}" />`);
  out = out.replace(/<meta property="og:image" content=".*?"\s*\/>/, `<meta property="og:image" content="${img}" />`);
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
  bodyHtml: string;
  jsonLd?: Record<string, unknown>;
}): string {
  const base = opts.siteUrl.replace(/\/+$/, '');
  const fullUrl = `${base}${opts.path}`;
  const ogImg = `${base}/api/art/og`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(opts.title)}</title>
  <meta name="description" content="${escapeHtml(opts.description)}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${escapeHtml(fullUrl)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="FRAME UP!" />
  <meta property="og:title" content="${escapeHtml(opts.title)}" />
  <meta property="og:description" content="${escapeHtml(opts.description)}" />
  <meta property="og:url" content="${escapeHtml(fullUrl)}" />
  <meta property="og:image" content="${escapeHtml(ogImg)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(opts.title)}" />
  <meta name="twitter:description" content="${escapeHtml(opts.description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImg)}" />
  <meta name="theme-color" content="#0d0a0e" />
  ${opts.jsonLd ? `<script type="application/ld+json">${JSON.stringify(opts.jsonLd)}</script>` : ''}
  <style>
    :root { --bg:#0d0a0e; --card:#18131b; --crimson:#c92a3e; --gold:#eab963; --text:#fbf5e9; --muted:#b5a99d; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; background: radial-gradient(ellipse at 50% -10%, #261820, var(--bg) 60%); color: var(--text); line-height: 1.65; }
    a { color: var(--gold); text-decoration: none; }
    .wrap { max-width: 960px; margin: 0 auto; padding: 32px 20px 80px; }
    nav { display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap; margin-bottom:40px; padding-bottom:18px; border-bottom:1px solid rgba(245,226,190,0.14); }
    .brand { font-weight:900; font-size:1.3rem; letter-spacing:0.06em; color: var(--cream, #fbf5e9); }
    .nav-links { display:flex; align-items:center; gap:18px; font-weight:700; font-size:0.92rem; }
    .cta { display:inline-block; background: linear-gradient(180deg, var(--crimson), #a51c2d); color:#fffaf2; padding:10px 20px; border-radius:12px; font-weight:800; box-shadow:0 4px 0 #630f1a; }
    h1 { font-size: clamp(2rem, 5vw, 3.1rem); line-height:1.1; margin:0 0 14px; }
    h2 { font-size:1.5rem; color: var(--gold); margin-top:34px; }
    .lead { font-size:1.08rem; color: var(--muted); max-width:680px; }
    .grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:18px; margin-top:24px; }
    .card { background: var(--card); border:1px solid rgba(245,226,190,0.14); border-radius:18px; padding:22px; }
    .badge { display:inline-block; font-size:0.72rem; font-weight:800; letter-spacing:0.1em; padding:4px 10px; border-radius:999px; background:rgba(234,185,99,0.14); color:var(--gold); margin-bottom:8px; }
    footer { margin-top:56px; padding-top:22px; border-top:1px solid rgba(245,226,190,0.14); color:var(--muted); font-size:0.9rem; display:flex; justify-content:space-between; flex-wrap:wrap; gap:12px; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav>
      <a class="brand" href="/">🎬 FRAME UP!</a>
      <div class="nav-links">
        <a href="/how-to-play">How to Play</a>
        <a href="/modes">Game Modes</a>
        <a href="/packs">Theme Packs</a>
        <a class="cta" href="/">Play Free Now →</a>
      </div>
    </nav>
    ${opts.bodyHtml}
    <footer>
      <span>FRAME UP! — Free Browser & Mobile Multiplayer Party Game powered by Cloudflare Workers AI</span>
      <span><a href="/">Launch Lobby</a> · <a href="/modes">Modes</a> · <a href="/packs">Packs</a></span>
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
      'Learn how to host and play FRAME UP! in 30 seconds. No app download needed — join by 4-letter room code or QR code on any phone, tablet, or TV.',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Do players need to download an app to play FRAME UP!?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No! FRAME UP! runs 100% in any mobile or desktop web browser. Scan the lobby QR code or enter the 4-letter room code to jump in instantly.',
          },
        },
        {
          '@type': 'Question',
          name: 'How many people can play FRAME UP!?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Play with 2 to 10 friends in person or over video call, or play solo anytime by adding AI Comedy Bots right in the lobby.',
          },
        },
        {
          '@type': 'Question',
          name: 'How does Prompt Panic live AI art work?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Every player types a hilarious prompt on their phone, and Cloudflare Workers AI Flux paints every player’s artwork live in seconds for an anonymous gallery vote.',
          },
        },
      ],
    },
    bodyHtml: `
      <h1>How to Play FRAME UP! 🎬</h1>
      <p class="lead">Zero downloads, zero sign-ups, instant laughs. Host on a laptop/TV or play purely on phones in 30 seconds.</p>
      <div class="grid">
        <div class="card"><div class="badge">STEP 1</div><h3>Create a Room</h3><p>Tap <strong>Create Party Room</strong> to generate a 4-letter room code and scannable QR code. Want to test solo? Tap <strong>Quick Solo Party</strong> to battle hilarious AI Bots immediately.</p></div>
        <div class="card"><div class="badge">STEP 2</div><h3>Join on Any Phone</h3><p>Friends scan the QR code or enter the 4-letter code on their phones, pick an illustrated vinyl mascot avatar, and choose a nickname.</p></div>
        <div class="card"><div class="badge">STEP 3</div><h3>Bluff, Paint &amp; Caption</h3><p>Submit fake headlines in <strong>Bluff Shot</strong>, paint live AI art in <strong>Prompt Panic</strong>, or drop punchlines in <strong>Caption Chaos</strong> before the timer hits zero.</p></div>
        <div class="card"><div class="badge">STEP 4</div><h3>Vote &amp; Mash Reactions</h3><p>Vote for your favorite entry, award 😂 Best Laugh, fire live flying emojis across every screen, and claim the Golden Frame on the podium!</p></div>
      </div>
      <h2>Scoring Breakdown</h2>
      <div class="card">
        <p>🕵️ <strong>Bluff Shot:</strong> +1,000 pts for spotting the real absurd story (+200 streak bonus!), +500 pts for every friend you fool with your fake bluff, and +250 pts per 😂 Best Laugh.</p>
        <p>🎨 <strong>Prompt Panic &amp; 💬 Caption Chaos:</strong> +600 pts per player vote, +400 pts Round Champion bonus, and +250 pts per 😂 Best Laugh.</p>
      </div>
      <p style="margin-top:28px;"><a class="cta" href="/">Start a Free Party Room →</a></p>
    `,
  });
}

export function renderModesHtml(siteUrl: string): string {
  const cards = MODE_CATALOG.map(
    (m) => `<div class="card"><div class="badge">${escapeHtml(m.badge)}</div><h3>${m.emoji} ${escapeHtml(m.name)}</h3><p><strong>${escapeHtml(m.tagline)}</strong></p><p>${escapeHtml(m.description)}</p></div>`
  ).join('');
  return seoLayout({
    siteUrl,
    path: '/modes',
    title: 'Game Modes — FRAME UP! Visual AI Party Game',
    description:
      'Explore all 4 party modes in FRAME UP!: Party Mix, Bluff Shot visual Fibbage, Prompt Panic live AI art duels, and Caption Chaos meme showdowns.',
    bodyHtml: `
      <h1>4 Chaotic Game Modes ⚡</h1>
      <p class="lead">Switch modes in the lobby anytime. Powered by Cloudflare Durable Objects for instant multiplayer and Workers AI for live images &amp; announcer audio.</p>
      <div class="grid">${cards}</div>
      <p style="margin-top:28px;"><a class="cta" href="/">Play Any Mode Free →</a></p>
    `,
  });
}

export function renderPacksHtml(siteUrl: string): string {
  const cards = PACK_CATALOG.map((p) => {
    const count = PROMPT_CARDS.filter((c) => c.packId === p.id).length;
    return `<div class="card"><div class="badge">${count} CURATED PROMPTS</div><h3>${p.emoji} ${escapeHtml(p.name)}</h3><p>${escapeHtml(p.tagline)}</p></div>`;
  }).join('');
  return seoLayout({
    siteUrl,
    path: '/packs',
    title: 'Comedy Packs — FRAME UP! Multiplayer Party Game',
    description:
      'Browse curated visual comedy packs for game night: Comedy Gold, Everyday Chaos, Sci-Fi & Weird, and Family Night.',
    bodyHtml: `
      <h1>Curated Visual Comedy Packs 🎨</h1>
      <p class="lead">Every pack includes custom AI-illustrated scenes, witty prompt sparks, and family-friendly toggles for friends, roommates, or family game night.</p>
      <div class="grid">${cards}</div>
      <p style="margin-top:28px;"><a class="cta" href="/">Pick a Pack &amp; Play →</a></p>
    `,
  });
}
