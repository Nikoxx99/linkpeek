import { inspectHtml, inspectUrl } from "@/lib/inspect/inspect";
import type { InspectError, InspectResponse } from "@/lib/inspect/types";
import { parseTarget } from "@/lib/net/fetch";
import { clientKey, RateLimiter, Slots } from "@/lib/net/limit";

export const dynamic = "force-dynamic";

const MAX_REQUEST_BYTES = 1024 * 1024;
const MINUTE = 60_000;

const perMinute = new RateLimiter(12, MINUTE);
const perHour = new RateLimiter(120, 60 * MINUTE);
/** Shared by every visitor, so the service cannot be pointed at one site from many addresses. */
const perSite = new RateLimiter(40, MINUTE);
const slots = new Slots(8);

const STATUS: Partial<Record<InspectError, number>> = { bad_request: 400, rate_limited: 429, busy: 503 };

function reply(body: InspectResponse) {
  const headers = new Headers({ "cache-control": "no-store" });
  if (!body.ok && body.retryAfter) headers.set("retry-after", String(body.retryAfter));
  return Response.json(body, { status: body.ok ? 200 : (STATUS[body.error] ?? 422), headers });
}

async function readJson(request: Request): Promise<{ url?: unknown; html?: unknown } | null> {
  if (!request.body || Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body) {
    size += chunk.length;
    if (size > MAX_REQUEST_BYTES) return null;
    chunks.push(chunk);
  }
  try {
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const key = clientKey(request.headers);
  const wait = perMinute.take(key) || perHour.take(key);
  if (wait) return reply({ ok: false, error: "rate_limited", retryAfter: wait });

  const input = await readJson(request);
  const url = typeof input?.url === "string" ? input.url : "";
  const html = typeof input?.html === "string" ? input.html : "";
  if (!url.trim() && !html.trim()) return reply({ ok: false, error: "bad_request" });

  if (url) {
    let host: string;
    try {
      host = parseTarget(url).hostname;
    } catch {
      return reply({ ok: false, error: "invalid_url" });
    }
    const siteWait = perSite.take(host);
    if (siteWait) return reply({ ok: false, error: "rate_limited", retryAfter: siteWait });
  }

  const result = await slots.run(() => (url ? inspectUrl(url) : inspectHtml(html)));
  return reply(result ?? { ok: false, error: "busy", retryAfter: 5 });
}
