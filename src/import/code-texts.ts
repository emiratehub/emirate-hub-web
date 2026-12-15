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
