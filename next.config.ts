import type { NextConfig } from "next";

const UUID_QUERY_CAPTURE =
  "(?<id>[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return {
      // src/app/results/page.tsx (静的ページ) より先に評価させるため beforeFiles に配置する
      beforeFiles: [
        {
          source: "/results",
          has: [
            {
              type: "query",
              key: "id",
              value: UUID_QUERY_CAPTURE,
            },
          ],
          destination: "/results/:id",
        },
      ],
    };
  },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
      ],
    }];
  },
};

export default nextConfig;
