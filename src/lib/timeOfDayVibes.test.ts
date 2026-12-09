import { describe, expect, it } from 'vitest';
import { getTimeOfDayVibes } from './timeOfDayVibes';

describe('getTimeOfDayVibes', () => {
  it('maps boundary hours accurately across all 4 daily windows', () => {
    expect(getTimeOfDayVibes(5)[0]?.slot).toBe('morning');
    expect(getTimeOfDayVibes(10)[0]?.slot).toBe('morning');
    expect(getTimeOfDayVibes(11)[0]?.slot).toBe('midday');
    expect(getTimeOfDayVibes(16)[0]?.slot).toBe('midday');
    expect(getTimeOfDayVibes(17)[0]?.slot).toBe('golden');
    expect(getTimeOfDayVibes(20)[0]?.slot).toBe('golden');
    expect(getTimeOfDayVibes(21)[0]?.slot).toBe('late_night');
    expect(getTimeOfDayVibes(0)[0]?.slot).toBe('late_night');
    expect(getTimeOfDayVibes(4)[0]?.slot).toBe('late_night');
  });

  it('normalizes negative, overflow, and NaN hours cleanly', () => {
    expect(getTimeOfDayVibes(-1)[0]?.slot).toBe('late_night');
    expect(getTimeOfDayVibes(30)[0]?.slot).toBe('morning');
    expect(getTimeOfDayVibes(Number.NaN)[0]?.slot).toBe('midday');
  });
});
