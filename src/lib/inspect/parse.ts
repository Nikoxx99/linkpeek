import { Parser } from "htmlparser2";
import type { PageMeta } from "./types";

const SINGLE = new Set(["og:title", "og:description", "og:url", "twitter:card", "description"]);
const MAX_VALUE = 2000;

const clean = (value: string | undefined) => (value ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_VALUE);

/** Decodes with the charset of the header, then the one declared in the document, then UTF-8. */
export function decodeHtml(body: Buffer, contentType = ""): string {
  const head = body.subarray(0, 2048).toString("latin1");
  const charset =
    /charset=["']?([\w-]+)/i.exec(contentType)?.[1] ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];
  try {
    return new TextDecoder(charset ?? "utf-8").decode(body);
  } catch {
    return new TextDecoder().decode(body);
  }
}

export function parseMeta(html: string): PageMeta {
  const values = new Map<string, string>();
  const counts = new Map<string, number>();
  const links: { rel: string[]; href: string; size: number }[] = [];
  let title = "";
  let lang = "";
  let inTitle = false;
  let titleDone = false;
  let foreign = 0;
  let lastTag = 0;

  const parser = new Parser(
    {
      onopentag(name, attributes) {
        if (name === "svg" || name === "template") foreign++;
        if (foreign) return;
        if (name === "html") lang ||= clean(attributes.lang);
        if (name === "title" && !titleDone) inTitle = true;
        if (name === "link" && attributes.href && attributes.rel) {
          links.push({
            rel: attributes.rel.toLowerCase().split(/\s+/),
            href: attributes.href.trim().slice(0, MAX_VALUE),
            size: Number.parseInt(attributes.sizes ?? "", 10) || 0,
          });
        }
        if (name !== "meta") return;
        const key = (attributes.property ?? attributes.name ?? "").trim().toLowerCase();
        const value = clean(attributes.content);
        if (!key || !value) return;
        if (/^(og|twitter):/.test(key)) lastTag = parser.endIndex;
        counts.set(key, (counts.get(key) ?? 0) + 1);
        // The first one wins, as crawlers do.
        if (!values.has(key)) values.set(key, value);
      },
      ontext(text) {
        if (inTitle && title.length < MAX_VALUE) title += text;
      },
      onclosetag(name) {
        if (name === "svg" || name === "template") foreign = Math.max(0, foreign - 1);
        if (name === "title" && inTitle) {
          inTitle = false;
          titleDone = true;
        }
      },
    },
    { decodeEntities: true, lowerCaseTags: true, lowerCaseAttributeNames: true },
  );
  parser.write(html);
  parser.end();

  const get = (...keys: string[]) => keys.map((key) => values.get(key)).find(Boolean) ?? "";
  const icons = links.filter((link) => link.rel.includes("icon"));
  const touch = links.filter((link) => link.rel.some((rel) => rel.startsWith("apple-touch-icon")));
  const largest = (list: typeof links) => list.toSorted((a, b) => b.size - a.size)[0]?.href ?? "";

  return {
    title: clean(title),
    description: get("description"),
    canonical: links.find((link) => link.rel.includes("canonical"))?.href ?? "",
    lang,
    robots: get("robots").toLowerCase(),
    themeColor: get("theme-color"),
    icon: largest(icons),
    touchIcon: largest(touch),
    og: {
      title: get("og:title"),
      description: get("og:description"),
      image: get("og:image", "og:image:url", "og:image:secure_url"),
      imageWidth: get("og:image:width"),
      imageHeight: get("og:image:height"),
      imageAlt: get("og:image:alt"),
      url: get("og:url"),
      type: get("og:type"),
      siteName: get("og:site_name"),
    },
    twitter: {
      card: get("twitter:card").toLowerCase(),
      title: get("twitter:title"),
      description: get("twitter:description"),
      image: get("twitter:image", "twitter:image:src"),
    },
    duplicates: [...counts].filter(([key, count]) => count > 1 && SINGLE.has(key)).map(([key]) => key),
    tagsEndAt: lastTag > 0 ? Buffer.byteLength(html.slice(0, lastTag)) : 0,
  };
}
