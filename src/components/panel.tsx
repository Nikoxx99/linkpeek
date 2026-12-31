"use client";

import { Check as CheckIcon, CircleAlert, Copy, ImagePlus, Info, TriangleAlert, X } from "lucide-react";
import { type ChangeEvent, type KeyboardEvent, useId, useMemo, useState } from "react";
import type { Dictionary } from "@/i18n";
import { type CheckLevel, runChecks } from "@/lib/checks";
import type { ImageInfo, Report } from "@/lib/inspect/types";
import { htmlTags, nextTags, type TagValues } from "@/lib/tags";

export interface Edits {
  title?: string;
  description?: string;
  image?: ImageInfo;
}

const LEVELS: Record<CheckLevel, { Icon: typeof Info; color: string }> = {
  error: { Icon: CircleAlert, color: "text-bad" },
  warn: { Icon: TriangleAlert, color: "text-warn" },
  info: { Icon: Info, color: "text-muted" },
  ok: { Icon: CheckIcon, color: "text-good" },
};

type Tab = "diagnosis" | "tags";

interface PanelProps {
  report: Report;
  values: TagValues;
  edits: Edits;
  onEdit: (edits: Edits) => void;
  t: Dictionary;
}

export function Panel({ report, values, edits, onEdit, t }: PanelProps) {
  const [tab, setTab] = useState<Tab>("diagnosis");
  const id = useId();
  const tabs: [Tab, string][] = [
    ["diagnosis", t.diagnosis.title],
    ["tags", t.tags.title],
  ];
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const next = tab === "tags" ? "diagnosis" : "tags";
    setTab(next);
    document.getElementById(`${id}-${next}`)?.focus();
  };
  return (
    <div>
      <div role="tablist" className="flex gap-6 border-line border-b">
        {tabs.map(([name, label]) => (
          <button
            key={name}
            id={`${id}-${name}`}
            type="button"
            role="tab"
            aria-selected={tab === name}
            aria-controls={`${id}-panel`}
            tabIndex={tab === name ? 0 : -1}
            onClick={() => setTab(name)}
            onKeyDown={onKeyDown}
            className="-mb-px border-transparent border-b-2 pb-3 font-semibold text-lg text-muted hover:text-ink aria-selected:border-link aria-selected:text-link"
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`} className="pt-5">
        {tab === "diagnosis" ? (
          <Diagnosis report={report} t={t.diagnosis} />
        ) : (
          <Tags values={values} edits={edits} onEdit={onEdit} t={t.tags} />
        )}
      </div>
    </div>
  );
}

function Diagnosis({ report, t }: { report: Report; t: Dictionary["diagnosis"] }) {
  const checks = useMemo(() => runChecks(report), [report]);
  const pending = checks.filter(({ level }) => level !== "ok");
  const passed = checks.filter(({ level }) => level === "ok");
  const list = (items: typeof checks) => (
    <ul className="space-y-4">
      {items.map(({ id, level, params }) => {
        const [title, detail] = t.checks[id](params);
        const { Icon, color } = LEVELS[level];
        return (
          <li key={id} className="flex gap-3">
            <Icon className={`mt-0.5 size-5 shrink-0 ${color}`} aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-semibold leading-snug">{title}</p>
              <p className="break-words text-[15px] text-muted leading-snug">{detail}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
  if (!pending.length) return list(passed);
  return (
    <>
      {list(pending)}
      {passed.length > 0 && (
        <details className="mt-6">
          <summary className="mb-4 font-semibold text-good">{t.passed(passed.length)}</summary>
          {list(passed)}
        </details>
      )}
    </>
  );
}

/** Measures the file in the browser: it never leaves the computer. */
async function readFile(file: File, url: string): Promise<ImageInfo | null> {
  const format = /^image\/(jpeg|png|gif|webp)$/.exec(file.type)?.[1];
  if (!format) return null;
  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    bitmap.close();
    return { url, bytes: file.size, width, height, format, preview: URL.createObjectURL(file) };
  } catch {
    return null;
  }
}

interface TagsProps {
  values: TagValues;
  edits: Edits;
  onEdit: (edits: Edits) => void;
  t: Dictionary["tags"];
}

function Tags({ values, edits, onEdit, t }: TagsProps) {
  const [format, setFormat] = useState<"html" | "next">("html");
  const [copied, setCopied] = useState(false);
  const [badImage, setBadImage] = useState(false);
  const id = useId();
  const code = format === "html" ? htmlTags(values) : nextTags(values);
  const field = "w-full rounded-lg border border-line bg-bg px-3 py-2.5 focus:border-link focus:outline-none";

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const setImage = (image?: ImageInfo) => {
    if (edits.image) URL.revokeObjectURL(edits.image.preview);
    onEdit({ ...edits, image });
  };
  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    const image = await readFile(file, values.image);
    input.value = "";
    setBadImage(!image);
    if (image) setImage(image);
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={`${id}-title`} className="mb-1.5 flex justify-between font-semibold text-sm">
          {t.editTitle}
          <span className="font-normal text-muted tabular-nums">{values.title.length}</span>
        </label>
        <input
          id={`${id}-title`}
          className={field}
          value={edits.title ?? (values.placeholders.includes("title") ? "" : values.title)}
          placeholder={t.fallback.title}
          onChange={(event) => onEdit({ ...edits, title: event.target.value })}
        />
      </div>
      <div>
        <label htmlFor={`${id}-description`} className="mb-1.5 flex justify-between font-semibold text-sm">
          {t.editDescription}
          <span className="font-normal text-muted tabular-nums">{values.description.length}</span>
        </label>
        <textarea
          id={`${id}-description`}
          rows={3}
          className={`${field} block resize-y`}
          value={edits.description ?? (values.placeholders.includes("description") ? "" : values.description)}
          placeholder={t.fallback.description}
          onChange={(event) => onEdit({ ...edits, description: event.target.value })}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3.5 py-2 font-semibold focus-within:outline-3 focus-within:outline-link hover:bg-panel">
          <ImagePlus className="size-4.5" aria-hidden="true" />
          {t.chooseImage}
          <input
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            className="sr-only"
            onChange={pick}
          />
        </label>
        {edits.image && (
          <button
            type="button"
            onClick={() => setImage()}
            className="inline-flex items-center gap-1.5 text-muted hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
            {t.removeImage}
          </button>
        )}
        {badImage && (
          <p role="alert" className="text-bad text-sm">
            {t.badImage}
          </p>
        )}
      </div>
      {(values.placeholders.includes("image") || edits.image) && (
        <p className="text-sm text-warn">
          {t.pending} <code className="break-all font-mono text-[13px]">{values.image}</code>
        </p>
      )}
      <div className="overflow-hidden rounded-xl bg-panel">
        <div className="flex items-center justify-between gap-3 py-2 pr-2 pl-4">
          <fieldset className="flex gap-4">
            <legend className="sr-only">{t.format}</legend>
            {(["html", "next"] as const).map((name) => (
              <label
                key={name}
                className="cursor-pointer font-semibold text-muted text-sm has-checked:text-link has-checked:underline has-checked:underline-offset-4 has-focus-visible:outline-3"
              >
                <input
                  type="radio"
                  name={`${id}-format`}
                  checked={format === name}
                  onChange={() => setFormat(name)}
                  className="sr-only"
                />
                {name === "html" ? "HTML" : "Next.js"}
              </label>
            ))}
          </fieldset>
          <button type="button" onClick={copy} className="cta px-3.5 py-2 text-sm">
            {copied ? <CheckIcon className="size-4" /> : <Copy className="size-4" />}
            <span aria-live="polite">{copied ? t.copied : t.copy}</span>
          </button>
        </div>
        <pre className="max-h-[26rem] overflow-auto whitespace-pre-wrap break-words px-4 pt-1 pb-4 font-mono text-[13px] leading-relaxed">
          {code}
        </pre>
      </div>
    </div>
  );
}
