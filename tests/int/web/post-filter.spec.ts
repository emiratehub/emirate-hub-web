import { expect, it } from 'vitest'

import { featuredOf, filterPosts, type PostItem } from '../../../components/blog/post-filter'

const post = (id: string, more: Partial<PostItem> = {}) => ({ id, title: `Post ${id}`, excerpt: '', category: 'Tax', tags: [], active: true, ...more }) as PostItem
const posts = [post('a'), post('b', { category: 'Visas', tags: ['Golden visa'], featured: true }), post('c', { excerpt: 'All about VAT' })]

it('REQ-066 (#205): the blog list filters by topic and by words in the title, excerpt or tags', () => {
  expect(filterPosts(posts, 'all', '').map((p) => p.id)).toEqual(['a', 'b', 'c'])
  expect(filterPosts(posts, 'Visas', '').map((p) => p.id)).toEqual(['b'])
  expect(filterPosts(posts, 'all', 'golden').map((p) => p.id)).toEqual(['b'])
  expect(filterPosts(posts, 'all', 'vat').map((p) => p.id)).toEqual(['c'])
})

it('REQ-066 (#205): the large first post is the featured one, only with every topic and no search', () => {
  expect(featuredOf(posts, 'all', '')?.id).toBe('b')
  expect(featuredOf([post('x')], 'all', '')?.id).toBe('x')
  expect(featuredOf(posts, 'Tax', '')).toBeNull()
  expect(featuredOf(posts, 'all', 'vat')).toBeNull()
})

it('REQ-066 (#205): the post card and the featured post show the post, its date and reading time, and the words from Payload', async () => {
  const { createElement } = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { default: PostCard } = await import('../../../components/blog/PostCard')
  const { default: FeaturedPost } = await import('../../../components/blog/FeaturedPost')
  const words = { readArticle: 'Read it', copyLink: 'Copy', shareArticle: 'Share', featured: 'Top pick' } as never
  const item = post('vat-guide', { title: 'VAT guide', excerpt: 'All about VAT', date: '2026-12-01', readTime: '4 min read', author: { name: 'Sam', role: 'Advisor' } } as never)
  const card = renderToStaticMarkup(createElement(PostCard, { post: item, highlighted: false, words, onShare: () => {} }))
  expect(card).toContain('href="/blog/vat-guide"')
  expect(card).toContain('<h3')
  for (const text of ['VAT guide', 'All about VAT', '4 min read', 'Sam', 'Read it']) expect(card).toContain(text)
  const featured = renderToStaticMarkup(createElement(FeaturedPost, { post: item, highlighted: true, words, onShare: () => {} }))
  expect(featured).toContain('<h2')
  expect(featured).toContain('ring-primary/30')
})
