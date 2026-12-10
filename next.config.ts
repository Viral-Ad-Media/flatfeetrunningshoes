import type { NextConfig } from "next";
import { legacyRedirects } from "./src/lib/legacy-redirects";

const nextConfig: NextConfig = {
  images: {
    // Vercel bills each generated image variant. Keep a variant for 31 days once it has
    // been made. The default is far shorter, so the same images were regenerated all month.
    minimumCacheTTL: 2678400,
  },
  trailingSlash: true,
  poweredByHeader: false,
  // Media uploads are sent in 3 MB pieces (see src/components/admin/upload.ts).
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  async redirects() {
    return legacyRedirects.map(([source, destination]) => ({ source, destination, permanent: true }));
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
