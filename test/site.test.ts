import { statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dictionaries } from "@/i18n";
import { runChecks } from "@/lib/checks";
import { CARD_BYTES, exampleReport } from "@/lib/example";
import { LANGS } from "@/lib/site";

describe.each(LANGS)("site in %s", (lang) => {
  it("passes its own diagnosis", () => {
    expect(runChecks(exampleReport(lang)).filter(({ level }) => level !== "ok")).toEqual([]);
  });
  it("declares the real weight of its image", () => {
    expect(statSync(`public/og-${lang}.jpg`).size).toBe(CARD_BYTES[lang]);
  });
  it("has a text for every level of detail", () => {
    const params = { n: 1, max: 1, url: "u", kb: 1, mb: 1, width: 1, height: 1, reason: 404 };
    for (const text of Object.values(dictionaries[lang].diagnosis.checks)) {
      expect(text(params).every(Boolean)).toBe(true);
    }
  });
});
