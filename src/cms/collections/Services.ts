import type { CollectionConfig, Condition, Field, UploadFieldSingleValidation, Validate } from 'payload'
import { upload } from 'payload/shared'

import { isAdmin, isAdminField, isStaff, notInBin, publicOrStaff } from '../access'
import { pictures } from '../fields/links-to'
import { seo } from '../fields/seo'
import { keepWhenRestoring, webName } from '../fields/web-name'
import { sendServicesAfterChange, sendServicesAfterDelete } from '../crm-services'
import { withMoveRedirect } from '../move-redirect'
import { withDrafts } from '../publishing'

/** An offer only names a deal for the CRM, so it has none of the page's text. */
const hasPage: Condition = (data) => data?.type !== 'offer'

/** #168: a price card's details are needed once the offer has a price. */
const neededWithPrice =
  (what: string): Validate =>
  (value, { siblingData }) => {
    const priced = typeof (siblingData as { price?: unknown } | undefined)?.price === 'number'
    const empty = value == null || (typeof value === 'string' && !value.trim()) || (Array.isArray(value) && value.length === 0)
    return priced && empty ? `Add ${what}. A price card with a price needs it.` : true
  }

/** The icons the design has for price cards. */
const ICONS = [
  { label: 'Briefcase', value: 'briefcase' },
  { label: 'Building', value: 'building' },
  { label: 'Tick badge', value: 'badge-check' },
  { label: 'Globe', value: 'globe' },
  { label: 'Shield', value: 'shield' },
  { label: 'Landmark', value: 'landmark' },
  { label: 'Document', value: 'file' },
  { label: 'Lightning', value: 'zap' },
  { label: 'Rising line', value: 'trending' },
]

const neededForMain: UploadFieldSingleValidation = (value, options) =>
  upload(value, { ...options, required: (options.data as { type?: string }).type === 'main' })

/** REQ-011: service pages, home page cards, the enquiry form and the CRM all use this one list. */
export const services: CollectionConfig = withMoveRedirect(withDrafts(
  {
    slug: 'services',
    labels: { singular: 'Service', plural: 'Services' },
    admin: {
      group: 'Content',
      useAsTitle: 'title',
      listSearchableFields: ['title', 'webName', 'description', 'tag'],
      defaultColumns: ['title', 'type', 'position', '_status'],
      description: 'The CRM only accepts enquiries for published services and offers in this list.',
    },
    defaultSort: 'position',
    // REQ-004: only admins bin or delete a service.
    access: { create: isStaff, read: publicOrStaff, update: isStaff, delete: isAdmin },
    hooks: {
      beforeValidate: [keepWhenRestoring('webName', 'type')],
      // REQ-098 (ADR-0033): the CRM keeps a copy of this list.
      afterChange: [sendServicesAfterChange],
      afterDelete: [sendServicesAfterDelete],
    },
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      webName({ from: 'title' }),
      {
        name: 'type',
        label: 'Type',
        type: 'select',
        required: true,
        defaultValue: 'main',
        access: { update: isAdminField },
        options: [
          { label: 'Main service', value: 'main' },
          { label: 'Additional service', value: 'additional' },
          { label: 'Offer (no page of its own)', value: 'offer' },
        ],
        admin: {
          position: 'sidebar',
          description: 'Use an offer for a deal on the home page, like a license package.',
        },
      },
      {
        name: 'position',
        label: 'Position',
        type: 'number',
        required: true,
        min: 1,
        admin: {
          position: 'sidebar',
          step: 1,
          description: 'The order within its type. Position 1 shows as 01.',
        },
      },
      { name: 'tag', label: 'Tag', type: 'text', required: true, admin: { condition: hasPage } },
      { name: 'description', label: 'Description', type: 'textarea', required: true, admin: { condition: hasPage } },
      {
        name: 'image',
        label: 'Picture',
        type: 'upload',
        relationTo: 'media',
        admin: { condition: hasPage, description: 'A main service needs one.' },
        validate: neededForMain,
        filterOptions: notInBin,
      },
      // REQ-072: the phone and tablet pictures that `pictures()` adds elsewhere.
      ...pictures('image', 'Picture')
        .slice(1)
        .map((field) => ({ ...field, admin: { ...field.admin, condition: hasPage } }) as Field),
      {
        name: 'keyFeatures',
        label: "What's included",
        labels: { singular: 'Line', plural: 'Lines' },
        type: 'array',
        required: true,
        minRows: 1,
        admin: { condition: hasPage },
        fields: [{ name: 'text', label: 'Text', type: 'text', required: true }],
      },
      {
        // REQ-078 (ADR-0029 Q28): the "Service Overview" box. No rows, no box.
        name: 'overview',
        label: 'Service Overview',
        labels: { singular: 'Row', plural: 'Rows' },
        type: 'array',
        admin: { condition: hasPage, description: 'For example "Estimated Turnaround: 3 - 5 Business Days". Leave it empty to hide the box.' },
        fields: [
          { name: 'label', label: 'Label', type: 'text', required: true },
          { name: 'value', label: 'Value', type: 'text', required: true },
          { name: 'highlight', label: 'Show the value as a badge', type: 'checkbox', defaultValue: false },
        ],
      },
      {
        name: 'steps',
        label: 'Steps',
        labels: { singular: 'Step', plural: 'Steps' },
        type: 'array',
        required: true,
        minRows: 1,
        admin: { condition: hasPage, description: 'They are numbered for you.' },
        fields: [
          { name: 'title', label: 'Title', type: 'text', required: true },
          { name: 'description', label: 'Description', type: 'textarea', required: true },
        ],
      },
      {
        // REQ-011 (#168, ADR-0029 Q57): an offer holds its own price card. The home page only picks offers.
        name: 'card',
        label: 'Price card',
        type: 'group',
        admin: {
          condition: (data) => data?.type === 'offer',
          description: 'Fill this in to show the offer as a price card on the home page. Leave the price empty if it has no card.',
        },
        fields: [
          { name: 'price', label: 'Price in AED', type: 'number', min: 0 },
          { name: 'priceLabel', label: 'Words before the price', type: 'text', validate: neededWithPrice('the words before the price'), admin: { description: 'For example: Starting at.' } },
          { name: 'tagline', label: 'Line under the title', type: 'text', validate: neededWithPrice('a line under the title') },
          { name: 'icon', label: 'Icon', type: 'select', options: ICONS, validate: neededWithPrice('an icon') },
          {
            name: 'features',
            label: "What's included",
            labels: { singular: 'Line', plural: 'Lines' },
            type: 'array',
            validate: neededWithPrice("at least one line of what's included"),
            fields: [{ name: 'text', label: 'Text', type: 'text', required: true }],
          },
          { name: 'badge', label: 'Badge', type: 'text', admin: { description: 'Optional. For example: BEST VALUE.' } },
          { name: 'popular', label: 'Highlight as most popular', type: 'checkbox', defaultValue: false },
        ],
      },
      seo({ title: ['title'], description: 'description', path: '/services/{webName}' }, hasPage),
    ],
  },
  { onlyAdminsUnpublish: true },
), '/services')
