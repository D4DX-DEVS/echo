import type { NextConfig } from "next";

const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

const nextConfig: NextConfig = {
  // theecholive.com reaches this Worker through a forwarder, so the Worker sees its *.workers.dev host while the browser's
  // origin is theecholive.com; without this list Next.js rejects every Server Action (login, save, delete) as a forged request.
  experimental: { serverActions: { allowedOrigins: ["theecholive.com", "www.theecholive.com"] } },
  async headers() {
    // No host-based "noindex" for *.workers.dev: through the forwarder it would also be sent on theecholive.com itself.
    // Every page carries a canonical link to theecholive.com, which is what keeps the workers.dev copy out of the way.
    return [
      { source: "/:path*", headers: [
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
      ] },
      { source: "/admin/:path*", headers: noindex },
      { source: "/api/:path*", headers: noindex },
      { source: "/share", headers: noindex },
    ];
  },
};

export default nextConfig;
