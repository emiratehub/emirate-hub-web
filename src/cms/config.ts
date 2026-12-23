import path from 'node:path'

import { s3Storage } from '@payloadcms/storage-s3'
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
import { startDailyServicesSend } from './crm-services'
import { withInUseCheck } from './in-use'
import { withAtOnce } from './at-once'
import { withPreview } from './preview'
import { copyDirFrom } from '../web/copy'
import { withClaudeConnector } from './mcp/plugin'
import { mediaDirFrom } from './media-dir'
import { type PictureStorage, pictureStorageFrom } from './picture-storage'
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
    pictures = pictureStorageFrom(),
  }: {
    mediaDir?: string
    copyDir?: string
    extend?: (config: Config) => Config
    runSchedules?: boolean
    pictures?: PictureStorage | null
  } = {},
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
      // REQ-098 (ADR-0033): the CRM's copy of the services, at start-up and daily. Not in scripts or tests.
      if (runSchedules) startDailyServicesSend(payload)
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
      // ADR-0029 Q55: failed schedules, for admins, at the top of the dashboard. REQ-097: Claude connector problems.
      components: { beforeDashboard: ['/src/cms/admin/FailedSchedules#FailedSchedules', '/src/cms/admin/ClaudeProblems#ClaudeProblems'] },
      // REQ-079 (ADR-0029 Q31): schedules are set and shown in Dubai time.
      timezones: { defaultTimezone: 'Asia/Dubai', supportedTimezones: [{ label: 'Dubai (GMT+4)', value: 'Asia/Dubai' }] },
    },
    // REQ-079 (P3): due schedules run once a minute. One that fell due while the server was down runs
    // at the first minute after it starts again.
    jobs: { autoRun: [{ cron: '* * * * *', queue: 'default' }], shouldAutoRun: () => runSchedules },
    // REQ-069 (#225, ADR-0030 Q98): with S3_BUCKET set, picture files live in that private bucket, read through
    // Payload's own access rules in the admin. Without it, on the disk. No keys: the EC2 role gives access.
    // Always added, switched off without a bucket, so the Images list has the same fields everywhere.
    plugins: [
      s3Storage({
        enabled: Boolean(pictures),
        alwaysInsertFields: true,
        bucket: pictures?.bucket ?? '',
        config: { region: pictures?.region },
        collections: { media: true },
      }),
    ],
    typescript: { outputFile: path.resolve(root, 'payload-types.ts') },
  }
  // REQ-086 (ADR-0031): the Claude connector goes last, so its sign-in lists stay out of the action log and refresh.
  return buildConfig(withClaudeConnector(withTidyAdmin(withActionLog(withRefresh({ copyDir, siteUrl })(withPreview(siteUrl)(withAtOnce(withInUseCheck(extend(config)))))))))
}
