import { expect, it } from 'vitest'

import { CREDIT, tilesFor } from '../../../src/maps/map-picture'

// #193 (ADR-0029 Q77): a still map picture of the office, made from OpenStreetMap.
it('REQ-053 (#193, Q77): the picture is made from the map tiles around the office, with the office in the middle', () => {
  const plan = tilesFor({ latitude: 25.1859144, longitude: 55.2600727, zoom: 16, width: 1200, height: 800 })
  expect(plan.tiles.map(({ x, y }) => `${x}/${y}`)).toEqual(
    [28026, 28027, 28028, 28029].flatMap((y) => [42825, 42826, 42827, 42828, 42829, 42830].map((x) => `${x}/${y}`)),
  )
  // Where the picture starts inside the first tile, so the office lands in the middle.
  expect(plan.left).toBe(Math.round(10963314.044 - 42825 * 256))
  expect(plan.top).toBe(Math.round(7174723.942 - 28026 * 256))
  expect(plan.tiles[0]).toMatchObject({ url: 'https://tile.openstreetmap.org/16/42825/28026.png', fromLeft: 0, fromTop: 0 })
})

it('REQ-053 (#193, Q77): the picture carries the credit OpenStreetMap asks for', () => {
  expect(CREDIT).toBe('© OpenStreetMap contributors')
})
