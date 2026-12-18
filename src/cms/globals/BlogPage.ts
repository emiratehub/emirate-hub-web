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
      // REQ-066: the words on the blog list and on every post. #186 (ADR-0029 Q72): shown as three closed
      // sections; the saved content keeps its shape.
      name: 'words',
      label: false,
      custom: { label: 'Words on the blog list and posts' },
      type: 'group',
      fields: [
        {
          type: 'collapsible',
          label: 'On the blog list',
          fields: [
            line('allTopics', 'The "all" topic'),
            line('showAll', 'Show every post'),
            line('featured', 'Label on the chosen post'),
            line('readArticle', 'Link on each post', { help: 'Also on the home page cards and under other posts.' }),
            lines('noPosts', 'When there are no posts'),
            line('noMatchTitle', 'When nothing matches: heading'),
            lines('noMatchText', 'When nothing matches: text'),
            line('resetFilters', 'Button to show every post again'),
            line('foundBefore', 'Search results: before the number'),
            line('foundOne', 'Search results: after the number, for one post', { help: 'The search words follow it.' }),
            line('foundMany', 'Search results: after the number, for more posts', { help: 'The search words follow it.' }),
            line('minRead', 'After the reading time', { help: 'Also used on each post.' }),
          ],
        },
        {
          type: 'collapsible',
          label: 'On each post',
          fields: [
            line('contents', 'Contents heading'),
            line('topicsHeading', 'Topics heading'),
            line('moreBadge', 'Other posts small label'),
            line('moreHeading', 'Other posts heading'),
            line('takeaways', 'Key points heading'),
            line('aboutAuthor', 'Author heading'),
            line('backLink', 'Link back to the blog'),
            line('allArticles', 'Link under other posts'),
            line('helpBadge', 'Help box small label'),
            line('helpTitle', 'Help box heading'),
            lines('helpText', 'Help box text'),
            line('helpPoint1', 'Help box, first point'),
            line('helpPoint2', 'Help box, second point'),
            line('helpPoint3', 'Help box, third point'),
            line('helpButton', 'Help box button'),
          ],
        },
        {
          type: 'collapsible',
          label: 'Sharing',
          fields: [
            line('shareArticle', 'Share button'),
            line('copyLink', 'Copy link button'),
            line('linkCopied', 'After copying, on the button'),
            line('copiedNotice', 'After copying, the message'),
            line('shareThis', 'Share heading on a post'),
            line('shareLinkedIn', 'Share on LinkedIn button'),
            line('shareX', 'Share on X button'),
          ],
        },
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
