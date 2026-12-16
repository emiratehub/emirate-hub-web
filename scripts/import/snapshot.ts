/**
 * `npm run import:snapshot -- --out FOLDER` (ADR-0025). Saves a copy of Sanity's published content
 * and the pictures it uses. It only reads Sanity. Keep the folder out of the repo.
 */
import { parseArgs } from 'node:util'

import { loadEnvConfig } from '@next/env'

import { takeSnapshot } from '../../src/import/snapshot'

const main = async () => {
  const { values } = parseArgs({ options: { out: { type: 'string' } } })
  if (!values.out) throw new Error('Say where to save it: npm run import:snapshot -- --out FOLDER')
  loadEnvConfig(process.cwd(), true)
  // The old site's public Sanity project. Read only, for the final copy at launch (ADR-0025).
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'yqweaq94'
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
  const token = process.env.SANITY_READ_TOKEN || undefined
  const manifest = await takeSnapshot({ out: values.out, project: projectId, dataset, token })
  console.log(
    `Saved ${manifest.documents} items, ${manifest.pictures.length} pictures and ` +
      `${manifest.stockPhotos.length} stock photos in ${values.out}. ` +
      `Left out ${manifest.unusedPictures.length} unused pictures.`,
  )
  if (!manifest.originals) {
    console.log('The pictures are the copies visitors see. Set SANITY_READ_TOKEN to save the originals.')
  }
}

main().catch((error: Error) => {
  console.error(error.message)
  process.exit(1)
})
