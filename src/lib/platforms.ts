import { KB, LIMITS, MB } from "./checks";
import type { ImageInfo, Report } from "./inspect/types";

export const PLATFORMS = [
  "whatsapp",
  "imessage",
  "x",
  "linkedin",
  "facebook",
  "slack",
  "discord",
  "telegram",
] as const;
export type Platform = (typeof PLATFORMS)[number];

export type ImageLayout = "large" | "small" | "none";
export type NoteId =
  | "noImage"
  | "imageBroken"
  | "imageFormat"
  | "imageHeavy"
  | "imageSmall"
  | "imageWide"
  | "cardMissing"
  | "cardSummary";

export interface Preview {
  platform: Platform;
  title: string;
  description: string;
  domain: string;
  siteName: string;
  image: ImageInfo | null;
  layout: ImageLayout;
  icon: string;
  accent: string;
  /** Why this app does not show the large image. */
  note: NoteId | null;
}

interface Rules {
  maxBytes: number;
  /** Below this size the app shows a thumbnail. */
  large: [width: number, height: number];
  /** Below this size the app shows nothing. */
  min: number;
}

const RULES: Record<Platform, Rules> = {
  whatsapp: { maxBytes: LIMITS.whatsappImage, large: [300, 1], min: 100 },
  imessage: { maxBytes: 10 * MB, large: [300, 1], min: 1 },
  x: { maxBytes: 5 * MB, large: [300, 157], min: 144 },
  linkedin: { maxBytes: 5 * MB, large: [200, 1], min: 1 },
  facebook: { maxBytes: 8 * MB, large: [600, 315], min: 200 },
  slack: { maxBytes: 10 * MB, large: [300, 1], min: 1 },
  discord: { maxBytes: 8 * MB, large: [300, 1], min: 1 },
  telegram: { maxBytes: 5 * MB, large: [300, 1], min: 1 },
};
const USES_CARD: Platform[] = ["x", "discord"];

function imageLayout(
  platform: Platform,
  image: ImageInfo | null,
  card: string,
): [ImageLayout, NoteId | null] {
  if (!image) return ["none", "noImage"];
  if (image.format === "svg" || image.format === "avif" || image.format === "ico")
    return ["none", "imageFormat"];
  if (image.failure === "too_large") return ["none", "imageHeavy"];
  if (image.failure) return ["none", "imageBroken"];
  const { maxBytes, large, min } = RULES[platform];
  if (image.bytes > maxBytes) return ["none", "imageHeavy"];
  if (image.width < min || image.height < min) return ["none", "imageSmall"];
  if (platform === "whatsapp" && image.width / image.height > 4) return ["small", "imageWide"];
  if (image.width < large[0] || image.height < large[1]) return ["small", "imageSmall"];
  if (USES_CARD.includes(platform) && card !== "summary_large_image") {
    return ["small", card ? "cardSummary" : "cardMissing"];
  }
  return ["large", null];
}

export function buildPreview(platform: Platform, report: Report): Preview {
  const { meta } = report;
  const readsTwitter = platform === "x";
  const image = (readsTwitter && report.twitterImage) || report.image;
  const [layout, note] = imageLayout(platform, image, meta.twitter.card);
  const { hostname } = new URL(report.url);
  const domain = hostname.replace(/^www\./, "");
  return {
    platform,
    title: (readsTwitter && meta.twitter.title) || meta.og.title || meta.title || domain,
    description: (readsTwitter && meta.twitter.description) || meta.og.description || meta.description,
    domain,
    siteName: meta.og.siteName,
    image: layout === "none" ? null : image,
    layout,
    icon: report.icon?.preview ?? "",
    // Discord accepts only #RRGGBB and #RRGGBBAA.
    accent: /^#([\da-f]{6}|[\da-f]{8})$/i.test(meta.themeColor) ? meta.themeColor : "",
    note,
  };
}

export const formatBytes = (bytes: number) =>
  bytes >= MB ? `${(bytes / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / KB))} KB`;
