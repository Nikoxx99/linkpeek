export type FetchFailure = "invalid_url" | "blocked" | "dns" | "timeout" | "tls" | "connection" | "redirects";

export interface PageMeta {
  title: string;
  description: string;
  canonical: string;
  lang: string;
  robots: string;
  themeColor: string;
  icon: string;
  touchIcon: string;
  og: {
    title: string;
    description: string;
    image: string;
    imageWidth: string;
    imageHeight: string;
    imageAlt: string;
    url: string;
    type: string;
    siteName: string;
  };
  twitter: { card: string; title: string; description: string; image: string };
  /** Tags that should appear once and appear more. */
  duplicates: string[];
  /** Bytes of HTML before the last sharing tag. */
  tagsEndAt: number;
}

export interface ImageInfo {
  /** Absolute address that was requested. */
  url: string;
  /** `relative`: pasted HTML that does not say which site it belongs to. */
  failure?: FetchFailure | "relative" | "status" | "not_image" | "too_large";
  status?: number;
  bytes: number;
  width: number;
  height: number;
  format: string;
  /** Reduced copy to draw the previews. */
  preview: string;
}

export interface Report {
  /** False when the HTML was pasted instead of fetched. */
  fetched: boolean;
  url: string;
  status: number;
  redirects: number;
  meta: PageMeta;
  image: ImageInfo | null;
  /** Only when twitter:image points somewhere else than og:image. */
  twitterImage: ImageInfo | null;
  icon: ImageInfo | null;
}

export type InspectError =
  FetchFailure | "http_status" | "not_html" | "rate_limited" | "busy" | "bad_request";

export type InspectResponse =
  { ok: true; report: Report } | { ok: false; error: InspectError; status?: number; retryAfter?: number };
