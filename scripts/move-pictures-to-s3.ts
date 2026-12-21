/**
 * `npm run pictures:to-s3 [-- --yes]` (REQ-069, #225, ADR-0030 Q98). Copies the picture files in MEDIA_DIR
 * to S3_BUCKET, skipping ones already there. Without --yes it only lists what it would copy.
 */
import { mediaDirFrom } from '../src/cms/media-dir'
import { movePictures } from '../src/cms/move-pictures'
import { pictureStorageFrom } from '../src/cms/picture-storage'

const storage = pictureStorageFrom()
if (!storage) throw new Error('Set S3_BUCKET and S3_REGION first.')
const write = process.argv.includes('--yes')
const { uploaded, alreadyThere } = await movePictures({ mediaDir: mediaDirFrom(), storage, write })
for (const name of uploaded) console.log(`${write ? 'Copied' : 'Would copy'} ${name}`)
console.log(`${uploaded.length} ${write ? 'copied' : 'to copy'}, ${alreadyThere} already in ${storage.bucket}.${write ? '' : ' Nothing was changed: add --yes to copy.'}`)
