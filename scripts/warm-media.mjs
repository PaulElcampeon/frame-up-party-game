#!/usr/bin/env node
/**
 * Parallel pre-warmer for FRAME UP! Cloudflare Workers AI media assets:
 *  - OG key art (@cf/black-forest-labs/flux-1-schnell)
 *  - 8 vinyl mascot avatars (@cf/black-forest-labs/flux-1-schnell)
 *  - 28 illustrated game scenes (@cf/black-forest-labs/flux-1-schnell)
 *  - 12 charismatic host voice clips (@cf/deepgram/aura-2-en)
 *
 * All outputs are permanently cached in Cloudflare R2 (frame-up-media).
 *
 * Usage:
 *   node scripts/warm-media.mjs --base https://frame-up.paulthedev007.workers.dev [--concurrency 4]
 */

const args = process.argv.slice(2);
function getArg(flag, fallback) {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
}

const BASE = getArg('--base', 'https://frame-up.paulthedev007.workers.dev').replace(/\/+$/, '');
const CONCURRENCY = Math.max(1, Number(getArg('--concurrency', '4')));
const FORCE = args.includes('--force');

const manifestRes = await fetch(`${BASE}/api/media/manifest`);
if (!manifestRes.ok) {
  console.error(`Failed to fetch manifest from ${BASE}/api/media/manifest (HTTP ${manifestRes.status})`);
  process.exit(1);
}
const manifest = await manifestRes.json();

const queue = [
  { kind: 'og', id: 'og' },
  ...manifest.avatars.map((id) => ({ kind: 'avatar', id })),
  ...manifest.voices.map((id) => ({ kind: 'voice', id })),
  ...manifest.cards.map((id) => ({ kind: 'card', id })),
  ...(manifest.promptPresets || []).map((text, idx) => ({ kind: 'prompt', id: `preset-${idx + 1}`, text })),
];

let cursor = 0;
let generated = 0;
let cached = 0;
let failed = 0;
const startedAt = Date.now();

async function worker() {
  while (cursor < queue.length) {
    const item = queue[cursor++];
    let ok = false;
    for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
      try {
        const res = await fetch(`${BASE}/api/media/warm`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ kind: item.kind, id: item.id, text: item.text, force: FORCE }),
          signal: AbortSignal.timeout(45000),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.ok) {
            if (data.status === 'cached') cached++;
            else generated++;
            ok = true;
          } else {
            await new Promise((r) => setTimeout(r, 1200 * attempt));
          }
        } else {
          await new Promise((r) => setTimeout(r, 1200 * attempt));
        }
      } catch {
        await new Promise((r) => setTimeout(r, 1200 * attempt));
      }
    }
    if (!ok) {
      failed++;
      console.error(`FAILED: ${item.kind}/${item.id}`);
    }
    const done = generated + cached + failed;
    if (done % 5 === 0 || done === queue.length) {
      const secs = ((Date.now() - startedAt) / 1000).toFixed(1);
      console.log(`[${done}/${queue.length}] generated=${generated} cached=${cached} failed=${failed} (${secs}s)`);
    }
  }
}

console.log(`Warming ${queue.length} Cloudflare AI assets on ${BASE} (concurrency=${CONCURRENCY})...`);
await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
console.log(`DONE! generated=${generated} cached=${cached} failed=${failed}`);
if (failed > 0) process.exit(1);
