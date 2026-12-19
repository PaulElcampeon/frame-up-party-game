import assert from 'node:assert/strict';
import { AVATARS, BOT_ROSTER } from '../shared/avatars';
import { getCardsForGame, MODE_CATALOG, PACK_CATALOG, PROMPT_CARDS } from '../shared/catalog';
import { VOICE_CLIPS } from '../shared/voices';

// 1. Validate Avatars & Bots
assert.ok(AVATARS.length >= 8, 'Expected at least 8 custom avatars');
const avatarIds = new Set(AVATARS.map((a) => a.id));
assert.equal(avatarIds.size, AVATARS.length, 'Avatar IDs must be unique');
for (const bot of BOT_ROSTER) {
  assert.ok(avatarIds.has(bot.avatarId), `Bot ${bot.name} has invalid avatarId ${bot.avatarId}`);
}

// 2. Validate Prompt Catalog integrity
const cardIds = new Set<string>();
const packIds = new Set(PACK_CATALOG.map((p) => p.id));
for (const card of PROMPT_CARDS) {
  assert.ok(!cardIds.has(card.id), `Duplicate card ID: ${card.id}`);
  cardIds.add(card.id);
  assert.ok(packIds.has(card.packId), `Invalid packId on ${card.id}`);
  assert.ok(card.suggestions.length >= 3, `Card ${card.id} needs at least 3 suggestions`);
  if (card.mode === 'bluff-shot') {
    assert.ok(card.promptText.includes('_____'), `Bluff Shot card ${card.id} must include _____ blank`);
    assert.ok(card.truthAnswer && card.truthAnswer.length > 3, `Bluff Shot card ${card.id} missing truthAnswer`);
    assert.ok(card.imagePrompt && card.imagePrompt.length > 20, `Bluff Shot card ${card.id} missing imagePrompt`);
  }
  if (card.mode === 'caption-chaos') {
    assert.ok(card.imagePrompt && card.imagePrompt.length > 20, `Caption Chaos card ${card.id} missing imagePrompt`);
  }
}

// 3. Validate Deck Builder across every mode & pack
for (const mode of MODE_CATALOG) {
  for (const pack of PACK_CATALOG) {
    const deck = getCardsForGame(mode.id, pack.id, true, 7);
    assert.equal(deck.length, 7, `Deck for ${mode.id}/${pack.id} should return 7 cards`);
    const uniqueDeckIds = new Set(deck.map((c) => c.id));
    assert.equal(uniqueDeckIds.size, 7, `Deck for ${mode.id}/${pack.id} must not repeat cards`);
  }
}

// 4. Validate Party Mix alternates all 3 modes
const mixDeck = getCardsForGame('party-mix', 'comedy-gold', true, 6);
assert.deepEqual(
  mixDeck.map((c) => c.mode),
  ['bluff-shot', 'caption-chaos', 'prompt-panic', 'bluff-shot', 'caption-chaos', 'prompt-panic'],
  'Party Mix should cycle Bluff Shot -> Caption Chaos -> Prompt Panic'
);

// 5. Validate Voice Clips
const voiceKeys = new Set(VOICE_CLIPS.map((v) => v.key));
assert.equal(voiceKeys.size, VOICE_CLIPS.length, 'Voice clip keys must be unique');
assert.ok(VOICE_CLIPS.length >= 10, 'Expected at least 10 announcer voice clips');

console.log(
  `✅ All engine & catalog checks passed! (${PROMPT_CARDS.length} prompts, ${AVATARS.length} avatars, ${VOICE_CLIPS.length} voice clips)`
);
