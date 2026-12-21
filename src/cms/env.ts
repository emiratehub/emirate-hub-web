/** Payload's settings. `.env.example` explains each one. */
export type CmsEnv = { databaseUrl: string; secret: string; siteUrl: string }

const MIN_SECRET_LENGTH = 32

/** Reads the settings, and stops with a clear message if one is missing or too weak. */
export const readCmsEnv = (env: Record<string, string | undefined>): CmsEnv => {
  const databaseUrl = env.DATABASE_URL?.trim() ?? ''
  const secret = env.PAYLOAD_SECRET?.trim() ?? ''
  const siteUrl = env.SITE_URL?.trim().replace(/\/+$/, '') ?? ''

  if (!databaseUrl) throw new Error('DATABASE_URL is not set. See .env.example.')
  // REQ-055 (ADR-0030 Q101): Atlas gives mongodb+srv:// addresses. The driver hole that made ADR-0023 refuse
  // them (GHSA-qmhq-mh7j-xr7c) is fixed in the driver Payload 3.97 uses (#161).
  if (!/^mongodb(\+srv)?:\/\//i.test(databaseUrl)) {
    throw new Error('DATABASE_URL must start with mongodb:// or mongodb+srv://. See .env.example.')
  }
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `PAYLOAD_SECRET must be at least ${MIN_SECRET_LENGTH} characters. See .env.example.`,
    )
  }
  if (!siteUrl && env.NODE_ENV === 'production') {
    throw new Error('SITE_URL is not set. See .env.example.')
  }
  return { databaseUrl, secret, siteUrl: siteUrl || 'http://localhost:3000' }
}
