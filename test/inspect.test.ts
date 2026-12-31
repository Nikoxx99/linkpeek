import http from "node:http";
import type { AddressInfo } from "node:net";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type CheckId, runChecks } from "@/lib/checks";
import { sniff } from "@/lib/inspect/image";
import { inspectHtml, inspectUrl } from "@/lib/inspect/inspect";
import { decodeHtml, parseMeta } from "@/lib/inspect/parse";
import type { Report } from "@/lib/inspect/types";
import { buildPreview } from "@/lib/platforms";
import { htmlTags, nextTags, tagValues } from "@/lib/tags";

const texts = { title: "Your title", description: "Your description" };
const local = { address: () => true, port: () => true };
const ids = (report: Report) => runChecks(report).map((check) => check.id);

const PAGE = `<!doctype html><html lang="en"><head>
<title>Plain &amp; simple</title><meta name=description content="Meta description">
<meta property="og:title" content="First"><meta property="og:title" content="Second">
<meta property="og:image" content="/card.png"><meta name="twitter:card" content="summary">
<link rel="icon" sizes="32x32" href="/s.png"><link rel="icon" sizes="192x192" href="/icon.png">
</head><body><svg><title>Not this</title></svg></body></html>`;

describe("parser", () => {
  it("keeps the first value and reports repeats", () => {
    const meta = parseMeta(PAGE);
    expect(meta).toMatchObject({
      title: "Plain & simple",
      lang: "en",
      icon: "/icon.png",
      duplicates: ["og:title"],
    });
    expect(meta.og.title).toBe("First");
    expect(meta.description).toBe("Meta description");
  });
  it("ignores titles inside an svg", () =>
    expect(parseMeta("<svg><title>x</title></svg><title>Real</title>").title).toBe("Real"));
  it("decodes legacy charsets", () => {
    const body = Buffer.from('<meta charset="iso-8859-1"><title>Año</title>', "latin1");
    expect(parseMeta(decodeHtml(body)).title).toBe("Año");
    expect(decodeHtml(Buffer.from("ñ"), "text/html; charset=nonsense")).toBe("ñ");
  });
});

describe("sniff", () => {
  it("reads the real format", () => {
    expect(sniff(Buffer.from("<svg xmlns=''/>"))).toBe("svg");
    expect(sniff(Buffer.from("<!doctype html><p>"))).toBe("");
    expect(sniff(Buffer.alloc(0))).toBe("");
  });
});

describe("inspection", () => {
  let base = "";
  let png: Buffer;
  const server = http.createServer((request, response) => {
    if (request.url === "/") return response.setHeader("content-type", "text/html").end(PAGE);
    if (request.url === "/card.png" || request.url === "/icon.png") return response.end(png);
    if (request.url === "/data") return response.setHeader("content-type", "application/json").end("{}");
    response.writeHead(404).end();
  });
  beforeAll(async () => {
    png = await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#00f" } })
      .png()
      .toBuffer();
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => void server.close());

  it("measures the page and its image", async () => {
    const result = await inspectUrl(`${base}/`, local);
    if (!result.ok) throw new Error(result.error);
    const { report } = result;
    expect(report.image).toMatchObject({ width: 1200, height: 630, format: "png", bytes: png.length });
    expect(report.image?.preview).toMatch(/^data:image\/webp/);
    expect(ids(report)).toEqual(
      expect.arrayContaining<CheckId>([
        "imageRelative",
        "duplicates",
        "canonicalMissing",
        "cardSmall",
        "iconOk",
      ]),
    );
    expect(buildPreview("x", report)).toMatchObject({ layout: "small", note: "cardSummary", title: "First" });
    expect(buildPreview("whatsapp", report)).toMatchObject({ layout: "large", note: null });
  });
  it("explains pages it cannot read", async () => {
    expect(await inspectUrl(`${base}/missing`, local)).toEqual({
      ok: false,
      error: "http_status",
      status: 404,
    });
    expect(await inspectUrl(`${base}/data`, local)).toEqual({ ok: false, error: "not_html" });
    expect(await inspectUrl(`${base}/`)).toEqual({ ok: false, error: "blocked" });
  });
  it("requests nothing when pasted HTML has no site", async () => {
    const result = await inspectHtml('<meta property="og:image" content="/a.png">');
    if (!result.ok) throw new Error(result.error);
    expect(result.report.image?.failure).toBe("relative");
    expect(ids(result.report)).toContain("imageRelative");
    expect(ids(result.report)).not.toContain("imageUnreachable");
  });
  it("reads pasted HTML without reaching private addresses", async () => {
    const result = await inspectHtml(
      '<title>Draft</title><meta property="og:image" content="http://127.0.0.1/a.png">',
    );
    if (!result.ok) throw new Error(result.error);
    expect(result.report).toMatchObject({ fetched: false, url: "https://example.com/" });
    expect(result.report.image?.failure).toBe("blocked");
    expect(buildPreview("slack", result.report)).toMatchObject({ layout: "none", note: "imageBroken" });
  });
});

describe("corrected tags", () => {
  const load = async (html: string) => {
    const result = await inspectHtml(html, { address: () => false, port: () => false });
    if (!result.ok) throw new Error(result.error);
    return result.report;
  };
  it("escapes values and survives its own parser", async () => {
    const title = `"><script>alert(1)</script> & 'co'`;
    const report = await load(
      `<meta property="og:title" content="&quot;><script>alert(1)</script> &amp; 'co'">`,
    );
    const html = htmlTags(tagValues(report, texts));
    expect(html).not.toContain("<script>");
    expect(parseMeta(html).og.title).toBe(title);
    expect(nextTags(tagValues(report, texts))).toContain(JSON.stringify(title));
  });
  it("marks what the person has to fill in", async () => {
    const values = tagValues(await load("<p>nothing</p>"), texts);
    expect(values.placeholders).toEqual(["title", "description", "image"]);
    expect(values.image).toBe("https://example.com/og-image.jpg");
  });
  it("leaves nothing to fix besides the missing image", async () => {
    const source = await load("<html lang=en><title>Hi</title><meta name=description content=There>");
    const fixed = await load(`<html lang="en">${htmlTags(tagValues(source, texts))}`);
    expect(
      runChecks(fixed)
        .filter(({ level }) => level === "error" || level === "warn")
        .map(({ id }) => id),
    ).toEqual(["iconMissing"]);
  });
});
