# Requirements

Each requirement has a permanent ID that is never reused.

**Status:** `Proposed` → `Accepted` (by the owner) → `Done` (merged, with its proof), or `Parked` / `Dropped`.
**Source for all requirements below:** the owner, 14 December 2026, [spec](spec.md) section 6. New ones name their own source.

| ID | Requirement | Source | Phase | Status |
|---|---|---|---|---|
| REQ-001 | Admins and editors can sign in to Payload with their own account | Spec | 1 | Accepted |
| REQ-002 | Admins can do everything. Editors can write and publish pages, services, posts, testimonials, legal pages and images, and nothing else | Spec | 2 | Accepted |
| REQ-003 | Only admins can manage users, lead statuses, brand colours, and search and tracking settings | Spec | 2 | Accepted |
| REQ-004 | Only admins can delete a service or change its web name | Spec | 2 | Accepted |
| REQ-005 | The last admin can't be deleted or turned into an editor | Spec | 1 | Accepted |
| REQ-006 | Content can be saved as a draft, and the public never sees drafts | Spec | 2 | Accepted |
| REQ-007 | Editors can preview a draft on the real page design | Spec | 4 | Accepted |
| REQ-008 | Earlier versions can be viewed and restored | Spec | 2 | Accepted |
| REQ-009 | Sections can be switched on or off, but not reordered | Spec | 2 | Accepted |
| REQ-010 | Publishing shows on the website without a release or a wait | Spec | 4 | Accepted |
| REQ-011 | Service details are entered once and used everywhere | Spec | 2 | Accepted |
| REQ-012 | Changing a brand colour updates the whole website, and a warning appears if text would be hard to read | Spec | 4 | Accepted |
| REQ-013 | Images need alt text | Spec | 1 | Accepted |
| REQ-014 | Privacy Policy and Terms are real, editable pages, linked from the footer | Spec | 4 | Accepted |
| REQ-015 | No page content is kept as a backup in code. If Payload is down, visitors see the last good page | Spec | 4 | Accepted |
| REQ-020 | Every Sanity field is imported or listed as dropped with a reason | Spec | 3 | Accepted |
| REQ-021 | The import can be repeated without creating duplicates | Spec | 3 | Accepted |
| REQ-022 | The import writes nothing unless the database is confirmed by name | Spec | 3 | Accepted |
| REQ-023 | Each page matches the old site at phone, tablet and desktop size, except for approved differences | Spec | 4 | Accepted |
| REQ-024 | Used stock photos are stored in our own media library | Spec | 3 | Accepted |
| REQ-030 | `robots.txt` and the sitemap work and list the right pages | Spec | 4 | Accepted |
| REQ-031 | Every current public address still works or redirects. The internal guide under `/html/` is removed | Spec | 4 | Accepted |
| REQ-032 | Titles, descriptions, share images and structured data match today's, except for approved fixes | Spec | 4 | Accepted |
| REQ-040 | The backend gets services and statuses from Payload, with the same 14 service names and 5 status names | Spec | 5 | Accepted |
| REQ-041 | Enquiries are accepted when Payload is down, including after a backend restart | Spec | 5 | Accepted |
| REQ-042 | There is always exactly one default status, and a status the CRM depends on can't be deleted | Spec | 2 | Accepted |
| REQ-043 | One visitor's activity can't block another visitor's enquiry. The backend trusts a passed-on address only from our own website | Spec | 5 | Accepted |
| REQ-044 | The enquiry form works from start to finish, and shows a clear message when it fails | Spec | 5 | Accepted |
| REQ-050 | Creating, changing, publishing and deleting content, sign-ins and user changes are recorded with the person and time | Spec | 1 | Accepted |
| REQ-051 | Accounts lock for a while after repeated wrong passwords, and weak passwords are refused | Spec | 1 | Accepted |
| REQ-052 | The enquiry form blocks obvious spam without a puzzle for visitors | Spec | 5 | Accepted |
| REQ-053 | Tracking starts only after the visitor agrees, and they can change their mind | Spec | 4 | Accepted |
| REQ-054 | Enquiries older than the agreed period are removed | Spec | 5 | Accepted |
| REQ-055 | The repos contain no secrets or customer data, and no script has a built-in default login | Spec | 0B | Accepted |
| REQ-056 | A security review is done before launch and serious findings are fixed | Spec | 6 | Accepted |
| REQ-060 | Nothing goes live without the owner's approval of that release | Spec | 6 | Accepted |
| REQ-061 | A release that doesn't start properly is undone automatically | Spec | 6 | Accepted |
| REQ-062 | Both databases are backed up daily, away from the server, and a restore has been practised | Spec | 6 | Accepted |
| REQ-063 | A named person is alerted when the website, CRM or API is down, or errors rise | Spec | 6 | Accepted |
| REQ-064 | Pages meet the agreed speed and accessibility targets | Spec | 4 | Accepted |
| REQ-065 | There is an editor guide, plus runbooks for releasing, rolling back, restoring and launching | Spec | 6 | Accepted |
