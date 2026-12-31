interface AttemptRecord {
  timestamps: number[];
}

const DEFAULT_MAX_ATTEMPTS = 10;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000;

export class SlidingWindowRateLimiter {
  private readonly store = new Map<string, AttemptRecord>();
  private readonly maxAttempts: number;
  private readonly windowMs: number;

  constructor(
    maxAttempts = DEFAULT_MAX_ATTEMPTS,
    windowMs = DEFAULT_WINDOW_MS
  ) {
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
  }

  check(key: string, now = Date.now()): {
    allowed: boolean;
    remaining: number;
    retryAfterSec: number;
  } {
    const cutoff = now - this.windowMs;
    const record = this.store.get(key);
    const recent = record
      ? record.timestamps.filter((ts) => ts > cutoff)
      : [];

    if (recent.length >= this.maxAttempts) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(
        1,
        Math.ceil((oldest + this.windowMs - now) / 1000)
      );
      this.store.set(key, { timestamps: recent });
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    this.store.set(key, { timestamps: recent });
    return {
      allowed: true,
      remaining: Math.max(0, this.maxAttempts - recent.length),
      retryAfterSec: 0,
    };
  }

  record(key: string, now = Date.now()): void {
    const cutoff = now - this.windowMs;
    const record = this.store.get(key);
    const recent = record
      ? record.timestamps.filter((ts) => ts > cutoff)
      : [];
    recent.push(now);
    this.store.set(key, { timestamps: recent });
  }

  reset(key: string): void {
    this.store.delete(key);
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __versoLoginRateLimiter: SlidingWindowRateLimiter | undefined;
}

export function getLoginRateLimiter(): SlidingWindowRateLimiter {
  if (!global.__versoLoginRateLimiter) {
    global.__versoLoginRateLimiter = new SlidingWindowRateLimiter(10, 15 * 60 * 1000);
  }
  return global.__versoLoginRateLimiter;
}
