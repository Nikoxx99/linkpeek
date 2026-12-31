import type { InspectError } from "./inspect/types";
import { hideAddress } from "./share";
import { SITE } from "./site";

/** Google Analytics of linkpeek.nicodelatam.com. Copies hosted elsewhere load nothing. */
const MEASUREMENT_ID = "G-SJZKRXE9VE";

/** Where measuring needs prior consent (EEA, United Kingdom, Switzerland): no cookies there. */
const ASK_FIRST =
  "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(
    " ",
  );

interface Events {
  /** Someone checked a page. The address itself is never sent. */
  analyze_url: {
    method: "url" | "html" | "shared_link";
    result: "ok" | InspectError | "network";
    errors?: number;
    warnings?: number;
  };
  copy_tags: { format: "html" | "next"; edited: boolean };
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function startAnalytics() {
  if (location.origin !== SITE || window.gtag) return;
  hideAddress();
  window.dataLayer = [];
  window.gtag = function gtag() {
    // gtag.js only reads `arguments` objects, not arrays.
    // biome-ignore lint/complexity/noArguments: see above
    window.dataLayer?.push(arguments);
  };
  const { gtag } = window;
  const ads = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  gtag("consent", "default", { ...ads, analytics_storage: "granted" });
  gtag("consent", "default", { ...ads, analytics_storage: "denied", region: ASK_FIRST });
  gtag("js", new Date());
  gtag("config", MEASUREMENT_ID, {
    allow_google_signals: false,
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  document.head.append(script);
}

export function track<Name extends keyof Events>(name: Name, params: Events[Name]) {
  window.gtag?.("event", name, params);
}
