import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { blogSections, postDetail, relatedPosts } from '../../../src/web/blog'
import { readGlobal, readList } from '../../../src/web/read'
import { siteData } from '../../../src/web/site'
import { addAuthor, addPicture, type Cms, startCms, writing } from '../cms/helpers'
import { BLOG_WORDS } from '../../../src/import/start-text'

const pic = (name: string) => ({ url: `http://localhost:3000/api/media/file/${name}`, filename: name, alt: name, width: 100, height: 100 })
const category = { id: 'cat-1', title: 'Tax & VAT', webName: 'tax-compliance', position: 1 }

const makePost = (webName: string, extra: Record<string, unknown> = {}) =>
  ({
    id: `post-${webName}`,
    title: `Title ${webName}`,
    excerpt: `Excerpt ${webName}`,
    webName,
    category,
    publishedOn: '2026-12-10T00:00:00.000Z',
    image: pic(`${webName}.jpg`),
    content: writing('Short post body.'),
    keyPoints: [{ text: 'First takeaway' }],
    quote: 'Summary quote text.',
    tags: ['uae', 'tax'],
    author: { id: 'tariq', name: 'Tariq', role: 'Senior Advisor', photo: pic('tariq.jpg'), bio: 'Twenty years in UAE tax.', linkedIn: 'https://www.linkedin.com/in/tariq' },
    createdAt: '2026-12-10T00:00:00.000Z',
    updatedAt: '2026-12-10T00:00:00.000Z',
    ...extra,
  }) as never

const blogPage = (extra: Record<string, unknown> = {}) =>
  ({
    id: 'blog-page',
    words: BLOG_WORDS,
    hero: {
      shown: true,
      badge: 'INSIGHTS',
      title: 'UAE Business',
      highlight: 'Updates',
      subtitle: 'Perspectives',
      text: 'Actionable advice',
      stats: [{ value: '100%', label: 'Accuracy' }],
    },
    highlightedPost: null,
    ...extra,
  }) as never

it('REQ-009: a switched-off blog hero is null', () => {
  expect(blogSections(blogPage({ hero: { shown: false, title: 'Hidden' } }), []).hero).toBeNull()
  expect(blogSections(null, []).hero).toBeNull()
})

it('REQ-010: posts are shaped with category, date, image, key points and quote', () => {
  const newest = makePost('vat-guide', { publishedOn: '2026-12-12T00:00:00.000Z' })
  const older = makePost('bank-guide', {
    publishedOn: '2026-12-01T00:00:00.000Z',
    category: { id: 'cat-2', title: 'Corporate Advisory', webName: 'corporate-advisory', position: 2 },
  })

  expect(postDetail(newest, 'min read')).toMatchObject({
    id: 'vat-guide',
    slug: 'vat-guide',
    title: 'Title vat-guide',
    excerpt: 'Excerpt vat-guide',
    category: 'Tax & VAT',
    date: '2026-12-12T00:00:00.000Z',
    image: expect.objectContaining({ url: '/pictures/vat-guide.jpg' }),
    keyTakeaways: ['First takeaway'],
    summaryQuote: 'Summary quote text.',
    tags: ['uae', 'tax'],
    author: {
      name: 'Tariq',
      role: 'Senior Advisor',
      avatar: expect.objectContaining({ url: '/pictures/tariq.jpg' }),
      bio: 'Twenty years in UAE tax.',
      linkedIn: 'https://www.linkedin.com/in/tariq',
    },
    active: true,
  })
  expect(postDetail(makePost('unloaded-cat', { category: 'raw-cat-id' }), 'min read').category).toBe('')

  const sections = blogSections(blogPage(), [newest, older])
  expect(sections.hero).toMatchObject({
    active: true,
    badge: 'INSIGHTS',
    title: 'UAE Business',
    highlightedTitle: 'Updates',
    subtitle: 'Perspectives',
    description: 'Actionable advice',
    stats: [{ value: '100%', label: 'Accuracy' }],
  })
  expect(sections.list.blogs.map((b) => b.id)).toEqual(['vat-guide', 'bank-guide'])
  expect(sections.list.categories).toEqual([
    { id: 'all', label: 'All Articles' },
    { id: 'Tax & VAT', label: 'Tax & VAT' },
    { id: 'Corporate Advisory', label: 'Corporate Advisory' },
  ])
})

it('REQ-010: the spotlight falls back to the newest post', () => {
  const newest = makePost('newest')
  const older = makePost('older')

  const picked = blogSections(blogPage({ highlightedPost: older }), [newest, older])
  expect(picked.hero?.featuredSpotlight?.targetId).toBe('older')
  expect(picked.list.blogs.find((b) => b.featured)?.id).toBe('older')
  expect(picked.list.blogs.find((b) => b.id === 'newest')?.featured).toBe(false)

  const unloaded = blogSections(blogPage({ highlightedPost: 'draft-post-id' }), [newest, older])
  expect(unloaded.hero?.featuredSpotlight?.targetId).toBe('newest')
  expect(unloaded.list.blogs.find((b) => b.featured)?.id).toBe('newest')

  const empty = blogSections(blogPage(), [])
  expect(empty.hero?.featuredSpotlight).toBeUndefined()
  expect(empty.list.blogs).toEqual([])
})

it('REQ-010: related posts are up to 3 others, newest first', () => {
  const posts = ['p1', 'p2', 'p3', 'p4', 'p5'].map((name) => makePost(name))
  const related = relatedPosts(posts[1], posts, 'min read')
  expect(related.map((p) => p.id)).toEqual(['p1', 'p3', 'p4'])
})

it('REQ-010: reading time is 2 min read for 400 words and 1 min read for 1 word', () => {
  const words = (count: number) => writing(Array(count).fill('dubai').join(' '))
  expect(postDetail(makePost('long', { content: words(400) }), 'min read').readTime).toBe('2 min read')
  expect(postDetail(makePost('short', { content: words(1) }), 'min read').readTime).toBe('1 min read')
})

it('REQ-015: an empty field shows nothing, not built-in wording', () => {
  const bare = blogSections({ hero: { shown: true } } as never, [])
  expect(bare.hero).toMatchObject({
    badge: '',
    title: '',
    highlightedTitle: '',
    subtitle: '',
    description: '',
    stats: [],
  })

  const barePost = postDetail({
    id: 'bare',
    title: 'Bare',
    excerpt: '',
    webName: 'bare',
    image: 'unloaded',
    category: 'unloaded',
    content: writing(''),
    author: 'not-loaded',
    createdAt: '',
    updatedAt: '',
  } as never, 'min read')
  expect(barePost).toMatchObject({
    category: '',
    date: '',
    image: null,
    keyTakeaways: [],
    summaryQuote: '',
    tags: [],
    author: null,
  })
})

it('REQ-082: a post shows its author\'s name, photo, role, bio and LinkedIn', () => {
  const post = postDetail(makePost('with-author'), 'min read')
  expect(post.author).toEqual({
    name: 'Tariq',
    role: 'Senior Advisor',
    avatar: expect.objectContaining({ url: '/pictures/tariq.jpg' }),
    bio: 'Twenty years in UAE tax.',
    linkedIn: 'https://www.linkedin.com/in/tariq',
  })
  expect(postDetail(makePost('no-author', { author: null }), 'min read').author).toBeNull()
})

it('REQ-015: no file in components/blog, app/(site)/blog or app/(site)/[legal] imports from @/data/', () => {
  const roots = ['components/blog', 'app/(site)/blog', 'app/(site)/[legal]']
  expect(roots.every((dir) => existsSync(dir))).toBe(true)
  const files = roots.flatMap((dir) =>
    readdirSync(dir, { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.(ts|tsx)$/.test(f))
      .map((f) => path.join(dir, f)),
  )
  const kept = files.filter((file) =>
    /from ["']@\/data\/|getBlogHeroData|getBlogPageData|getBlogPostBySlug/.test(readFileSync(file, 'utf8')),
  )
  expect(kept).toEqual([])
})

describe('with database', () => {
  let cms: Cms
  let categoryId: string
  let imageId: string

  beforeAll(async () => {
    cms = await startCms()
    imageId = await addPicture(cms)
    const service = await cms.payload.create({
      collection: 'services',
      data: {
        title: 'Banking',
        webName: 'banking',
        type: 'main',
        position: 1,
        tag: 'BANK',
        description: 'Open an account',
        image: imageId,
        keyFeatures: [{ text: 'Account setup' }],
        timeline: '3 days',
        authority: 'UAE',
        steps: [{ title: 'Apply', description: 'Submit docs' }],
        _status: 'published',
      } as never,
    })
    const cat = await cms.payload.create({
      collection: 'categories',
      data: { title: 'Tax', webName: 'tax', position: 1 } as never,
    })
    categoryId = cat.id

    await cms.payload.updateGlobal({
      slug: 'company-details',
      data: {
        name: 'Emirate Hub',
        legalName: 'Emirate Hub LLC',
        about: 'Corporate services',
        phone: '+971 50 000 0000',
        whatsapp: '+971 50 000 0000',
        email: 'info@example.com',
        address: { unit: '2204', building: 'Iris Bay', area: 'Dubai', country: 'UAE' },
        mapLink: 'https://maps.example/office',
        mapPlace: 'Iris Bay, Dubai',
        hours: [{ days: 'Mon – Fri', opens: '9:00 AM', closes: '6:00 PM' }],
      } as never,
    })
    await cms.payload.updateGlobal({
      slug: 'header-footer',
      context: { readsForWebsite: true },
      data: {
        logo: imageId,
        footerLogo: imageId,
        menu: [{ label: 'Home', page: '/' }, { label: 'Blog', page: '/blog' }],
        buttonText: 'Contact',
        footerText: 'Footer',
        quickLinks: [{ label: 'Blog', page: '/blog' }, { label: 'About', page: '/about' }],
        footerServices: [service.id],
        copyright: '© 2026 Emirate Hub',
      } as never,
    })
  })

  afterAll(() => cms?.stop())

  const readSite = async () => {
    const [company, headerFooter, legalPages, posts] = await Promise.all([
      readGlobal(cms.payload, 'company-details'),
      readGlobal(cms.payload, 'header-footer'),
      readList(cms.payload, 'legal-pages'),
      readList(cms.payload, 'posts', { sort: '-publishedOn' }),
    ])
    return {
      legalPages,
      posts,
      site: siteData({ company, headerFooter }, { legalPages, hasPosts: posts.length > 0 }),
    }
  }

  it('REQ-014: a legal page is read only once it is published, and the footer links include it only then', async () => {
    const draft = await cms.payload.create({
      collection: 'legal-pages',
      data: {
        title: 'Privacy Policy',
        webName: 'privacy-policy',
        content: writing('Privacy details.'),
        _status: 'draft',
      } as never,
      draft: true,
    })

    const before = await readSite()
    expect(before.legalPages).toEqual([])
    expect(before.site?.legal).toEqual([])

    await cms.payload.update({
      collection: 'legal-pages',
      id: draft.id,
      data: { _status: 'published' } as never,
    })

    const after = await readSite()
    expect(after.legalPages.map((p) => p.webName)).toEqual(['privacy-policy'])
    expect(after.site?.legal).toEqual([{ name: 'Privacy Policy', href: '/privacy-policy' }])
  })

  it('REQ-014: with no published post siteData leaves the blog link out, and after publishing one it shows it', async () => {
    const draft = await cms.payload.create({
      collection: 'posts',
      data: {
        title: 'First Post',
        webName: 'first-post',
        excerpt: 'Summary',
        image: imageId,
        content: writing('Hello UAE.'),
        category: categoryId,
        author: await addAuthor(cms),
        _status: 'draft',
      } as never,
      draft: true,
    })

    const before = await readSite()
    expect(before.posts).toEqual([])
    expect(before.site?.menu.map((l) => l.href)).toEqual(['/'])
    expect(before.site?.quickLinks.map((l) => l.href)).toEqual(['/about'])

    await cms.payload.update({
      collection: 'posts',
      id: draft.id,
      data: { _status: 'published' } as never,
    })

    const after = await readSite()
    expect(after.posts.map((p) => p.webName)).toEqual(['first-post'])
    expect(after.site?.menu.map((l) => l.href)).toEqual(['/', '/blog'])
    expect(after.site?.quickLinks.map((l) => l.href)).toEqual(['/blog', '/about'])
  })
})
