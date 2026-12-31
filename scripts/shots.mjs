// Screenshots for review: node scripts/shots.mjs [base] [url to inspect]
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const [base = "http://localhost:3000", target = ""] = process.argv.slice(2);
await mkdir("work", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
// The last value chooses the dark version of the apps and opens the corrected tags.
const cases = [
  ["en-1920", "/", 1920, 1080, false],
  ["es-1920-dark", "/es", 1920, 1080, true],
  ["es-390", "/es", 390, 844, false],
  ["en-390-dark", "/", 390, 844, true],
];
await Promise.all(
  cases.map(async ([name, path, width, height, dark]) => {
    const page = await browser.newPage({ viewport: { width, height } });
    page.on("console", (m) => m.type() === "error" && console.log(name, m.text()));
    page.on("pageerror", (e) => console.log(name, e.message));
    await page.goto(base + path + (target ? `#url=${encodeURIComponent(target)}` : ""));
    await page.waitForLoadState("networkidle");
    if (dark) {
      await page.getByRole("radio", { name: /Dark|Oscuro/ }).click();
      await page.getByRole("tab").nth(1).click();
    }
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(500);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (overflow > 0) console.log(name, "overflows by", overflow);
    await page.screenshot({ path: `work/${name}${target ? "-url" : ""}.png`, fullPage: true });
  }),
);
await browser.close();
