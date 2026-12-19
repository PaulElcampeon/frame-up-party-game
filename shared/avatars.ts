import type { AvatarDef } from './types';

export const AVATARS: AvatarDef[] = [
  {
    id: 'trash-panda',
    name: 'Bandit',
    tagline: 'Professional Chaos Raccoon',
    emoji: '🦝',
    color: '#ff2e88',
    accent: '#ffb3d6',
    imagePrompt:
      'Stylized 3D vinyl toy portrait of a mischievous raccoon wearing tiny neon pink sunglasses and a golden chain, vibrant purple studio rim lighting, Pixar meets pop art mascot icon, centered bust, crisp clean edges, no text',
  },
  {
    id: 'disco-cat',
    name: 'Mochi',
    tagline: 'VIP Disco Cat',
    emoji: '🐱',
    color: '#00e5ff',
    accent: '#b3f7ff',
    imagePrompt:
      'Stylized 3D vinyl toy portrait of a cool chubby calico cat wearing retro cyan star-shaped sunglasses under a sparkling disco ball glow, vibrant neon studio backdrop, adorable expressive game show mascot, centered bust, no text',
  },
  {
    id: 'astro-pug',
    name: 'Biscuit',
    tagline: 'Zero-G Party Pug',
    emoji: '🐶',
    color: '#ffc83d',
    accent: '#fff0b3',
    imagePrompt:
      'Stylized 3D vinyl toy portrait of a hilarious wide-eyed pug dog in a shiny retro golden astronaut helmet visor open, joyful tongue out, vibrant cosmic indigo lighting, adorable party game avatar, centered bust, no text',
  },
  {
    id: 'drama-llama',
    name: 'Diva',
    tagline: 'Unapologetic Drama Llama',
    emoji: '🦙',
    color: '#a855f7',
    accent: '#e9d5ff',
    imagePrompt:
      'Stylized 3D vinyl toy portrait of a fabulous fluffy purple llama wearing oversized heart sunglasses and a glittery scarf, dramatic spotlight pose, vibrant game show mascot avatar, centered bust, no text',
  },
  {
    id: 'funky-frog',
    name: 'Ribbitz',
    tagline: 'Midnight DJ Frog',
    emoji: '🐸',
    color: '#39ff88',
    accent: '#bbf7d0',
    imagePrompt:
      'Stylized 3D vinyl toy portrait of a smug smiling neon green tree frog wearing chunky glowing DJ headphones and a tiny crown, electric arcade studio lighting, party game mascot icon, centered bust, no text',
  },
  {
    id: 'spicy-taco',
    name: 'Nacho',
    tagline: 'Extra Crispy Legend',
    emoji: '🌮',
    color: '#ff6b2b',
    accent: '#fed7aa',
    imagePrompt:
      'Stylized 3D vinyl toy portrait of a hilarious cartoon taco character with cool eyebrows, tiny sneakers, and fiery orange bandana, cheeky grin, vibrant electric teal studio rim light, game mascot avatar, centered bust, no text',
  },
  {
    id: 'sir-quacks',
    name: 'Quackers',
    tagline: 'Distinguished Rubber Duck',
    emoji: '🦆',
    color: '#facc15',
    accent: '#fef08a',
    imagePrompt:
      'Stylized 3D vinyl toy portrait of a fancy bright yellow rubber duck wearing a monocle, tiny velvet top hat, and bowtie, mischievous smirk, glowing neon magenta studio backdrop, game avatar icon, centered bust, no text',
  },
  {
    id: 'ghost-toast',
    name: 'Spooky',
    tagline: 'Friendly Chaos Phantom',
    emoji: '👻',
    color: '#38bdf8',
    accent: '#e0f2fe',
    imagePrompt:
      'Stylized 3D vinyl toy portrait of a cute glowing translucent arcade ghost wearing a backwards baseball cap and holding popcorn, vibrant purple and electric cyan lighting, funny expressive face, centered bust, no text',
  },
];

export const AVATAR_BY_ID: Record<string, AvatarDef> = Object.fromEntries(
  AVATARS.map((a) => [a.id, a])
);

export const BOT_ROSTER = [
  { name: 'BluffBot 9000', avatarId: 'sir-quacks', persona: 'dramatic British supervillain who over-explains mundane errands' },
  { name: 'Chaos Gremlin', avatarId: 'trash-panda', persona: 'unhinged raccoon obsessed with snacks and petty crime' },
  { name: 'Vibe Check', avatarId: 'disco-cat', persona: 'cool sarcastic Gen-Z cat who speaks in deadpan comedy' },
  { name: 'Captain Oops', avatarId: 'astro-pug', persona: 'lovable golden-retriever-energy optimist who misunderstands everything' },
  { name: 'Queen Tea', avatarId: 'drama-llama', persona: 'gossipy reality-TV host who turns everything into scandal' },
  { name: 'DJ Croak', avatarId: 'funky-frog', persona: 'sleep-deprived 3am philosopher making bizarre puns' },
];
