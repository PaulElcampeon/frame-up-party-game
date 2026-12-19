export interface VoiceClipDef {
  key: string;
  speaker: string;
  text: string;
  category: 'intro' | 'phase' | 'reveal' | 'podium';
}

/**
 * Charismatic Game-Show Host announcer lines synthesized via Cloudflare Workers AI (@cf/deepgram/aura-2-en)
 * and permanently cached in Cloudflare R2 under voice/<key>.mp3.
 */
export const VOICE_CLIPS: VoiceClipDef[] = [
  {
    key: 'welcome',
    speaker: 'apollo',
    text: 'Welcome to Frame Up! Grab your phones, warm up your best poker face, and prepare for total chaos!',
    category: 'intro',
  },
  {
    key: 'round_bluff',
    speaker: 'apollo',
    text: 'Time for Bluff Shot! Check out the scene, invent a ridiculously believable fake answer, and fool your friends!',
    category: 'phase',
  },
  {
    key: 'round_caption',
    speaker: 'apollo',
    text: 'Caption Chaos! Drop the funniest, sharpest punchline you can think of before the clock hits zero!',
    category: 'phase',
  },
  {
    key: 'round_prompt',
    speaker: 'apollo',
    text: 'Prompt Panic! Type your wildest idea — our live AI artist is about to paint every masterpiece right now!',
    category: 'phase',
  },
  {
    key: 'ai_painting',
    speaker: 'thalia',
    text: 'Hold tight! Our Cloudflare AI art studio is painting every player’s chaotic masterpiece right now!',
    category: 'phase',
  },
  {
    key: 'vote_bluff',
    speaker: 'apollo',
    text: 'Answers are locked! One of these is the real story — the rest are pure lies. Vote wisely!',
    category: 'phase',
  },
  {
    key: 'vote_gallery',
    speaker: 'thalia',
    text: 'Curtains up! Feast your eyes on these masterpieces and vote for the funniest creation!',
    category: 'phase',
  },
  {
    key: 'vote_caption',
    speaker: 'apollo',
    text: 'The captions are in! Pick your favorite comedy legend and smash those reaction buttons!',
    category: 'phase',
  },
  {
    key: 'reveal_drama',
    speaker: 'apollo',
    text: 'Drumroll please! Let’s see who fell for the bluff and who takes the points!',
    category: 'reveal',
  },
  {
    key: 'truth_found',
    speaker: 'thalia',
    text: 'Boom! The real truth has been revealed! What a plot twist!',
    category: 'reveal',
  },
  {
    key: 'scoreboard_hype',
    speaker: 'apollo',
    text: 'Let’s check the scoreboard! Anybody can still steal the crown!',
    category: 'reveal',
  },
  {
    key: 'podium_finale',
    speaker: 'apollo',
    text: 'And the golden frame goes to our grand champion! Give it up for tonight’s legends of chaos!',
    category: 'podium',
  },
];

export const VOICE_CLIP_BY_KEY: Record<string, VoiceClipDef> = Object.fromEntries(
  VOICE_CLIPS.map((v) => [v.key, v])
);
