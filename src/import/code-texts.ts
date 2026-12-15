/**
 * Texts the live website takes from its own code, not from Sanity, copied here so the import
 * can put them into Payload (ADR-0025). Copied from `lib/services.ts` on 15 December 2026.
 */

type Details = { timeline: string; authority: string; steps: { title: string; description: string }[] }

/** What an additional service's page shows when the code has nothing more specific. */
const ADDITIONAL_DEFAULT: Details = {
  timeline: '3 - 5 Business Days',
  authority: 'Dubai & Federal UAE Authorities',
  steps: [
    {
      title: 'Initial Advisory & Scoping',
      description: 'Clarifying your corporate objectives, compliance prerequisites, and documentation requirements.',
    },
    {
      title: 'Government Liaison & Submission',
      description: 'Preparing attested legal files and coordinating directly with relevant UAE ministerial bodies.',
    },
    {
      title: 'Delivery & Dedicated Support',
      description: 'Final certificate/service handover with full documentation and ongoing advisory assistance.',
    },
  ],
}

const ADDITIONAL: Record<string, Details> = {
  'tax-readiness': {
    timeline: '3 - 7 Business Days',
    authority: 'Federal Tax Authority (FTA)',
    steps: [
      {
        title: 'Tax Exposure & Review',
        description:
          'Assessing qualifying activities, revenue thresholds, and corporate tax/VAT registration requirements.',
      },
      {
        title: 'FTA TRN Registration',
        description:
          'Submitting verified corporate dossiers to the FTA portal for prompt Tax Registration Number issuance.',
      },
      {
        title: 'Bookkeeping & Ongoing Compliance',
        description:
          'Setting up compliant chart of accounts, periodic returns filing schedules, and audit-ready records.',
      },
    ],
  },
}

/** The page details of an additional service, as its page shows them today. */
export const additionalDetails = (webName: string) => ADDITIONAL[webName] ?? ADDITIONAL_DEFAULT

/** Additional service pages show this stock photo today (REQ-024). */
export const ADDITIONAL_PICTURE = 'photo-1486406146926-c627a92ad1ab'

/** ADR-0025 R3: the offer the home page's top banner sends enquiries to. */
export const HERO_OFFER_TITLE = 'UAE Business License'

/** Two footer links in Sanity go to pages that never existed. The site redirects them (next.config.ts). */
export const REDIRECTED: Record<string, string> = {
  'corporate-bank-account-opening': 'banking',
  'corporate-tax-vat-compliance': 'tax-readiness',
}

/** Search and sharing details each page shows today, from `lib/sanity/seoDefaults.ts`. */
export const PAGE_SEO = {
  home: {
    title: 'Emirate Hub | Business Setup & Company Formation Dubai, UAE',
    description:
      'Launch your UAE enterprise with Emirate Hub. Streamlined mainland and free zone company formation, licensing, corporate tax registration, and investor visas.',
    shareTitle: 'Emirate Hub | Business Setup & Company Formation in Dubai',
    shareDescription:
      'Cost-effective mainland and free zone business setup in Dubai with verified corporate advisors. Commercial licensing, Golden Visas, and banking assistance.',
  },
  about: {
    title: 'About Emirate Hub | Certified UAE Corporate Advisory & Setup',
    description:
      "Discover Emirate Hub, Dubai's premier corporate advisory. Headquartered at Iris Bay Tower, Business Bay, guiding entrepreneurs to business success across the UAE.",
    shareTitle: 'About Emirate Hub | Corporate Advisory & UAE Company Setup Experts',
    shareDescription:
      "Meet Dubai's premier business incorporation specialists. Turnkey company formation, commercial licensing, and strategic corporate services.",
  },
  'services-page': {
    title: 'Corporate Services & Solutions | Emirate Hub Dubai',
    description:
      'Explore end-to-end corporate solutions by Emirate Hub: mainland & freezone company formation, visa processing, PRO government relations, banking, and office rentals.',
    shareTitle: 'Corporate Services & Business Setup Solutions | Emirate Hub Dubai',
    shareDescription:
      'Comprehensive business incorporation, immigration, corporate tax, PRO clearing, and commercial office rentals across Dubai and the UAE.',
  },
  'blog-page': {
    title: 'Business Insights & Advisory Blog | Emirate Hub Dubai',
    description:
      'Stay informed with regulatory updates, UAE corporate tax guides, VAT compliance insights, and strategic company formation advice from Emirate Hub advisors.',
    shareTitle: 'UAE Business Insights & Corporate Regulatory Articles | Emirate Hub',
    shareDescription:
      'Expert analysis on UAE corporate tax, VAT registration, ESR compliance, corporate banking, and free zone regulations.',
  },
} as const
