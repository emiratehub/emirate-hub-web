import path from 'node:path'

/** Where picture files are kept on the server (until Phase 6 moves them to S3, ADR-0015). */
export const mediaDirFrom = (env: Record<string, string | undefined> = process.env) => path.resolve(/* turbopackIgnore: true */ process.cwd(), env.MEDIA_DIR || 'media')
