"use client";

import {
  ArrowRight,
  CircleAlert,
  CircleCheck,
  Code,
  Link2,
  LoaderCircle,
  RotateCw,
  TriangleAlert,
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { dictionaries } from "@/i18n";
import { runChecks } from "@/lib/checks";
import { exampleReport } from "@/lib/example";
import type { InspectError, InspectResponse, Report } from "@/lib/inspect/types";
import { buildPreview, PLATFORMS } from "@/lib/platforms";
import type { Lang } from "@/lib/site";
import { type TagValues, tagValues } from "@/lib/tags";
import { MOCKUPS } from "./mockups";
import { type Edits, Panel } from "./panel";
import { Peek } from "./peek";

type Source = { url: string } | { html: string };
type Failure = { error: InspectError | "network"; status?: number; retryAfter?: number };

/** The same page once it carries the corrected tags. */
function corrected(report: Report, values: TagValues, edits: Edits): Report {
  return {
    ...report,
    meta: {
      ...report.meta,
      title: values.title,
      description: values.description,
      og: {
        ...report.meta.og,
        title: values.title,
        description: values.description,
        siteName: values.siteName,
      },
      twitter: { card: "summary_large_image", title: "", description: "", image: "" },
    },
    image: edits.image ?? report.image,
    twitterImage: null,
  };
}

const shortAddress = (url: string) => {
  const { host, pathname, search } = new URL(url);
  return `${host}${pathname === "/" ? "" : pathname}${search}`;
};

export function Studio({ lang }: { lang: Lang }) {
  const t = dictionaries[lang];
  const [mode, setMode] = useState<"url" | "html">("url");
  const [address, setAddress] = useState("");
  const [html, setHtml] = useState("");
  const [report, setReport] = useState<Report>(() => exampleReport(lang));
  const [source, setSource] = useState<Source | null>(null);
  const [edits, setEdits] = useState<Edits>({});
  const [view, setView] = useState<"now" | "corrected">("now");
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const results = useRef<HTMLElement>(null);
  const running = useRef<AbortController>(null);

  const inspect = useCallback(async (next: Source) => {
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    setLoading(true);
    setFailure(null);
    try {
      const response = await fetch("/api/inspect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(next),
        signal: controller.signal,
      });
      const result = (await response.json()) as InspectResponse;
      if (!result.ok) {
        setFailure(result);
        return;
      }
      setReport(result.report);
      setSource(next);
      setEdits({});
      setView("now");
      const shared = "url" in next ? `?url=${encodeURIComponent(next.url)}` : location.pathname;
      history.replaceState(null, "", shared);
      const top = results.current?.getBoundingClientRect().top ?? 0;
      if (top > innerHeight * 0.55) {
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        results.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
      }
    } catch {
      if (!controller.signal.aborted) setFailure({ error: "network" });
    } finally {
      if (running.current === controller) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const shared = new URLSearchParams(location.search).get("url");
    if (!shared) return;
    setAddress(shared);
    inspect({ url: shared });
  }, [inspect]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (mode === "html" ? html.trim() : address.trim()) {
      inspect(mode === "html" ? { html } : { url: address.trim() });
    } else setFailure({ error: "bad_request" });
  };
  const edit = (next: Edits) => {
    setEdits(next);
    setView("corrected");
  };

  const values = useMemo(() => {
    const edited: Report = {
      ...report,
      image: edits.image ?? report.image,
      meta: {
        ...report.meta,
        og: {
          ...report.meta.og,
          title: edits.title ?? report.meta.og.title,
          description: edits.description ?? report.meta.og.description,
          // The old alt text describes the old image.
          imageAlt: edits.image ? "" : report.meta.og.imageAlt,
        },
      },
    };
    return tagValues(edited, t.tags.fallback);
  }, [report, edits, t]);
  const shown = view === "now" ? report : corrected(report, values, edits);
  const counts = useMemo(() => {
    const checks = runChecks(report);
    const count = (level: string) => checks.filter((check) => check.level === level).length;
    return { error: count("error"), warn: count("warn") };
  }, [report]);
  const message =
    failure &&
    (failure.error === "network"
      ? t.form.network
      : t.errors[failure.error](failure.status, failure.retryAfter));

  return (
    <>
      <section className="wrap pt-10 pb-12 md:pt-16 md:pb-16">
        <h1 className="max-w-[15ch] font-bold text-[clamp(2.75rem,7.4vw,7rem)] leading-[0.98] tracking-[-0.035em]">
          {t.hero.before}
          <span className="text-link underline decoration-[0.06em] underline-offset-[0.1em]">
            {t.hero.link}
          </span>
          {t.hero.after}
        </h1>
        <p className="mt-6 max-w-[44ch] text-lg text-muted md:text-2xl md:leading-snug">{t.hero.lead}</p>

        <form onSubmit={submit} className="relative mt-8 md:mt-10" noValidate>
          <Peek className="absolute right-56 bottom-full hidden w-[clamp(17rem,22vw,25rem)] xl:block" />
          <div className={`flex gap-3 ${mode === "html" ? "flex-col" : "flex-col sm:flex-row"}`}>
            {mode === "url" ? (
              <input
                type="url"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-label={t.form.url}
                placeholder={t.form.placeholder}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                className="h-16 w-full min-w-0 shrink-0 rounded-xl sm:w-auto sm:flex-1 border-2 border-ink bg-bg px-5 text-xl placeholder:text-muted focus:border-link focus:outline-none md:h-[4.5rem] md:text-2xl"
              />
            ) : (
              <textarea
                aria-label={t.form.html}
                placeholder={t.form.htmlPlaceholder}
                rows={8}
                spellCheck={false}
                value={html}
                onChange={(event) => setHtml(event.target.value)}
                className="min-w-0 rounded-xl border-2 border-ink bg-bg p-5 font-mono text-[15px] placeholder:text-muted focus:border-link focus:outline-none"
              />
            )}
            <button
              type="submit"
              disabled={loading}
              className={`cta h-16 rounded-xl px-8 text-xl md:h-[4.5rem] md:px-10 md:text-2xl ${mode === "html" ? "self-start" : ""}`}
            >
              {loading ? <LoaderCircle className="size-6 animate-spin" /> : <ArrowRight className="size-6" />}
              {t.form.submit}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => {
                setMode(mode === "url" ? "html" : "url");
                setFailure(null);
              }}
              className="inline-flex items-center gap-1.5 py-1 font-semibold text-muted hover:text-ink"
            >
              {mode === "url" ? <Code className="size-4.5" /> : <Link2 className="size-4.5" />}
              {mode === "url" ? t.form.useHtml : t.form.useUrl}
            </button>
            <p aria-live="polite" className="font-medium">
              {loading && <span className="text-muted">{t.form.loading}</span>}
              {message && !loading && <span className="text-bad">{message}</span>}
            </p>
          </div>
        </form>
      </section>

      <section
        ref={results}
        aria-busy={loading}
        className={`wrap scroll-mt-4 transition-opacity ${loading ? "opacity-50" : ""}`}
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-ink border-t-2 py-4">
          <h2 className="flex min-w-0 items-center gap-2.5 font-semibold text-xl">
            {report.icon?.preview && <img src={report.icon.preview} alt="" className="size-6 rounded" />}
            <span className="truncate">{shortAddress(report.url)}</span>
          </h2>
          <a href="#diagnosis" className="flex flex-wrap items-center gap-x-4 font-semibold">
            {counts.error > 0 && (
              <span className="flex items-center gap-1.5 text-bad">
                <CircleAlert className="size-4.5" /> {counts.error}{" "}
                {t.summary.error[counts.error === 1 ? 0 : 1]}
              </span>
            )}
            {counts.warn > 0 && (
              <span className="flex items-center gap-1.5 text-warn">
                <TriangleAlert className="size-4.5" /> {counts.warn}{" "}
                {t.summary.warn[counts.warn === 1 ? 0 : 1]}
              </span>
            )}
            {counts.error + counts.warn === 0 && (
              <span className="flex items-center gap-1.5 text-good">
                <CircleCheck className="size-4.5" /> {t.summary.clean}
              </span>
            )}
          </a>
          {source && (
            <button
              type="button"
              disabled={loading}
              onClick={() => inspect(source)}
              className="flex items-center gap-1.5 font-semibold text-muted hover:text-ink"
            >
              <RotateCw className="size-4" /> {t.summary.recheck}
            </button>
          )}
          <fieldset className="flex rounded-lg bg-panel p-1 lg:ml-auto">
            <legend className="sr-only">{t.view.label}</legend>
            {(["now", "corrected"] as const).map((name) => (
              <label
                key={name}
                className="cursor-pointer rounded-md px-3.5 py-1.5 font-semibold text-muted has-checked:bg-bg has-checked:text-ink has-checked:shadow-sm has-focus-visible:outline-3 has-focus-visible:outline-link"
              >
                <input
                  type="radio"
                  name="view"
                  checked={view === name}
                  onChange={() => setView(name)}
                  className="sr-only"
                />
                {t.view[name]}
              </label>
            ))}
          </fieldset>
        </div>

        <div className="grid gap-x-12 gap-y-12 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,27rem)]">
          <div className="gap-8 sm:columns-2 lg:columns-1 xl:columns-2">
            {PLATFORMS.map((platform) => {
              const preview = buildPreview(platform, shown);
              const { name, Body } = MOCKUPS[platform];
              return (
                <figure key={platform} className="mb-9 break-inside-avoid">
                  <figcaption className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-4">
                    <span className="font-semibold text-lg">{name}</span>
                    {preview.note && (
                      <span className="text-sm text-warn">{t.previews.notes[preview.note]}</span>
                    )}
                  </figcaption>
                  <div className={`mock ${platform}`}>
                    <Body preview={preview} address={shortAddress(shown.url)} t={t.previews} />
                  </div>
                </figure>
              );
            })}
          </div>
          <aside
            id="diagnosis"
            className="scroll-mt-6 min-w-0 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-y-auto lg:pr-1"
          >
            <Panel key={report.url} report={report} values={values} edits={edits} onEdit={edit} t={t} />
          </aside>
        </div>
      </section>
    </>
  );
}
