// Draws the icons and the sharing images of LinkPeek itself. Needs Google Chrome.
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="#00e"/><path fill="#fff" d="M12 41a10 13 0 0 1 20 0zM32 41a10 13 0 0 1 20 0zM11 45h42a3 3 0 0 1 0 6H11a3 3 0 0 1 0-6z"/><circle cx="25" cy="36" r="4" fill="#00e"/><circle cx="45" cy="36" r="4" fill="#00e"/></svg>`;
await writeFile("public/icon.svg", icon);
const square = Buffer.from(icon.replace('rx="15" ', ""));
await sharp(square, { density: 300 }).resize(180).png().toFile("public/apple-touch-icon.png");

const font = await readFile(
  "node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2",
  "base64",
);
const texts = {
  en: ["See ", "your link", " the way everyone else will"],
  es: ["Mira ", "tu enlace", " como lo verán los demás"],
};
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const [lang, [before, link, after]] of Object.entries(texts)) {
  await page.setContent(`<style>
    @font-face{font-family:S;src:url(data:font/woff2;base64,${font});font-weight:400 900}
    body{margin:0;width:1200px;height:630px;box-sizing:border-box;padding:52px 72px;background:#00e;color:#fff;font-family:S;display:flex;flex-direction:column;gap:34px;position:relative;overflow:hidden}
    h1{margin:0;font-size:112px;line-height:.98;letter-spacing:-.035em;font-weight:750;max-width:1000px;text-wrap:balance}
    u{text-decoration-thickness:.06em;text-underline-offset:.1em}
    p{margin:0;font-size:40px;font-weight:650}
    svg{position:absolute;right:56px;bottom:-14px;width:330px}
  </style><p>LinkPeek</p><h1>${before}<u>${link}</u>${after}</h1>
  <svg viewBox="8 26 48 28"><path fill="#fff" d="M12 41a10 13 0 0 1 20 0zM32 41a10 13 0 0 1 20 0zM11 45h42a3 3 0 0 1 0 6H11a3 3 0 0 1 0-6z"/><circle cx="25" cy="36" r="4" fill="#00e"/><circle cx="45" cy="36" r="4" fill="#00e"/></svg>`);
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: "png" });
  await sharp(png).jpeg({ quality: 90, chromaSubsampling: "4:4:4" }).toFile(`public/og-${lang}.jpg`);
}
await browser.close();
