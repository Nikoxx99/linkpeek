import { FetchError, parseTarget, safeFetch } from "../net/fetch";
import type { NetworkPolicy } from "../net/policy";
import { readImage } from "./image";
import { decodeHtml, parseMeta } from "./parse";
import type { ImageInfo, InspectResponse, PageMeta, Report } from "./types";

const MAX_HTML_BYTES = 2 * 1024 * 1024;
const PAGE_TIMEOUT = 10_000;
const IMAGE_TIMEOUT = 8_000;

const absolute = (value: string, base: string) =>
  value && URL.canParse(value, base) ? new URL(value, base).href : "";

/** Site shown for pasted HTML that declares none. Nothing is requested from it. */
const UNKNOWN_SITE = "https://example.com/";

async function complete(
  base: { fetched: boolean; url: string; status: number; redirects: number },
  meta: PageMeta,
  policy?: NetworkPolicy,
): Promise<Report> {
  const image = absolute(meta.og.image || meta.twitter.image, base.url);
  const twitter = absolute(meta.twitter.image, base.url);
  const icon = absolute(meta.touchIcon || meta.icon || (base.fetched ? "/favicon.ico" : ""), base.url);
  const read = (address: string, kind: "card" | "icon"): Promise<ImageInfo> | ImageInfo =>
    base.url === UNKNOWN_SITE && !base.fetched && address.startsWith(UNKNOWN_SITE)
      ? { url: address, failure: "relative", bytes: 0, width: 0, height: 0, format: "", preview: "" }
      : readImage(address, kind, IMAGE_TIMEOUT, policy);
  const [imageInfo, twitterInfo, iconInfo] = await Promise.all([
    image ? read(image, "card") : null,
    twitter && twitter !== image ? read(twitter, "card") : null,
    icon ? read(icon, "icon") : null,
  ]);
  return { ...base, meta, image: imageInfo, twitterImage: twitterInfo, icon: iconInfo };
}

export async function inspectUrl(input: string, policy?: NetworkPolicy): Promise<InspectResponse> {
  try {
    const page = await safeFetch(parseTarget(input), {
      accept: "text/html,application/xhtml+xml",
      maxBytes: MAX_HTML_BYTES,
      onLimit: "cut",
      timeoutMs: PAGE_TIMEOUT,
      policy,
    });
    if (page.status < 200 || page.status >= 300) {
      return { ok: false, error: "http_status", status: page.status };
    }
    const type = page.headers["content-type"] ?? "text/html";
    if (!/html|xml/i.test(type)) return { ok: false, error: "not_html" };
    const meta = parseMeta(decodeHtml(page.body, type));
    const { url, status, redirects } = page;
    return { ok: true, report: await complete({ fetched: true, url, status, redirects }, meta, policy) };
  } catch (error) {
    if (error instanceof FetchError) return { ok: false, error: error.reason };
    throw error;
  }
}

export async function inspectHtml(html: string, policy?: NetworkPolicy): Promise<InspectResponse> {
  const meta = parseMeta(html);
  const declared = [meta.canonical, meta.og.url].find(
    (value) => /^https?:\/\//i.test(value) && URL.canParse(value),
  );
  const url = declared ? new URL(declared).href : UNKNOWN_SITE;
  return {
    ok: true,
    report: await complete({ fetched: false, url, status: 200, redirects: 0 }, meta, policy),
  };
}
