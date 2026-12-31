import ipaddr from "ipaddr.js";

/** Sliding window counter kept in memory: one process serves the whole site. */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly maxKeys = 20_000,
  ) {}

  /** Returns 0 when allowed, or the seconds left until the next slot. */
  take(key: string, now = Date.now()): number {
    const recent = (this.hits.get(key) ?? []).filter((time) => time > now - this.windowMs);
    if (recent.length >= this.max) {
      this.hits.set(key, recent);
      return Math.max(1, Math.ceil(((recent[0] ?? now) + this.windowMs - now) / 1000));
    }
    recent.push(now);
    // Deleting first keeps the map ordered by last use, so the oldest key is the one evicted.
    this.hits.delete(key);
    this.hits.set(key, recent);
    if (this.hits.size > this.maxKeys) {
      const oldest = this.hits.keys().next().value;
      if (oldest !== undefined) this.hits.delete(oldest);
    }
    return 0;
  }
}

/** Caps how many inspections run at once. */
export class Slots {
  private used = 0;
  constructor(private readonly max: number) {}

  async run<T>(task: () => Promise<T>): Promise<T | null> {
    if (this.used >= this.max) return null;
    this.used++;
    try {
      return await task();
    } finally {
      this.used--;
    }
  }
}

/**
 * The reverse proxy appends the address it saw, so only the last entry is trustworthy.
 * IPv6 visitors usually own a whole /64, so they are counted by that prefix.
 */
export function clientKey(headers: Headers): string {
  const ip = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "";
  if (!ipaddr.isValid(ip)) return "unknown";
  const address = ipaddr.process(ip);
  return address.kind() === "ipv6" ? address.toByteArray().slice(0, 8).join(".") : address.toString();
}
