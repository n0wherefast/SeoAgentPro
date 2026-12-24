import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the dev badge away from the sidebar's settings link
  devIndicators: {
    position: "bottom-right",
  },
};

export default nextConfig;
