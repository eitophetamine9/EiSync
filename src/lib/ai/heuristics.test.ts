import { describe, expect, it } from 'vitest';
import { inferIntentHeuristic, inferTrackAutotagHeuristic } from './heuristics';

describe('AI heuristic fallbacks', () => {
  it('parses natural-language coding prompt into ramp_up focus intent', () => {
    const intent = inferIntentHeuristic('2am coding in the rain, start calm and build focus');
    expect(intent.moods).toContain('Late-Night');
    expect(intent.moods).toContain('Focus');
    expect(intent.sessionArc).toBe('ramp_up');
    expect(intent.bpmFloor).toBeLessThan(intent.bpmCeiling);
    expect(intent.searchQueries.length).toBeGreaterThan(0);
    expect(intent.provider).toBe('heuristic');
  });

  it('infers mood tags, energy, and BPM from track metadata', () => {
    const tagged = inferTrackAutotagHeuristic({
      id: 'youtube:abc',
      title: 'Midnight Rain Lo-Fi Piano',
      artist: 'Nocturne Tape',
    });

    expect(tagged.moodTags).toContain('Chill');
    expect(tagged.moodTags).toContain('Late-Night');
    expect(tagged.energy).toBeGreaterThan(0);
    expect(tagged.energy).toBeLessThanOrEqual(1);
    expect(tagged.bpm).toBeGreaterThanOrEqual(60);
  });

  it('steers energy and BPM relatively when sessionContext is provided', () => {
    const faster = inferIntentHeuristic('make it faster', [], {
      moods: ['Focus'],
      targetEnergy: 0.4,
      bpmFloor: 90,
      bpmCeiling: 120,
      arcMode: 'steady',
    });

    expect(faster.targetEnergy).toBeGreaterThan(0.4);
    expect(faster.bpmFloor).toBeGreaterThan(90);
    expect(faster.moods).toContain('Focus');
    expect(faster.recommendedTracks?.length).toBeGreaterThan(0);
  });
});
