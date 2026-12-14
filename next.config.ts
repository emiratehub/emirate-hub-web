import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    globalNotFound: true, // app/global-not-found.tsx
    agentUpgrade: false, // Stops Next.js adding its own instructions to AGENTS.md.
  },
  // Sanity's footer still links to these two addresses, which never had a page (#17).
  redirects: async () => [
    {
      source: "/services/corporate-bank-account-opening",
      destination: "/services/banking",
      permanent: true,
    },
    {
      source: "/services/corporate-tax-vat-compliance",
      destination: "/services/tax-readiness",
      permanent: true,
    },
  ],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
    ],
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });

