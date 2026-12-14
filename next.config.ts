import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tauri không chạy server Node.js, nên Next.js phải xuất ra file tĩnh (thư mục out/).
  output: "export",
  images: { unoptimized: true },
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
