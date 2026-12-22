# Emirate Hub: moving from Sanity to Payload

**Status:** Approved by the owner, 14 December 2026
**Date:** 14 December 2026
**Phases:** [`docs/roadmap.md`](roadmap.md)

This file will be public. It must not contain passwords, server details or customer data.

## 1. Purpose

Replace Sanity with Payload CMS as the place where website content and the CRM's shared lists are managed. Build it so every change can be traced from the need, through the decision and the code, to the test and the release.

The reason for leaving Sanity is **to own the content and admin panel directly** (C1).

### Goals
1. Editors manage all website content in Payload, with drafts, preview and version history.
2. The CRM backend gets services and lead statuses from Payload, and enquiries keep working when Payload is down.
3. Visitors see the same design at the same web addresses, with the known faults fixed.
4. Every requirement links to a decision, issue, PR, test and release.
5. Admin actions are recorded: who did what, and when.

### Not in this project
- A redesign, a page builder or movable sections
- Moving leads, CRM users or CRM features into Payload
- An MCP server (planned afterwards)
- New CRM features, including the unmerged CRM dashboard branch
- Other languages

### What would make this a failure
- Enquiries are lost, or existing leads no longer match a service or status.
- Pages drop out of Google because addresses or page details changed by accident.
- The CRM flush deletes a real enquiry or website content.
- A decision is made without the owner, or can't be traced.

## 2. Today

| Part | Built with | Uses Sanity for |
|---|---|---|
| Website | Next.js | All page content, search settings, sitemap |
| CRM dashboard | Next.js | Nothing directly; gets its lists from the backend |
| CRM backend | Express, MongoDB | Lead statuses and the service list |
| Sanity studio | Sanity 3 | Is the CMS |

- The live content is small: 27 website documents, 5 lead statuses and 45 images (21 MB, 17 unused). There are no blog posts.
- The CRM is still in its testing phase and holds test data. The website is public and its form is built to feed that CRM, so real enquiries may be mixed in.

### Faults found
| # | Fault | Fixed by |
|---|---|---|
| F1 | `robots.txt` returns an error (405) | REQ-030 |
| F2 | Privacy Policy and Terms links lead to "Coming soon" | REQ-014 |
| F3 | An internal CMS guide is publicly reachable under `/html/` | REQ-031 |
| F4 | Content is duplicated in code, so old text can appear if the CMS is empty or down | REQ-015 |
| F5 | Service details are repeated in separate places (service, home page card, contact form option). One contact option has a stray quote mark in its value, and another doesn't match any service's web name | REQ-011 |
| F6 | The backend keeps its lists only in memory. A restart while the CMS is unreachable means enquiries are rejected | REQ-041 |
| F7 | The backend limits requests per address, but the website doesn't pass on the visitor's address, so website visitors probably share one limit (100 requests per 15 minutes by default) | REQ-043 |
| F8 | Google Tag Manager and the Meta Pixel load without asking for consent | REQ-053 |
| F9 | Page titles on some pages repeat the brand ("… \| Emirate Hub Dubai \| Emirate Hub") | REQ-032 |

## 3. Decisions

All made by the owner on 14 December 2026. Each becomes its own ADR when the repo is created.

| ADR | Decision | Also considered |
|---|---|---|
| 0001 | Repos live in the `emiratehub` GitHub organisation | Owner's account; the `ainorax` account |
| 0002 | Payload runs inside the website app; the CRM stays separate | Separate Payload app; Payload replaces the CRM |
| 0003 | Three repos: website, CRM dashboard, CRM backend | One combined repo |
| 0004 | Website: new repo with the old history. Backend: transferred. Dashboard: existing copy updated | Empty start with no history |
| 0005 | Same design, fix what's broken | Copy as is; redesign |
| 0006 | Only the owner merges (replaced by 0022) | Any teammate approves; two-person review |
| 0007 | Public repos on the free plan, for full rule enforcement at no cost | Paid private; free private |
| 0008 | The backend is public too, after a credentials check | Backend stays private |
| 0009 | Basics plus tests for what matters | Basics only; minimum coverage |
| 0010 | No staging site | Website-only staging |
| 0011 | One brand palette | Colours in code; colours per section |
| 0012 | Fixed sections that can be switched on or off | Movable sections; page builder |
| 0013 | Two roles: admin and editor | Adding a writer role; admin only |
| 0014 | Separate MongoDB database and login for Payload | Shared with the CRM; PostgreSQL |
| 0015 | Images in private S3 storage | Server disk; Cloudinary |
| 0016 | The owner approves each release | Automatic on merge; by hand |
| 0017 | Working rules (section 8) | |
| 0018 | Action log, security, privacy, search, alerts, quality targets and handover are in scope | Leaving some until later |
| 0019 | The backend asks Payload and saves a copy in the CRM database | Memory only; Payload pushes changes |
| 0020 | Launch in three steps; Sanity kept 30 days | Everything in one go |
| 0021 | The eight smaller decisions in section 10 | |
| 0022 | The owner or Claude merges, after all checks pass | Only the owner |
| 0023 | How accounts, images and the action log work | Set out in the ADR |
| 0024 | How content is stored, published and protected | Set out in the ADR |

### Accepted risks
| Risk | What reduces it |
|---|---|
| No staging site | Full rehearsal on the owner's computer, three-step launch, quick way back |
| One person releases | Written runbooks; the owner can appoint a stand-in |
| Website, CRM and API share one server | Daily backups kept off the server, uptime alerts, builds run on GitHub |

## 4. How it fits together

```
 Editors ──► Payload admin ─┐
                            │  one Next.js app (emirate-hub-web)
 Visitors ──► Website ──────┘
                 │   │   └──► S3: images (private)
                 │   └──────► MongoDB: website database (own login)
                 │
                 │ enquiry            services + lead statuses
                 ▼                              │
            CRM backend ◄───── asks Payload ────┘
                 │   └──► saves the last good lists
                 ▼
          MongoDB: CRM database ──► CRM dashboard
```

- **Website pages** read content straight from Payload inside the same app. Publishing refreshes the affected pages at once, instead of waiting up to 60 seconds as today.
- **Enquiries** follow the same path as today: form → website → CRM backend. Payload never stores enquiries.
- **The CRM lists** come from one read-only address in the website app that returns only what the CRM needs. It returns the same fields the backend uses today, so the CRM dashboard needs no change.

### CRM list rules
- The backend refreshes its lists about every five minutes, and checks the default status when a new enquiry arrives.
- If Payload doesn't answer quickly, the backend uses its saved copy and still accepts the enquiry.
- The saved copy survives restarts and is kept, or refilled straight away, during the CRM flush.
- The list must contain all 14 web names (slugs) the CRM accepts today: 7 main services, 6 additional services and the home page offer `uae-business-license`.

## 5. Content model

### Lists
| Name | Holds | Notes |
|---|---|---|
| Services | The 7 main and 6 additional services, and offers such as `uae-business-license`, marked by type. An offer has no page of its own | The single source for service pages, home page cards, the contact form and the CRM. Only admins delete one or change its web name |
| Posts | Blog posts | Starts empty |
| Categories | The blog's categories | Today's carry over |
| Testimonials | Name, role, company, quote, rating | Includes today's position values, because the design places them on the page |
| Lead statuses | Title, web name, order, colour, outcome, default | Admins only. Exactly one default. Can't be deleted while the CRM depends on it |
| Legal pages | Privacy Policy, Terms | Simple text pages |
| Media | Images | Alt text required |
| Users | Payload logins | Admin or editor |
| Action log | Who, what, when | Nobody can edit or delete entries in the admin panel |

Lead status colours stay on each status, because the CRM board uses them. They aren't part of the website palette.

### Settings pages
| Name | Holds |
|---|---|
| Home page | Hero, pricing, services, contact, testimonials, blog and FAQ sections |
| About page | Hero, vision and mission, office location |
| Services page | Hero, additional services heading, FAQ, bottom banner |
| Blog page | Hero, highlighted post |
| Header and footer | Logo, links, contact details |
| Company details | Address, phone, email, working hours, social links. Used wherever these appear |
| Brand | The colour palette (admins only) |
| Search and tracking | Default page details, Tag Manager, Analytics and Pixel IDs (admins only) |

Every page, service and post also has its own search title, description and share image.

### Content import
A script moves the content, so it can be rehearsed, reviewed and repeated. It follows the one in `ainorax-web`.

- It reads a saved Sanity export, not the live system.
- By default it only reports what it would do. Writing needs an explicit confirmation naming the database.
- Every Sanity field is either mapped or listed as dropped, with a reason. An unlisted field stops the import.
- Running it again updates the same items and creates no duplicates.
- Page details that exist only in code today are included, because Sanity has no search settings for individual pages.
- The owner approves three lists first: **merged colours, unused images and dropped fields**.

## 6. Requirements

All were **Accepted** by the owner on 14 December 2026. "Test" means an automated test that names the requirement. "Check" means a recorded manual check.

### Content and editing
| ID | Requirement | Proof |
|---|---|---|
| REQ-001 | Admins and editors can sign in to Payload with their own account | Test |
| REQ-002 | Admins can do everything. Editors can write and publish pages, services, posts, testimonials, legal pages and images, and nothing else | Test |
| REQ-003 | Only admins can manage users, lead statuses, brand colours, and search and tracking settings | Test |
| REQ-004 | Only admins can delete a service or change its web name | Test |
| REQ-005 | The last admin can't be deleted or turned into an editor | Test |
| REQ-006 | Content can be saved as a draft, and the public never sees drafts | Test |
| REQ-007 | Editors can preview a draft on the real page design | Test |
| REQ-008 | Earlier versions can be viewed and restored | Test |
| REQ-009 | Sections can be switched on or off, but not reordered | Test |
| REQ-010 | Publishing shows on the website without a release or a wait | Test |
| REQ-011 | Service details are entered once and used everywhere | Test |
| REQ-012 | Changing a brand colour updates the whole website, and a warning appears if text would be hard to read | Test |
| REQ-013 | Images need alt text | Test |
| REQ-014 | Privacy Policy and Terms are real, editable pages, linked from the footer | Test |
| REQ-015 | No page content is kept in the code. If Payload is down, visitors see the saved copy of the last published content | Test |

### Moving the content
| ID | Requirement | Proof |
|---|---|---|
| REQ-020 | Every Sanity field is imported or listed as dropped with a reason | Test |
| REQ-021 | The import can be repeated without creating duplicates | Test |
| REQ-022 | The import writes nothing unless the database is confirmed by name | Test |
| REQ-023 | Each page matches the old site at phone, tablet and desktop size, except for approved differences | Check |
| REQ-024 | Used stock photos are stored in our own media library | Test |

### Search and addresses
| ID | Requirement | Proof |
|---|---|---|
| REQ-030 | `robots.txt` and the sitemap work and list the right pages | Test |
| REQ-031 | Every current public address still works or redirects. The internal guide under `/html/` is removed | Test |
| REQ-032 | Titles, descriptions, share images and structured data match today's, except for approved fixes | Test |

### CRM connection
| ID | Requirement | Proof |
|---|---|---|
| REQ-040 | The backend gets services and statuses from Payload, with the same 14 service names and 5 status names | Test |
| REQ-041 | Enquiries are accepted when Payload is down, including after a backend restart | Test |
| REQ-042 | There is always exactly one default status, and a status the CRM depends on can't be deleted | Test |
| REQ-043 | One visitor's activity can't block another visitor's enquiry. The backend trusts a passed-on address only from our own website | Test |
| REQ-044 | The enquiry form works from start to finish, and shows a clear message when it fails | Test |

### Security, privacy and tracing
| ID | Requirement | Proof |
|---|---|---|
| REQ-050 | Creating, changing, publishing and deleting content, sign-ins and user changes are recorded with the person and time | Test |
| REQ-051 | Accounts lock for a while after repeated wrong passwords, and weak passwords are refused | Test |
| REQ-052 | The enquiry form blocks obvious spam without a puzzle for visitors | Test |
| REQ-053 | Tracking starts only after the visitor agrees, and they can change their mind | Test |
| REQ-054 | Enquiries older than the agreed period are removed | Test |
| REQ-055 | The repos contain no secrets or customer data, and no script has a built-in default login | Test |
| REQ-056 | A security review is done before launch and serious findings are fixed | Check |

### Running it
| ID | Requirement | Proof |
|---|---|---|
| REQ-060 | Nothing goes live without the owner's approval of that release | Check |
| REQ-061 | A release that doesn't start properly is undone automatically | Check |
| REQ-062 | Both databases are backed up daily, away from the server, and a restore has been practised | Check |
| REQ-063 | A named person is alerted when the website, CRM or API is down, or errors rise | Check |
| REQ-064 | Pages meet the agreed speed and accessibility targets | Test |
| REQ-065 | There is an editor guide, plus runbooks for releasing, rolling back, restoring and launching | Check |
| REQ-066 | Every word, picture and link a visitor sees or hears comes from Payload, including buttons, form messages, the 404 page, the cookie banner and screen-reader labels. The exceptions are the "try again" page, which shows when no content can be read (ADR-0029 Q80), and the form's icons and phone-code flags, kept with the code (Q86) | Test |
| REQ-067 | The website reads content through one data layer. `CONTENT_SOURCE` picks `auto`, `cms`, `copy` or `none`; `none` also skips every cache and is for the dev server only (ADR-0029 Q52); the live site refuses `none` | Test |
| REQ-068 | Every publish saves a copy of all published content as files. In `auto`, the copy is used when Payload doesn't answer within 3 seconds, and that is logged. If neither can be read, the "try again" page shows | Test |
| REQ-069 | Published pictures load when the database is down. Pictures used only in drafts stay private | Test |
| REQ-070 | Pages are ready-made and rebuilt when anything is published. After a release, every sitemap page is opened once automatically | Test |
| REQ-071 | Browsers keep pictures for a year, and a replaced picture gets a new address | Test |
| REQ-072 | Each picture place has optional phone and tablet pictures. Uploads become WebP copies at 480, 768, 1080 (owner, 22 December 2026, #251), 1280 and 1920 px, uploads wider than 2560 px are scaled down, the focus point stays in view, and phone and tablet pictures use the main alt text unless they have their own | Test |
| REQ-073 | robots.txt lets search engines in on the live site only. Its safety rules are fixed, and admins can add addresses to keep out | Test |
| REQ-074 | Every page and item has "Show in sitemap". Hidden ones are left out, and the sitemap updates on publish | Test |
| REQ-075 | Site-wide search settings (default sharing picture, title ending, default description, X account, Google and Bing ownership codes) are editable, and every page has a canonical address with an optional override | Test |
| REQ-076 | Business type, areas served and map position are editable, and the business details for search engines use them, with hours and address from Company details and automatic breadcrumbs | Test |
| REQ-077 | The logo and the browser-tab icon are uploaded on the Brand page | Test |
| REQ-078 | Each service has its own Service Overview rows (label, value, optional highlight). "100% Guaranteed" is not carried over | Test |
| REQ-079 | Publishing and unpublishing can be scheduled for posts, services, pages and legal pages, shown in Dubai time | Test |
| REQ-080 | Admins manage a list of redirects, and changing a service's or post's web name adds a redirect automatically | Test |
| REQ-081 | Search boxes show a Google-style preview, with counters that warn above 60 and 160 characters without blocking a save | Test |
| REQ-082 | Posts pick an author from an Authors list (name, photo, role, short bio, LinkedIn), shown on the post; existing names are moved over | Test |
| REQ-083 | Starter Privacy Policy and Terms exist as unpublished drafts in the practice CMS, marked as needing a qualified check | Check |
| REQ-084 | The ten import problems listed in #77 are fixed | Test |

## 7. Errors and failures

| What happens | What people see |
|---|---|
| Payload or its database is down | Visitors see the last good pages. Editors can't sign in. Enquiries still work |
| CRM backend is down | The form says the enquiry wasn't sent and shows the phone and WhatsApp contacts. An alert goes out |
| Image storage is down | Already prepared images still show; others show their alt text |
| A release fails | The previous version keeps running and the owner is told |
| An import fails partway | The report says where it stopped, and it can be run again |

## 8. How we work

**Requirement → decision → issue → branch → PR → test → release**

| Topic | Rule |
|---|---|
| IDs | `REQ-001`, `ADR-0001`. Never reused |
| Decisions | Proposed by anyone, made only by the owner |
| Issues | One per piece of work, using the Task, Bug or Decision form. CRM-only work goes in its own repo, linked to the main issue |
| Branches | `type/issue-short-name` |
| Commits and PR titles | Conventional Commits |
| PRs | Say `Closes #N`, list the requirements, and show evidence |
| Merging | Squash merge, by the owner or Claude, after checks pass |
| Tracking | One GitHub Project across the three repos, with a milestone per phase |
| Tracing | `docs/traceability.md`, checked automatically |
| Dependencies | Dependabot PRs, merged by the owner or Claude |
| AI tools | Stay within the issue. Never release or make a decision. Claude can merge after checks pass |
| Writing | Plain English. No secrets, server details or customer data |

**Checks on every PR:** build, types, lint, secret scan, tests, issue link, title format and the traceability check.

**Where things live in `emirate-hub-web`:**

```
AGENTS.md              rules for AI tools
CONTRIBUTING.md        how to work here
docs/spec.md           this document
docs/requirements.md   the REQ list and status
docs/decisions/        one file per ADR
docs/traceability.md   REQ → ADR → issue → PR → test → release
docs/runbooks/         release, rollback, restore, launch
docs/editor-guide.md   for editors
```

**While both websites exist:** the old website repo takes only urgent fixes. Each one gets a matching issue in the new repo, and launch is blocked until those are closed.

## 9. Phases

Each phase is a milestone and ends with the owner's go-ahead.

| Phase | Outcome |
|---|---|
| 0. Foundations | Repos in place and protected, rules, templates, checks, decisions and requirements recorded, lint clean |
| 1. Payload base | Payload running in the website app, with roles, media, action log and security |
| 2. Content model | All lists and settings pages, with drafts, versions and preview |
| 3. Content import | Import script, approved lists, first rehearsal |
| 4. Website | Every page reading from Payload, with faults fixed, consent and search checks |
| 5. CRM connection | Backend reads from Payload and saves a copy. Built and tested, but not switched on |
| 6. Ready to launch | Release process, backups and practice restore, alerts, security review, guides, full rehearsal |
| 7. Launch | Three steps, below |
| 8. Close down | Sanity exported and archived after 30 days |

### Launch
| Step | What happens | Way back |
|---|---|---|
| 1. Website | Freeze Sanity, import for the last time, switch visitors over, test form, addresses, search and tracking | Switch back to the old website, which stays installed |
| 2. CRM lists | After a few quiet days, the backend switches from Sanity to Payload. Services and statuses stay unchanged until then | Switch the setting back to Sanity |
| 3. CRM production | Back up and test the backup, keep real enquiries, flush test data, create new admin accounts | Restore the backup |

Step 3 deletes data, so the owner approves the list of what stays and what goes first.

## 10. Smaller decisions

All accepted by the owner on 14 December 2026. They are recorded together as ADR-0021.

| # | Question | Decision |
|---|---|---|
| C1 | Why leave Sanity? | Owning the content and admin panel directly |
| C2 | How long are enquiries kept? | 24 months after the last activity, then removed. Needs a legal check |
| C3 | Who gets asked for tracking consent? | Every visitor, with nothing loaded until they agree. This will lower the visitor numbers you see in Analytics |
| C4 | Speed and accessibility targets? | Google's "good" level for Core Web Vitals on phones, and WCAG 2.2 AA |
| C5 | What happens to the empty blog? | Hide it from the menu, home page and sitemap until the first post. The address keeps working |
| C6 | Fix the repeated brand in page titles? | Yes |
| C7 | How long is the action log kept? | 12 months |
| C8 | Who gets the alerts? | The owner, by email |

## 11. Needed before launch

| # | Needed | Blocks |
|---|---|---|
| N1 | Admin access to the dashboard copy in the organisation | Phase 0, dashboard only |
| N2 | Pre-publication check of the backend | Making the backend public |
| N3 | How the server is accessed and updated today, and whether it has room for the new app | Moving the CRM repos; phase 6 |
| N4 | Whether the CRM holds real enquiries | Launch step 3 |
| N5 | Which AWS account holds the images | Phase 6 |
| N6 | Privacy and Terms text, checked by someone qualified | Launch step 1 |
| N7 | Target launch date, if there is one | Planning only |

## 12. Left to the builder

Within the decisions above, the builder chooses: exact software versions (starting from those proven in `ainorax-web`), file layout, component structure, test tools, the spam method, the alert service, and how the CRM list address is protected. Any choice that costs money, adds an outside service or changes what editors or visitors see goes to the owner as an ADR first.
