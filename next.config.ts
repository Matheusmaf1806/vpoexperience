import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg", "bcryptjs"],
  images: {
    // fotos das casas: /m/<token> (foto da administradora servida pelo nosso domínio) e fotos ilustrativas
    localPatterns: [
      { pathname: "/m/**", search: "" },
      { pathname: "/brand/**", search: "" },
      { pathname: "/images/**", search: "" },
    ],
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com", pathname: "/**" }],
    formats: ["image/avif", "image/webp"],
    deviceSizes: [420, 640, 828, 1080, 1440, 1920, 2560],
    imageSizes: [96, 160, 240, 320],
    qualities: [60, 75, 85],
    // a foto de uma casa não muda no mesmo endereço
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
