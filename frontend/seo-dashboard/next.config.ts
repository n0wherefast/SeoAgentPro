import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the dev badge away from the sidebar's settings link
  devIndicators: {
    position: "bottom-right",
  },
  // The advanced AI audit was merged into the full audit
  async redirects() {
    return [{ source: "/graph-scan", destination: "/full-scan", permanent: false }];
  },
};

export default nextConfig;
