import path from 'node:path'

import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import sharp from 'sharp'

import { media } from './collections/Media'
import { users } from './collections/Users'
import type { CmsEnv } from './env'

const root = process.cwd()

export const cmsConfig = (
  { databaseUrl, secret, siteUrl }: CmsEnv,
  { mediaDir = path.resolve(root, 'media') } = {},
) =>
  buildConfig({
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
    collections: [users({ secureCookies: siteUrl.startsWith('https://') }), media({ mediaDir })],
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
  })
