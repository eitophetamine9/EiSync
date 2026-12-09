export type StudioAccentPreset = 'classic' | 'cyan' | 'amber';
export type DeckDensity = 'comfortable' | 'compact';

export interface StudioThemePrefs {
  accent: StudioAccentPreset;
  density: DeckDensity;
}

export const DEFAULT_STUDIO_THEME: StudioThemePrefs = {
  accent: 'classic',
  density: 'comfortable',
};

export const STUDIO_ACCENT_OPTIONS: ReadonlyArray<{
  id: StudioAccentPreset;
  label: string;
  swatch: string;
}> = [
  { id: 'classic', label: 'Classic Orange', swatch: '#FF6B1A' },
  { id: 'cyan', label: 'Neon Cyan', swatch: '#4DC9E6' },
  { id: 'amber', label: 'Warm Amber', swatch: '#F59E0B' },
];

export function parseStudioThemePrefs(raw: string | null): StudioThemePrefs {
  if (!raw) {
    return DEFAULT_STUDIO_THEME;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<StudioThemePrefs>;
    const accent: StudioAccentPreset =
      parsed.accent === 'cyan' || parsed.accent === 'amber' || parsed.accent === 'classic'
        ? parsed.accent
        : 'classic';
    const density: DeckDensity =
      parsed.density === 'compact' || parsed.density === 'comfortable'
        ? parsed.density
        : 'comfortable';
    return { accent, density };
  } catch {
    return DEFAULT_STUDIO_THEME;
  }
}
