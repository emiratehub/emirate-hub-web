/**
 * REQ-024: stock photos the live site shows from Unsplash's servers. Their licence allows keeping a
 * copy, so they're stored in our own library instead.
 */
export const STOCK_PHOTOS = [
  { id: 'photo-1497366216548-37526070297c', usedOn: 'Related services on service pages' },
  { id: 'photo-1486406146926-c627a92ad1ab', usedOn: 'Additional service pages' },
] as const

export const stockPhotoUrl = (id: string) => `https://images.unsplash.com/${id}?fm=jpg&w=2400&q=85`
