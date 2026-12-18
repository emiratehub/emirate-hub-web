import path from 'node:path'

import { buildConfig, type Config } from 'payload'
import sharp from 'sharp'

import { withActionLog } from './action-log/with-action-log'
import { authors } from './collections/Authors'
import { categories } from './collections/Categories'
import { redirects } from './collections/Redirects'
import { allowOneDefault, leadStatuses } from './collections/LeadStatuses'
import { importRecords } from './collections/ImportRecords'
import { legalPages } from './collections/LegalPages'
import { media } from './collections/Media'
import { posts } from './collections/Posts'
import { services } from './collections/Services'
import { testimonials } from './collections/Testimonials'
import { users } from './collections/Users'
import { database } from './database'
import type { CmsEnv } from './env'
import { about } from './globals/About'
import { blogPage } from './globals/BlogPage'
import { brand } from './globals/Brand'
import { companyDetails } from './globals/CompanyDetails'
import { headerFooter } from './globals/HeaderFooter'
import { home } from './globals/Home'
import { searchTracking } from './globals/SearchTracking'
import { servicesPage } from './globals/ServicesPage'
import { siteText } from './globals/SiteText'
import { withInUseCheck } from './in-use'
import { withAtOnce } from './at-once'
import { withPreview } from './preview'
import { copyDirFrom } from '../web/copy'
import { mediaDirFrom } from './media-dir'
import { withRefresh } from './refresh'
import { withTidyAdmin } from './tidy-admin'
import { writingBox } from './writing-box'

const root = process.cwd()

export const cmsConfig = (
  { databaseUrl, secret, siteUrl }: CmsEnv,
  {
    mediaDir = mediaDirFrom(),
    copyDir = copyDirFrom(),
    extend = (config) => config,
    runSchedules = true,
  }: { mediaDir?: string; copyDir?: string; extend?: (config: Config) => Config; runSchedules?: boolean } = {},
) => {
  const config: Config = {
    serverURL: siteUrl,
    cors: [siteUrl],
    csrf: [siteUrl],
    secret,
    db: database(databaseUrl),
    editor: writingBox,
    sharp,
    upload: { limits: { fileSize: 10 * 1024 * 1024 } },
    graphQL: { disable: true },
    telemetry: false,
    collections: [
      services,
      posts,
      categories,
      authors,
      testimonials,
      legalPages,
      media({ mediaDir }),
      leadStatuses,
      redirects,
      importRecords,
      users({ secureCookies: siteUrl.startsWith('https://') }),
    ],
    globals: [
      ...[home, about, servicesPage, blogPage, siteText],
      ...[companyDetails, headerFooter, brand, searchTracking],
    ],
    onInit: async (payload) => {
      await allowOneDefault(payload)
    },
    i18n: {
      translations: {
        en: {
          // ADR-0023 P5: there is no email service yet.
          authentication: {
            forgotPasswordQuestion: 'Forgot your password? Ask an admin to set a new one.',
          },
        },
      },
    },
    admin: {
      user: 'users',
      importMap: { baseDir: root },
      meta: { titleSuffix: ' | Emirate Hub admin', robots: 'noindex, nofollow' },
      // ADR-0029 Q55: failed schedules, for admins, at the top of the dashboard.
      components: { beforeDashboard: ['/src/cms/admin/FailedSchedules#FailedSchedules'] },
      // REQ-079 (ADR-0029 Q31): schedules are set and shown in Dubai time.
      timezones: { defaultTimezone: 'Asia/Dubai', supportedTimezones: [{ label: 'Dubai (GMT+4)', value: 'Asia/Dubai' }] },
    },
    // REQ-079 (P3): due schedules run once a minute. One that fell due while the server was down runs
    // at the first minute after it starts again.
    jobs: { autoRun: [{ cron: '* * * * *', queue: 'default' }], shouldAutoRun: () => runSchedules },
    typescript: { outputFile: path.resolve(root, 'payload-types.ts') },
  }
  return buildConfig(withTidyAdmin(withActionLog(withRefresh({ copyDir, siteUrl })(withPreview(siteUrl)(withAtOnce(withInUseCheck(extend(config))))))))
}
