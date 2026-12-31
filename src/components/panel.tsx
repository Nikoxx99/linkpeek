"use client";

import { Check as CheckIcon, CircleAlert, Copy, ImagePlus, Info, TriangleAlert, X } from "lucide-react";
import { type ChangeEvent, useId, useMemo, useState } from "react";
import type { Dictionary } from "@/i18n";
import { track } from "@/lib/analytics";
import { type CheckLevel, runChecks } from "@/lib/checks";
import type { ImageInfo, Report } from "@/lib/inspect/types";
import { htmlTags, nextTags, type TagValues } from "@/lib/tags";
import { Button, buttonVariants } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { SegmentedControl } from "./ui/segmented-control";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Textarea } from "./ui/textarea";

export interface Edits {
  title?: string;
  description?: string;
  image?: ImageInfo;
}

const LEVELS: Record<CheckLevel, { Icon: typeof Info; color: string }> = {
  error: { Icon: CircleAlert, color: "text-destructive" },
  warn: { Icon: TriangleAlert, color: "text-warning" },
  info: { Icon: Info, color: "text-muted-foreground" },
  ok: { Icon: CheckIcon, color: "text-success" },
};

interface PanelProps {
  report: Report;
  values: TagValues;
  edits: Edits;
  onEdit: (edits: Edits) => void;
  t: Dictionary;
}

export function Panel({ report, values, edits, onEdit, t }: PanelProps) {
  return (
    <Tabs defaultValue="diagnosis" className="gap-0 border-primary border-l-2 bg-card p-5 sm:p-6">
      <TabsList variant="line" activateOnFocus className="w-full justify-start gap-6 border-b p-0">
        <TabsTrigger value="diagnosis">{t.diagnosis.title}</TabsTrigger>
        <TabsTrigger value="tags">{t.tags.title}</TabsTrigger>
      </TabsList>
      <TabsContent value="diagnosis" className="pt-6 text-[15px]">
        <Diagnosis report={report} t={t.diagnosis} />
      </TabsContent>
      <TabsContent value="tags" className="pt-6 text-[15px]">
        <Tags values={values} edits={edits} onEdit={onEdit} t={t.tags} />
      </TabsContent>
    </Tabs>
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
              <p className="font-medium leading-snug">{title}</p>
              <p className="mt-0.5 break-words text-sm text-muted-foreground leading-normal">{detail}</p>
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
          <summary className="mb-4 font-medium text-success">{t.passed(passed.length)}</summary>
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

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    track("copy_tags", { format, edited: Object.values(edits).some((value) => value !== undefined) });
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
        <Label htmlFor={`${id}-title`} className="mb-2 justify-between">
          {t.editTitle}
          <span className="font-normal text-muted-foreground tabular-nums">{values.title.length}</span>
        </Label>
        <Input
          id={`${id}-title`}
          className="bg-secondary"
          value={edits.title ?? (values.placeholders.includes("title") ? "" : values.title)}
          placeholder={t.fallback.title}
          onChange={(event) => onEdit({ ...edits, title: event.target.value })}
        />
      </div>
      <div>
        <Label htmlFor={`${id}-description`} className="mb-2 justify-between">
          {t.editDescription}
          <span className="font-normal text-muted-foreground tabular-nums">{values.description.length}</span>
        </Label>
        <Textarea
          id={`${id}-description`}
          className="bg-secondary px-3"
          value={edits.description ?? (values.placeholders.includes("description") ? "" : values.description)}
          placeholder={t.fallback.description}
          onChange={(event) => onEdit({ ...edits, description: event.target.value })}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label
          data-slot="button"
          className={buttonVariants({
            variant: "outline",
            className: "cursor-pointer has-focus-visible:ring-3 has-focus-visible:ring-ring",
          })}
        >
          <ImagePlus aria-hidden="true" />
          {t.chooseImage}
          <input
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            className="sr-only"
            onChange={pick}
          />
        </label>
        {edits.image && (
          <Button variant="ghost" onClick={() => setImage()} className="text-muted-foreground">
            <X aria-hidden="true" />
            {t.removeImage}
          </Button>
        )}
        {badImage && (
          <p role="alert" className="text-destructive text-sm">
            {t.badImage}
          </p>
        )}
      </div>
      {(values.placeholders.includes("image") || edits.image) && (
        <p className="text-sm text-warning">
          {t.pending} <code className="mt-1 block break-all">{values.image}</code>
        </p>
      )}
      <div className="bg-background">
        <div className="flex flex-wrap items-center justify-between gap-3 p-3">
          <SegmentedControl
            aria-label={t.format}
            value={format}
            onValueChange={(next) => setFormat(next as typeof format)}
            options={[
              { value: "html", label: "HTML" },
              { value: "next", label: "Next.js" },
            ]}
          />
          <Button onClick={copy}>
            {copied ? <CheckIcon /> : <Copy />}
            <span aria-live="polite">{copied ? t.copied : t.copy}</span>
          </Button>
        </div>
        <pre className="max-h-[26rem] overflow-auto whitespace-pre-wrap break-words px-4 pt-1 pb-4 text-[13px] leading-relaxed">
          {code}
        </pre>
      </div>
    </div>
  );
}
