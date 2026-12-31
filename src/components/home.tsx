import { Mail } from "lucide-react";
import { dictionaries } from "@/i18n";
import { EMAIL, homePath, type Lang, REPO, SITE } from "@/lib/site";
import { GithubIcon } from "./logo";
import { Studio } from "./studio";
import { buttonVariants } from "./ui/button";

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
  const heading = "title text-[clamp(1.75rem,3.2vw,3rem)] leading-[1.12]";
  return (
    <>
      <Studio lang={lang} />
      <section className="wrap mt-24 md:mt-32">
        <div className="grid items-center gap-10 border-t pt-10 md:pt-14 lg:grid-cols-2">
          <div>
            <h2 className={heading}>{t.open.title}</h2>
            <p className="mt-4 max-w-[48ch] text-lg text-muted-foreground">{t.open.text}</p>
            <a href={REPO} data-slot="button" className={buttonVariants({ size: "lg", className: "mt-7" })}>
              <GithubIcon className="size-5" />
              {t.open.repo}
            </a>
          </div>
          <pre className="overflow-x-auto border-primary border-l-2 bg-card p-6 text-sm leading-relaxed md:text-base">
            {COMMAND}
          </pre>
        </div>
      </section>
      <section className="wrap mt-24 md:mt-32">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-7 border-t pt-10 md:pt-14">
          <div>
            <h2 className={`${heading} max-w-[26ch]`}>{t.contact.title}</h2>
            <p className="mt-4 text-lg text-muted-foreground">{t.contact.text}</p>
          </div>
          <a
            href={`mailto:${EMAIL}?subject=${encodeURIComponent(t.contact.subject)}`}
            data-slot="button"
            className={buttonVariants({ size: "lg" })}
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
