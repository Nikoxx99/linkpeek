import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { dictionaries } from "@/i18n";
import { EMAIL, homePath, LANGS, type Lang, REPO, SITE, studioUrl } from "@/lib/site";
import { Analytics } from "./analytics";
import { InkFilters } from "./ink";
import { GithubIcon, Mark } from "./logo";
import { buttonVariants } from "./ui/button";

const mono = localFont({
  src: [
    { path: "../fonts/openmono-kinky-400.woff2", weight: "400" },
    { path: "../fonts/openmono-brand-500.woff2", weight: "500" },
    { path: "../fonts/openmono-brand-700.woff2", weight: "700" },
  ],
  variable: "--font-openmono",
  adjustFontFallback: false,
});
const cond = localFont({
  src: "../fonts/openmono-cond-500.woff2",
  weight: "500",
  variable: "--font-openmono-cond",
  adjustFontFallback: false,
});
const anton = localFont({
  src: "../fonts/anton-400.woff2",
  weight: "400",
  variable: "--font-anton",
  adjustFontFallback: false,
});

export const viewport: Viewport = { themeColor: "#dc1f3a" };

export function pageMetadata(lang: Lang): Metadata {
  const { meta } = dictionaries[lang];
  return {
    metadataBase: new URL(SITE),
    title: meta.title,
    description: meta.description,
    alternates: { canonical: homePath(lang), languages: { en: "/", es: "/es", "x-default": "/" } },
    icons: { icon: { url: "/icon.svg", type: "image/svg+xml" }, apple: "/apple-touch-icon.png" },
    openGraph: {
      type: "website",
      siteName: "LinkPeek",
      locale: lang === "en" ? "en_US" : "es_CO",
      url: homePath(lang),
      title: meta.title,
      description: meta.description,
      images: [{ url: `/og-${lang}.jpg`, width: 1200, height: 630, alt: meta.imageAlt }],
    },
    twitter: { card: "summary_large_image" },
  };
}

/** Bare document, shared by the pages and the 404. */
export function Document({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <html lang={lang} className={`dark ${mono.variable} ${cond.variable} ${anton.variable}`}>
      <body>
        <InkFilters />
        {children}
        <Analytics />
      </body>
    </html>
  );
}

export function Shell({ lang, children }: { lang: Lang; children: ReactNode }) {
  const t = dictionaries[lang];
  return (
    <Document lang={lang}>
      <header className="wrap flex items-center gap-2 py-4">
        <a
          href={homePath(lang)}
          aria-label={t.nav.home}
          className="title mr-auto flex items-center gap-3 text-xl"
        >
          <Mark className="size-9" />
          LinkPeek
        </a>
        <nav aria-label={t.nav.language} className="mr-2 flex gap-1">
          {LANGS.map((code) => (
            <a
              key={code}
              href={homePath(code)}
              hrefLang={code}
              lang={code}
              aria-label={code === "en" ? "English" : "Español"}
              aria-current={code === lang ? "page" : undefined}
              className={`grid size-10 place-items-center ${code === lang ? "stamp" : "text-muted-foreground uppercase hover:text-foreground"}`}
            >
              {code}
            </a>
          ))}
        </nav>
        <a href={REPO} aria-label="GitHub" className={buttonVariants({ variant: "ghost", size: "icon" })}>
          <GithubIcon className="size-5" />
        </a>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="wrap mt-24 pb-8">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-t pt-6 text-muted-foreground">
          <p>
            {t.footer.built}{" "}
            <a href={studioUrl(lang)} className="link">
              Ni.CO
            </a>
          </p>
          <a href={`mailto:${EMAIL}`} className="hover:text-foreground">
            {EMAIL}
          </a>
          <a href={`${REPO}/blob/main/LICENSE`} className="hover:text-foreground">
            MIT
          </a>
          <p className="xl:ml-auto">{t.footer.privacy}</p>
        </div>
      </footer>
    </Document>
  );
}
