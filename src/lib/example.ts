import { en } from "@/i18n/en";
import { es } from "@/i18n/es";
import type { Report } from "./inspect/types";
import { homePath, type Lang, SITE } from "./site";

/** Weight of public/og-*.jpg. `test/site.test.ts` fails if the files change. */
export const CARD_BYTES: Record<Lang, number> = { en: 106635, es: 106636 };

/** LinkPeek's own report, drawn before the visitor checks anything. */
export function exampleReport(lang: Lang): Report {
  const { meta } = { en, es }[lang];
  const url = new URL(homePath(lang), SITE).href;
  const image = `${SITE}/og-${lang}.jpg`;
  return {
    fetched: true,
    url,
    status: 200,
    redirects: 0,
    meta: {
      title: meta.title,
      description: meta.description,
      canonical: url,
      lang,
      robots: "",
      themeColor: "#0000ee",
      icon: "/icon.svg",
      touchIcon: "/apple-touch-icon.png",
      og: {
        title: meta.title,
        description: meta.description,
        image,
        imageWidth: "1200",
        imageHeight: "630",
        imageAlt: meta.imageAlt,
        url,
        type: "website",
        siteName: "LinkPeek",
      },
      twitter: { card: "summary_large_image", title: "", description: "", image: "" },
      duplicates: [],
      tagsEndAt: 0,
    },
    image: {
      url: image,
      bytes: CARD_BYTES[lang],
      width: 1200,
      height: 630,
      format: "jpeg",
      preview: `/og-${lang}.jpg`,
    },
    twitterImage: null,
    icon: {
      url: `${SITE}/apple-touch-icon.png`,
      bytes: 0,
      width: 180,
      height: 180,
      format: "png",
      preview: "/apple-touch-icon.png",
    },
  };
}
