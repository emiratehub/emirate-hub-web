import path from 'node:path'

import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig, type Config } from 'payload'
import sharp from 'sharp'

import { withActionLog } from './action-log/with-action-log'
import { allowOneDefault, leadStatuses } from './collections/LeadStatuses'
import { media } from './collections/Media'
import { services } from './collections/Services'
import { users } from './collections/Users'
import type { CmsEnv } from './env'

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
    editor: lexicalEditor(),
    sharp,
    upload: { limits: { fileSize: 10 * 1024 * 1024 } },
    graphQL: { disable: true },
    telemetry: false,
    collections: [
      services,
      media({ mediaDir }),
      leadStatuses,
      users({ secureCookies: siteUrl.startsWith('https://') }),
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
