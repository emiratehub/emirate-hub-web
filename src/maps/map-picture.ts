import sharp from 'sharp'

/**
 * #193 (ADR-0029 Q77): a still picture of the office on the map, made once from OpenStreetMap and uploaded to
 * Company details. The About page shows it until a visitor opens the live Google map, so Google gets nothing first.
 * OpenStreetMap's map may be shown anywhere as long as this credit is shown with it, so it's drawn into the picture.
 */
export const CREDIT = '© OpenStreetMap contributors'

const TILE = 256
const TILES = 'https://tile.openstreetmap.org'

export type Spot = { latitude: number; longitude: number; zoom: number; width: number; height: number }
export type Tile = { x: number; y: number; url: string; fromLeft: number; fromTop: number }

/** The map tiles that cover the picture, with the office in the middle, and where the picture starts in them. */
export const tilesFor = ({ latitude, longitude, zoom, width, height }: Spot) => {
  const size = 2 ** zoom * TILE
  const angle = (latitude * Math.PI) / 180
  const middleX = ((longitude + 180) / 360) * size
  const middleY = ((1 - Math.log(Math.tan(angle) + 1 / Math.cos(angle)) / Math.PI) / 2) * size
  const startX = middleX - width / 2
  const startY = middleY - height / 2
  const [firstX, lastX] = [Math.floor(startX / TILE), Math.floor((startX + width - 1) / TILE)]
  const [firstY, lastY] = [Math.floor(startY / TILE), Math.floor((startY + height - 1) / TILE)]
  const tiles: Tile[] = []
  for (let y = firstY; y <= lastY; y += 1)
    for (let x = firstX; x <= lastX; x += 1)
      tiles.push({ x, y, url: `${TILES}/${zoom}/${x}/${y}.png`, fromLeft: (x - firstX) * TILE, fromTop: (y - firstY) * TILE })
  return {
    tiles,
    left: Math.round(startX - firstX * TILE),
    top: Math.round(startY - firstY * TILE),
    across: (lastX - firstX + 1) * TILE,
    down: (lastY - firstY + 1) * TILE,
  }
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')

/**
 * The finished picture as PNG: the tiles joined and cut to size, a pin on the office, and the credit at the bottom
 * middle. The About page trims the picture from the top and the sides only, so the credit always shows.
 */
export const makeMapPicture = async (spot: Spot, fetchTile: (url: string) => Promise<Buffer>) => {
  const plan = tilesFor(spot)
  const tiles = []
  // One at a time, as OpenStreetMap asks of scripts.
  for (const tile of plan.tiles) tiles.push({ input: await fetchTile(tile.url), left: tile.fromLeft, top: tile.fromTop })
  const joined = await sharp({ create: { width: plan.across, height: plan.down, channels: 3, background: '#f2efe9' } })
    .composite(tiles)
    .png()
    .toBuffer()
  const { width, height } = spot
  const marks = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <g transform="translate(${width / 2} ${height / 2})">
    <path d="M0 0 C-4 -12 -16 -18 -16 -30 A16 16 0 1 1 16 -30 C16 -18 4 -12 0 0 Z" fill="#d32f2f" stroke="#ffffff" stroke-width="2"/>
    <circle cx="0" cy="-30" r="6" fill="#ffffff"/>
  </g>
  <rect x="${width / 2 - 98}" y="${height - 24}" width="196" height="24" fill="#ffffff" fill-opacity="0.85"/>
  <text x="${width / 2}" y="${height - 8}" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#333333">${escape(CREDIT)}</text>
</svg>`)
  return sharp(joined)
    .extract({ left: plan.left, top: plan.top, width, height })
    .composite([{ input: marks, left: 0, top: 0 }])
    .png()
    .toBuffer()
}
