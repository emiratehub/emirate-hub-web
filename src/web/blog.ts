import type { Author, BlogPage, Category, Post } from '../../payload-types'
import type { BlogCategory, BlogItem, BlogsPageData } from '../../types/blog/blog'
import type { BlogHeroData } from '../../types/blog/blogHero'
import { readingMinutes } from '../cms/reading-time'
import { loaded, shown, text } from './shape'
import { screensOf } from './site'

/** REQ-066: the blog list's and posts' words, from the Blog page settings. */
export type BlogWords = BlogPage['words']

const categoriesOf = (posts: Post[], allTopics: string): BlogCategory[] => {
  const seen = new Map<string, Category>()
  for (const post of posts) {
    if (!loaded<Category>(post.category)) continue
    if (!seen.has(post.category.title)) seen.set(post.category.title, post.category)
  }
  const sorted = [...seen.values()].sort((a, b) => a.position - b.position)
  if (sorted.length === 0) return []
  return [
    { id: 'all', label: allTopics },
    ...sorted.map((category) => ({ id: category.title, label: category.title })),
  ]
}

/** One blog post, shaped for cards and its own page. `minRead` follows the reading time (REQ-066). */
export const postDetail = (post: Post, minRead: string): BlogItem => ({
  id: post.webName,
  slug: post.webName,
  title: post.title,
  excerpt: post.excerpt,
  category: loaded<Category>(post.category) ? post.category.title : '',
  date: text(post.publishedOn),
  readTime: `${readingMinutes(post.content)} ${minRead}`.trim(),
  author: loaded<Author>(post.author)
    ? {
        name: post.author.name,
        role: text(post.author.role),
        avatar: screensOf(post.author, 'photo'),
        bio: text(post.author.bio),
        linkedIn: text(post.author.linkedIn),
      }
    : null,
  image: screensOf(post, 'image'),
  active: true,
  tags: post.tags ?? [],
  keyTakeaways: (post.keyPoints ?? []).map((point) => point.text),
  summaryQuote: text(post.quote),
})

/** The blog page's top banner and post list. A missing page or switched-off hero gives `hero: null`. */
export const blogSections = (
  page: BlogPage | null,
  posts: Post[],
  path: { home: string; blog: string } = { home: '', blog: '' },
): { hero: BlogHeroData | null; list: BlogsPageData } => {
  const minRead = page?.words?.minRead ?? ''
  const spotlight = page && loaded<Post>(page.highlightedPost) ? page.highlightedPost : (posts[0] ?? null)
  const heroConfig = page && shown(page.hero) ? page.hero : null
  const spotlightItem = spotlight ? postDetail(spotlight, minRead) : null

  return {
    hero: heroConfig
      ? {
          active: true,
          breadcrumb: { parentLabel: path.home, parentHref: '/', label: path.blog },
          badge: text(heroConfig.badge),
          title: text(heroConfig.title),
          highlightedTitle: text(heroConfig.highlight),
          subtitle: text(heroConfig.subtitle),
          description: text(heroConfig.text),
          stats: (heroConfig.stats ?? []).map(({ value, label }) => ({ value, label })),
          ...(spotlightItem
            ? {
                featuredSpotlight: {
                  tag: spotlightItem.category ?? '',
                  title: spotlightItem.title,
                  readTime: spotlightItem.readTime ?? '',
                  targetId: spotlightItem.id,
                  image: spotlightItem.image ?? null,
                },
              }
            : {}),
        }
      : null,
    list: {
      active: true,
      categories: categoriesOf(posts, page?.words?.allTopics ?? ''),
      blogs: posts.map((post) => ({
        ...postDetail(post, minRead),
        featured: spotlight ? post.webName === spotlight.webName : false,
      })),
    },
  }
}

/** Up to three other published posts, newest first. */
export const relatedPosts = (current: Post, posts: Post[], minRead: string): BlogItem[] =>
  posts
    .filter((post) => post.webName !== current.webName)
    .slice(0, 3)
    .map((post) => postDetail(post, minRead))
