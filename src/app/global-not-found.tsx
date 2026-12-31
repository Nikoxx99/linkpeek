import type { Metadata } from "next";
import { Mark } from "@/components/logo";
import { Document } from "@/components/shell";
import { dictionaries } from "@/i18n";
import { homePath, LANGS } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: "404 · LinkPeek",
  robots: { index: false },
  icons: { icon: "/icon.svg" },
};

export default function NotFound() {
  return (
    <Document lang="en">
      <main className="wrap grid flex-1 content-center gap-8 py-20">
        <Mark className="size-20" />
        {LANGS.map((lang) => {
          const t = dictionaries[lang].notFound;
          return (
            <div key={lang} lang={lang}>
              <h1 className="title text-3xl">{t.title}</h1>
              <a href={homePath(lang)} className="link mt-2 inline-block text-lg">
                {t.action}
              </a>
            </div>
          );
        })}
      </main>
    </Document>
  );
}
