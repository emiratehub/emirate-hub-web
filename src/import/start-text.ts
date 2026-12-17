/**
 * REQ-066 (ADR-0029 Q41): today's wording, which the website kept in its code. The import puts it
 * into the "Site text" page, so the site reads the same; the website itself holds none of it.
 */
export const SITE_TEXT = {
  header: {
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
    text: "We'd like to use cookies from Google and Meta to count visits and improve our adverts. Nothing is used until you choose.",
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
  },
  screenReader: { breadcrumb: 'Breadcrumb' },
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
  mapNote: 'The map comes from Google, which may set its own cookies when it loads.',
  showMap: 'Show map',
}
