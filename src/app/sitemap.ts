import type { MetadataRoute } from "next";
import { homePath, LANGS, SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(LANGS.map((lang) => [lang, new URL(homePath(lang), SITE).href]));
  return Object.values(languages).map((url) => ({ url, alternates: { languages } }));
}
