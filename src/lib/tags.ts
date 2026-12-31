import type { Report } from "./inspect/types";

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export interface TagValues {
  title: string;
  description: string;
  url: string;
  siteName: string;
  type: string;
  image: string;
  width: number;
  height: number;
  alt: string;
  icon: string;
  /** Fields that hold a suggestion the person still has to replace. */
  placeholders: ("title" | "description" | "image")[];
}

export interface TagTexts {
  title: string;
  description: string;
}

export function tagValues(report: Report, texts: TagTexts): TagValues {
  const { meta, image } = report;
  const page = new URL(report.url);
  const canonical =
    meta.canonical && URL.canParse(meta.canonical, report.url)
      ? new URL(meta.canonical, report.url).href
      : `${page.origin}${page.pathname}`;
  const title = meta.og.title || meta.title;
  const description = meta.og.description || meta.description;
  const usable = image && !image.failure && image.width > 0 && image.format !== "avif";
  const icon = report.icon?.preview ? report.icon.url : "";
  return {
    title: title || texts.title,
    description: description || texts.description,
    url: canonical,
    siteName: meta.og.siteName || page.hostname.replace(/^www\./, ""),
    type: meta.og.type || "website",
    // Only http becomes https: the rest of the address is the one that already works.
    image: usable ? image.url.replace(/^http:/i, "https:") : `${page.origin}/og-image.jpg`,
    width: usable ? image.width : 1200,
    height: usable ? image.height : 630,
    alt: meta.og.imageAlt || title || texts.title,
    icon,
    placeholders: [
      ...(title ? [] : (["title"] as const)),
      ...(description ? [] : (["description"] as const)),
      ...(usable ? [] : (["image"] as const)),
    ],
  };
}

export function htmlTags(v: TagValues): string {
  const meta = (attribute: "name" | "property", key: string, value: string | number) =>
    `<meta ${attribute}="${key}" content="${escapeHtml(String(value))}">`;
  return [
    `<title>${escapeHtml(v.title)}</title>`,
    meta("name", "description", v.description),
    `<link rel="canonical" href="${escapeHtml(v.url)}">`,
    ...(v.icon ? [`<link rel="icon" href="${escapeHtml(v.icon)}">`] : []),
    "",
    meta("property", "og:type", v.type),
    meta("property", "og:site_name", v.siteName),
    meta("property", "og:url", v.url),
    meta("property", "og:title", v.title),
    meta("property", "og:description", v.description),
    meta("property", "og:image", v.image),
    meta("property", "og:image:width", v.width),
    meta("property", "og:image:height", v.height),
    meta("property", "og:image:alt", v.alt),
    "",
    meta("name", "twitter:card", "summary_large_image"),
  ].join("\n");
}

const NEXT_TYPES = ["website", "article", "book", "profile"];

export function nextTags(v: TagValues): string {
  const q = (value: string) => JSON.stringify(value);
  return `import type { Metadata } from "next";

export const metadata: Metadata = {
  title: ${q(v.title)},
  description: ${q(v.description)},
  alternates: { canonical: ${q(v.url)} },${v.icon ? `\n  icons: { icon: ${q(v.icon)} },` : ""}
  openGraph: {
    type: ${q(NEXT_TYPES.includes(v.type) ? v.type : "website")},
    siteName: ${q(v.siteName)},
    url: ${q(v.url)},
    title: ${q(v.title)},
    description: ${q(v.description)},
    images: [
      {
        url: ${q(v.image)},
        width: ${v.width},
        height: ${v.height},
        alt: ${q(v.alt)},
      },
    ],
  },
  twitter: { card: "summary_large_image" },
};`;
}
