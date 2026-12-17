import path from "node:path";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ...(isDev
    ? []
    : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  // A small self-contained server for Docker hosting. Vercel packs its own.
  output: process.env.VERCEL ? undefined : "standalone",
  // The image library's Linux files and the watermark font are opened by name at
  // run time, so the build cannot see that they are needed.
  outputFileTracingIncludes: {
    "/api/**": ["./node_modules/sharp/**/*", "./node_modules/@img/**/*", "./assets/fonts/*"],
  },
  poweredByHeader: false,
  turbopack: { root: path.join(__dirname) },
  // Native packages are loaded by Node at run time instead of being bundled.
  serverExternalPackages: ["@napi-rs/canvas", "pdfjs-dist", "sharp"],
  images: {
    formats: ["image/webp"],
    minimumCacheTTL: 2_678_400, // 31 days: Sanity changes the address when a photo changes
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // No other website may show these pages inside its own.
        source: "/:path((?!studio).*)",
        headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'self'" }],
      },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
};

export default nextConfig;
