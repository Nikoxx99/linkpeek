export const SITE = "https://linkpeek.nicodelatam.com";
export const REPO = "https://github.com/Nikoxx99/linkpeek";
export const EMAIL = "hola@nicodelatam.com";
export const LANGS = ["en", "es"] as const;
export type Lang = (typeof LANGS)[number];
export const homePath = (lang: Lang) => (lang === "en" ? "/" : "/es");
export const studioUrl = (lang: Lang) => `https://nicodelatam.com/${lang === "en" ? "en/" : ""}`;
