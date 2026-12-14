import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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

export default nextConfig;

