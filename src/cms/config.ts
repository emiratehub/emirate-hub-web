import path from 'node:path'

import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { buildConfig, type Config } from 'payload'
import sharp from 'sharp'

import { withActionLog } from './action-log/with-action-log'
import { categories } from './collections/Categories'
import { allowOneDefault, leadStatuses } from './collections/LeadStatuses'
import { legalPages } from './collections/LegalPages'
import { media } from './collections/Media'
import { posts } from './collections/Posts'
import { services } from './collections/Services'
import { testimonials } from './collections/Testimonials'
import { users } from './collections/Users'
import type { CmsEnv } from './env'
import { about } from './globals/About'
import { blogPage } from './globals/BlogPage'
import { brand } from './globals/Brand'
import { companyDetails } from './globals/CompanyDetails'
import { headerFooter } from './globals/HeaderFooter'
import { home } from './globals/Home'
import { searchTracking } from './globals/SearchTracking'
import { servicesPage } from './globals/ServicesPage'
import { writingBox } from './writing-box'

const root = process.cwd()

export const cmsConfig = (
  { databaseUrl, secret, siteUrl }: CmsEnv,
  {
    mediaDir = path.resolve(root, 'media'),
    extend = (config) => config,
  }: { mediaDir?: string; extend?: (config: Config) => Config } = {},
) => {
  const config: Config = {
    serverURL: siteUrl,
    cors: [siteUrl],
    csrf: [siteUrl],
    secret,
    // Without ensureIndexes, the first save on a new database can fail while indexes are being built.
    db: mongooseAdapter({ url: databaseUrl, ensureIndexes: true }),
    editor: writingBox,
    sharp,
    upload: { limits: { fileSize: 10 * 1024 * 1024 } },
    graphQL: { disable: true },
    telemetry: false,
    collections: [
      services,
      posts,
      categories,
      testimonials,
      legalPages,
      media({ mediaDir }),
      leadStatuses,
      users({ secureCookies: siteUrl.startsWith('https://') }),
    ],
    globals: [
      ...[home, about, servicesPage, blogPage],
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
    },
    typescript: { outputFile: path.resolve(root, 'payload-types.ts') },
  }
  return buildConfig(withActionLog(extend(config)))
}
