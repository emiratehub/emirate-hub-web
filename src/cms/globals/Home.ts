import type { GlobalConfig } from 'payload'

import { isStaff, publicPageOrStaff } from '../access'
import { enquiryService, picture, pictures, pickPosts, pickServices } from '../fields/links-to'
import { section } from '../fields/section'
import { seo } from '../fields/seo'
import { line, lines } from '../fields/text'
import { pageWithDrafts } from '../publishing'

export const home: GlobalConfig = pageWithDrafts({
  slug: 'home',
  label: 'Home page',
  admin: { group: 'Pages', description: 'The home page, top to bottom. Services, offers, reviews and posts are in their own lists.' },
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
    ], 'The big pictures and heading at the very top of the home page.'),
    section('pricing', 'Prices', [
      line('badge', 'Small label'),
      line('title', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      lines('text', 'Text'),
      // REQ-011 (#168, ADR-0029 Q57): each card's details live on its offer in the Services list.
      pickServices(
        'offers',
        'Offers to show',
        { most: 6, help: "Each card's price, features and badge come from the offer in the Services list. Only offers with a price can be picked." },
        { and: [{ type: { equals: 'offer' } }, { 'card.price': { greater_than_equal: 0 } }] },
      ),
      line('featuresHeading', "Words above what's included"),
      line('buttonText', 'Button text'),
      line('currency', 'Currency', { help: 'Shown with every price, for example AED.' }),
    ], 'The price cards. Each card\'s details are on its offer in the Services list.'),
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
    ], 'The service slider under the prices. Each service\'s text and picture are in the Services list.'),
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
    ], 'The words around the enquiry form. The form\'s own labels are in Site text.'),
    section('testimonials', 'Testimonials', [
      line('title', 'Heading'),
      lines('text', 'Text'),
      line('buttonText', 'Button text'),
      line('previous', 'Previous button, read out', { help: 'Read out by screen readers.' }),
      line('next', 'Next button, read out', { help: 'Read out by screen readers.' }),
    ], 'The heading and buttons around the reviews. The reviews themselves are in the Testimonials list.'),
    section('blog', 'Blog', [
      line('title', 'Heading'),
      line('subtitle', 'Line under the heading'),
      pickPosts('posts', 'Posts to show', {
        most: 4,
        optional: true,
        help: 'Leave it empty to show the newest.',
      }),
      line('buttonText', 'Button text'),
    ], 'Posts near the bottom of the page. The posts are in the Posts list.'),
    // #192 (ADR-0029 Q76): the Services page look. The small label and heading keep their saved names.
    section('faq', 'Questions', [
      line('title', 'Small label'),
      line('subtitle', 'Heading'),
      {
        name: 'questions',
        label: 'Questions',
        labels: { singular: 'Question', plural: 'Questions' },
        type: 'array',
        required: true,
        minRows: 1,
        fields: [line('question', 'Question'), lines('answer', 'Answer')],
      },
    ], 'The questions and answers near the bottom of the page. They look like the Services page\'s questions.'),
    seo({ path: '/', home: true }),
  ],
})
