import { AVATAR_BY_ID } from '../shared/avatars';
import { CARD_BY_ID } from '../shared/catalog';
import { VOICE_CLIP_BY_KEY } from '../shared/voices';

export interface WorkerEnv {
  ASSETS: Fetcher;
  PARTY_ROOM: DurableObjectNamespace;
  MEDIA_BUCKET: R2Bucket;
  AI: Ai;
  SITE_URL?: string;
  BRAND_NAME?: string;
}

export const OG_IMAGE_PROMPT =
  'Vibrant explosive prime-time TV party game promotional key art, cute expressive 3D cartoon raccoon in neon sunglasses, disco cat, golden retriever judge, and astronaut pug cheering around a glowing golden picture frame bursting with confetti, neon magenta electric cyan and golden spotlights, Pixar meets Nintendo party box art, ultra crisp, completely text-free, no words, no letters';

function decodeBase64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function unwrapJsonImageBytes(bytes: Uint8Array): Uint8Array {
  // Some Workers AI runtimes stream {"image":"<base64>"} as UTF-8 bytes
  if (bytes.byteLength > 20 && bytes[0] === 0x7b) {
    try {
      const text = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(text) as { image?: unknown };
      if (typeof parsed.image === 'string' && parsed.image.length > 100) {
        return decodeBase64ToBytes(parsed.image);
      }
    } catch {
      // Not JSON, return original bytes
    }
  }
  return bytes;
}

async function extractBinaryFromAiResult(result: unknown): Promise<Uint8Array | null> {
  if (!result) return null;
  if (result instanceof Uint8Array) return unwrapJsonImageBytes(result);
  if (result instanceof ArrayBuffer) return unwrapJsonImageBytes(new Uint8Array(result));
  if (result instanceof Response) {
    if (!result.ok) return null;
    return unwrapJsonImageBytes(new Uint8Array(await result.arrayBuffer()));
  }
  if (result instanceof ReadableStream) {
    return unwrapJsonImageBytes(new Uint8Array(await new Response(result).arrayBuffer()));
  }
  if (typeof result === 'object' && 'image' in result && typeof (result as { image: unknown }).image === 'string') {
    return decodeBase64ToBytes((result as { image: string }).image);
  }
  return null;
}

export function sanitizeArtPrompt(raw: string): string {
  const cleaned = raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>{}[\]]/g, '')
    .trim()
    .slice(0, 200);
  const safeCore = cleaned || 'a hilarious cartoon raccoon wearing a tiny golden crown juggling donuts';
  return `Hilarious vibrant cartoon party-game illustration, bold clean lines, expressive comedic characters, saturated neon pop-art lighting, Pixar-meets-arcade aesthetic, family friendly, completely text-free, no letters, no words: ${safeCore}`;
}

export async function getOrGenerateFluxImage(
  env: WorkerEnv,
  r2Key: string,
  prompt: string,
  forceRegen = false
): Promise<{ bytes: Uint8Array; status: 'cached' | 'generated' } | null> {
  if (!forceRegen) {
    const existing = await env.MEDIA_BUCKET.get(r2Key);
    if (existing) {
      const rawBuf = new Uint8Array(await existing.arrayBuffer());
      const healed = unwrapJsonImageBytes(rawBuf);
      if (healed !== rawBuf) {
        await env.MEDIA_BUCKET.put(r2Key, healed, {
          httpMetadata: {
            contentType: 'image/jpeg',
            cacheControl: 'public, max-age=31536000, immutable',
          },
        });
      }
      return { bytes: healed, status: 'cached' };
    }
  }

  try {
    const raw = await env.AI.run('@cf/black-forest-labs/flux-1-schnell' as keyof AiModels, {
      prompt,
      steps: 4,
    } as never);
    const bytes = await extractBinaryFromAiResult(raw);
    if (!bytes || bytes.byteLength < 100) return null;

    await env.MEDIA_BUCKET.put(r2Key, bytes, {
      httpMetadata: {
        contentType: 'image/jpeg',
        cacheControl: 'public, max-age=31536000, immutable',
      },
    });
    return { bytes, status: 'generated' };
  } catch (err) {
    console.error('[ai-media] Flux generation failed:', r2Key, err);
    return null;
  }
}

export async function getOrGenerateCardArt(
  env: WorkerEnv,
  cardId: string,
  forceRegen = false
): Promise<{ bytes: Uint8Array; status: 'cached' | 'generated' } | null> {
  const card = CARD_BY_ID[cardId];
  if (!card || !card.imagePrompt) return null;
  return getOrGenerateFluxImage(env, `art/cards/${card.id}.jpg`, card.imagePrompt, forceRegen);
}

export async function getOrGenerateAvatarArt(
  env: WorkerEnv,
  avatarId: string,
  forceRegen = false
): Promise<{ bytes: Uint8Array; status: 'cached' | 'generated' } | null> {
  const avatar = AVATAR_BY_ID[avatarId];
  if (!avatar) return null;
  return getOrGenerateFluxImage(env, `art/avatars/${avatar.id}.jpg`, avatar.imagePrompt, forceRegen);
}

export async function getOrGenerateOgArt(
  env: WorkerEnv,
  forceRegen = false
): Promise<{ bytes: Uint8Array; status: 'cached' | 'generated' } | null> {
  return getOrGenerateFluxImage(env, 'art/og/frame-up-og.jpg', OG_IMAGE_PROMPT, forceRegen);
}

export async function getOrGenerateVoiceClip(
  env: WorkerEnv,
  key: string,
  forceRegen = false
): Promise<{ bytes: Uint8Array; status: 'cached' | 'generated' } | null> {
  const clip = VOICE_CLIP_BY_KEY[key];
  if (!clip) return null;

  const r2Key = `voice/${clip.key}.mp3`;
  if (!forceRegen) {
    const existing = await env.MEDIA_BUCKET.get(r2Key);
    if (existing) {
      const buf = await existing.arrayBuffer();
      return { bytes: new Uint8Array(buf), status: 'cached' };
    }
  }

  try {
    const raw = (await env.AI.run(
      '@cf/deepgram/aura-2-en' as keyof AiModels,
      {
        text: clip.text,
        speaker: clip.speaker,
        encoding: 'mp3',
      } as never,
      { returnRawResponse: true } as never
    )) as unknown;

    const bytes = await extractBinaryFromAiResult(raw);
    if (!bytes || bytes.byteLength < 100) return null;

    await env.MEDIA_BUCKET.put(r2Key, bytes, {
      httpMetadata: {
        contentType: 'audio/mpeg',
        cacheControl: 'public, max-age=31536000, immutable',
      },
    });
    return { bytes, status: 'generated' };
  } catch (err) {
    console.error('[ai-media] Deepgram Aura TTS failed:', key, err);
    return null;
  }
}

function trimToCompletePhrase(raw: string, maxLen = 96): string {
  const cleaned = raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/^["'“”•\-\s]+|["'“”\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  // Prefer ending at a clean sentence boundary if available
  const slice = cleaned.slice(0, maxLen);
  const punctIdx = Math.max(slice.lastIndexOf('.'), slice.lastIndexOf('!'), slice.lastIndexOf('?'));
  if (punctIdx >= 36) return slice.slice(0, punctIdx + 1).trim();
  // Otherwise trim cleanly at the last full word (never cut mid-word!)
  const spaceIdx = slice.lastIndexOf(' ');
  return (spaceIdx >= 24 ? slice.slice(0, spaceIdx) : slice).replace(/[,;:\-]+$/, '').trim();
}

export async function generateBotSubmission(
  env: WorkerEnv,
  opts: {
    mode: 'bluff-shot' | 'prompt-panic' | 'caption-chaos';
    promptText: string;
    truthAnswer?: string;
    persona: string;
    usedTexts: Set<string>;
    fallbacks: string[];
  }
): Promise<string> {
  const pickFallback = (): string => {
    const fresh = opts.fallbacks.filter((f) => !opts.usedTexts.has(f.toLowerCase()));
    const pool = fresh.length > 0 ? fresh : opts.fallbacks;
    return pool[Math.floor(Math.random() * pool.length)] || 'a suspiciously shiny banana';
  };

  try {
    const instruction =
      opts.mode === 'bluff-shot'
        ? `You are playing a Jackbox Fibbage-style party game. Persona: ${opts.persona}. Write ONE complete, short hilarious fake phrase (4 to 10 words, lowercase, fits naturally into the blank _____) to fool friends. Do NOT copy the real truth ("${opts.truthAnswer || ''}"). Return ONLY the complete phrase, no quotes, no trailing period.`
        : opts.mode === 'caption-chaos'
          ? `You are playing a hilarious meme caption party game. Persona: ${opts.persona}. Write ONE complete, punchy, laugh-out-loud caption (5 to 12 words max). Return ONLY the finished caption, no quotes.`
          : `You are playing an AI image-generation party game. Persona: ${opts.persona}. Write ONE complete, concise, vivid cartoon visual scene prompt (7 to 13 words max, under 80 characters). Finish the full thought cleanly. Return ONLY the visual scene description, no quotes.`;

    const aiPromise = env.AI.run('@cf/meta/llama-3.1-8b-instruct-fast' as keyof AiModels, {
      messages: [
        { role: 'system', content: instruction },
        { role: 'user', content: `Prompt: ${opts.promptText}` },
      ],
      max_tokens: 72,
      temperature: 0.9,
    } as never);

    const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 3500));
    const res = (await Promise.race([aiPromise, timeoutPromise])) as { response?: string } | null;

    if (res && typeof res.response === 'string') {
      const cleaned = trimToCompletePhrase(res.response, 92);
      if (
        cleaned.length >= 6 &&
        !opts.usedTexts.has(cleaned.toLowerCase()) &&
        cleaned.toLowerCase() !== (opts.truthAnswer || '').toLowerCase()
      ) {
        return cleaned;
      }
    }
  } catch {
    // Graceful instant fallback to curated comedy lines
  }

  return pickFallback();
}

export function buildFallbackSvg(title: string, subtitle: string): Response {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1e1145"/>
        <stop offset="50%" stop-color="#4c1d95"/>
        <stop offset="100%" stop-color="#be185d"/>
      </linearGradient>
    </defs>
    <rect width="800" height="520" fill="url(#bg)"/>
    <circle cx="150" cy="110" r="140" fill="#00e5ff" opacity="0.16"/>
    <circle cx="670" cy="410" r="170" fill="#ffc83d" opacity="0.18"/>
    <rect x="44" y="44" width="712" height="432" rx="28" fill="none" stroke="#ffc83d" stroke-width="6" stroke-dasharray="14 10" opacity="0.7"/>
    <text x="400" y="215" text-anchor="middle" font-family="system-ui,sans-serif" font-size="38" font-weight="900" fill="#ffc83d">${esc(title.slice(0, 32))}</text>
    <text x="400" y="275" text-anchor="middle" font-family="system-ui,sans-serif" font-size="22" font-weight="600" fill="#ffffff" opacity="0.92">${esc(subtitle.slice(0, 56))}</text>
    <text x="400" y="340" text-anchor="middle" font-family="system-ui,sans-serif" font-size="16" font-weight="700" fill="#00e5ff" letter-spacing="3">FRAME UP! • AI STUDIO</text>
  </svg>`;
  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=60',
    },
  });
}
