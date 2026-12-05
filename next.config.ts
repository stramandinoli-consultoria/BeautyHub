import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Páginas dinâmicas (banco + sessão em quase todas as telas), sem Cache Components.
  cacheComponents: false,
  // Envio de imagens pelos formulários do painel (o padrão do Next é 1 MB).
  experimental: {
    serverActions: { bodySizeLimit: "30mb" },
    proxyClientMaxBodySize: "60mb",
  },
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
