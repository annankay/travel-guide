import type { NextConfig } from "next";

// Tells browsers to load only what this site needs. Photos may come from any
// secure address. Left off while developing, because "npm run dev" needs more.
const contentRules = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const headers = [
  ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: contentRules }] : []),
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=()" },
];

const config: NextConfig = {
  // Tells Next.js that this folder is the whole project.
  turbopack: { root: __dirname },
  poweredByHeader: false,
  headers: async () => [
    { source: "/(.*)", headers },
    { source: "/photos/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] }, // One week.
  ],
};

export default config;
