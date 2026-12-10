import type { NextConfig } from "next";
import { cacheAsetGambar, headerKeamanan } from "./lib/headers";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: headerKeamanan(process.env.NODE_ENV === "production"),
      },
      {
        source: "/gambar/(.*)",
        headers: [cacheAsetGambar()],
      },
    ];
  },
};

export default nextConfig;
