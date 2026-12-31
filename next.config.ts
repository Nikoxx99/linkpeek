import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

const pulso = "https://pulso.nicodelatam.com";
const google = "https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com";
const csp = [
  "default-src 'self'",
  // The pages are static, so Next's inline bootstrap cannot carry a nonce.
  `script-src 'self' 'unsafe-inline' ${pulso} https://*.googletagmanager.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.google-analytics.com https://*.googletagmanager.com",
  "font-src 'self'",
  `connect-src 'self' ${pulso} ${google}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export default {
  output: "standalone",
  poweredByHeader: false,
  experimental: { globalNotFound: true },
  typescript: { ignoreBuildErrors: process.env.SKIP_BUILD_TYPECHECK === "1" },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
      ],
    },
  ],
} satisfies NextConfig;
