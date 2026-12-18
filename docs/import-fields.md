# Where each Sanity field goes

Made from `src/import/fields.ts` by `npm run import:fields`. Don't edit it by hand.
The import stops if Sanity has a field that isn't listed here (REQ-020, ADR-0025).

## emirateHomeHero

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `home.hero.shown` | |
| `heading.prefix` | `home.hero.before` | |
| `heading.highlightedText` | `home.hero.highlight` | |
| `heading.highlightedBoldKeyword` | `home.hero.highlightBold` | |
| `subheading` | `home.hero.subheading` | |
| `description` | `home.hero.text` | |
| `backgroundImages` | `home.hero.images` | |
| `backgroundImage` | | The site shows the list of pictures whenever it has one, as it does |
| `buttonText` | `home.hero.buttonText` | |
| `serviceSlug` | `home.hero.service` | |
| `buttonHref` | | Always goes to the enquiry form, so the address is fixed |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `buttonBackgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `buttonTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `descriptionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `headingColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `highlightColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `subheadingColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateHomePricing

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `home.pricing.shown` | |
| `badge` | `home.pricing.badge` | |
| `title` | `home.pricing.title` | |
| `highlightedTitle` | `home.pricing.highlight` | |
| `description` | `home.pricing.text` | |
| `cards[].title` | `services.title` | |
| `cards[].tagline` | `services.card.tagline` | |
| `cards[].badge` | `services.card.badge` | |
| `cards[].icon` | `services.card.icon` | |
| `cards[].startingAt` | `services.card.priceLabel` | |
| `cards[].price` | `services.card.price` | |
| `cards[].currency` | | Prices are in AED, as every card says today |
| `cards[].features` | `services.card.features[].text` | |
| `cards[].isPopular` | `services.card.popular` | |
| `cards[].featuresHeading` | `home.pricing.featuresHeading` | |
| `cards[].buttonText` | `home.pricing.buttonText` | |
| `cards[].buttonHref` | | Always goes to the enquiry form, so the address is fixed |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `descriptionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `highlightColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `highlightedCardColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `highlightedCardTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cards[].buttonBackgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cards[].buttonBorderColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cards[].buttonTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cards[].cardBackgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cards[].cardTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cards[].cardTitleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cards[].featuresTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cards[].priceColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateHomeServices

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `home.services.shown` | |
| `badge` | `home.services.badge` | |
| `titlePrefix` | `home.services.before` | |
| `highlightedTitle` | `home.services.highlight` | |
| `titleSuffix` | `home.services.after` | |
| `description` | `home.services.text` | |
| `services[].slug` | `home.services.services` | |
| `services[].buttonText` | `home.services.cardButtonText` | |
| `services[].title` | | The card shows the service's own text and picture (REQ-011) |
| `services[].description` | | The card shows the service's own text and picture (REQ-011) |
| `services[].image` | | The card shows the service's own text and picture (REQ-011) |
| `services[].tag` | | The card shows the service's own text and picture (REQ-011) |
| `services[].number` | | The order of the list is kept instead |
| `services[].active` | | All three are shown today. Remove a service from the list to hide it |
| `viewAllButtonText` | `home.services.buttonText` | |
| `viewAllButtonHref` | | Always the Services page |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `descriptionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `highlightColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `services[].cardTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `services[].cardTitleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateHomeContact

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `home.contact.shown` | |
| `badge` | `home.contact.badge` | |
| `titlePrefix` | `home.contact.title` | |
| `highlightedTitle` | `home.contact.highlight` | |
| `description` | `home.contact.text` | |
| `formTitle` | `home.contact.formTitle` | |
| `formDescription` | `home.contact.formText` | |
| `advisorImage` | `home.contact.picture` | |
| `advisorStatusText` | `home.contact.statusText` | |
| `advisorCalloutText` | `home.contact.calloutText` | |
| `confidentialityText` | `home.contact.privacyText` | |
| `responseTimeText` | `home.contact.responseText` | |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `descriptionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `formBackgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `formTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `formTitleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `highlightColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `submitButtonBackgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `submitButtonTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateHomeTestimonials

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `home.testimonials.shown` | |
| `title` | `home.testimonials.title` | |
| `description` | `home.testimonials.text` | |
| `buttonText` | `home.testimonials.buttonText` | |
| `buttonHref` | | Always goes to the enquiry form, so the address is fixed |
| `testimonials[].name` | `testimonials.name` | |
| `testimonials[].role` | `testimonials.role` | |
| `testimonials[].company` | `testimonials.company` | |
| `testimonials[].quote` | `testimonials.quote` | |
| `testimonials[].image` | `testimonials.picture` | |
| `testimonials[].rating` | `testimonials.rating` | |
| `testimonials[].leftPercent` | `testimonials.place.fromLeft` | |
| `testimonials[].topPercent` | `testimonials.place.fromTop` | |
| `testimonials[].active` | `testimonials._status` | |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `descriptionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateHomeBlogSection

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `home.blog.shown` | |
| `title` | `home.blog.title` | |
| `subtitle` | `home.blog.subtitle` | |
| `viewAllText` | `home.blog.buttonText` | |
| `viewAllHref` | | Always the Blog page |
| `titleHref` | | Always the Blog page |
| `blogs[].id` | `posts.webName` | |
| `blogs[].title` | `posts.title` | |
| `blogs[].excerpt` | `posts.excerpt` | |
| `blogs[].image` | `posts.image` | |
| `blogs[].active` | | They become drafts, which visitors never see (ADR-0025 R6) |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `buttonArrowColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `buttonColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `buttonHoverTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `buttonTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cardTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cardTitleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `subtitleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateHomeFaq

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `home.faq.shown` | |
| `title` | `home.faq.title` | |
| `subtitle` | `home.faq.subtitle` | |
| `image` | | The home questions took the Services page look, which has no picture (#192) |
| `faqs[].question` | `home.faq.questions[].question` | |
| `faqs[].answer` | `home.faq.questions[].answer` | |
| `answerColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `questionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `subtitleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateAboutHero

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `about.hero.shown` | |
| `title` | `about.hero.title` | |
| `highlightedTitle` | `about.hero.highlight` | |
| `bottomDescription` | `about.hero.text` | |
| `centerCard.title` | `about.hero.cardTitle` | |
| `centerCard.description` | `about.hero.cardText` | |
| `centerCard.badgeIcon` | | Fixed by the website code, not something editors change |
| `images.topLeft` | `about.hero.topLeft` | |
| `images.bottomLeft` | `about.hero.bottomLeft` | |
| `images.topRight` | `about.hero.topRight` | |
| `images.bottomRight` | `about.hero.bottomRight` | |
| `breadcrumb.label` | | Made from the page itself |
| `breadcrumb.parentHref` | | Made from the page itself |
| `breadcrumb.parentLabel` | | Made from the page itself |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cardBackgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cardTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cardTitleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `descriptionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `highlightColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateAboutVision

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `about.vision.shown` | |
| `header.title` | `about.vision.title` | |
| `header.subtitle` | `about.vision.subtitle` | |
| `vision.title` | `about.vision.visionTitle` | |
| `vision.description` | `about.vision.visionText` | |
| `mission.title` | `about.vision.missionTitle` | |
| `mission.description` | `about.vision.missionText` | |
| `images.column1` | `about.vision.first` | |
| `images.column2` | `about.vision.second` | |
| `images.column3` | `about.vision.third` | |
| `images.column4` | `about.vision.fourth` | |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cardTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cardTitleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `subtitleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateAboutLocation

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `about.location.shown` | |
| `badge` | `about.location.badge` | |
| `header.titlePrefix` | `about.location.title` | |
| `header.highlight` | `about.location.highlight` | |
| `header.description` | `about.location.text` | |
| `buttonText` | `about.location.buttonText` | |
| `cards.headOffice.badge` | `about.location.addressLabel` | |
| `cards.workingHours.badge` | `about.location.hoursLabel` | |
| `cards.accessibility.badge` | `about.location.accessLabel` | |
| `cards.accessibility.title` | `about.location.accessTitle` | |
| `cards.accessibility.description` | `about.location.accessText` | |
| `cards.headOffice.unit` | `company-details.address.unit` | |
| `cards.headOffice.building` | `company-details.address.building` | |
| `cards.headOffice.location` | | The area and the country together, which Company details keeps apart |
| `cards.workingHours.schedule[].days` | `company-details.hours[].days` | |
| `cards.workingHours.schedule[].hours` | `company-details.hours[].opens` | |
| `cards.workingHours.schedule[].isClosed` | `company-details.hours[].closed` | |
| `googleMapsUrl` | `company-details.mapLink` | |
| `mapEmbedUrl` | `company-details.mapPlace` | |
| `defaultZoom` | | Fixed by the website code, not something editors change |
| `minZoom` | | Fixed by the website code, not something editors change |
| `maxZoom` | | Fixed by the website code, not something editors change |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cardBackgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cardTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `cardTitleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `descriptionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `highlightColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateServicesHero

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `services-page.hero.shown` | |
| `title` | `services-page.hero.title` | |
| `highlightedTitle` | `services-page.hero.highlight` | |
| `subheading` | `services-page.hero.subheading` | |
| `description` | `services-page.hero.text` | |
| `buttonText` | `services-page.hero.buttonText` | |
| `backgroundImage` | `services-page.hero.picture` | |
| `buttonHref` | | Always goes to the enquiry form, so the address is fixed |
| `breadcrumb.label` | | Made from the page itself |
| `breadcrumb.parentHref` | | Made from the page itself |
| `breadcrumb.parentLabel` | | Made from the page itself |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `descriptionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `highlightColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `subheadingColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateCorporateService

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `services._status` | |
| `title` | `services.title` | |
| `slug` | `services.webName` | |
| `number` | `services.position` | |
| `tag` | `services.tag` | |
| `description` | `services.description` | |
| `image` | `services.image` | |
| `keyFeatures` | `services.keyFeatures[].text` | |
| `timeline` | `services.overview[].value` | |
| `jurisdiction` | `services.overview[].value` | |
| `steps[].title` | `services.steps[].title` | |
| `steps[].description` | `services.steps[].description` | |
| `steps[].step` | | The order of the list is kept instead |
| `serviceType` | | The website treats both kinds the same, so all are main services (ADR-0025 R8) |
| `featuresHeading` | `services-page.words.mainFeaturesHeading` | |
| `buttonText` | `services-page.words.mainButtonText` | |
| `buttonHref` | | Always goes to the enquiry form, so the address is fixed |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `buttonBackgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `buttonTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `descriptionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `featuresTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `tagColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateAdditionalServicesSection

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `services-page.additional.shown` | |
| `sectionHeader.badge` | `services-page.additional.badge` | |
| `sectionHeader.titlePrefix` | `services-page.additional.title` | |
| `sectionHeader.highlightedTitle` | `services-page.additional.highlight` | |
| `sectionHeader.description` | `services-page.additional.text` | |
| `services[].id` | `services.webName` | |
| `services[].title` | `services.title` | |
| `services[].badge` | `services.tag` | |
| `services[].description` | `services.description` | |
| `services[].number` | `services.position` | |
| `services[].features` | `services.keyFeatures[].text` | |
| `services[].active` | `services._status` | |
| `services[].featuresHeading` | `services-page.words.additionalFeaturesHeading` | |
| `services[].buttonText` | `services-page.words.additionalButtonText` | |
| `services[].buttonHref` | | Always goes to the enquiry form, so the address is fixed |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `descriptionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `highlightColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateServicesFaq

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `services-page.faq.shown` | |
| `sectionHeader.badge` | `services-page.faq.badge` | |
| `sectionHeader.titlePrefix` | `services-page.faq.title` | |
| `sectionHeader.highlightedTitle` | `services-page.faq.highlight` | |
| `sectionHeader.description` | `services-page.faq.text` | |
| `sectionHeader.searchPlaceholder` | `services-page.faq.searchHint` | |
| `items[].category` | `services-page.faq.questions[].category` | |
| `items[].question` | `services-page.faq.questions[].question` | |
| `items[].answer` | `services-page.faq.questions[].answer` | |
| `items[].number` | | The order of the list is kept instead |
| `helpBox.title` | `services-page.faq.helpTitle` | |
| `helpBox.description` | `services-page.faq.helpText` | |
| `helpBox.buttonText` | `services-page.faq.helpButtonText` | |
| `helpBox.whatsappText` | `services-page.faq.helpWhatsappText` | |
| `helpBox.active` | | Shown today, and always shown with its section |
| `helpBox.buttonHref` | | Always goes to the enquiry form, so the address is fixed |
| `helpBox.whatsappHref` | | Made from the WhatsApp number in Company details |
| `answerColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `descriptionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `highlightColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `questionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateServicesCta

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `services-page.banner.shown` | |
| `tag` | `services-page.banner.badge` | |
| `title` | `services-page.banner.title` | |
| `description` | `services-page.banner.text` | |
| `buttonText` | `services-page.banner.buttonText` | |
| `buttonHref` | | Always goes to the enquiry form, so the address is fixed |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `descriptionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `tagColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateBlogHero

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `active` | `blog-page.hero.shown` | |
| `badge` | `blog-page.hero.badge` | |
| `title` | `blog-page.hero.title` | |
| `highlightedTitle` | `blog-page.hero.highlight` | |
| `subtitle` | `blog-page.hero.subtitle` | |
| `description` | `blog-page.hero.text` | |
| `stats[].value` | `blog-page.hero.stats[].value` | |
| `stats[].label` | `blog-page.hero.stats[].label` | |
| `breadcrumb.label` | | Made from the page itself |
| `breadcrumb.parentHref` | | Made from the page itself |
| `breadcrumb.parentLabel` | | Made from the page itself |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `descriptionColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `highlightColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `subtitleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `titleColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateBlogSettings

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `categories[].id` | `categories.webName` | |
| `categories[].label` | `categories.title` | |
| `active` | | The filters show whenever there are posts |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateContactConfig

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `options` | | The form lists the published services instead (Phase 4) |
| `options[].label` | | The form lists the published services instead (Phase 4) |
| `options[].value` | | The form lists the published services instead (Phase 4) |
| `selectPlaceholder` | | Fixed by the website code, not something editors change |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateNavbar

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `logo` | `brand.logo` | |
| `logoAlt` | | It said "emirate-logo", so the logo gets a better description (ADR-0025 R7) |
| `navLinks[].name` | `header-footer.menu[].label` | |
| `navLinks[].href` | `header-footer.menu[].page` | |
| `ctaText` | | Never shown on the website, not even on the live site (#180) |
| `ctaHref` | | Always goes to the enquiry form, so the address is fixed |
| `phone` | | Entered once in Company details |
| `whatsappUrl` | `company-details.whatsapp` | |
| `activeLinkColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `linkColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `mobileIconColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `phoneColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateFooter

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `logo` | `brand.footerLogo` | |
| `description` | `header-footer.footerText` | |
| `copyrightText` | `header-footer.copyright` | |
| `quickLinks[].name` | `header-footer.quickLinks[].label` | |
| `quickLinks[].href` | `header-footer.quickLinks[].page` | |
| `coreServices[].href` | `header-footer.footerServices` | |
| `coreServices[].name` | | The card shows the service's own text and picture (REQ-011) |
| `email` | `company-details.email` | |
| `phone` | `company-details.phone` | |
| `headOffice.title` | | Fixed by the website code, not something editors change |
| `headOffice.unit` | | Entered once in Company details |
| `headOffice.location` | | Entered once in Company details |
| `headOffice.mapsUrl` | | Entered once in Company details |
| `workingHours` | | Entered once in Company details |
| `backgroundColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `contactIconColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `contactTextColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `copyrightColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `headingColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `linkColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `officeCardBg` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `socialIconColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |
| `textColor` | | Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4) |

## emirateGlobalSeo

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `siteName` | `company-details.name` | |
| `defaultSeoTitle` | `search-tracking.defaultTitle` | |
| `defaultMetaDescription` | `search-tracking.defaultDescription` | |
| `defaultOgImageAlt` | | There is no default sharing picture to describe |
| `gtmEnabled` | `search-tracking.tagManager.on` | |
| `gtmContainerId` | `search-tracking.tagManager.code` | |
| `gaEnabled` | `search-tracking.analytics.on` | |
| `gaMeasurementId` | `search-tracking.analytics.code` | |
| `gaAnonymizeIp` | | Google Analytics 4 always does this |
| `organizationName` | `company-details.legalName` | |
| `organizationDescription` | `company-details.about` | |
| `supportEmail` | | ADR-0025 R1: visitors see the footer's email |
| `supportPhone` | | Entered once in Company details |
| `addressStreet` | | Entered once in Company details |
| `addressLocality` | `company-details.address.area` | |
| `addressCountry` | `company-details.address.country` | |
| `googleMapsUrl` | | Entered once in Company details |
| `workingHours` | | Entered once in Company details |
| `socialLinks[].platform` | `company-details.social[].platform` | |
| `socialLinks[].url` | `company-details.social[].link` | |
| `siteUrl` | | Set where the site runs (SITE_URL) |
| `locale` | | Fixed by the website code, not something editors change |
| `titleSeparator` | | Fixed by the website code, not something editors change |
| `twitterCardType` | | Fixed by the website code, not something editors change |
| `disallowedPaths` | `search-tracking.keepOut[].address` | |
| `defaultKeywords` | | Search engines ignore keywords (ADR-0024 Q12) |

## leadStatus

| Sanity field | Goes to | Or dropped, because |
|---|---|---|
| `title` | `lead-statuses.title` | |
| `slug` | `lead-statuses.webName` | |
| `order` | `lead-statuses.position` | |
| `outcome` | `lead-statuses.outcome` | |
| `isDefault` | `lead-statuses.isDefault` | |
| `isActive` | `lead-statuses.isActive` | |
| `color` | `lead-statuses.colours.main` | |
| `bgColor` | `lead-statuses.colours.background` | |
| `borderColor` | `lead-statuses.colours.border` | |
| `textColor` | `lead-statuses.colours.text` | |

## sanity.imageAsset

Dropped: Payload reads these details again from the copied file.

## dashboardConfig

Dropped: Left over from a template. Neither the website nor the CRM reads it.

## themeSettings

Dropped: Left over from a template. Neither the website nor the CRM reads it.

## footer

Dropped: Left over from a template. Neither the website nor the CRM reads it.

## siteSettings

Dropped: Left over from a template. Neither the website nor the CRM reads it.

## service

Dropped: Left over from a template. Neither the website nor the CRM reads it. It holds one test item, "test on".
