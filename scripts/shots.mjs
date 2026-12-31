// Screenshots for review: node scripts/shots.mjs [base] [url to inspect]
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const [base = "http://localhost:3000", target = ""] = process.argv.slice(2);
await mkdir("work", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const cases = [
  ["en-1920-light", "/", 1920, 1080, "light"],
  ["es-1920-dark", "/es", 1920, 1080, "dark"],
  ["es-390-light", "/es", 390, 844, "light"],
  ["en-390-dark", "/", 390, 844, "dark"],
];
await Promise.all(
  cases.map(async ([name, path, width, height, colorScheme]) => {
    const page = await browser.newPage({ viewport: { width, height }, colorScheme });
    page.on("console", (m) => m.type() === "error" && console.log(name, m.text()));
    page.on("pageerror", (e) => console.log(name, e.message));
    await page.goto(base + path + (target ? `?url=${encodeURIComponent(target)}` : ""));
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(500);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (overflow > 0) console.log(name, "overflows by", overflow);
    await page.screenshot({ path: `work/${name}${target ? "-url" : ""}.png`, fullPage: true });
  }),
);
await browser.close();
