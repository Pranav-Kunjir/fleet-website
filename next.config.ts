import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets phones/tablets on the local network (http://192.168.x.x:3000) load dev
  // assets + the HMR socket. Next blocks cross-origin dev requests by default;
  // without this React never hydrates on the phone and buttons/photos do nothing.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "cdn.prod.website-files.com",
      },
    ],
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
