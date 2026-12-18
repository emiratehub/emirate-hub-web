import type { About, CompanyDetail, SiteText } from '../../payload-types'
import type { AboutHeroData } from '../../types/about/aboutHero'
import type { LocationData } from '../../types/about/location'
import type { VisionData } from '../../types/about/vision'
import { shown, text } from './shape'
import { pictureOf, screensOf } from './site'

/** #199: the breadcrumb's words, from Site text. */
type Path = SiteText['screenReader']

const image = (doc: object | null | undefined, name: string) => screensOf(doc, name)
const joined = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(', ')

/** The About page's sections, shaped for its components. A section that is switched off is null. */
/** `closed`: Site text's word for a closed day (REQ-066). */
export const aboutSections = (about: About, company: CompanyDetail | null, closed = '', path: Partial<Path> = {}) => {
  const { hero, vision, location } = about
  return {
    hero: shown(hero)
      ? ({
          active: true,
          breadcrumb: { parentLabel: text(path.home), parentHref: '/', label: text(path.about) },
          title: text(hero.title),
          highlightedTitle: text(hero.highlight),
          bottomDescription: text(hero.text),
          centerCard: { title: text(hero.cardTitle), description: text(hero.cardText) },
          images: { topLeft: image(hero, 'topLeft'), bottomLeft: image(hero, 'bottomLeft'), topRight: image(hero, 'topRight'), bottomRight: image(hero, 'bottomRight') },
        } satisfies AboutHeroData)
      : null,
    vision: shown(vision)
      ? ({
          active: true,
          header: { title: text(vision.title), subtitle: text(vision.subtitle) },
          vision: { title: text(vision.visionTitle), description: text(vision.visionText) },
          mission: { title: text(vision.missionTitle), description: text(vision.missionText) },
          images: { column1: image(vision, 'first'), column2: image(vision, 'second'), column3: image(vision, 'third'), column4: image(vision, 'fourth') },
        } satisfies VisionData)
      : null,
    // The office card and map need Company details; without them the section is left out.
    location:
      shown(location) && company
        ? ({
            active: true,
            badge: text(location.badge),
            header: { titlePrefix: text(location.title), highlight: text(location.highlight), description: text(location.text) },
            googleMapsUrl: company.mapLink,
            mapEmbedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(company.mapPlace)}&z={zoom}&output=embed`,
            defaultZoom: 16,
            minZoom: 12,
            maxZoom: 19,
            buttonText: text(location.buttonText),
            mapNote: text(location.mapNote),
            showMap: text(location.showMap),
            mapPicture: pictureOf(company.mapPicture),
            cards: {
              headOffice: { badge: text(location.addressLabel), unit: company.address.unit, building: company.address.building, location: joined(company.address.area, company.address.country) },
              accessibility: { badge: text(location.accessLabel), title: text(location.accessTitle), description: text(location.accessText) },
              workingHours: {
                badge: text(location.hoursLabel),
                schedule: company.hours.map((line) =>
                  line.closed ? { days: line.days, hours: closed, isClosed: true } : { days: line.days, hours: `${line.opens} – ${line.closes}` },
                ),
              },
            },
          } satisfies LocationData)
        : null,
  }
}
