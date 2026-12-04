import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Allow verified product studio imagery from Amazon, Jumia Nigeria, and Supabase Storage
    remotePatterns: [
      {
        protocol: "https",
        hostname: "https://media-amazon.com",
      },
      {
        protocol: "https",
        hostname: "https://ssl-images-amazon.com",
      },
      {
        protocol: "https",
        hostname: "ng.jumia.is",
      },
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
};

export default nextConfig;