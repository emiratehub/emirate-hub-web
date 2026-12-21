import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

import { SECURITY_HEADERS } from "./src/web/security-headers";

const nextConfig: NextConfig = {
  // REQ-060 (#220, ADR-0030): one self-contained server folder, built once on GitHub and shipped as is.
  output: "standalone",
  // Each build keeps its own copy of the content, so new code never reads data saved by old code.
  env: { CONTENT_BUILD: String(Date.now()) },
  experimental: {
    globalNotFound: true, // app/global-not-found.tsx
    agentUpgrade: false, // Stops Next.js adding its own instructions to AGENTS.md.
  },
  // Sanity's footer still links to these two addresses, which never had a page (#17).
  redirects: async () => [
    // ADR-0026 W6: only the old "Coming soon" legal links used this page.
    { source: "/coming-soon", destination: "/", permanent: true },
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
    {
      // Payload's page says "Email Sent" even when no email can be sent (ADR-0023 P5).
      source: "/admin/forgot",
      destination: "/admin/login",
      permanent: false,
    },
  ],
};

const withCms = withPayload({ ...nextConfig, poweredByHeader: false }, { devBundleServerPackages: false });

const config = {
  ...withCms,
  // Payload adds its headers to every page, and one can make Chrome ask for a page twice.
  // Only its own admin pages need them.
  headers: async () => [
    { source: "/:path*", headers: SECURITY_HEADERS },
    ...((await withCms.headers?.()) ?? []).map((rule) => ({ ...rule, source: "/admin/:path*" })),
  ],
} satisfies NextConfig;

export default config;

