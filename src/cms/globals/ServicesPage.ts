import type { GlobalConfig } from 'payload'

import { isStaff, publicPageOrStaff } from '../access'
import { pictures } from '../fields/links-to'
import { section } from '../fields/section'
import { seo } from '../fields/seo'
import { line, lines } from '../fields/text'
import { pageWithDrafts } from '../publishing'

export const servicesPage: GlobalConfig = pageWithDrafts({
  slug: 'services-page',
  label: 'Services page',
  admin: {
    group: 'Pages',
    description: 'The services themselves are in the Services list.',
  },
  access: { read: publicPageOrStaff, update: isStaff },
  fields: [
    section('hero', 'Top banner', [
      line('title', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      line('subheading', 'Line under the heading'),
      lines('text', 'Text'),
      line('buttonText', 'Button text'),
      ...pictures('picture', 'Background picture'),
    ]),
    {
      name: 'words',
      label: 'Words used on every service',
      type: 'group',
      fields: [
        line('mainFeaturesHeading', "Main services: words above what's included"),
        line('mainButtonText', 'Main services: button text'),
        line('additionalFeaturesHeading', "Additional services: words above what's included"),
        line('additionalButtonText', 'Additional services: button text'),
      ],
    },
    section('additional', 'Additional services', [
      line('badge', 'Small label'),
      line('title', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      lines('text', 'Text'),
    ]),
    section('faq', 'Questions', [
      line('badge', 'Small label'),
      line('title', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      lines('text', 'Text'),
      line('searchHint', 'Hint in the search box'),
      {
        name: 'questions',
        label: 'Questions',
        labels: { singular: 'Question', plural: 'Questions' },
        type: 'array',
        required: true,
        minRows: 1,
        fields: [line('category', 'Topic'), line('question', 'Question'), lines('answer', 'Answer')],
      },
      line('helpTitle', 'Help box heading'),
      lines('helpText', 'Help box text'),
      line('helpButtonText', 'Help box button text'),
      line('helpWhatsappText', 'Help box WhatsApp button text'),
    ]),
    section('banner', 'Bottom banner', [
      line('badge', 'Small label'),
      line('title', 'Heading'),
      lines('text', 'Text'),
      line('buttonText', 'Button text'),
    ]),
    seo(),
  ],
})
