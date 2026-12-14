import { cmsConfig } from './src/cms/config'
import { type CmsEnv, readCmsEnv } from './src/cms/env'

// `next build` loads this file but never opens the database, so it needs no real settings.
const forBuild: CmsEnv = {
  databaseUrl: 'mongodb://build-only.invalid/none',
  secret: 'build-only',
  siteUrl: 'http://localhost:3000',
}

export default cmsConfig(
  process.env.NEXT_PHASE === 'phase-production-build' ? forBuild : readCmsEnv(process.env),
)
