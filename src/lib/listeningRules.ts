import type { ListeningGuardrails } from '@/types/queue';
import type { Track } from '@/types/track';

const LIVE_EDITION_PATTERN =
  /(?:[\(\[\-]\s*live\b|\blive\s+(?:at|from|in|session|version|recording|performance|unplugged)\b|\(unplugged\)|\[unplugged\])/i;

const REMIX_EDITION_PATTERN =
  /(?:[\(\[\-]\s*[^\)\]]*\b(?:remix|bootleg|vip\s+mix|club\s+mix|extended\s+mix|dub\s+mix|mashup)\b|\bremix\b\s*[\)\]]?$)/i;

export function isLiveEditionTitle(title: string): boolean {
  return LIVE_EDITION_PATTERN.test(title);
}

export function isRemixEditionTitle(title: string): boolean {
  return REMIX_EDITION_PATTERN.test(title);
}

export function passesListeningGuardrails(
  track: Track,
  guardrails?: ListeningGuardrails,
): boolean {
  if (!guardrails) {
    return true;
  }

  if (
    guardrails.maxDurationMin !== null &&
    Number.isFinite(guardrails.maxDurationMin) &&
    guardrails.maxDurationMin > 0
  ) {
    const maxMs = guardrails.maxDurationMin * 60_000;
    if (Number.isFinite(track.durationMs) && track.durationMs > 0 && track.durationMs > maxMs) {
      return false;
    }
  }

  if (guardrails.excludeLive && isLiveEditionTitle(track.title)) {
    return false;
  }

  if (guardrails.excludeRemix && isRemixEditionTitle(track.title)) {
    return false;
  }

  return true;
}
