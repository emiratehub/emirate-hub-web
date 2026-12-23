---
status: Accepted
date: 2026-12-17
deciders: fasluolassery
requirements: [REQ-015, REQ-066, REQ-067, REQ-068, REQ-069, REQ-070, REQ-071, REQ-072, REQ-073, REQ-074, REQ-075, REQ-076, REQ-077, REQ-078, REQ-079, REQ-080, REQ-081, REQ-082, REQ-083, REQ-084]
issue: "#113, #121"
---

# ADR-0029: Choose how the CMS and website improve in Phase 4B

## Context and problem

Phase 4 moved the website to Payload. Before the CRM work, the owner asked for more:
- every word and picture from Payload, with nothing fixed in the code;
- a backup copy of the content, with a switch;
- full search settings in the CMS;
- proper caching;
- pictures for each device;
- editor tools: scheduling, redirects, a Google preview and authors.

The owner decided every question, in seven rounds recorded in #113 to #119. Round 8 (#121) came up while writing the plan.

## Options considered and decision

"Chosen" is the owner's pick, with any note they added.

| # | Question | Chosen | Also considered |
|---|---|---|---|
| Q1 | Which items "23, 23, 24" meant | E2, E3, E4: the service-page claims, scheduled publishing, redirects in the admin | Something else |
| Q2 | How the backup content works | A saved copy of the published content, refreshed on every publish, with a server setting to switch between Payload and the copy. Owner's note: read from Payload normally and use the copy only when Payload is down. How the switch behaves: see Q2b | A copy written in the code; No backup |
| Q2b | How the switch behaves | Automatic with a manual override: `CONTENT_SOURCE` is `auto` (Payload first, the copy only when Payload doesn't answer), or `cms`, or `copy`; a switch to the copy is logged | Automatic only; Manual only |
| Q3 | Where this goes in the roadmap | A new Phase 4B, before the CRM work | Part of Phase 6 |
| Q4 | How decisions are recorded | One ADR (ADR-0029) with a row per question, and each round in one issue | One issue per question |
| Q5 | How far "no fixed text in the website code" goes | Every word a visitor can see or hear, including buttons, form messages, the 404 and "try again" pages, the cookie banner and screen-reader labels | The same, except screen-reader labels and form errors; Only the page labels in E1 |
| Q6 | Where those words live in the admin | Next to where they appear, with shared words on a new "Site text" settings page | All on one "Site text" page; On each item |
| Q7 | Where the backup copy is kept | Files on the server, in a folder outside the code, rewritten on every publish | A second database; Cloud storage |
| Q8 | Pictures when the database is down | Published pictures served as plain files, without asking the database; draft-only pictures stay behind Payload's check | Keep them all behind Payload |
| Q9 | How long the site waits for Payload before using the copy | 3 seconds. The owner also asked for a `none` setting, so `CONTENT_SOURCE` is `auto`, `cms`, `copy` or `none`. `none` reads neither, for testing what visitors get with no content | 1 second; 10 seconds |
| Q10 | When neither Payload nor the copy can be read | The "try again" page (status 500, #92) | The same, plus an alert (Phase 6) |
| Q11 | With the source set to `none`, skip the memory cache too | Yes | No |
| Q11b | What `none` shows | Every page with empty content: layout, header and footer, with sections that have no content left out. `none` switches off every content source (Payload, the copy, the memory cache and ready-made pages), so any text still showing must be written in the code | The "try again" page; Both, with a separate `offline` setting |
| Q11c | Where `none` can be used | On a computer and on test servers only; the live site refuses it and uses `auto` | Anywhere |
| Q12 | How pages are made | Ready-made pages, rebuilt on publish; the cookie answer is read in the browser | Built on every visit (today) |
| Q13 | What publishing clears | Everything (today) | Only pages that use the changed item |
| Q14 | How long browsers keep pictures | One year, with a new file name whenever a picture is replaced | One day; Not at all (today) |
| Q15 | Fill the cache straight after a release | The server opens every sitemap page itself | The first visitors fill it |
| Q16 | robots.txt | The live site lets search engines in and every other server blocks them automatically; the safety rules stay fixed; single pages are hidden with the existing tick box; an optional list of extra addresses to keep out | The same, without the list; A manual switch in the admin |
| Q17 | The sitemap | Automatic, with "Show in sitemap" on every page and item; hidden pages are left out; updated on publish | The same, plus priority and change frequency; As today |
| Q18 | Search settings for the whole site | Default sharing picture, title ending, default description, X account name, Google and Bing ownership codes | Only the sharing picture and title ending |
| Q19 | The canonical address | Automatic for every page, with an optional override box | Automatic only; None (today) |
| Q20 | Business details for Google | A section in the admin for business type, areas served and map position; hours and address from Company details; automatic breadcrumbs | From Company details only |
| Q21 | The logo and browser-tab icon | Uploaded on the Brand page | Files in the code |
| Q22 | Separate pictures per device | Optional phone and tablet pictures in every picture place; empty ones use the desktop picture, cropped around its focus point | An optional phone picture only; All three required |
| Q23 | Screen widths | Phone up to 767 px, tablet 768–1023 px, desktop 1024 px and wider | 639 / 640–1279 / 1280 |
| Q24 | Smaller copies | Payload makes WebP copies at 480, 768, 1280 and 1920 px on upload, and the site picks one per screen | Next.js resizes on request |
| Q25 | Very large uploads | Scaled down to 2560 px wide on upload | Kept as they are |
| Q26 | Keeping the important part in view | One focus point per picture, kept in view on every screen | A crop box per device |
| Q27 | Alt text for phone and tablet pictures | The main picture's alt text unless they have their own | Always their own |
| Q28 | The Service Overview box | A free list of rows per service: label, value, optional highlight | Four fixed rows with editable values; Remove it |
| Q29 | What the box starts with | Today's wording except "100% Guaranteed", until the owner decides which services can promise it | Today's wording, including "100% Guaranteed"; Empty |
| Q30 | What can be scheduled | Publishing and unpublishing, for posts, services, pages and legal pages | Publishing posts only |
| Q31 | Time shown for schedules | Dubai time (GMT+4) | Each editor's computer time |
| Q32 | Redirects | A Redirects list in the admin, plus an automatic redirect when a service's or post's web name changes | The list only |
| Q33 | Who manages redirects | Admins only | Editors too |
| Q34 | The Google preview | Preview with live counters that warn but still allow saving | Saving blocked while too long |
| Q35 | When text is too long | Title over 60 characters, description over 160 | Measured width, like Google |
| Q36 | Authors | An Authors list (name, photo, role, short bio, LinkedIn); each post picks one; typed names moved over | Authors are admin accounts |
| Q37 | Author pages | Shown on each post only | A page per author too |
| Q38 | Privacy Policy and Terms | Claude writes starter drafts from what the site does, saved as unpublished drafts in the practice CMS and marked as needing a qualified check (N6) | The owner provides the text; A generator |
| Q39 | Clean-up items | All four: C1 import problems (#77), C2 the review's small findings, C3 unused fonts, C4 the slow picture test | C1 and C2; None |
| Q40 | How the fixed pages (home, About, Services, Blog) get made, given ready-made pages (Q12) | The build reads the content (Payload, else the saved copy). In CI the build runs after the test data is loaded. This replaces ADR-0026's "the build needs no database" | Keep that rule, with placeholder pages replaced after release; Keep those four pages built on every visit |
| Q41 | What fills the new text boxes at first | The import fills them with today's wording, so the site looks the same; the code holds none | Default values in the CMS; Start empty |
| Q42 | #77-1: does a never-published draft stop an admin unpublishing a service it links to | No, only published pages count | Drafts count too |
| Q43 | #77-2: may the import change the default lead status | Only when there's no default yet | Always follow Sanity |
| Q44 | #77-5: Sanity has a different web name for a lead status | Keep Payload's and list it in the import report | Import Sanity's |
| Q45 | #77-7: an item was removed from Sanity since the last import | List it in the report; nothing is deleted | List it and unpublish it |
| Q46 | #77-8: the import would link a page to a draft or binned item | Leave the link out and list it | Leave it, as today |
| Q47 | #77-10: unpublishing a post picked for the home page | Refused while the home page uses it | Allowed; the home page leaves it out |
| Q48 | Words on the "try again" page, shown when nothing can be read | One short fixed sentence in the code, the only exception to REQ-066 | No words, a reload button with an icon; Words in a server setting |
| Q49 | Who can edit the "Site text" page | Editors and admins | Admins only |
| Q50 | Who can manage the Authors list | Editors and admins | Admins only |
| Q51 | Made-up service and post addresses each kept a 404 page until the next publish (C2) | The proxy checks service and post web names against the saved copy, and sends unknown ones to one shared 404 page. **Changed 23 December 2026 (#303):** that rewrite answered 500 behind nginx, so it was removed; the pages show the 404 page themselves, and a made-up address may keep a small 404 page until the next release | Check the address's shape only; Leave it |
| Q52 | `none` on a built site still showed the pages made at build time | `none` is for the dev server (`npm run dev`) only | Choose `none` at build, with a warning when a site starts with another; Every page read on each visit with `none` |
| Q53 | With `none`, Home, About and Services gave 404 | They show the empty layout, as Q11b says. A page never published still gives 404 with the other sources | Keep the 404 |
| Q54 | A redirect could point away from an address that now has a published service or post | The page wins: publishing a service or post removes any redirect from its own address | The redirect wins; Refuse to publish until the redirect is removed |
| Q55 | A scheduled publish or unpublish that failed was only in the server log | A "Schedules that failed" box on the admin dashboard, for admins, with the item and the reason, until an admin dismisses it | An email to admins; Leave it in the log |
| Q56 | A long or Arabic label could overflow the read-article button, the category chips or the service overview rows on a phone | The text wraps and sets its own direction (`dir="auto"`), with no length limits | Length limits in the admin; Cut the text short with "…" |
| Q57 | A price card's price, tagline, features, badge, icon and popular mark were typed on the Home page, not on its offer, so Services wasn't the single source for offers | Each offer holds its own price card. Home → Prices only picks which offers to show, in order, and only offers with a price can be picked. The import puts Sanity's card details onto the offers | Keep the card details on Home |
| Q58 | The admin felt cluttered: long pages showed every box at once, every repeating row started open, and 2 of the 4 collapsible sections started open | Every section box sits in a collapsible that starts closed, every repeating row starts closed and shows its first words, and every collapsible starts closed. Done for the whole admin in one place (`src/cms/tidy-admin.ts`), so new fields follow. Saved content keeps its shape | Only the collapsibles and rows close (sections stay open boxes); also start the sidebar groups closed |
| Q59 | The footer's copyright line was typed with "© 2026", so it would go out of date every January | The line is typed without "©" or a year; the website adds "©" and the visitor's current year. A typed "©" or year is refused with a message | A `{year}` placeholder typed into the line |
| Q60 | The company name was typed 4 times: Name, Full company name, Website name and Title ending | Website name and Title ending can be left empty, and then use Company details → Name. The import leaves them empty | Keep all four |
| Q61 | The map position was on Search and tracking, away from the address it belongs to | Latitude and longitude move to Company details, next to the address and Google Maps details | Leave it on Search and tracking |
| Q62 | The header logo was on Brand and the footer logo on Header and footer | Both logos live on Brand | Leave them apart |
| Q63 | The footer's quick links were the menu's links, typed again | A "same as the menu" tick on Header and footer, on by default; own quick links only when it's off. The import ticks it when Sanity's lists match | Keep typing them twice |
| Q64 | Search and tracking did four jobs in one long page | One closed section per job, in this order: search results and sharing, business details for Google, pages kept out of search engines, search engine ownership, visitor tracking | Split it into several pages |
| Q65 | Setting or cancelling a scheduled publish, and dismissing a failed one, weren't in the action log, because Payload saves schedules straight to the database | Each is recorded with the item and when it was due ("Publish on 5 Jan 2027, 09:00 (Dubai)"). Done by replacing the admin's `schedule-publish` server step with one that also writes the entry, and checks sign-in itself | Payload's `jobs.runHooks` setting, which is deprecated and slows every scheduled run |
| Q66 | Lists with no Versions (Redirects, Accounts, Pictures) lost a change's old value, for example a redirect's old target | The log entry keeps old and new values for those lists' simple boxes, and a deleted item keeps what it was. Passwords, keys and hidden boxes are never kept; long text is cut at 300 characters. Lists with Versions keep only the box names, as before | Add Versions to Redirects |
| Q67 | Header and footer had "Button text in the header", copied from Sanity, but neither this site nor the live one shows a header button | The box is removed and no longer imported | Add a "Request Consultation" button to the header |
| Q68 | The preview panel changed only after "Save draft", not while typing | Drafts save themselves while someone types, so the panel keeps up. The action log records only "Save draft" clicks, not these automatic saves | Keep it, with a note to click Save draft |
| Q69 | Header and footer, Company details and Brand have no drafts, so their preview panel could only show what was already live | Those pages have no preview panel, and say that saving changes the website straight away | Give them drafts and a Publish button |
| Q70 | The blog page's code made a "featured post" card that its banner never shows | The unused code is removed. The "Featured" label in the blog list stays | Leave it |
| Q71 | The Services page's 19 "words used on every service" boxes sat in one block, told apart by "Services list:" and "Service page:" at the start of each label | Two closed sections, "On the services list" and "On each service page", without the prefixes. The saved content keeps its shape | Leave one block |
| Q72 | The Blog page's 24 words boxes mixed the list, each post and sharing in one block | Three closed sections: "On the blog list", "On each post" and "Sharing". The saved content keeps its shape | Leave one block |
| Q73 | Site text's "Page path" didn't say what it was | Renamed "Breadcrumb (the path at the top of a page)" | Keep the name |
| Q74 | The sparkle icon on 5 small labels felt like AI to the owner | The labels show text only | A small dot; a plain icon per place |
| Q75 | Editors could choose "sparkles" as a price card icon | Removed from the choices. No card used it | Keep it |
| Q76 | The home page Questions looked different from the Services page's and felt boring | The home page uses the Services page's section, look only: small label, centred heading and question cards. No search, topics or help box, and its picture goes. "Heading" becomes "Small label" and "Line under the heading" becomes "Heading"; the saved content keeps its shape | The help box too; everything, with search and topics |
| Q77 | Before a visitor accepts cookies, the About page map was a plain box with a "Show map" button (W15) | A still picture of the map, kept on our own site, shows behind the button until the live map is opened, so Google still gets nothing first. It's made once from OpenStreetMap (`npm run map:picture`), with "© OpenStreetMap contributors" drawn on it, and uploaded in Company details → Map picture. Without one, the plain box stays. **Replaced 21 December 2026 by Q94:** no still picture, the map loads straight away | Keep the plain box; a Google Maps screenshot; the owner uploads their own |
| Q78 | About 20 pieces of text were written in components, mostly in states the page check never opened (#198) | Each goes with its own page's words: the services list's link to the Services page; the home cards' "Read More" and the blog's "Read" share the Blog page's "Link on each post"; the post page's topic and other-post headings, the blog's no-posts, no-results and search-results words to the Blog page; the questions search's no-results words to the Services page; the map buttons and "Loading" to Site text | All in one Site text group; a separate home box for "Read More" |
| Q79 | Home, Services and About had no sharing picture, because Search and tracking's is empty (#201) | When a page has no sharing picture of its own, it uses its own top picture | Only the site-wide picture the owner uploads; both |
| Q80 | The try-again page shows exactly when content can't be read, so its words can't come from the admin (#198) | Its words stay in code, as the one written-down exception the check names | Saved to the content copy at the last good read |
| Q81 | The enquiry form's error messages were English in code and the CRM's own words were passed to visitors (#198) | Site text's Enquiry form gets "When sending fails, by reason"; the form shows only those words. The CRM rebuild (Phase 5) keeps using them | Leave for the CRM phase |
| Q82 | On a phone, the home banner's small white text was hard to read over a bright photo (#202) | A stronger dark shade behind the text on phones only | Move the phone picture's focus point; both |
| Q83 | On a phone, the cookie banner covered the WhatsApp and Call buttons until answered (#202) | The buttons sit above the banner while it is open | Leave it |
| Q84 | The no-fixed-text check accepted any word found anywhere in the content (#198) | A test reads every component and page, and fails on written-in text, screen-reader labels, hover titles or word stand-ins; the try-again pages are the only exception (the editors' preview bar is outside it, like the admin) | Tighten the browser check; both |
| Q85 | The enquiry form's phone-code flags loaded from an outside site (flagcdn.com) as the page opened, before any cookie choice (#199) | The 198 flags are kept on our own site (52 KB), downloaded once from the same source | Flag emoji; no flags |
| Q86 | The rule that every picture comes from the admin (REQ-066) and the flags kept on our own site | Flags count like the form's icons: kept with the code in `assets/flags` and served at `/flags/…`. `public/` stays empty | Upload them to Media; no flags |
| Q87 | The enquiry form's list held main and additional services but not offers, so an offer's button added it for one visit, and an old link could make up a label from a web name (#214) | Published offers join the list, all from the CMS. A link naming something not published picks nothing | Keep offers out, as on the old site; leave it |
| Q88 | The imported home Questions heading reads "Questions ? Look here." (#214) | The import writes it without the space before "?" | Practice site only; tidy every imported text |
| Q89 | Company details → latitude and longitude were empty (#214) | The import fills them with the office's position from OpenStreetMap; the client can change them | Practice site only |
| Q90 | The About map picture shows street names mostly in Arabic, as OpenStreetMap shows local names (#214) | `npm run map:picture` uses CARTO's OpenStreetMap-based tiles, which show English names, with their credit. **Withdrawn 21 December 2026:** CARTO now needs an API key, and the owner chose to load the Google map straight away instead, so the still picture goes (Q94) | No street names; keep Arabic names |
| Q91 | With autosave, the action log would have listed nothing for a later "Save draft" click (#183) | Automatic draft saves join one "draft saved" entry per person and item, listing every box changed; a new one starts after 30 minutes or when someone else saves | Log only "Save draft" clicks |
| Q92 | framer-motion is still used by the menu, questions, testimonials and page loader (#211) | It stays; they run in the browser anyway, and CSS could change how they look | Move them to CSS |
| Q93 | Content the audit flagged, such as the About page title (74 characters) (#167) | The client changes content after launch; no change now | Shorten it now |
| Q94 | The About page map waited for a click on "Show map" until tracking was accepted (W15, Q77), and Q90's English map picture would need a CARTO API key (#216) | The Google map loads straight away for every visitor, whatever the cookie choice. It shows only the office, and nothing of ours goes to Google; the visitor's browser fetching it lets Google see their address and cookies, so the privacy draft says so and the qualified check (N6) is asked to look at it. A: the cookie banner's start text adds "except the Google map on the About page" (the client can change it in Site text). B: the still picture, its Company details field and `npm run map:picture` are removed. C: the note stays, as a small line under the map | Keep W15 and Q77 with Arabic street names; a free CARTO key for English names |
| Q95 | The launch check (21 December 2026) found no security headers, and the admin said "X-Powered-By: Next.js, Payload" (#218) | Every page, the admin and the API send X-Frame-Options SAMEORIGIN and frame-ancestors 'self' (only our own admin may frame the site), HSTS for two years with subdomains, nosniff, strict-origin-when-cross-origin, and a Permissions-Policy turning off camera, microphone and location; no X-Powered-By. A full script policy is left for the Phase 6 security review | Add them in nginx on the server; a full Content Security Policy now |

Q78 to Q86 came from the audit (#167) and were chosen by the owner on 18 December 2026, who picked every finding of the report. Q87 to Q93 are the owner's follow-up choices the same day (#214). Q94 was chosen by the owner on 21 December 2026 ("load it instantly and update the privacy accordingly"); A was the owner's "choose and default for now, my client can change it", and B and C were taken as recommended on that answer (#216). Q95 was taken as recommended on the owner's "kk go on" to the launch check (#218).

Q41 to Q50 were asked with the plan, and the owner's answer ("go on") was taken as the recommended option for each (#121).

Q51 to Q53 were found while closing the phase and answered by the owner on 17 December 2026 (#155).

Q54 to Q56 were review minors from #158 that needed a choice. The owner answered on 17 December 2026 (#165).

Q57 to Q77 came from the owner's own walk-through of the admin and the website (#167, A8-1 to A8-23) and were chosen on 18 December 2026 (#168, #169, #174, #176, #180, #182, #186, #191, #192, #193). The owner chose to leave question topics on the Services page as typed text (A8-17): each topic is only a label above its question, not a filter.

**Technical calls approved with the plan (#121):**
- P1. The saved copy lives in `content-copy/` (`CONTENT_COPY_DIR` to change it), kept out of git.
- P2. `SITE_ENV=live` marks the live site, for robots (Q16) and for refusing `none` (Q11c).
- P3. Scheduled publishing runs inside the website server, checking once a minute.
- P4. Content changes outside a page request (the scheduler, `npm run import`) refresh the website through a private address protected by a secret setting.
- P5. No database migration scripts; the practice database is imported again.
- P6. If no content can be read during a build, the build stops with a clear message.

## What this changes from earlier decisions

- **REQ-015.** Content still never lives in the code. But a saved copy of the last published content is now kept as files and used when Payload is down (Q2, Q7). ADR-0026's "no page content is kept in code, not even as a fallback" now means "not in the code": the copy is data, rewritten on every publish.
- **ADR-0026 W1.** "Pages are put together on each visit" is replaced by ready-made pages that are rebuilt on publish (Q12). To make that possible, the cookie answer is read in the browser.
- **ADR-0026 W1, the build.** "The build needs no database" is replaced: the build reads the content (Q40).

## Consequences

- Good: no fixed text anywhere, so editors can change every word, and `none` proves it
- Good: the site keeps working, pictures included, when the database is down, even right after a release
- Good: faster pages and pictures, and full control of search settings in the admin
- Cost: more settings for editors to look after
- Cost: a folder of copied content and picture sizes on the server, which also needs backing up (Phase 6)
- Follow-up: the owner decides which services can promise "100% Guaranteed" (Q29)
- Follow-up: someone qualified checks the legal drafts before they go live (Q38, N6)
