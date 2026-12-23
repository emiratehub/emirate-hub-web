# Requirements

Each requirement has a permanent ID that is never reused.

**Status:** `Proposed` → `Accepted` (by the owner) → `Done` (merged, with its proof), or `Parked` / `Dropped`.
**Source for all requirements below:** the owner, 14 December 2026, [spec](spec.md) section 6. New ones name their own source.

| ID | Requirement | Source | Phase | Status |
|---|---|---|---|---|
| REQ-001 | Admins and editors can sign in to Payload with their own account | Spec | 1 | Done |
| REQ-002 | Admins can do everything. Editors can write and publish pages, services, posts, testimonials, legal pages and images, and nothing else | Spec | 2 | Done |
| REQ-003 | Only admins can manage users, lead statuses, brand colours, and search and tracking settings | Spec | 2 | Done |
| REQ-004 | Only admins can delete a service or change its web name | Spec | 2 | Done |
| REQ-005 | The last admin can't be deleted or turned into an editor | Spec | 1 | Done |
| REQ-006 | Content can be saved as a draft, and the public never sees drafts | Spec | 2 | Done |
| REQ-007 | Editors can preview a draft on the real page design | Spec | 4 | Done |
| REQ-008 | Earlier versions can be viewed and restored | Spec | 2 | Done |
| REQ-009 | Sections can be switched on or off, but not reordered | Spec | 2 | Done |
| REQ-010 | Publishing shows on the website without a release or a wait | Spec | 4 | Done |
| REQ-011 | Service details are entered once and used everywhere | Spec | 2 | Done |
| REQ-012 | Changing a brand colour updates the whole website, and a warning appears if text would be hard to read | Spec | 4 | Done |
| REQ-013 | Images need alt text | Spec | 1 | Done |
| REQ-014 | Privacy Policy and Terms are real, editable pages, linked from the footer | Spec | 4 | Done |
| REQ-015 | No page content is kept in the code. If Payload is down, visitors see the saved copy of the last published content | Spec; changed by the owner, 17 December 2026 (#114) | 4B | Done |
| REQ-020 | Every Sanity field is imported or listed as dropped with a reason | Spec | 3 | Done |
| REQ-021 | The import can be repeated without creating duplicates | Spec | 3 | Done |
| REQ-022 | The import writes nothing unless the database is confirmed by name | Spec | 3 | Done |
| REQ-023 | Each page matches the old site at phone, tablet and desktop size, except for approved differences | Spec | 4 | Done |
| REQ-024 | Used stock photos are stored in our own media library | Spec | 3 | Done |
| REQ-030 | `robots.txt` and the sitemap work and list the right pages | Spec | 4 | Done |
| REQ-031 | Every current public address still works or redirects. The internal guide under `/html/` is removed | Spec | 4 | Done |
| REQ-032 | Titles, descriptions, share images and structured data match today's, except for approved fixes | Spec | 4 | Done |
| REQ-040 | The CRM keeps its own services and statuses (ADR-0032), starting from the 14 service names and 5 status names, and adds a new service an enquiry from our website names | Spec | 5 | Accepted |
| REQ-041 | Enquiries are accepted when Payload is down, including after a backend restart, because the CRM reads nothing from it (ADR-0032) | Spec | 5 | Accepted |
| REQ-042 | There is always exactly one default status, and a status the CRM depends on can't be deleted | Spec | 2 | Done |
| REQ-043 | One visitor's activity can't block another visitor's enquiry. The backend trusts a passed-on address only from our own website | Spec | 5 | Accepted |
| REQ-044 | The enquiry form works from start to finish, and shows a clear message when it fails | Spec | 5 | Accepted |
| REQ-050 | Creating, changing, publishing and deleting content, sign-ins and user changes are recorded with the person and time | Spec | 1 | Done |
| REQ-051 | Accounts lock for a while after repeated wrong passwords, and weak passwords are refused | Spec | 1 | Done |
| REQ-052 | The enquiry form blocks obvious spam without a puzzle for visitors | Spec | 5 | Accepted |
| REQ-053 | Tracking starts only after the visitor agrees, and they can change their mind | Spec | 4 | Done |
| REQ-054 | Enquiries older than the agreed period are removed | Spec | 5 | Accepted |
| REQ-055 | The repos contain no secrets or customer data, and no script has a built-in default login | Spec | 0B | Accepted |
| REQ-056 | A security review is done before launch and serious findings are fixed | Spec | 6 | Accepted |
| REQ-060 | Nothing goes live without the owner's approval of that release | Spec | 6 | Accepted |
| REQ-061 | A release that doesn't start properly is undone automatically | Spec | 6 | Accepted |
| REQ-062 | Both databases are backed up daily, away from the server, and a restore has been practised | Spec | Later (ADR-0030 Q99) | Accepted |
| REQ-063 | A named person is alerted when the website, CRM or API is down, or errors rise | Spec | 6 | Accepted |
| REQ-064 | Pages meet the agreed speed and accessibility targets | Spec | 4 | Done |
| REQ-065 | There is an editor guide, plus runbooks for releasing, rolling back, restoring and launching | Spec | 6 | Accepted |
| REQ-066 | Every word, picture and link a visitor sees or hears comes from Payload, including buttons, form messages, the 404 and "try again" pages, the cookie banner and screen-reader labels | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-067 | The website reads content through one data layer. `CONTENT_SOURCE` picks `auto`, `cms`, `copy` or `none`; `none` also skips every cache and is for the dev server only (ADR-0029 Q52); the live site refuses `none` | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-068 | Every publish saves a copy of all published content as files. In `auto`, the copy is used when Payload doesn't answer within 3 seconds, and that is logged. If neither can be read, the "try again" page shows | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-069 | Published pictures load when the database is down. Pictures used only in drafts stay private | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-070 | Pages are ready-made and rebuilt when anything is published. After a release, every sitemap page is opened once automatically | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-071 | Browsers keep pictures for a year, and a replaced picture gets a new address | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-072 | Each picture place has optional phone and tablet pictures. Uploads become WebP copies at 480, 768, 1080 (owner, 22 December 2026, #251), 1280 and 1920 px, uploads wider than 2560 px are scaled down, the focus point stays in view, and phone and tablet pictures use the main alt text unless they have their own | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-073 | robots.txt lets search engines in on the live site only. Its safety rules are fixed, and admins can add addresses to keep out | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-074 | Every page and item has "Show in sitemap". Hidden ones are left out, and the sitemap updates on publish | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-075 | Site-wide search settings (default sharing picture, title ending, default description, X account, Google and Bing ownership codes) are editable, and every page has a canonical address with an optional override | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-076 | Business type, areas served and map position are editable, and the business details for search engines use them, with hours and address from Company details and automatic breadcrumbs | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-077 | The logo and the browser-tab icon are uploaded on the Brand page | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-078 | Each service has its own Service Overview rows (label, value, optional highlight). "100% Guaranteed" is not carried over | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-079 | Publishing and unpublishing can be scheduled for posts, services, pages and legal pages, shown in Dubai time | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-080 | Admins manage a list of redirects, and changing a service's or post's web name adds a redirect automatically | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-081 | Search boxes show a Google-style preview, with counters that warn above 60 and 160 characters without blocking a save | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-082 | Posts pick an author from an Authors list (name, photo, role, short bio, LinkedIn), shown on the post; existing names are moved over | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-083 | Starter Privacy Policy and Terms exist as unpublished drafts in the practice CMS, marked as needing a qualified check | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-084 | The ten import problems listed in #77 are fixed | Owner, 17 December 2026 (#113 to #119) | 4B | Done |
| REQ-085 | The admin is tidy: every section and every repeating row starts closed, and a closed row shows its first words | Owner, 18 December 2026 (#167) | 4B | Done |
| REQ-086 | People connect Claude (claude.ai, Claude Desktop, Claude Code) to the CMS by signing in with their own CMS login | Owner, 22 December 2026 (#257) | 9 | Accepted |
| REQ-087 | Through Claude, a person can do only what their CMS role allows, and an admin can switch off Claude access for one account | Owner, 22 December 2026 (#257) | 9 | Accepted |
| REQ-088 | Claude can read and change services, pages, site text, testimonials, posts, categories, authors, legal pages, image alt text and search details, and admins can manage redirects | Owner, 22 December 2026 (#257) | 9 | Accepted |
| REQ-089 | Claude can save a draft, schedule or publish, and the same checks as the admin apply, with a clear reason when something is refused | Owner, 22 December 2026 (#257) | 9 | Accepted |
| REQ-090 | Nothing is deleted for good through Claude: removing means unpublishing or moving to the bin | Owner, 22 December 2026 (#257) | 9 | Accepted |
| REQ-091 | Every change made through Claude is in the action log as the person, marked "via Claude", and admins see and revoke Claude connections | Owner, 22 December 2026 (#257) | 9 | Accepted |
| REQ-092 | The sign-in and connector are rate limited, can be switched off, and pass a security review before they are switched on | Owner, 22 December 2026 (#257) | 9 | Accepted |
| REQ-093 | Admins can change Brand, Company details, Header and footer, and Search and tracking through Claude, except the tracking IDs and ownership codes | Owner, 22 December 2026 (#276) | 9 | Accepted |
| REQ-094 | Claude can list the versions of an item or page and put an earlier one back as a draft | Owner, 22 December 2026 (#276) | 9 | Accepted |
| REQ-095 | Claude gives the preview link for an item or page | Owner, 22 December 2026 (#276) | 9 | Accepted |
| REQ-096 | Claude can check search titles, descriptions and writing before publishing; the check only warns | Owner, 22 December 2026 (#276) | 9 | Accepted |
| REQ-097 | Connector problems from the last 7 days show on the admin dashboard, for admins, without content | Owner, 22 December 2026 (#276) | 9 | Accepted |
| REQ-098 | The CMS is the one place services and offers are changed; it sends its published list to the CRM after every change, at start-up and daily, and the CRM shows them read-only (ADR-0033) | Owner, 23 December 2026 (#299) | 5 | Accepted |
