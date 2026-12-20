import type { NextConfig } from "next";
import { resolve } from "node:path";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  distDir: "../.next",
  outputFileTracingRoot: resolve(__dirname, ".."),
  experimental: { externalDir: true },
  async redirects() {
    return [
      { source: "/product-tour", destination: "/portfolio", permanent: true },
      { source: "/product-tour/:slug", destination: "/portfolio/tours/:slug", permanent: true }
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"]
  }
};

export default nextConfig;
