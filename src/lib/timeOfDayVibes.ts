export interface TimeOfDayVibeSuggestion {
  id: string;
  label: string;
  prompt: string;
  slot: 'morning' | 'midday' | 'golden' | 'late_night';
}

export function getTimeOfDayVibes(rawHour: number): TimeOfDayVibeSuggestion[] {
  const safeHour = Number.isFinite(rawHour) ? ((Math.floor(rawHour) % 24) + 24) % 24 : 12;

  if (safeHour >= 5 && safeHour < 11) {
    return [
      {
        id: 'tod-morning-coffee',
        label: 'Morning Warmup',
        prompt: 'warm acoustic indie soul morning coffee groove',
        slot: 'morning',
      },
      {
        id: 'tod-morning-focus',
        label: 'Clean Start',
        prompt: 'uplifting mellow electronic focus beats',
        slot: 'morning',
      },
    ];
  }

  if (safeHour >= 11 && safeHour < 17) {
    return [
      {
        id: 'tod-midday-focus',
        label: 'Midday Deep Focus',
        prompt: 'steady instrumental ambient techno coding flow',
        slot: 'midday',
      },
      {
        id: 'tod-midday-groove',
        label: 'Afternoon Groove',
        prompt: 'crisp nu-disco funk and indie pop momentum',
        slot: 'midday',
      },
    ];
  }

  if (safeHour >= 17 && safeHour < 21) {
    return [
      {
        id: 'tod-golden-drive',
        label: 'Golden Hour Drive',
        prompt: 'warm sunset synthwave and melodic R&B cruise',
        slot: 'golden',
      },
      {
        id: 'tod-golden-unwind',
        label: 'After-Hours Unwind',
        prompt: 'chill neo-soul and jazz hop wind down',
        slot: 'golden',
      },
    ];
  }

  return [
    {
      id: 'tod-night-drift',
      label: 'Late-Night Drift',
      prompt: 'atmospheric 90s R&B and nocturnal lo-fi slow burn',
      slot: 'late_night',
    },
    {
      id: 'tod-night-ambient',
      label: 'Midnight Ambient',
      prompt: 'deep dark ambient chillout for late night focus',
      slot: 'late_night',
    },
  ];
}
