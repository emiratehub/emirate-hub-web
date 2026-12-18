/**
 * `npm run map:picture -- --latitude 25.1859 --longitude 55.2601 --out map.png [--zoom 16]` (#193, ADR-0029 Q77).
 * Makes the still map picture for the About page from OpenStreetMap. Upload the file in Company details → Map
 * picture. Use the office's position, for example from Company details or from openstreetmap.org.
 */
import { writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'

import { makeMapPicture } from '../src/maps/map-picture'

const main = async () => {
  const { values } = parseArgs({
    options: { latitude: { type: 'string' }, longitude: { type: 'string' }, zoom: { type: 'string', default: '16' }, out: { type: 'string' } },
  })
  const [latitude, longitude, zoom] = [Number(values.latitude), Number(values.longitude), Number(values.zoom)]
  if (!values.out || !Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isInteger(zoom))
    throw new Error('Give --latitude, --longitude and --out, for example: --latitude 25.1859 --longitude 55.2601 --out map.png')
  const fetchTile = async (url: string) => {
    // OpenStreetMap asks scripts to say who they are.
    const response = await fetch(url, { headers: { 'User-Agent': 'emirate-hub-web map-picture script (one-off)' } })
    if (!response.ok) throw new Error(`OpenStreetMap answered ${response.status} for ${url}`)
    return Buffer.from(await response.arrayBuffer())
  }
  await writeFile(values.out, await makeMapPicture({ latitude, longitude, zoom, width: 1600, height: 800 }, fetchTile))
  console.log(`Saved ${values.out}. Upload it in Company details → Map picture.`)
}

main().catch((error: Error) => {
  console.error(error.message)
  process.exit(1)
})
