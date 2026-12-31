"use client";

import {
  ArrowRight,
  CircleAlert,
  CircleCheck,
  Code,
  Link2,
  LoaderCircle,
  Moon,
  RotateCw,
  Sun,
  TriangleAlert,
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { dictionaries } from "@/i18n";
import { track } from "@/lib/analytics";
import { runChecks } from "@/lib/checks";
import { exampleReport } from "@/lib/example";
import type { InspectError, InspectResponse, Report } from "@/lib/inspect/types";
import { buildPreview, PLATFORMS } from "@/lib/platforms";
import { sharedAddress, shareHash } from "@/lib/share";
import type { Lang } from "@/lib/site";
import { type TagValues, tagValues } from "@/lib/tags";
import { MOCKUPS } from "./mockups";
import { type Edits, Panel } from "./panel";
import { Peek } from "./peek";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { SegmentedControl } from "./ui/segmented-control";
import { Textarea } from "./ui/textarea";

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

const countLevels = (report: Report) => {
  const checks = runChecks(report);
  const count = (level: string) => checks.filter((check) => check.level === level).length;
  return { errors: count("error"), warnings: count("warn") };
};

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
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const results = useRef<HTMLElement>(null);
  const running = useRef<AbortController>(null);

  const inspect = useCallback(async (next: Source, shared = false) => {
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    setLoading(true);
    setFailure(null);
    const method = "html" in next ? "html" : shared ? "shared_link" : "url";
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
        track("analyze_url", { method, result: result.error });
        return;
      }
      setReport(result.report);
      setSource(next);
      setEdits({});
      setView("now");
      track("analyze_url", { method, result: "ok", ...countLevels(result.report) });
      history.replaceState(null, "", location.pathname + ("url" in next ? shareHash(next.url) : ""));
      const top = results.current?.getBoundingClientRect().top ?? 0;
      if (top > innerHeight * 0.55) {
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        results.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
      }
    } catch {
      if (controller.signal.aborted) return;
      setFailure({ error: "network" });
      track("analyze_url", { method, result: "network" });
    } finally {
      if (running.current === controller) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const shared = sharedAddress(location);
    if (!shared) return;
    setAddress(shared);
    inspect({ url: shared }, true);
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
  const counts = useMemo(() => countLevels(report), [report]);
  const message =
    failure &&
    (failure.error === "network"
      ? t.form.network
      : t.errors[failure.error](failure.status, failure.retryAfter));

  return (
    <>
      <section className="wrap pt-10 pb-12 md:pt-16 md:pb-16">
        <h1 className="poster max-w-[17ch] text-[clamp(3.25rem,8.4vw,8.5rem)] leading-[1.22]">
          {t.hero.before}
          <mark>{t.hero.link}</mark>
          {t.hero.after}
        </h1>
        <p className="mt-6 max-w-[52ch] text-base text-muted-foreground md:text-xl">{t.hero.lead}</p>

        <form onSubmit={submit} className="relative mt-8 md:mt-10" noValidate>
          <Peek className="absolute right-56 bottom-full hidden w-[clamp(17rem,22vw,25rem)] xl:block" />
          <div className={`flex gap-3 ${mode === "html" ? "flex-col" : "flex-col sm:flex-row"}`}>
            {mode === "url" ? (
              <Input
                type="url"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-label={t.form.url}
                placeholder={t.form.placeholder}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                className="h-16 shrink-0 px-5 text-lg sm:w-auto sm:flex-1 md:h-[4.5rem] md:text-2xl"
              />
            ) : (
              <Textarea
                aria-label={t.form.html}
                placeholder={t.form.htmlPlaceholder}
                spellCheck={false}
                value={html}
                onChange={(event) => setHtml(event.target.value)}
                className="max-h-[28rem] min-h-52 p-5"
              />
            )}
            <Button
              type="submit"
              disabled={loading}
              className={`h-16 px-8 text-lg md:h-[4.5rem] md:px-10 md:text-xl ${mode === "html" ? "self-start" : ""}`}
            >
              {loading ? <LoaderCircle className="size-6 animate-spin" /> : <ArrowRight className="size-6" />}
              {t.form.submit}
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Button
              variant="ghost"
              onClick={() => {
                setMode(mode === "url" ? "html" : "url");
                setFailure(null);
              }}
              className="-ml-3 px-3 text-muted-foreground"
            >
              {mode === "url" ? <Code /> : <Link2 />}
              {mode === "url" ? t.form.useHtml : t.form.useUrl}
            </Button>
            <p aria-live="polite" className="font-medium">
              {loading && <span className="text-muted-foreground">{t.form.loading}</span>}
              {message && !loading && <span className="text-destructive">{message}</span>}
            </p>
          </div>
        </form>
      </section>

      <section
        ref={results}
        aria-busy={loading}
        className={`wrap scroll-mt-4 transition-opacity ${loading ? "opacity-50" : ""}`}
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t py-4">
          <h2 className="flex min-w-0 items-center gap-2.5 font-medium text-lg">
            {report.icon?.preview && <img src={report.icon.preview} alt="" className="size-6" />}
            <span className="truncate">{shortAddress(report.url)}</span>
          </h2>
          <a href="#diagnosis" className="flex flex-wrap items-center gap-x-4 font-medium">
            {counts.errors > 0 && (
              <span className="flex items-center gap-1.5 text-destructive">
                <CircleAlert className="size-4.5" /> {counts.errors}{" "}
                {t.summary.error[counts.errors === 1 ? 0 : 1]}
              </span>
            )}
            {counts.warnings > 0 && (
              <span className="flex items-center gap-1.5 text-warning">
                <TriangleAlert className="size-4.5" /> {counts.warnings}{" "}
                {t.summary.warn[counts.warnings === 1 ? 0 : 1]}
              </span>
            )}
            {counts.errors + counts.warnings === 0 && (
              <span className="flex items-center gap-1.5 text-success">
                <CircleCheck className="size-4.5" /> {t.summary.clean}
              </span>
            )}
          </a>
          {source && (
            <Button
              variant="ghost"
              disabled={loading}
              onClick={() => inspect(source)}
              className="text-muted-foreground"
            >
              <RotateCw /> {t.summary.recheck}
            </Button>
          )}
          <div className="flex flex-wrap gap-3 lg:ml-auto">
            <SegmentedControl
              aria-label={t.view.theme}
              value={theme}
              onValueChange={(next) => setTheme(next as typeof theme)}
              options={[
                { value: "light", label: t.view.light, icon: <Sun /> },
                { value: "dark", label: t.view.dark, icon: <Moon /> },
              ]}
            />
            <SegmentedControl
              aria-label={t.view.label}
              value={view}
              onValueChange={(next) => setView(next as typeof view)}
              options={[
                { value: "now", label: t.view.now },
                { value: "corrected", label: t.view.corrected },
              ]}
            />
          </div>
        </div>

        <div className="grid gap-x-12 gap-y-12 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,27rem)]">
          <div data-theme={theme} className="gap-8 sm:columns-2 lg:columns-1 xl:columns-2">
            {PLATFORMS.map((platform) => {
              const preview = buildPreview(platform, shown);
              const { name, Body } = MOCKUPS[platform];
              return (
                <figure key={platform} className="mb-9 break-inside-avoid">
                  <figcaption className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-4">
                    <span className="title text-lg">{name}</span>
                    {preview.note && (
                      <span className="text-sm text-warning">{t.previews.notes[preview.note]}</span>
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
            className="scroll-mt-6 min-w-0 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-y-auto"
          >
            <Panel key={report.url} report={report} values={values} edits={edits} onEdit={edit} t={t} />
          </aside>
        </div>
      </section>
    </>
  );
}
