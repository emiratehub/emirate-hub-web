# Differences from the old site (REQ-023)

The new website should look and read like the old one. This page lists every difference found when the two were compared, and who approved it. It covers the 11 addresses in the old sitemap plus Tax Readiness, at 375, 768 and 1440 px wide, compared on 16 December 2026 (screenshots side by side, and the text of each page).

**Status:** *Approved* means an accepted decision already covers it. *For the owner* means it waits for the owner's yes, in the Phase 4 close (#89).

## Approved

| What | Old site | New site | Approved by |
|---|---|---|---|
| Search titles | "Banking \| Emirate Hub Dubai \| Emirate Hub" | "Banking \| Emirate Hub" | ADR-0026 W8 |
| Blog link in the menu and footer | Always shown | Shown only once a post is published | ADR-0026 R6 |
| Legal links in the footer | Always shown, leading to "Coming soon" | Shown only once each page is published | ADR-0026 W5 |
| `/coming-soon` | A page | Sends visitors to the home page | ADR-0026 W6 |
| Home page questions | 5, two of them repeated | 3, the repeats merged | ADR-0026 R2 |
| Colours | 56 separate shades in the code | The 10 brand colours from Payload; some backgrounds are a shade darker or lighter (for example the blog banner is black, not dark navy) | ADR-0026 R4 |
| Cookie banner and "Cookie settings" link | None; tracking started on every visit | Asks first; footer link to change the answer | ADR-0026 W3, REQ-053 |
| Footer services | Included two dead links ("Corporate Bank Account", "Corporate Tax & VAT") | The services chosen in Payload ("Banking", "Tax Readiness") | #17, Phase 3 import |
| Enquiry form service list | The 7 main services | All 13 services | Phase 4 review |
| Home page blog cards | No link | Link to the post | Phase 4 review |
| Blog breadcrumb | "Blogs & Insights" | "Blog" | Phase 4 review |
| Small red text, quiet grey numbers, the green badge, and faded white text on the red price card | Too faint for WCAG AA (#104) | A slightly darker red for small text on light backgrounds, a lighter one on dark, full white on the red card | ADR-0026 W14 (#104) |
| Google map on the About page | Loads as soon as the page opens | A "Show map" button until the visitor clicks it or accepts tracking | ADR-0026 W15 (#107) |

## For the owner

| What | Old site | New site | Why |
|---|---|---|---|
| Social icons in the footer | Five icons (with YouTube) that led nowhere | The four real accounts from Company details, linked; no YouTube, as there is no YouTube address | The old icons were placeholders |
| Visa Services card on the home page | A hand-shortened copy of the text, ending "MOHRE..." | The service's full summary | Home cards now show the service itself, so the text is kept in one place |
| Blog page with no posts | Banner, then the footer | Banner, then "No posts yet." | Says plainly that nothing is missing |
| PRO & Government Liaison, step 1 | Text built into the code | The text from the content, which repeats the step's title ("Document Verification & Attestation") | A typo in the old content that the old site never showed. An editor can fix it in Payload |
| Structured data for search engines | Email `contact@emiratehub.ae`, address "Unit 2204, …" | Email `info@emiratehub.ae` (as in the footer), address "2204, …" | Now read from Company details |
| Privacy Policy and Terms pages | None | None yet: the pages exist in Payload (REQ-014), but nobody has written them | Someone needs to write and publish them in Payload before launch |

## Fixed while comparing

- The services page questions now all start closed, as on the old site (one opened by itself).
- Additional service pages (for example Tax Readiness) say "Key Highlights:" and "ENQUIRE SERVICE" again, as on the old site.
