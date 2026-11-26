import type { NextConfig } from "next";
import { MAX_CV_MB } from "./src/lib/form-limits";

const isDev = process.env.NODE_ENV === "development";

// Content-Security-Policy (docs/security-audit/report.md SEC-006).
// 'unsafe-inline' in script-src is deliberate: every page is statically
// prerendered, and a nonce would force dynamic rendering on all 58 routes
// (node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md,
// "Without Nonces"). The site renders no visitor-supplied content, so the
// policy's value here is the rest: no framing, no plugins, no <base>
// hijacking, no form posts or script loads from unlisted hosts.
//   challenges.cloudflare.com — Turnstile on /careers (when its key is set)
//   va.vercel-scripts.com     — Vercel Analytics outside Vercel's own proxy
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://challenges.cloudflare.com https://va.vercel-scripts.com",
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Vercel already sends HSTS on its own domains; this keeps it on a custom
  // domain too. No "preload" — that is a hard-to-undo domain-wide commitment.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // Default is 1 MB, which rejected any CV over ~1 MB with a 500 although
      // the form allows MAX_CV_MB. CV + fields + multipart overhead; stays
      // under Vercel's 4.5 MB request-body cap (lib/form-limits.ts).
      bodySizeLimit: `${MAX_CV_MB + 0.25}mb`,
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      // Renamed after the client review ("Bhavesh" → "Bhavesh Tiwari").
      { source: "/people/bhavesh", destination: "/people/bhavesh-tiwari", permanent: true },
    ];
  },
  images: {
    // Only hosts the site actually uses. Every listed host turns
    // /_next/image into a proxy for it, so unused ones (picsum, pravatar,
    // randomuser — left from early mock-ups) were removed.
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
};

export default nextConfig;
