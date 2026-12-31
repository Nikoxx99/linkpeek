import { Mail } from "lucide-react";
import { dictionaries } from "@/i18n";
import { EMAIL, homePath, type Lang, REPO, SITE } from "@/lib/site";
import { GithubIcon } from "./logo";
import { Studio } from "./studio";

const COMMAND = `curl ${SITE}/api/inspect \\
  -H "content-type: application/json" \\
  -d '{"url": "nicodelatam.com"}'`;

export function Home({ lang }: { lang: Lang }) {
  const t = dictionaries[lang];
  const data = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "LinkPeek",
    url: new URL(homePath(lang), SITE).href,
    description: t.meta.description,
    inLanguage: lang,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    license: "https://opensource.org/license/mit",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    creator: { "@type": "Organization", name: "Ni.CO", url: "https://nicodelatam.com", email: EMAIL },
  };
  const heading = "font-bold text-[clamp(2rem,4vw,3.75rem)] leading-[1.02] tracking-[-0.03em]";
  return (
    <>
      <Studio lang={lang} />
      <section className="wrap mt-24 md:mt-32">
        <div className="grid items-center gap-10 border-ink border-t-2 pt-10 md:pt-14 lg:grid-cols-2">
          <div>
            <h2 className={heading}>{t.open.title}</h2>
            <p className="mt-4 max-w-[48ch] text-lg text-muted">{t.open.text}</p>
            <a href={REPO} className="cta mt-7 px-6 py-3.5 text-lg">
              <GithubIcon className="size-5" />
              {t.open.repo}
            </a>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-panel p-6 font-mono text-sm leading-relaxed md:text-base">
            {COMMAND}
          </pre>
        </div>
      </section>
      <section className="wrap mt-24 md:mt-32">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-7 border-ink border-t-2 pt-10 md:pt-14">
          <div>
            <h2 className={`${heading} max-w-[18ch]`}>{t.contact.title}</h2>
            <p className="mt-4 text-lg text-muted">{t.contact.text}</p>
          </div>
          <a
            href={`mailto:${EMAIL}?subject=${encodeURIComponent(t.contact.subject)}`}
            className="cta px-6 py-3.5 text-lg"
          >
            <Mail className="size-5" />
            {t.contact.action}
          </a>
        </div>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
