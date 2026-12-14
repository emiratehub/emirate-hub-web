import { expect, it } from 'vitest'

import { readingMinutes } from '../../../src/cms/reading-time'
import { writing } from './helpers'

it.each([
  [0, 1],
  [200, 1],
  [201, 2],
  [1000, 5],
])('%i words take %i minutes', (words, minutes) => {
  const content = writing(Array(words).fill('visa').join(' '))
  expect(readingMinutes(content as never)).toBe(minutes)
})
