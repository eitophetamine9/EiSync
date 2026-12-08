import { describe, expect, it } from 'vitest';
import { estimateBpmFromTimestamps } from './tapBpmEstimator';

describe('estimateBpmFromTimestamps', () => {
  it('returns null when fewer than 2 valid taps are provided', () => {
    expect(estimateBpmFromTimestamps([])).toBeNull();
    expect(estimateBpmFromTimestamps([1000])).toBeNull();
    expect(estimateBpmFromTimestamps([1000, 5000])).toBeNull();
  });

  it('computes 120 BPM and symmetrical floor/ceiling bounds for 500ms intervals', () => {
    const estimate = estimateBpmFromTimestamps([1000, 1500, 2000, 2500]);
    expect(estimate).toEqual({
      bpm: 120,
      bpmMin: 106,
      bpmMax: 134,
    });
  });

  it('clamps extreme tap intervals into safe musical BPM limits', () => {
    const fast = estimateBpmFromTimestamps([1000, 1260, 1520]);
    expect(fast?.bpm).toBe(185);
    expect(fast?.bpmMax).toBe(199);
  });
});
