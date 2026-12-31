import type { CheckId } from "@/lib/checks";
import type { InspectError } from "@/lib/inspect/types";
import type { NoteId } from "@/lib/platforms";

type P = Record<string, string | number>;
type CheckText = (p: P) => [title: string, detail: string];

const reasons: Record<string, string> = {
  dns: "its domain does not resolve",
  timeout: "it takes too long to respond",
  tls: "its certificate is not valid",
  blocked: "it points to a private address",
  redirects: "it redirects too many times",
};

const checks: Record<CheckId, CheckText> = {
  titleMissing: () => ["No title", "Apps show the bare domain. Add og:title."],
  titleLong: (p) => ["Title gets cut off", `It has ${p.n} characters. Keep it under ${p.max}.`],
  titleOk: (p) => ["Title", `${p.n} characters`],
  descriptionMissing: () => ["No description", "Add og:description with one sentence about the page."],
  descriptionLong: (p) => [
    "Description gets cut off",
    `It has ${p.n} characters. Keep it under ${p.max}; WhatsApp shows about 80.`,
  ],
  descriptionOk: (p) => ["Description", `${p.n} characters`],
  ogMissing: (p) => ["Missing Open Graph tags", `${p.tags}`],
  ogOk: () => ["Open Graph", "All the basic tags are there"],
  imageMissing: () => ["No image", "Add og:image with a 1200 × 630 JPG or PNG."],
  imageRelative: (p) => [
    "Image address is relative",
    `${p.url} needs the full address, starting with https://`,
  ],
  imageHttp: () => ["Image without HTTPS", "Several apps refuse images served over http://"],
  imageUnreachable: (p) => [
    "Image does not load",
    typeof p.reason === "number"
      ? `The server answers ${p.reason}.`
      : `We could not download it: ${reasons[p.reason ?? ""] ?? "the connection failed"}.`,
  ],
  imageFormat: (p) => [
    "Unsupported image format",
    p.format === "?"
      ? "The address does not return an image. Use JPG or PNG."
      : `Most apps cannot show ${p.format}. Use JPG or PNG.`,
  ],
  imageTooHeavy: (p) => [
    "Image is too heavy",
    `It weighs ${p.mb} MB. X and LinkedIn accept up to 5 MB, WhatsApp 600 KB.`,
  ],
  imageHeavy: (p) => ["Too heavy for WhatsApp", `It weighs ${p.kb} KB and WhatsApp asks for under 600 KB.`],
  imageTiny: (p) => [
    "Image is too small",
    `It is ${p.width} × ${p.height}. Facebook needs at least 200 × 200.`,
  ],
  imageSmall: (p) => ["Image looks blurry when enlarged", `It is ${p.width} × ${p.height}. Use 1200 × 630.`],
  imageRatio: (p) => ["Image gets cropped", `Its ratio is ${p.ratio}:1. Networks crop to about 1.91:1.`],
  imageOk: (p) => ["Image", `${p.width} × ${p.height}, ${p.kb} KB`],
  imageSizeMissing: (p) => [
    "Image size not declared",
    `With og:image:width ${p.width} and og:image:height ${p.height}, the first share already shows the image.`,
  ],
  imageSizeWrong: (p) => [
    "Declared image size is wrong",
    `The tags say ${p.declared} and the image is ${p.width} × ${p.height}.`,
  ],
  imageAltMissing: () => ["Image without alt text", "Add og:image:alt for people who use a screen reader."],
  cardMissing: () => ["No twitter:card", "X and Discord show a small thumbnail. Use summary_large_image."],
  cardInvalid: (p) => ["Unknown twitter:card", `“${p.card}” is not a card type. Use summary_large_image.`],
  cardSmall: () => ["Small card on X and Discord", "Your image is big enough for summary_large_image."],
  cardOk: (p) => ["X card", `${p.card}`],
  canonicalMissing: () => ["No canonical address", "Shares of the same page can count as different links."],
  canonicalRelative: (p) => ["Canonical address is relative", `${p.url} needs the full address.`],
  canonicalOther: (p) => ["Canonical points to another page", `${p.url}`],
  canonicalOk: () => ["Canonical address", "Matches the page"],
  iconMissing: () => ["No favicon", "Slack and iMessage show it next to your name."],
  iconUnreachable: (p) => ["Favicon does not load", `${p.url}`],
  iconOk: () => ["Favicon", "Loads correctly"],
  langMissing: () => ["Page language not declared", "Add the lang attribute to <html>."],
  noindex: () => ["Hidden from search engines", "The page has a noindex tag. Remove it before you launch."],
  duplicates: (p) => ["Repeated tags", `${p.tags}. Apps read the first one.`],
  tagsLate: (p) => ["Tags too far down", `They end at ${p.kb} KB and WhatsApp reads the first 300 KB.`],
  redirects: (p) => ["The address redirects", `It ends at ${p.url}`],
};

const errors: Record<InspectError, (status?: number, seconds?: number) => string> = {
  invalid_url: () => "That address is not valid. Try something like example.com/page.",
  blocked: () => "That address is private or uses an unusual port. For a local page, paste its HTML.",
  dns: () => "That domain does not exist or has no DNS yet.",
  timeout: () => "The page took more than 10 seconds to respond.",
  tls: () => "The site's HTTPS certificate is not valid, so apps cannot read it either.",
  connection: () => "We could not connect to that site.",
  redirects: () => "The page redirects in circles.",
  http_status: (status) =>
    status === 401 || status === 403 || status === 429
      ? `The site blocks automated readers (${status}). Paste its HTML instead.`
      : `The page answered with error ${status}.`,
  not_html: () => "That address is a file, not a page.",
  rate_limited: (_, seconds = 60) => `Too many checks in a row. Try again in ${seconds} s.`,
  busy: () => "There are many checks running right now. Try again in a few seconds.",
  bad_request: () => "Paste an address or the HTML of a page.",
};

const notes: Record<NoteId, string> = {
  noImage: "The page has no image",
  imageBroken: "The image does not load",
  imageFormat: "This app cannot show that format",
  imageHeavy: "The image is too heavy for this app",
  imageSmall: "The image is too small for the large card",
  imageWide: "The image is too wide for the large card",
  cardMissing: "Small because twitter:card is missing",
  cardSummary: "Small because twitter:card says summary",
};

export const en = {
  meta: {
    title: "LinkPeek: preview how your link looks when shared",
    description:
      "See any page as it appears on WhatsApp, X, LinkedIn, Slack and more, and copy the tags that fix it.",
    imageAlt: "LinkPeek: see your link the way everyone else will",
  },
  nav: { language: "Language", home: "LinkPeek, home" },
  hero: {
    before: "See ",
    link: "your link",
    after: " the way everyone else will",
    lead: "Its preview in eight apps, what is wrong with it, and the tags that fix it.",
  },
  form: {
    url: "Page address",
    placeholder: "yoursite.com/page",
    html: "Page HTML",
    htmlPlaceholder: '<head>\n  <title>…</title>\n  <meta property="og:image" content="…">\n</head>',
    submit: "Preview",
    loading: "Reading the page",
    useHtml: "Paste HTML",
    useUrl: "Use an address",
    network: "We could not reach the server. Check your connection.",
  },
  summary: {
    error: ["error", "errors"],
    warn: ["warning", "warnings"],
    clean: "Ready to share",
    recheck: "Check again",
  },
  view: {
    label: "Version shown",
    now: "Now",
    corrected: "Corrected",
    theme: "App theme",
    light: "Light",
    dark: "Dark",
  },
  errors,
  previews: { from: "From", message: "Take a look at this", notes, imageAlt: "Page image" },
  diagnosis: { title: "Diagnosis", passed: (n: number) => `${n} in order`, checks },
  tags: {
    title: "Corrected tags",
    editTitle: "Title",
    editDescription: "Description",
    editImage: "Image",
    chooseImage: "Try an image",
    removeImage: "Remove image",
    badImage: "That file is not a JPG, PNG, GIF or WebP image.",
    copy: "Copy",
    copied: "Copied",
    format: "Format",
    pending: "Upload your image to this address or change it:",
    fallback: { title: "Your page title", description: "One sentence that says what people will find here." },
  },
  open: {
    title: "Yours to use, change and host",
    text: "LinkPeek is open source under the MIT license. Run it on your own server or call it before each release.",
    repo: "View on GitHub",
  },
  contact: {
    title: "Software built to fit your business",
    text: "Ni.CO designs and builds websites, apps and AI agents.",
    action: "Write to us",
    subject: "Project from LinkPeek",
  },
  footer: {
    built: "Built by",
    privacy:
      "Pages are read when you ask and never stored. Google Analytics and Pulso count visits, not the addresses you check.",
  },
  notFound: { title: "This page does not exist", action: "Go to LinkPeek" },
};

export type Dictionary = typeof en;
