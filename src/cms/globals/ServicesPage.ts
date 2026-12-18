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
    ], 'The heading and background picture at the top of the Services page.'),
    {
      // REQ-066: the words on the services list and each service page. #186 (ADR-0029 Q71): shown as two
      // closed sections; the saved content keeps its shape.
      name: 'words',
      label: false,
      custom: { label: 'Words on the services list and service pages' },
      type: 'group',
      fields: [
        {
          type: 'collapsible',
          label: 'On the services list',
          fields: [
            line('mainFeaturesHeading', "Main services: words above what's included"),
            line('mainButtonText', 'Main services: button'),
            line('additionalFeaturesHeading', "Additional services: words above what's included"),
            line('additionalButtonText', 'Additional services: button'),
            line('enquireButton', 'Enquiry button'),
            line('detailsButton', 'Link on each service'),
          ],
        },
        {
          type: 'collapsible',
          label: 'On each service page',
          fields: [
            line('backLink', 'Link back to the list'),
            line('pictureLabel', 'Label on the picture', { help: "The service's number follows it." }),
            line('includedLabel', "Label beside what's included"),
            line('stepsHeading', 'Steps heading'),
            lines('stepsText', 'Text under the steps heading'),
            line('overviewHeading', 'Overview box heading'),
            line('consultNote', 'Note under the enquiry button'),
            line('helpBadge', 'Help box small label'),
            line('helpTitle', 'Help box heading'),
            lines('helpText', 'Help box text'),
            line('helpButton', 'Help box link'),
            line('moreBadge', 'Other services small label'),
            line('moreHeading', 'Other services heading'),
            line('allServices', 'Link to every service'),
            line('detailsLink', 'Link on each other service'),
          ],
        },
      ],
    },
    section('additional', 'Additional services', [
      line('badge', 'Small label'),
      line('title', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      lines('text', 'Text'),
    ], 'The cards under the main services. Each one is an additional service in the Services list.'),
    section('faq', 'Questions', [
      line('badge', 'Small label'),
      line('title', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      lines('text', 'Text'),
      line('searchHint', 'Hint in the search box'),
      line('noMatch', 'When the search finds nothing', { help: 'The search words follow it.' }),
      line('clearSearch', 'Button to clear the search'),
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
    ], 'The questions and answers with a search box. The home page shows its own questions in the same look.'),
    section('banner', 'Bottom banner', [
      line('badge', 'Small label'),
      line('title', 'Heading'),
      lines('text', 'Text'),
      line('buttonText', 'Button text'),
    ], 'The dark banner with a button at the bottom of the Services page.'),
    seo({ title: ['hero.title', 'hero.highlight'], path: '/services' }),
  ],
})
