import { describe, expect, it } from 'vitest';
import { DEFAULT_STUDIO_THEME, parseStudioThemePrefs } from './studioTheme';

describe('studioTheme', () => {
  it('parses valid studio theme preferences and falls back safely on invalid JSON or unknown values', () => {
    expect(parseStudioThemePrefs(null)).toEqual(DEFAULT_STUDIO_THEME);
    expect(parseStudioThemePrefs('{broken')).toEqual(DEFAULT_STUDIO_THEME);
    expect(parseStudioThemePrefs(JSON.stringify({ accent: 'neon-pink', density: 'tiny' }))).toEqual(
      DEFAULT_STUDIO_THEME,
    );
    expect(parseStudioThemePrefs(JSON.stringify({ accent: 'cyan', density: 'compact' }))).toEqual({
      accent: 'cyan',
      density: 'compact',
    });
  });
});
