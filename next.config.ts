import type { NextConfig } from "next";
import fs from "fs";
import path from "path";

// Support reading NEXT_PUBLIC_LIFF_ID from .env.example if .env/.env.local not created yet
let fallbackLiffId = "";
try {
  const examplePath = path.resolve(process.cwd(), ".env.example");
  if (fs.existsSync(examplePath)) {
    const lines = fs.readFileSync(examplePath, "utf-8").split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("NEXT_PUBLIC_LIFF_ID=")) {
        const val = trimmed.replace("NEXT_PUBLIC_LIFF_ID=", "").trim();
        if (val && !val.includes("your-liff-id") && !val.includes("your_liff_id")) {
          fallbackLiffId = val;
        }
      }
    }
  }
} catch {
  // Ignore filesystem errors
}

const activeLiffId = process.env.NEXT_PUBLIC_LIFF_ID || fallbackLiffId;
if (activeLiffId && !process.env.NEXT_PUBLIC_LIFF_ID) {
  process.env.NEXT_PUBLIC_LIFF_ID = activeLiffId;
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "standalone",
  experimental: {
    // The /api/* rewrites proxy to erp-api-v2, whose Gemini scan may take up
    // to 90s (multi-page PDFs are slower); Next's default proxy timeout is 30s.
    proxyTimeout: 120_000,
    // Files may be up to 10 MB; leave room for the multipart overhead
    // (Next's default proxy body limit is exactly 10 MB).
    proxyClientMaxBodySize: 12 * 1024 * 1024,
  },
  env: {
    NEXT_PUBLIC_LIFF_ID: activeLiffId,
    // Separate LIFF app for the /income rich-menu entry (falls back to NEXT_PUBLIC_LIFF_ID).
    NEXT_PUBLIC_LIFF_ID_INCOME: process.env.NEXT_PUBLIC_LIFF_ID_INCOME || "",
  },
  allowedDevOrigins: [
    "pages-dsl-limits-additional.trycloudflare.com",
    "*.trycloudflare.com",
  ],
  async rewrites() {
    const expenseApiUrl =
      process.env.INTERNAL_ERP_API_URL ||
      process.env.INTERNAL_EXPENSE_API_URL ||
      "http://127.0.0.1:8084/api/v1";
    const backendOrigin = expenseApiUrl.replace(/\/api\/v1\/?$/, "");
    return [
      {
        source: "/api/expense/scan",
        destination: `${expenseApiUrl}/public/expenses/scan-receipt`,
      },
      {
        source: "/api/expense/expenses",
        destination: `${expenseApiUrl}/public/expenses`,
      },
      {
        source: "/api/income/scan-slip",
        destination: `${expenseApiUrl}/public/incomes/scan-slip`,
      },
      {
        source: "/api/income/incomes",
        destination: `${expenseApiUrl}/public/incomes`,
      },
      {
        source: "/api/expense/:path*",
        destination: `${expenseApiUrl}/:path*`,
      },
      {
        source: "/uploads/:path*",
        destination: `${backendOrigin}/uploads/:path*`,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "8085",
        pathname: "/uploads/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "8085",
        pathname: "/uploads/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "8084",
        pathname: "/uploads/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "8084",
        pathname: "/uploads/**",
      },
      {
        protocol: "https",
        hostname: "sprofile.line-scdn.net",
      },
      {
        protocol: "https",
        hostname: "profile.line-scdn.net",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
