/** Payload's settings. `.env.example` explains each one. */
export type CmsEnv = { databaseUrl: string; secret: string; siteUrl: string }

const MIN_SECRET_LENGTH = 32

/** Reads the settings, and stops with a clear message if one is missing or too weak. */
export const readCmsEnv = (env: Record<string, string | undefined>): CmsEnv => {
  const databaseUrl = env.DATABASE_URL?.trim() ?? ''
  const secret = env.PAYLOAD_SECRET?.trim() ?? ''
  const siteUrl = env.SITE_URL?.trim().replace(/\/+$/, '') ?? ''

  if (!databaseUrl) throw new Error('DATABASE_URL is not set. See .env.example.')
  // Payload's MongoDB driver can be sent to a false server through this kind of address
  // (GHSA-qmhq-mh7j-xr7c), and no fixed version works with Payload yet. See ADR-0023.
  if (/^mongodb\+srv:/i.test(databaseUrl)) {
    throw new Error('DATABASE_URL must start with mongodb://, not mongodb+srv://. See .env.example.')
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
