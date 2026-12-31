import type { Report } from "./inspect/types";

export type CheckLevel = "error" | "warn" | "info" | "ok";
export type CheckId =
  | "titleMissing"
  | "titleLong"
  | "titleOk"
  | "descriptionMissing"
  | "descriptionLong"
  | "descriptionOk"
  | "ogMissing"
  | "ogOk"
  | "imageMissing"
  | "imageRelative"
  | "imageHttp"
  | "imageUnreachable"
  | "imageFormat"
  | "imageTooHeavy"
  | "imageHeavy"
  | "imageTiny"
  | "imageSmall"
  | "imageRatio"
  | "imageOk"
  | "imageSizeMissing"
  | "imageSizeWrong"
  | "imageAltMissing"
  | "cardMissing"
  | "cardInvalid"
  | "cardSmall"
  | "cardOk"
  | "canonicalMissing"
  | "canonicalRelative"
  | "canonicalOther"
  | "canonicalOk"
  | "iconMissing"
  | "iconUnreachable"
  | "iconOk"
  | "langMissing"
  | "noindex"
  | "duplicates"
  | "tagsLate"
  | "redirects";

export interface Check {
  id: CheckId;
  level: CheckLevel;
  params: Record<string, string | number>;
}

export const KB = 1024;
export const MB = 1024 * KB;
export const LIMITS = {
  title: 70,
  description: 160,
  /** WhatsApp ignores tags after the first 300 KB and asks for images under 600 KB. */
  whatsappHtml: 300 * KB,
  whatsappImage: 600 * KB,
  /** The lowest hard limit among the networks (LinkedIn and X). */
  image: 5 * MB,
};

const CARDS = ["summary", "summary_large_image", "app", "player"];
const isAbsolute = (value: string) => /^https?:\/\//i.test(value);

/** Same page, ignoring the protocol's letter case, a trailing slash and the fragment. */
export function samePage(a: string, b: string): boolean {
  const normal = (value: string) => {
    const url = new URL(value);
    return `${url.host}${url.pathname.replace(/\/$/, "")}${url.search}`;
  };
  return URL.canParse(a) && URL.canParse(b) && normal(a) === normal(b);
}

const ORDER: CheckLevel[] = ["error", "warn", "info", "ok"];

/** Pure, so the browser runs it again while the person edits. */
export function runChecks(report: Report): Check[] {
  const { meta, image, icon } = report;
  const checks: Check[] = [];
  const add = (level: CheckLevel, id: CheckId, params: Check["params"] = {}) =>
    checks.push({ id, level, params });

  const title = meta.og.title || meta.title;
  if (!title) add("error", "titleMissing");
  else if (title.length > LIMITS.title) add("warn", "titleLong", { n: title.length, max: LIMITS.title });
  else add("ok", "titleOk", { n: title.length });

  const description = meta.og.description || meta.description;
  if (!description) add("error", "descriptionMissing");
  else if (description.length > LIMITS.description) {
    add("warn", "descriptionLong", { n: description.length, max: LIMITS.description });
  } else add("ok", "descriptionOk", { n: description.length });

  const missing = [
    ["og:title", meta.og.title],
    ["og:description", meta.og.description],
    ["og:url", meta.og.url],
    ["og:type", meta.og.type],
    ["og:site_name", meta.og.siteName],
  ].flatMap(([name, value]) => (value ? [] : [name as string]));
  if (missing.length) add("warn", "ogMissing", { tags: missing.join(", ") });
  else add("ok", "ogOk");

  checkImage(report, add);

  const { card } = meta.twitter;
  if (!card) add("warn", "cardMissing");
  else if (!CARDS.includes(card)) add("error", "cardInvalid", { card });
  else if (card === "summary" && image && image.width >= 600) add("info", "cardSmall");
  else add("ok", "cardOk", { card });

  if (!meta.canonical) add("warn", "canonicalMissing");
  else if (!isAbsolute(meta.canonical)) add("warn", "canonicalRelative", { url: meta.canonical });
  else if (report.fetched && !samePage(meta.canonical, report.url)) {
    add("warn", "canonicalOther", { url: meta.canonical });
  } else add("ok", "canonicalOk");

  if (icon?.preview) add("ok", "iconOk");
  else if (meta.icon || meta.touchIcon) add("warn", "iconUnreachable", { url: meta.touchIcon || meta.icon });
  else add("warn", "iconMissing");

  if (!meta.lang) add("info", "langMissing");
  if (/noindex|none/.test(meta.robots)) add("warn", "noindex");
  if (meta.duplicates.length) add("warn", "duplicates", { tags: meta.duplicates.join(", ") });
  if (meta.tagsEndAt > LIMITS.whatsappHtml) {
    add("warn", "tagsLate", { kb: Math.round(meta.tagsEndAt / KB) });
  }
  if (report.redirects > 0) add("info", "redirects", { n: report.redirects, url: report.url });

  return checks.sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level));
}

function checkImage(
  { meta, image }: Report,
  add: (level: CheckLevel, id: CheckId, params?: Check["params"]) => void,
) {
  const declared = meta.og.image || meta.twitter.image;
  if (!image) return add("error", "imageMissing");
  if (declared && !isAbsolute(declared)) add("error", "imageRelative", { url: declared });
  else if (/^http:/i.test(image.url)) add("warn", "imageHttp");

  if (image.failure === "relative") return;
  if (image.failure === "too_large") {
    return add("error", "imageTooHeavy", { mb: (image.bytes / MB).toFixed(1) });
  }
  if (image.failure === "not_image") return add("error", "imageFormat", { format: "?" });
  if (image.failure) return add("error", "imageUnreachable", { reason: image.status ?? image.failure });
  if (!["jpeg", "png", "gif", "webp"].includes(image.format)) {
    return add("error", "imageFormat", { format: image.format.toUpperCase() });
  }

  const { width, height, bytes } = image;
  const size = { width, height };
  const ratio = width / height;
  let good = true;
  const flag = (level: CheckLevel, id: CheckId, params: Check["params"]) => {
    good = false;
    add(level, id, params);
  };
  if (bytes > LIMITS.image) flag("error", "imageTooHeavy", { mb: (bytes / MB).toFixed(1) });
  else if (bytes > LIMITS.whatsappImage) flag("warn", "imageHeavy", { kb: Math.round(bytes / KB) });
  if (width < 200 || height < 200) flag("error", "imageTiny", size);
  else if (width < 1200 || height < 600) flag("warn", "imageSmall", size);
  if (ratio < 1.7 || ratio > 2.1) flag("warn", "imageRatio", { ...size, ratio: ratio.toFixed(2) });
  if (good) add("ok", "imageOk", { ...size, kb: Math.round(bytes / KB) });

  const { imageWidth, imageHeight, imageAlt } = meta.og;
  if (!imageWidth || !imageHeight) add("info", "imageSizeMissing", size);
  else if (Number(imageWidth) !== width || Number(imageHeight) !== height) {
    add("warn", "imageSizeWrong", { ...size, declared: `${imageWidth} × ${imageHeight}` });
  }
  if (!imageAlt) add("info", "imageAltMissing");
}
