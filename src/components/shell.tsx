import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { dictionaries } from "@/i18n";
import { EMAIL, homePath, LANGS, type Lang, REPO, SITE, studioUrl } from "@/lib/site";
import { GithubIcon, Mark } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const THEME = `document.documentElement.dataset.theme=(()=>{try{const t=localStorage.getItem("theme");if(t)return t}catch{}return matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"})()`;

export const viewport: Viewport = { themeColor: "#0000ee" };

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
    <html lang={lang} data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
      </head>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}

export function Shell({ lang, children }: { lang: Lang; children: ReactNode }) {
  const t = dictionaries[lang];
  return (
    <Document lang={lang}>
      <header className="wrap flex items-center gap-1 py-4">
        <a
          href={homePath(lang)}
          aria-label={t.nav.home}
          className="mr-auto flex items-center gap-2.5 font-bold text-xl tracking-tight"
        >
          <Mark className="size-8" />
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
              className="grid h-10 place-items-center px-2 font-semibold text-muted uppercase hover:text-ink aria-[current]:text-ink aria-[current]:underline aria-[current]:decoration-2 aria-[current]:underline-offset-4"
            >
              {code}
            </a>
          ))}
        </nav>
        <ThemeToggle label={t.nav.theme} />
        <a
          href={REPO}
          aria-label="GitHub"
          className="grid size-10 place-items-center rounded-lg hover:bg-panel"
        >
          <GithubIcon className="size-5" />
        </a>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="wrap mt-24 pb-8">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-line border-t pt-6 text-muted">
          <p>
            {t.footer.built}{" "}
            <a href={studioUrl(lang)} className="hyper font-semibold">
              Ni.CO
            </a>
          </p>
          <a href={`mailto:${EMAIL}`} className="hover:text-ink">
            {EMAIL}
          </a>
          <a href={`${REPO}/blob/main/LICENSE`} className="hover:text-ink">
            MIT
          </a>
          <p className="lg:ml-auto">{t.footer.privacy}</p>
        </div>
      </footer>
    </Document>
  );
}
