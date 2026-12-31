import sharp from "sharp";
import { FetchError, safeFetch } from "../net/fetch";
import type { NetworkPolicy } from "../net/policy";
import type { ImageInfo } from "./types";

sharp.cache(false);
sharp.concurrency(1);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_ICON_BYTES = 512 * 1024;
const MAX_PIXELS = 50_000_000;

/** Reads the real format from the first bytes: servers often send the wrong content type. */
export function sniff(body: Buffer): string {
  const ascii = body.subarray(0, 16).toString("latin1");
  if (body[0] === 0xff && body[1] === 0xd8) return "jpeg";
  if (ascii.startsWith("\x89PNG")) return "png";
  if (ascii.startsWith("GIF8")) return "gif";
  if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") return "webp";
  if (/^ftypavi[fs]/.test(ascii.slice(4))) return "avif";
  if (body.length > 4 && body.readUInt32BE(0) === 0x00000100) return "ico";
  if (
    /^\s*(<\?xml|<!--|<!doctype svg|<svg)/i.test(body.subarray(0, 256).toString("utf8").replace("\ufeff", ""))
  ) {
    return body.subarray(0, 4096).toString("utf8").toLowerCase().includes("<svg") ? "svg" : "";
  }
  return "";
}

const dataUrl = (mime: string, body: Buffer) => `data:${mime};base64,${body.toString("base64")}`;

export async function readImage(
  address: string,
  kind: "card" | "icon",
  timeoutMs: number,
  policy?: NetworkPolicy,
): Promise<ImageInfo> {
  const info: ImageInfo = { url: address, bytes: 0, width: 0, height: 0, format: "", preview: "" };
  try {
    const response = await safeFetch(new URL(address), {
      accept: "image/png,image/jpeg,image/gif,image/webp,image/*;q=0.8",
      maxBytes: kind === "card" ? MAX_IMAGE_BYTES : MAX_ICON_BYTES,
      onLimit: "fail",
      timeoutMs,
      policy,
    });
    info.bytes = response.size;
    if (response.status < 200 || response.status >= 300) {
      return { ...info, bytes: 0, failure: "status", status: response.status };
    }
    if (response.tooLarge) return { ...info, failure: "too_large" };
    info.format = sniff(response.body);
    if (!info.format) return { ...info, failure: "not_image" };

    // These two never reach the decoder: browsers draw them from an <img>, where SVG cannot run scripts.
    if (info.format === "ico" || info.format === "svg") {
      if (kind === "icon") {
        info.preview = dataUrl(info.format === "ico" ? "image/x-icon" : "image/svg+xml", response.body);
      }
      return info;
    }

    const source = sharp(response.body, { limitInputPixels: MAX_PIXELS, failOn: "none" });
    const { width = 0, height = 0, orientation = 1 } = await source.metadata();
    info.width = orientation >= 5 ? height : width;
    info.height = orientation >= 5 ? width : height;
    const size = kind === "card" ? 960 : 128;
    const preview = await source
      .rotate()
      .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    info.preview = dataUrl("image/webp", preview);
    return info;
  } catch (error) {
    return { ...info, failure: error instanceof FetchError ? error.reason : "not_image" };
  }
}
