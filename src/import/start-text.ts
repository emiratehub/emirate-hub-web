/**
 * REQ-066 (ADR-0029 Q41): today's wording, which the website kept in its code. The import puts it
 * into the "Site text" page, so the site reads the same; the website itself holds none of it.
 */
export const SITE_TEXT = {
  header: {
    skipLink: 'Skip to content',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    quickContact: 'Quick contact',
    whatsApp: 'WhatsApp',
    whatsAppHelp: 'Chat on WhatsApp',
    call: 'Call',
  },
  footer: {
    headOffice: 'Head Office',
    mapLink: 'View on Google Maps',
    quickLinks: 'Quick Links',
    services: 'Core Services',
    hours: 'Working Hours',
    closed: 'Closed',
    legal: 'Legal',
    social: 'Connect with us:',
    instagram: 'Instagram',
    youtube: 'YouTube',
    linkedin: 'LinkedIn',
    facebook: 'Facebook',
    twitter: 'X Twitter',
  },
  cookieBanner: {
    title: 'Cookies',
    text: "We'd like to use cookies from Google and Meta to count visits and improve our adverts. Nothing is used until you choose, except the Google map on the About page.",
    reject: 'Reject',
    accept: 'Accept',
    settings: 'Cookie settings',
  },
  enquiryForm: {
    intro: 'Let us know how we can help! Fill out our contact form and we will get back to you as soon as possible.',
    service: 'Service',
    chooseService: 'Select Service',
    otherBusiness: 'Other Business',
    name: 'Name',
    email: 'Email Address',
    countryCode: 'Country code',
    countrySearch: 'Search country or code...',
    noCountry: 'No matching country found',
    request: 'Your Request',
    notRobot: "I'm not a robot.",
    submit: 'Submit',
    submitting: 'Submitting...',
    success: 'Thank you! Your inquiry has been received. Our team will get back to you shortly.',
    failed: 'Something went wrong. Please check your details and try again.',
    problems: {
      retry: 'Unable to process your request right now. Please try again later.',
      tooMany: 'Too many requests. Please wait a moment and try again.',
      duplicate: 'You have already submitted an inquiry with these details.',
      badService: 'Please select a valid service from the list and try again.',
      serviceNeeded: 'Please select a service.',
      emailNeeded: 'Email address is required.',
      badEmail: 'Please enter a valid email address.',
      phoneLong: 'Please enter a shorter phone number.',
      messageLong: 'Your message is too long. Please shorten it and try again.',
      nameLong: 'Please use a shorter name.',
    },
  },
  screenReader: { breadcrumb: 'Breadcrumb', home: 'Home', services: 'Services', blog: 'Blog', about: 'About Us' },
  readOut: { zoomIn: 'Zoom in', zoomOut: 'Zoom out', resetZoom: 'Reset zoom', loading: 'Loading' },
  notFound: {
    badge: 'ERROR 404 • PAGE NOT FOUND',
    titleStart: "Looks Like You've",
    titleEnd: 'Ventured Off Course.',
    text: 'The page you are looking for might have been moved, renamed, or is temporarily unavailable. Let us guide you back to setting up and growing your business in the UAE.',
    home: 'Back to Home',
    services: 'Explore Services',
    help: 'Need immediate assistance?',
    helpLink: 'Contact our setup advisors',
  },
}

/** REQ-066 (Q41): today's wording on the Home page that the code held. */
export const HOME_TEXT = {
  swipeHint: 'Swipe to explore UAE',
  currency: 'AED',
  dotLabel: 'Go to service',
  previous: 'Previous Testimonial',
  next: 'Next Testimonial',
}

/** REQ-066 (Q41): today's wording on the About page that the code held. */
export const ABOUT_TEXT = {
  mapNote: 'The map comes from Google, which may set its own cookies.',
}

/** REQ-066 (Q41): today's wording on the services list and service pages that the code held. */
export const SERVICE_WORDS = {
  enquireButton: 'ENQUIRE NOW',
  detailsButton: 'VIEW DETAILS',
  backLink: 'Back to All Services',
  pictureLabel: 'Service',
  includedLabel: 'Included Features',
  stepsHeading: 'How It Works',
  stepsText: 'Our clear, streamlined 3-step execution process for guaranteed turnaround.',
  overviewHeading: 'Service Overview',
  consultNote: 'Free 1-on-1 strategic consultation included',
  helpBadge: 'EXPERT ASSISTANCE',
  helpTitle: 'Have specific questions?',
  helpText: 'Our Dubai-based corporate specialists are ready to guide you through licenses, visas, and banking setups.',
  helpButton: 'Speak with an advisor',
  moreBadge: 'MORE SOLUTIONS',
  moreHeading: 'Explore Other Corporate Services',
  allServices: 'View All Services',
  detailsLink: 'View Service Details',
}

/** #198 (Q78): the services page questions' search words, which the code held. */
export const QUESTION_SEARCH_WORDS = {
  noMatch: 'No matching questions found for',
  clearSearch: 'Clear Search',
}

/** REQ-066 (Q41): today's wording on the blog list and posts that the code held. */
export const BLOG_WORDS = {
  allTopics: 'All Articles',
  minRead: 'min read',
  showAll: 'Show All Articles',
  featured: 'Featured Story',
  readArticle: 'Read Article',
  noPosts: 'No posts yet.',
  noMatchTitle: 'No Articles Found',
  noMatchText: "We couldn't find any articles matching your search query or selected category filter.",
  resetFilters: 'Reset Filters',
  foundBefore: 'Found',
  foundOne: 'article matching',
  foundMany: 'articles matching',
  shareArticle: 'Share Article',
  copyLink: 'Copy link',
  linkCopied: 'Link Copied!',
  copiedNotice: 'Article link copied to clipboard!',
  shareThis: 'Share this article',
  shareLinkedIn: 'Share on LinkedIn',
  shareX: 'Share on X',
  takeaways: 'Executive Advisory Takeaways',
  aboutAuthor: 'About the Author',
  backLink: 'Back to All Articles',
  helpBadge: 'Need Advisory Assistance?',
  helpTitle: 'Speak with Our Corporate Advisors',
  helpText: 'Receive customized structuring guidance on UAE setup, VAT registrations, corporate tax, and trade licenses.',
  helpPoint1: '100% FTA & Ministry Compliant',
  helpPoint2: '3-5 Business Days Fast Turnaround',
  helpPoint3: 'Dedicated Relationship Manager',
  helpButton: 'Book Free Consultation',
  contents: 'Table of Contents',
  topicsHeading: 'Related Topics',
  moreBadge: 'More Insights',
  moreHeading: 'Related Corporate Guides',
  allArticles: 'View All Articles',
}
