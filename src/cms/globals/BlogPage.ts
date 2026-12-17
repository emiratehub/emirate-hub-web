import type { GlobalConfig } from 'payload'

import { isStaff, publicPageOrStaff } from '../access'
import { pickPost } from '../fields/links-to'
import { section } from '../fields/section'
import { seo } from '../fields/seo'
import { line, lines } from '../fields/text'
import { pageWithDrafts } from '../publishing'

export const blogPage: GlobalConfig = pageWithDrafts({
  slug: 'blog-page',
  label: 'Blog page',
  admin: { group: 'Pages', description: 'The posts themselves are in the Posts list.' },
  access: { read: publicPageOrStaff, update: isStaff },
  fields: [
    {
      // REQ-066: the words on the blog list and on every post.
      name: 'words',
      label: 'Words used on every post and the blog list',
      type: 'group',
      fields: [
        line('allTopics', 'Blog list: the "all" topic'),
        line('minRead', 'After the reading time'),
        line('showAll', 'Blog list: show every post'),
        line('featured', 'Blog list: label on the chosen post'),
        line('readArticle', 'Blog list: link on each post'),
        line('shareArticle', 'Share button'),
        line('copyLink', 'Copy link button'),
        line('linkCopied', 'After copying, on the button'),
        line('copiedNotice', 'After copying, the message'),
        line('shareThis', 'Share heading on a post'),
        line('shareLinkedIn', 'Share on LinkedIn button'),
        line('shareX', 'Share on X button'),
        line('takeaways', 'Post: key points heading'),
        line('aboutAuthor', 'Post: author heading'),
        line('backLink', 'Post: link back to the blog'),
        line('helpBadge', 'Post: help box small label'),
        line('helpTitle', 'Post: help box heading'),
        lines('helpText', 'Post: help box text'),
        line('helpPoint1', 'Post: help box, first point'),
        line('helpPoint2', 'Post: help box, second point'),
        line('helpPoint3', 'Post: help box, third point'),
        line('helpButton', 'Post: help box button'),
        line('contents', 'Post: contents heading'),
        line('allArticles', 'Post: link under other posts'),
      ],
    },
    section('hero', 'Top banner', [
      line('badge', 'Small label'),
      line('title', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      line('subtitle', 'Line under the heading'),
      lines('text', 'Text'),
      {
        name: 'stats',
        label: 'Figures',
        labels: { singular: 'Figure', plural: 'Figures' },
        type: 'array',
        maxRows: 4,
        fields: [line('value', 'Figure', { help: 'For example: 3-5 Days.' }), line('label', 'What it means')],
      },
    ]),
    pickPost('highlightedPost', 'Post to show first', {
      optional: true,
      help: 'Leave it empty to show the newest first.',
    }),
    seo({ title: ['hero.title', 'hero.highlight'], path: '/blog' }),
  ],
})
