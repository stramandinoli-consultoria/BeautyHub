import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Páginas dinâmicas (banco + sessão em quase todas as telas), sem Cache Components.
  cacheComponents: false,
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
