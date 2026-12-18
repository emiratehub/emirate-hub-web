import type { Field, GlobalConfig, GroupField } from 'payload'

import { isStaff, publicPageOrStaff } from '../access'
import { line, lines } from '../fields/text'
import { pageWithDrafts } from '../publishing'

const group = (name: string, label: string, fields: Field[]): GroupField => ({ name, label, type: 'group', fields })

/**
 * REQ-066 (ADR-0029 Q6, Q49): the words every page shares, so the code holds none. Editors and
 * admins change them, with drafts and preview like the other pages.
 */
export const siteText: GlobalConfig = pageWithDrafts({
  slug: 'site-text',
  label: 'Site text',
  admin: { group: 'Pages', description: 'Words used on every page: buttons, the cookie banner, the enquiry form and more.' },
  access: { read: publicPageOrStaff, update: isStaff },
  fields: [
    group('header', 'Header', [
      line('openMenu', 'Open menu button', { help: 'Read out by screen readers.' }),
      line('closeMenu', 'Close menu button', { help: 'Read out by screen readers.' }),
      line('quickContact', 'Quick contact buttons, as a group', { help: 'Read out by screen readers.' }),
      line('whatsApp', 'WhatsApp button'),
      line('whatsAppHelp', 'WhatsApp button, read out', { help: 'Read out by screen readers.' }),
      line('call', 'Call button', { help: 'The phone number follows it.' }),
    ]),
    group('footer', 'Footer', [
      line('headOffice', 'Address heading'),
      line('mapLink', 'Map link'),
      line('quickLinks', 'Quick links heading'),
      line('services', 'Services heading'),
      line('hours', 'Opening hours heading'),
      line('closed', 'Word for a closed day'),
      line('legal', 'Legal pages heading'),
      line('social', 'Social links heading'),
      line('instagram', 'Instagram link', { help: 'Read out by screen readers.' }),
      line('youtube', 'YouTube link', { help: 'Read out by screen readers.' }),
      line('linkedin', 'LinkedIn link', { help: 'Read out by screen readers.' }),
      line('facebook', 'Facebook link', { help: 'Read out by screen readers.' }),
      line('twitter', 'X link', { help: 'Read out by screen readers.' }),
    ]),
    group('cookieBanner', 'Cookie banner', [
      line('title', 'Heading'),
      lines('text', 'Question'),
      line('reject', 'Reject button'),
      line('accept', 'Accept button'),
      line('settings', 'Cookie settings link', { help: 'In the footer, to change the answer later.' }),
    ]),
    group('enquiryForm', 'Enquiry form', [
      lines('intro', 'Text above the form', { optional: true, help: 'Where a page has no text of its own.' }),
      line('service', 'Service list, read out', { help: 'Read out by screen readers.' }),
      line('chooseService', 'Service list, before a choice'),
      line('otherBusiness', 'Choice for anything else'),
      line('name', 'Name box'),
      line('email', 'Email box'),
      line('countryCode', 'Country code button, read out', { help: 'Read out by screen readers. The code follows it.' }),
      line('countrySearch', 'Country search box'),
      line('noCountry', 'When no country matches'),
      line('request', 'Request box'),
      line('notRobot', 'Tick box'),
      line('submit', 'Send button'),
      line('submitting', 'Send button while sending'),
      lines('success', 'After sending'),
      lines('failed', 'When sending failed'),
      // #198 (ADR-0029 Q81): what the form says for each reason sending fails.
      group('problems', 'When sending fails, by reason', [
        lines('retry', "When we can't take it right now"),
        lines('tooMany', 'When sent too often'),
        lines('duplicate', 'When it was already sent'),
        lines('badService', "When the service isn't on the list"),
        lines('serviceNeeded', 'When no service is chosen'),
        lines('emailNeeded', 'When the email is missing'),
        lines('badEmail', 'When the email is wrong'),
        lines('phoneLong', 'When the phone number is too long'),
        lines('messageLong', 'When the request is too long'),
        lines('nameLong', 'When the name is too long'),
      ]),
    ]),
    // #186 (ADR-0029 Q73): named for what it is.
    group('screenReader', 'Breadcrumb (the path at the top of a page)', [
      line('breadcrumb', 'The path to a page, read out', { help: 'Read out by screen readers for the "Home / Services / …" line at the top of a page.' }),
      line('home', 'Home in the path'),
      line('services', 'Services in the path'),
      line('blog', 'Blog in the path'),
      line('about', 'About in the path'),
    ]),
    // #198 (ADR-0029 Q78): read out by screen readers, and shown when hovering the map buttons.
    group('readOut', 'Map buttons and loading', [
      line('zoomIn', 'Map: zoom in button', { help: 'Read out, and shown when hovering.' }),
      line('zoomOut', 'Map: zoom out button', { help: 'Read out, and shown when hovering.' }),
      line('resetZoom', 'Map: reset zoom button', { help: 'Read out, and shown when hovering.' }),
      line('loading', 'While a page loads', { help: 'Read out by screen readers.' }),
    ]),
    // #198 (ADR-0029 Q78): read out by screen readers, and shown when hovering the map buttons.
    group('readOut', 'Map buttons and loading', [
      line('zoomIn', 'Map: zoom in button', { help: 'Read out, and shown when hovering.' }),
      line('zoomOut', 'Map: zoom out button', { help: 'Read out, and shown when hovering.' }),
      line('resetZoom', 'Map: reset zoom button', { help: 'Read out, and shown when hovering.' }),
      line('loading', 'While a page loads', { help: 'Read out by screen readers.' }),
    ]),
    group('notFound', 'Page not found', [
      line('badge', 'Small heading'),
      line('titleStart', 'Heading, first part'),
      line('titleEnd', 'Heading, coloured part'),
      lines('text', 'Text'),
      line('home', 'Home button'),
      line('services', 'Services button'),
      line('help', 'Help question'),
      line('helpLink', 'Help link'),
    ]),
  ],
})
