# 🎬 FRAME UP! — Visual AI Multiplayer Party Game

**FRAME UP!** is a fast, funny, browser-and-mobile multiplayer party game built on **Cloudflare Workers**, **Cloudflare Durable Objects**, **Cloudflare R2**, and **Cloudflare Workers AI** (`@cf/black-forest-labs/flux-1-schnell`, `@cf/deepgram/aura-2-en`, and `@cf/meta/llama-3.1-8b-instruct-fast`).

🌐 **Live Game:** [https://frame-up.paulthedev007.workers.dev](https://frame-up.paulthedev007.workers.dev)
📖 **Local Interactive Docs:** Open [`docs/index.html`](./docs/index.html) in any browser.

---

## 🎮 4 Chaotic Party Modes

1. **🎪 Party Mix** — Cycles Bluff Shot → Caption Chaos → Live AI Prompt Panic every round for maximum variety.
2. **🕵️ Bluff Shot** — Visual Fibbage! Inspect a wild Flux-generated cartoon scene, write a sneaky fake headline punchline to fool your friends, and hunt down the ONE real absurd story.
3. **🎨 Prompt Panic (Live AI Art Duel)** — Every player types a hilarious prompt on their phone; Cloudflare Workers AI (`flux-1-schnell`) paints EVERY player's masterpiece **live in parallel in ~3 seconds** for an anonymous gallery vote!
4. **💬 Caption Chaos** — Rapid-fire comic & meme caption showdown with live flying emoji reactions (`😂🔥💀🤯👏👑`) and 😂 Comedy Gold bonuses.

## ✨ Highlights

- **Phone + Desktop / TV Native**: Instant 4-letter room code, scannable QR code, one-tap shareable invite link (`/?room=ABCD`), optional **TV Big Screen Host** mode, and seamless mobile reconnect.
- **Play Solo or with 2–10 Friends**: Play solo anytime against **100% free Computer (CPU) opponents** (`CPU Quacks`, `CPU Bandit`, `CPU Mochi`, `CPU Biscuit`, `CPU Diva`, `CPU Ribbitz`) backed by curated comedy banks and pre-warmed global prompt-hash R2 artwork (`$0.00/game` forever!).
- **Dual-Layer Studio Audio**: Charismatic TV-show host voiceovers generated with Cloudflare Workers AI (`@cf/deepgram/aura-2-en`) cached in R2 + zero-latency Web Audio API sound effects.
- **Full SEO & Social Sharing**: Open Graph & Twitter Cards, dynamic per-room OG meta tags, JSON-LD `VideoGame` & `FAQPage` schemas, `/robots.txt`, `/sitemap.xml`, and dedicated SSR pages (`/how-to-play`, `/modes`, `/packs`).

---

## 🛠️ Commands

```bash
# Install dependencies
npm install

# Run local frontend + Cloudflare Worker with Durable Objects
npm run dev:worker   # http://127.0.0.1:8787
npm run dev          # http://127.0.0.1:5173 (proxies /api and /ws)

# Typecheck & engine test suite
npm run typecheck
npm run test:engine

# Build & deploy to Cloudflare Workers
npm run deploy

# Pre-warm all Flux images, avatars, OG key art, and Deepgram Aura voices into R2
npm run warm:media
```
