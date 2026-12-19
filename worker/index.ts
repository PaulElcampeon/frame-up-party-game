import { AVATARS } from '../shared/avatars';
import { PROMPT_CARDS } from '../shared/catalog';
import type { GameMode, PackId } from '../shared/types';
import { VOICE_CLIPS } from '../shared/voices';
import {
  buildFallbackSvg,
  getOrGenerateAvatarArt,
  getOrGenerateCardArt,
  getOrGenerateOgArt,
  getOrGeneratePromptArt,
  getOrGenerateVoiceClip,
  type WorkerEnv,
} from './ai-media';
import { PartyRoom } from './party-room';
import {
  injectMetaTags,
  renderFaqHtml,
  renderHowToPlayHtml,
  renderLlmsTxt,
  renderModeDetailHtml,
  renderModesHtml,
  renderPackDetailHtml,
  renderPacksHtml,
  renderRobotsTxt,
  renderSitemapXml,
} from './seo';

export { PartyRoom };

const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return out;
}

function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

function binaryResponse(bytes: Uint8Array, contentType: string): Response {
  return new Response(bytes as unknown as BodyInit, {
    headers: {
      'content-type': contentType,
      'cache-control': 'public, max-age=31536000, immutable',
    },
  });
}

function seoHtmlResponse(html: string, canonicalUrl: string): Response {
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=1800, stale-while-revalidate=86400',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      link: `<${canonicalUrl}>; rel="canonical"`,
    },
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const siteUrl = (env.SITE_URL || `${url.protocol}//${url.host}`).replace(/\/+$/, '');

    // 1. Complete SEO, Sitemap & AI-Search Discovery Routes
    if (pathname === '/robots.txt') {
      return new Response(renderRobotsTxt(siteUrl), {
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'cache-control': 'public, max-age=3600',
          'x-content-type-options': 'nosniff',
        },
      });
    }
    if (pathname === '/llms.txt') {
      return new Response(renderLlmsTxt(siteUrl), {
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'cache-control': 'public, max-age=3600',
          'x-content-type-options': 'nosniff',
        },
      });
    }
    if (pathname === '/sitemap.xml') {
      return new Response(renderSitemapXml(siteUrl), {
        headers: {
          'content-type': 'application/xml; charset=utf-8',
          'cache-control': 'public, max-age=3600',
          'x-content-type-options': 'nosniff',
        },
      });
    }
    if (pathname === '/how-to-play') {
      return seoHtmlResponse(renderHowToPlayHtml(siteUrl), `${siteUrl}/how-to-play`);
    }
    if (pathname === '/modes') {
      return seoHtmlResponse(renderModesHtml(siteUrl), `${siteUrl}/modes`);
    }
    if (pathname === '/modes/bluff-shot' || pathname === '/modes/prompt-panic' || pathname === '/modes/caption-chaos') {
      const slug = pathname.replace('/modes/', '') as 'bluff-shot' | 'prompt-panic' | 'caption-chaos';
      return seoHtmlResponse(renderModeDetailHtml(siteUrl, slug), `${siteUrl}${pathname}`);
    }
    if (pathname === '/packs') {
      return seoHtmlResponse(renderPacksHtml(siteUrl), `${siteUrl}/packs`);
    }
    if (
      pathname === '/packs/comedy-gold' ||
      pathname === '/packs/everyday-chaos' ||
      pathname === '/packs/sci-fi-weird' ||
      pathname === '/packs/family-fun'
    ) {
      const packId = pathname.replace('/packs/', '') as PackId;
      return seoHtmlResponse(renderPackDetailHtml(siteUrl, packId), `${siteUrl}${pathname}`);
    }
    if (pathname === '/faq') {
      return seoHtmlResponse(renderFaqHtml(siteUrl), `${siteUrl}/faq`);
    }

    // 2. Room Management API
    if (pathname === '/api/rooms' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        mode?: GameMode;
        packId?: PackId;
        quickSolo?: boolean;
      };
      const code = generateRoomCode();
      const id = env.PARTY_ROOM.idFromName(code);
      const stub = env.PARTY_ROOM.get(id);
      await stub.fetch('https://room.internal/init', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          roomCode: code,
          mode: body.mode || 'party-mix',
          packId: body.packId || 'comedy-gold',
          quickSolo: Boolean(body.quickSolo),
        }),
      });
      return Response.json({ ok: true, roomCode: code });
    }

    const roomStatusMatch = pathname.match(/^\/api\/rooms\/([A-Za-z0-9]{3,6})$/);
    if (roomStatusMatch && request.method === 'GET') {
      const code = normalizeRoomCode(roomStatusMatch[1]);
      const stub = env.PARTY_ROOM.get(env.PARTY_ROOM.idFromName(code));
      const res = await stub.fetch('https://room.internal/status');
      return res;
    }

    // 3. WebSocket Multiplayer Route
    const wsMatch = pathname.match(/^\/ws\/([A-Za-z0-9]{3,6})$/);
    if (wsMatch) {
      const code = normalizeRoomCode(wsMatch[1]);
      const stub = env.PARTY_ROOM.get(env.PARTY_ROOM.idFromName(code));
      const wsUrl = new URL(request.url);
      wsUrl.searchParams.set('code', code);
      return stub.fetch(new Request(wsUrl.toString(), request));
    }

    // 4. Cloudflare Workers AI Media Routes (Flux Images + Deepgram Aura Voice, R2-cached!)
    const cardArtMatch = pathname.match(/^\/api\/art\/card\/([a-z0-9-]+)$/);
    if (cardArtMatch) {
      const cardId = cardArtMatch[1];
      const art = await getOrGenerateCardArt(env, cardId);
      if (art) return binaryResponse(art.bytes, 'image/jpeg');
      return buildFallbackSvg('FRAME UP!', cardId.replace(/-/g, ' '));
    }

    const avatarArtMatch = pathname.match(/^\/api\/art\/avatar\/([a-z0-9-]+)$/);
    if (avatarArtMatch) {
      const avatarId = avatarArtMatch[1];
      const art = await getOrGenerateAvatarArt(env, avatarId);
      if (art) return binaryResponse(art.bytes, 'image/jpeg');
      return buildFallbackSvg('AVATAR', avatarId);
    }

    if (pathname === '/api/art/og') {
      const art = await getOrGenerateOgArt(env);
      if (art) return binaryResponse(art.bytes, 'image/jpeg');
      return buildFallbackSvg('FRAME UP!', 'The Visual AI Multiplayer Party Game');
    }

    const promptArtMatch = pathname.match(/^\/api\/art\/prompt\/([a-f0-9]{16})$/i);
    if (promptArtMatch) {
      const hash = promptArtMatch[1].toLowerCase();
      const obj = await env.MEDIA_BUCKET.get(`art/prompts/${hash}.jpg`);
      if (obj) {
        return binaryResponse(new Uint8Array(await obj.arrayBuffer()), 'image/jpeg');
      }
      const fallbackTitle = url.searchParams.get('title') || 'Masterpiece Painting';
      return buildFallbackSvg('FRAME UP!', fallbackTitle);
    }

    const liveArtMatch = pathname.match(/^\/api\/art\/live\/([A-Z0-9]+)\/(\d+)\/([a-z0-9_]+)$/i);
    if (liveArtMatch) {
      const [, room, roundNum, entryId] = liveArtMatch;
      const r2Key = `live/${room.toUpperCase()}/r${roundNum}/${entryId}.jpg`;
      const obj = await env.MEDIA_BUCKET.get(r2Key);
      if (obj) {
        return binaryResponse(new Uint8Array(await obj.arrayBuffer()), 'image/jpeg');
      }
      const fallbackTitle = url.searchParams.get('title') || 'Masterpiece Painting';
      return buildFallbackSvg('AI STUDIO', fallbackTitle);
    }

    const voiceMatch = pathname.match(/^\/api\/voice\/([a-z0-9_]+)$/);
    if (voiceMatch) {
      const key = voiceMatch[1];
      const voice = await getOrGenerateVoiceClip(env, key);
      if (voice) return binaryResponse(voice.bytes, 'audio/mpeg');
      return new Response('Voice unavailable', { status: 404 });
    }

    // 5. Media Inventory & On-Demand Pre-Warming Endpoint (idempotent, R2-cached)
    if (pathname === '/api/media/manifest') {
      const promptPresets = PROMPT_CARDS.filter((c) => c.mode === 'prompt-panic').flatMap(
        (c) => c.suggestions
      );
      return Response.json({
        avatars: AVATARS.map((a) => a.id),
        cards: PROMPT_CARDS.filter((c) => Boolean(c.imagePrompt)).map((c) => c.id),
        voices: VOICE_CLIPS.map((v) => v.key),
        promptPresets,
      });
    }

    if (pathname === '/api/media/warm' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        kind?: 'avatar' | 'card' | 'voice' | 'og' | 'prompt';
        id?: string;
        text?: string;
        force?: boolean;
      };
      if (body.kind === 'og') {
        const r = await getOrGenerateOgArt(env, Boolean(body.force));
        return Response.json({ ok: Boolean(r), status: r?.status || 'failed' });
      }
      if (body.kind === 'avatar' && body.id) {
        const r = await getOrGenerateAvatarArt(env, body.id, Boolean(body.force));
        return Response.json({ ok: Boolean(r), id: body.id, status: r?.status || 'failed' });
      }
      if (body.kind === 'card' && body.id) {
        const r = await getOrGenerateCardArt(env, body.id, Boolean(body.force));
        return Response.json({ ok: Boolean(r), id: body.id, status: r?.status || 'failed' });
      }
      if (body.kind === 'voice' && body.id) {
        const r = await getOrGenerateVoiceClip(env, body.id, Boolean(body.force));
        return Response.json({ ok: Boolean(r), id: body.id, status: r?.status || 'failed' });
      }
      if (body.kind === 'prompt' && body.text) {
        const r = await getOrGeneratePromptArt(env, body.text, Boolean(body.force));
        return Response.json({ ok: Boolean(r), hash: r?.hash, status: r?.status || 'failed' });
      }
      return Response.json({ ok: false, error: 'Invalid warm target' }, { status: 400 });
    }

    // 6. Static Assets + Dynamic Open Graph Meta Injection for Room Invites
    const assetRes = await env.ASSETS.fetch(request);
    if (assetRes.status === 404 && !pathname.includes('.')) {
      // SPA fallback to index.html
      const indexUrl = new URL('/index.html', request.url);
      const indexRes = await env.ASSETS.fetch(new Request(indexUrl.toString(), request));
      return maybeInjectRoomMeta(indexRes, url, siteUrl);
    }
    if (pathname === '/' || pathname === '/index.html') {
      return maybeInjectRoomMeta(assetRes, url, siteUrl);
    }
    return assetRes;
  },
};

async function maybeInjectRoomMeta(res: Response, url: URL, siteUrl: string): Promise<Response> {
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('text/html')) return res;

  const roomCode = normalizeRoomCode(url.searchParams.get('room') || '');
  const html = await res.text();

  const title = roomCode
    ? `Join Room ${roomCode} in FRAME UP! — Free Movie-Night Party Game`
    : 'FRAME UP! — Free Browser & Mobile Movie-Night Party Game';
  const description = roomCode
    ? `You’re invited to Party Room ${roomCode}! Bluff your friends, paint live custom art, and drop hilarious captions right from your phone.`
    : 'Play FRAME UP! free in any browser or phone — no download needed. Fool friends in Bluff Shot, paint live art masterpieces in Prompt Panic, and win Caption Chaos!';

  const updated = injectMetaTags(html, {
    title,
    description,
    url: `${siteUrl}/`,
    image: `${siteUrl}/og-image.jpg`,
    // Prevent ephemeral room invite links (?room=ABCD) from causing duplicate-URL indexing while keeping rich social cards!
    robots: roomCode
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  });

  const headers = new Headers(res.headers);
  headers.delete('content-length');
  headers.set('x-content-type-options', 'nosniff');
  headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  headers.set('link', `<${siteUrl}/>; rel="canonical"`);
  return new Response(updated, { status: res.status, headers });
}
