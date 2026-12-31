import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import { isIP, type LookupFunction } from "node:net";
import type { Readable } from "node:stream";
import zlib from "node:zlib";
import type { FetchFailure } from "../inspect/types";
import { type NetworkPolicy, publicWeb } from "./policy";

export const USER_AGENT = "Mozilla/5.0 (compatible; LinkPeek/1.0; +https://linkpeek.nicodelatam.com)";

const MAX_REDIRECTS = 5;
const MAX_URL_LENGTH = 2048;

export class FetchError extends Error {
  constructor(readonly reason: FetchFailure) {
    super(reason);
    this.name = "FetchError";
  }
}

export interface FetchOptions {
  accept: string;
  maxBytes: number;
  /** `cut` keeps the first `maxBytes`; `fail` rejects anything larger. */
  onLimit: "cut" | "fail";
  /** Covers DNS, every redirect and the whole body. */
  timeoutMs: number;
  policy?: NetworkPolicy;
}

export interface FetchResult {
  url: string;
  status: number;
  redirects: number;
  headers: http.IncomingHttpHeaders;
  body: Buffer;
  /** Size of the resource. Larger than `body` when the download was refused or cut. */
  size: number;
  tooLarge: boolean;
}

/** Parses a user supplied address, adding https:// when the scheme is missing. */
export function parseTarget(input: string): URL {
  const text = input.trim();
  if (!text || text.length > MAX_URL_LENGTH) throw new FetchError("invalid_url");
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(text) && !/^[^/:]+:\d+(\/|$)/.test(text);
  try {
    return new URL(hasScheme ? text : `https://${text}`);
  } catch {
    throw new FetchError("invalid_url");
  }
}

function assertAllowed(url: URL, policy: NetworkPolicy) {
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new FetchError("invalid_url");
  if (url.username || url.password) throw new FetchError("invalid_url");
  if (!policy.port(Number(url.port) || (url.protocol === "https:" ? 443 : 80))) {
    throw new FetchError("blocked");
  }
  // Node skips `lookup` when the host is already an IP, so literals are checked here.
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) && !policy.address(host)) throw new FetchError("blocked");
}

/**
 * Resolves and checks in the same step the socket uses, so a DNS answer cannot change between
 * the check and the connection.
 */
function guardedLookup(policy: NetworkPolicy): LookupFunction {
  return (hostname, options, callback) => {
    dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
      if (error) return callback(new FetchError("dns"), "", 0);
      const first = addresses[0];
      if (!first || addresses.some(({ address }) => !policy.address(address))) {
        return callback(new FetchError("blocked"), "", 0);
      }
      if (options.all) callback(null, addresses);
      else callback(null, first.address, first.family);
    });
  };
}

function toFetchError(error: unknown, signal: AbortSignal): FetchError {
  if (error instanceof FetchError) return error;
  if (signal.aborted) return new FetchError("timeout");
  const { code = "", cause } = (error ?? {}) as { code?: string; cause?: unknown };
  if (cause instanceof FetchError) return cause;
  if (/CERT|SSL|TLS|SELF_SIGNED|UNABLE_TO_VERIFY/.test(code)) return new FetchError("tls");
  return new FetchError("connection");
}

function request(url: URL, options: FetchOptions, policy: NetworkPolicy, signal: AbortSignal) {
  return new Promise<http.IncomingMessage>((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    client
      .get(url, {
        agent: false,
        lookup: guardedLookup(policy),
        signal,
        maxHeaderSize: 65_536,
        headers: {
          accept: options.accept,
          "accept-encoding": "gzip, deflate, br",
          "user-agent": USER_AGENT,
        },
      })
      .on("response", resolve)
      .on("error", reject);
  });
}

function decoded(response: http.IncomingMessage): Readable {
  const encoding = (response.headers["content-encoding"] ?? "").trim().toLowerCase();
  const decoder =
    encoding === "gzip" || encoding === "x-gzip"
      ? zlib.createGunzip()
      : encoding === "deflate"
        ? zlib.createInflate()
        : encoding === "br"
          ? zlib.createBrotliDecompress()
          : null;
  if (!decoder) return response;
  response.on("error", (error) => decoder.destroy(error));
  return response.pipe(decoder);
}

/** Reads up to `maxBytes`, counted after decompression so a compressed bomb cannot grow past it. */
async function readBody(response: http.IncomingMessage, options: FetchOptions) {
  const declared = response.headers["content-encoding"] ? 0 : Number(response.headers["content-length"]) || 0;
  if (options.onLimit === "fail" && declared > options.maxBytes) {
    response.destroy();
    return { body: Buffer.alloc(0), size: declared, tooLarge: true };
  }
  const chunks: Buffer[] = [];
  let size = 0;
  let tooLarge = false;
  const stream = decoded(response);
  try {
    for await (const chunk of stream) {
      chunks.push(chunk as Buffer);
      size += (chunk as Buffer).length;
      if (size > options.maxBytes) {
        tooLarge = true;
        break;
      }
    }
  } finally {
    stream.destroy();
    response.destroy();
  }
  const body = tooLarge && options.onLimit === "fail" ? Buffer.alloc(0) : Buffer.concat(chunks);
  return { body: body.subarray(0, options.maxBytes), size: Math.max(size, declared), tooLarge };
}

/** GET restricted to the public web. Every redirect goes through the same checks as the first URL. */
export async function safeFetch(target: URL, options: FetchOptions): Promise<FetchResult> {
  const policy = options.policy ?? publicWeb;
  const signal = AbortSignal.timeout(options.timeoutMs);
  let url = target;
  try {
    for (let redirects = 0; ; redirects++) {
      assertAllowed(url, policy);
      const response = await request(url, options, policy, signal);
      const status = response.statusCode ?? 0;
      const location = response.headers.location;
      if (status >= 300 && status < 400 && location) {
        response.destroy();
        if (redirects >= MAX_REDIRECTS) throw new FetchError("redirects");
        if (!URL.canParse(location, url)) throw new FetchError("connection");
        url = new URL(location, url);
        continue;
      }
      const read = await readBody(response, options);
      return { url: url.href, status, redirects, headers: response.headers, ...read };
    }
  } catch (error) {
    throw toFetchError(error, signal);
  }
}
