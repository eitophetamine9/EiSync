import { describe, expect, it } from 'vitest';
import {
  isLiveEditionTitle,
  isRemixEditionTitle,
  passesListeningGuardrails,
} from './listeningRules';
import type { Track } from '@/types/track';

function makeTrack(overrides: Partial<Track> & { id: string }): Track {
  return {
    title: `Track ${overrides.id}`,
    artist: 'Artist',
    durationMs: 210_000,
    artworkUrl: null,
    source: 'youtube',
    sourceId: overrides.id,
    isrc: null,
    moodTags: ['Chill'],
    energy: 0.5,
    bpm: 110,
    ...overrides,
  };
}

describe('listeningRules', () => {
  it('filters live editions accurately without false-flagging words like Alive or Oliver', () => {
    expect(isLiveEditionTitle('Alive')).toBe(false);
    expect(isLiveEditionTitle('Staying Alive')).toBe(false);
    expect(isLiveEditionTitle('Oliver Twist')).toBe(false);
    expect(isLiveEditionTitle('Deliverance')).toBe(false);
    expect(isLiveEditionTitle('Midnight City (Live)')).toBe(true);
    expect(isLiveEditionTitle('Midnight City - Live at Red Rocks')).toBe(true);
    expect(isLiveEditionTitle('Nutshell [Unplugged]')).toBe(true);
  });

  it('filters remix editions and enforces maxDurationMin while tolerating zero/negative durations', () => {
    expect(isRemixEditionTitle('Blinding Lights (Club Remix)')).toBe(true);
    expect(isRemixEditionTitle('Blinding Lights - Extended Mix')).toBe(true);
    expect(isRemixEditionTitle('Blinding Lights')).toBe(false);

    const longSet = makeTrack({ id: 'long', title: 'Boiler Room Set', durationMs: 45 * 60_000 });
    const zeroDur = makeTrack({ id: 'zero', title: 'Unknown Length', durationMs: 0 });
    const negDur = makeTrack({ id: 'neg', title: 'Bad Length', durationMs: -1000 });

    const rules = {
      maxDurationMin: 8,
      excludeLive: true,
      excludeRemix: true,
      djFlowLock: false,
    };

    expect(passesListeningGuardrails(longSet, rules)).toBe(false);
    expect(passesListeningGuardrails(zeroDur, rules)).toBe(true);
    expect(passesListeningGuardrails(negDur, rules)).toBe(true);
    expect(
      passesListeningGuardrails(longSet, { ...rules, maxDurationMin: -5 }),
    ).toBe(true);
  });
});
