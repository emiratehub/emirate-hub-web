import type { GlobalConfig } from 'payload'

import { isStaff, publicPageOrStaff } from '../access'
import { enquiryService, picture, pictures, pickPosts, pickServices } from '../fields/links-to'
import { section } from '../fields/section'
import { seo } from '../fields/seo'
import { line, lines } from '../fields/text'
import { pageWithDrafts } from '../publishing'

/** The icons the design has for price cards. */
const ICONS = [
  { label: 'Briefcase', value: 'briefcase' },
  { label: 'Building', value: 'building' },
  { label: 'Tick badge', value: 'badge-check' },
  { label: 'Globe', value: 'globe' },
  { label: 'Sparkles', value: 'sparkles' },
  { label: 'Shield', value: 'shield' },
  { label: 'Landmark', value: 'landmark' },
  { label: 'Document', value: 'file' },
  { label: 'Lightning', value: 'zap' },
  { label: 'Rising line', value: 'trending' },
]

export const home: GlobalConfig = pageWithDrafts({
  slug: 'home',
  label: 'Home page',
  admin: { group: 'Pages' },
  access: { read: publicPageOrStaff, update: isStaff },
  fields: [
    section('hero', 'Top banner', [
      line('before', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      line('highlightBold', 'Word to make bold', {
        optional: true,
        help: 'A word from the coloured part.',
      }),
      line('subheading', 'Line under the heading'),
      lines('text', 'Text'),
      { ...picture('images', 'Pictures'), hasMany: true, minRows: 1, maxRows: 6 },
      {
        type: 'collapsible',
        label: 'Pictures: other screens',
        admin: { initCollapsed: true, description: 'Optional, in the same order as the pictures above. Without them, phones and tablets get those.' },
        fields: [
          { ...picture('imagesPhone', 'Phone pictures (up to 767 pixels wide)', { optional: true }), hasMany: true, maxRows: 6 },
          { ...picture('imagesTablet', 'Tablet pictures (768 to 1023 pixels wide)', { optional: true }), hasMany: true, maxRows: 6 },
        ],
      },
      line('buttonText', 'Button text'),
      enquiryService(),
      line('swipeHint', 'Hint on phones', { help: 'Tells visitors on a phone they can swipe the picture.' }),
    ]),
    section('pricing', 'Prices', [
      line('badge', 'Small label'),
      line('title', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      lines('text', 'Text'),
      {
        name: 'cards',
        label: 'Price cards',
        labels: { singular: 'Card', plural: 'Cards' },
        type: 'array',
        required: true,
        minRows: 1,
        maxRows: 6,
        fields: [
          line('title', 'Title'),
          enquiryService(),
          line('tagline', 'Line under the title'),
          line('badge', 'Badge', { optional: true, help: 'For example: BEST VALUE.' }),
          { name: 'icon', label: 'Icon', type: 'select', required: true, options: ICONS },
          line('priceLabel', 'Words before the price', { help: 'For example: Starting at.' }),
          { name: 'price', label: 'Price in AED', type: 'number', required: true, min: 0 },
          {
            name: 'features',
            label: "What's included",
            labels: { singular: 'Line', plural: 'Lines' },
            type: 'array',
            required: true,
            minRows: 1,
            fields: [line('text', 'Text')],
          },
          { name: 'popular', label: 'Highlight as most popular', type: 'checkbox', defaultValue: false },
        ],
      },
      line('featuresHeading', "Words above what's included"),
      line('buttonText', 'Button text'),
      line('currency', 'Currency', { help: 'Shown with every price, for example AED.' }),
    ]),
    section('services', 'Services', [
      line('badge', 'Small label'),
      line('before', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      line('after', 'Heading (last part)', { optional: true }),
      lines('text', 'Text'),
      pickServices(
        'services',
        'Services to show',
        { most: 6, help: 'Their text and pictures come from the Services list.' },
        { type: { equals: 'main' } },
      ),
      line('cardButtonText', 'Button text on each card'),
      line('buttonText', 'Button text'),
      line('dotLabel', 'Dot buttons, read out', { help: 'Read out by screen readers. The service number follows it.' }),
    ]),
    section('contact', 'Enquiry form', [
      line('badge', 'Small label'),
      line('title', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      lines('text', 'Text'),
      line('formTitle', 'Form heading'),
      lines('formText', 'Form text'),
      ...pictures('picture', 'Picture'),
      line('statusText', 'Line about advisors being online'),
      line('calloutText', 'Line about free advice'),
      line('privacyText', 'Line about privacy'),
      line('responseText', 'Line about reply time'),
    ]),
    section('testimonials', 'Testimonials', [
      line('title', 'Heading'),
      lines('text', 'Text'),
      line('buttonText', 'Button text'),
      line('previous', 'Previous button, read out', { help: 'Read out by screen readers.' }),
      line('next', 'Next button, read out', { help: 'Read out by screen readers.' }),
    ]),
    section('blog', 'Blog', [
      line('title', 'Heading'),
      line('subtitle', 'Line under the heading'),
      pickPosts('posts', 'Posts to show', {
        most: 4,
        optional: true,
        help: 'Leave it empty to show the newest.',
      }),
      line('buttonText', 'Button text'),
    ]),
    section('faq', 'Questions', [
      line('title', 'Heading'),
      line('subtitle', 'Line under the heading'),
      ...pictures('picture', 'Picture'),
      {
        name: 'questions',
        label: 'Questions',
        labels: { singular: 'Question', plural: 'Questions' },
        type: 'array',
        required: true,
        minRows: 1,
        fields: [line('question', 'Question'), lines('answer', 'Answer')],
      },
    ]),
    seo({ path: '/', home: true }),
  ],
})
