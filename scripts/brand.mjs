// Draws the icons and the sharing images of LinkPeek itself. Needs Google Chrome.
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const RED = "#dc1f3a";
const BLACK = "#0a0a0a";

/** A square with worn edges, always the same one. */
function stamp() {
  let seed = 7;
  const wear = () => {
    seed = (seed * 16807) % 2147483647;
    return 0.6 + (seed / 2147483647) * 1.9;
  };
  const steps = Array.from({ length: 13 }, (_, i) => 1.5 + i * 4.7);
  const point = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return `M${[
    ...steps.map((x) => point(x, wear())),
    ...steps.map((y) => point(64 - wear(), y)),
    ...steps.map((x) => point(64 - x, 64 - wear())),
    ...steps.map((y) => point(wear(), 64 - y)),
  ].join("L")}Z`;
}
/** Two eyes over an underline. */
const eyes = (ink, pupil) =>
  `<path fill="${ink}" d="M12 41a10 13 0 0 1 20 0zM32 41a10 13 0 0 1 20 0zM9 45h46v6H9z"/><g fill="${pupil}"><circle cx="25" cy="36" r="4"/><circle cx="45" cy="36" r="4"/></g>`;
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${body}</svg>`;

await writeFile("public/icon.svg", svg(`<path fill="${RED}" d="${stamp()}"/>${eyes(BLACK, RED)}`));
await sharp(Buffer.from(svg(`<path fill="${RED}" d="M0 0h64v64H0z"/>${eyes(BLACK, RED)}`)), { density: 300 })
  .resize(180)
  .png()
  .toFile("public/apple-touch-icon.png");

const font = (name) => readFile(`src/fonts/${name}.woff2`, "base64");
const [anton, cond] = await Promise.all([font("anton-400"), font("openmono-cond-500")]);
const texts = {
  en: ["See ", "your link", " the way everyone else will"],
  es: ["Mira ", "tu enlace", " como lo verán los demás"],
};
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const [lang, [before, link, after]] of Object.entries(texts)) {
  await page.setContent(`<style>
    @font-face{font-family:A;src:url(data:font/woff2;base64,${anton})}
    @font-face{font-family:C;src:url(data:font/woff2;base64,${cond})}
    body{margin:0;width:1200px;height:630px;box-sizing:border-box;padding:44px 64px;background:${BLACK};color:${RED};text-transform:uppercase;position:relative;overflow:hidden}
    p{margin:0 0 26px;font:38px/1 C;letter-spacing:.03em;color:#f2f2f2}
    h1{margin:0;font:400 119px/1.26 A;max-width:1100px;filter:url(#ink)}
    mark{display:inline-block;padding:.05em .13em .07em;line-height:1;white-space:nowrap;background:${RED};color:${BLACK}}
    .eyes{position:absolute;right:48px;bottom:-26px;width:400px}
  </style><p>LinkPeek</p><h1>${before}<mark>${link}</mark>${after}</h1>
  <svg class="eyes" viewBox="8 26 48 28">${eyes(RED, BLACK)}</svg>
  <svg width="0" height="0"><filter id="ink" x="-8%" y="-25%" width="116%" height="150%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.025 0.0325" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: "png" });
  await sharp(png).jpeg({ quality: 90, chromaSubsampling: "4:4:4" }).toFile(`public/og-${lang}.jpg`);
}
await browser.close();
