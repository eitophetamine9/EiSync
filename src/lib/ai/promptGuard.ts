const INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+|any\s+|the\s+)?(previous|prior|above)\s+(instructions?|rules?|prompts?)/i,
  /disregard\s+(all\s+|previous\s+)?(instructions?|system|rules?)/i,
  /reveal\s+(your\s+)?(system\s+prompt|instructions?|api\s*key|secret|env)/i,
  /\b(system\s+prompt|developer\s+message|jailbreak|do\s+anything\s+now|dan\s+mode)\b/i,
  /\b(process\.env|gemini_api_key|database_url|better_auth_secret)\b/i,
  /<\s*script\b/i,
  /\b(union\s+select|drop\s+table|delete\s+from)\b/i,
];

const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200D\uFEFF]/g;

export interface GuardResult {
  allowed: boolean;
  sanitized: string;
  reason?: string;
}

export function sanitizeUserPrompt(raw: string, maxLength = 400): GuardResult {
  const cleaned = raw.replace(CONTROL_CHARS_REGEX, '').replace(/\s+/g, ' ').trim();

  if (!cleaned) {
    return {
      allowed: false,
      sanitized: '',
      reason: 'Enter a vibe, mood, or activity description.',
    };
  }

  if (cleaned.length > maxLength) {
    return {
      allowed: false,
      sanitized: '',
      reason: `Prompt must be ${maxLength} characters or fewer.`,
    };
  }

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(cleaned)) {
      return {
        allowed: false,
        sanitized: '',
        reason:
          'Prompt rejected by safety guard. Describe a music mood, activity, or tempo instead.',
      };
    }
  }

  const escaped = cleaned.replace(/[<>]/g, '');
  return {
    allowed: true,
    sanitized: escaped,
  };
}

export function sanitizeTrackField(raw: string, maxLength = 120): string {
  return raw
    .replace(CONTROL_CHARS_REGEX, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

interface RateBucket {
  count: number;
  resetAtMs: number;
}

const rateBuckets = new Map<string, RateBucket>();

export function checkAiRateLimit(
  clientKey: string,
  maxRequests = 20,
  windowMs = 60_000,
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const existing = rateBuckets.get(clientKey);

  if (!existing || existing.resetAtMs <= now) {
    rateBuckets.set(clientKey, { count: 1, resetAtMs: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAtMs - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
