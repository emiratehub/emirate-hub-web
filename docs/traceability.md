# Traceability

How it links: **REQ** (the need) → **ADR** (the decision) → **Issue** (the work) → **PR** (the change) → **Release** (when it went live) → **Test** (the proof).

- Tests name the requirement they prove, for example `it('REQ-004: an editor cannot delete a service', …)`.
- The Test cell names the file and requirement, for example `access.spec.ts` › REQ-004. A recorded manual check starts with `Manual:`.
- State matches the Status in [requirements.md](requirements.md).

| REQ | ADR | Issue | PR | Release | Test | State |
|---|---|---|---|---|---|---|
| REQ-001 | 0013, 0023 | #28, #42 | #36, #43 | – | `cms/accounts.spec.ts` › REQ-001 | Done |
| REQ-002 | 0013, 0024 | #49, #50, #61, #53 | #57, #58, #63, #64 | – | `cms/writing.spec.ts` › REQ-002, `cms/pages.spec.ts` › REQ-002, `cms/roles.spec.ts` › REQ-002 | Done |
| REQ-003 | 0013, 0024 | #48, #51, #61 | #56, #59, #63 | – | `cms/lead-statuses.spec.ts` › REQ-003, `cms/settings.spec.ts` › REQ-003, `cms/roles.spec.ts` › REQ-003 | Done |
| REQ-004 | 0013, 0024 | #47, #61 | #55, #63 | – | `cms/services.spec.ts` › REQ-004, `cms/roles.spec.ts` › REQ-004, `cms/going-public.spec.ts` › REQ-004 | Done |
| REQ-005 | 0013 | #28 | #36 | – | `cms/accounts.spec.ts` › REQ-005 | Done |
| REQ-006 | 0005, 0024 | #46, #47, #49, #50, #61 | #54, #55, #57, #58, #63 | – | `cms/publishing.spec.ts` › REQ-006, `cms/services.spec.ts` › REQ-006, `cms/writing.spec.ts` › REQ-006, `cms/pages.spec.ts` › REQ-006, `cms/going-public.spec.ts` › REQ-006 | Done |
| REQ-007 | 0005, 0026 | #85, #89, #109, #182 | #100, #108, #183 | – | `web/preview.spec.ts` › REQ-007, `web/stale-preview.spec.ts` › REQ-007, `cms/live-preview.spec.ts` › REQ-007 | Done |
| REQ-008 | 0018, 0024 | #46, #47, #51 | #54, #55, #59 | – | `cms/publishing.spec.ts` › REQ-008, `cms/services.spec.ts` › REQ-008, `cms/settings.spec.ts` › REQ-008 | Done |
| REQ-009 | 0012, 0024, 0026 | #50, #82, #83, #84, #62 | #58, #93, #94, #97, #106 | – | `cms/pages.spec.ts` › REQ-009, `web/home.spec.ts` › REQ-009, `web/services.spec.ts` › REQ-009, `web/blog.spec.ts` › REQ-009 | Done |
| REQ-010 | 0002, 0026, 0029 | #80, #82, #83, #84, #89, #109, #168, #174, #180, #249 | #90, #93, #94, #97, #108, #170, #175, #181, #250 | – | `web/refresh.spec.ts` › REQ-010, `web/read.spec.ts` › REQ-010, `web/home.spec.ts` › REQ-010, `web/services.spec.ts` › REQ-010, `web/blog.spec.ts` › REQ-010, Manual: a release-style build (CONTENT_SOURCE=copy) shows a new phone number on Home, About, Services and Blog after one save (#250) | Done |
| REQ-011 | 0002, 0019, 0024, 0029 | #47, #49, #50, #168 | #55, #57, #58, #170 | – | `cms/services.spec.ts` › REQ-011, `cms/writing.spec.ts` › REQ-011, `cms/pages.spec.ts` › REQ-011 | Done |
| REQ-012 | 0011, 0026 | #81, #89 | #91 | – | `web/brand.spec.ts` › REQ-012 | Done |
| REQ-013 | 0015 | #30, #39, #42, #155 | #38, #40, #43, #156 | – | `cms/media.spec.ts` › REQ-013 | Done |
| REQ-014 | 0005, 0026 | #81, #84, #89 | #91, #97 | – | `web/site.spec.ts` › REQ-014, `web/blog.spec.ts` › REQ-014 | Done |
| REQ-015 | 0005, 0026, 0029 | #82, #83, #84, #88, #89, #109, #114, #124, #204, #205 | #93, #94, #97, #103, #108, #125 | – | `cms/editor-help.spec.ts` › REQ-015, `web/test-dirs-and-try-again.spec.ts` › REQ-015, `web/copy.spec.ts` › REQ-015, `web/home.spec.ts` › REQ-015, `web/services.spec.ts` › REQ-015, `web/blog.spec.ts` › REQ-015, `web/no-sanity.spec.ts` › REQ-015 | Done |
| REQ-020 | 0005, 0025, 0029 | #65, #66, #67, #69, #76, #70, #168, #174, #178, #180, #214 | #71, #72, #73, #75, #78, #79, #170, #175, #179, #181 | – | `import/snapshot.spec.ts` › REQ-020, `import/fields.spec.ts` › REQ-020, `import/compare.spec.ts` › REQ-020 | Done |
| REQ-021 | 0005, 0025 | #67, #76, #70 | #73, #78, #79 | – | `import/run.spec.ts` › REQ-021, `import/review.spec.ts` › REQ-021 | Done |
| REQ-022 | 0014, 0025 | #67, #76, #70 | #73, #78, #79 | – | `import/run.spec.ts` › REQ-022, `import/review.spec.ts` › REQ-022 | Done |
| REQ-023 | 0005, 0026 | #88, #89, #244, #245 | #105, #246, #247 | – | `web/services.spec.ts` › REQ-023, `hover-colours.spec.ts` › REQ-023, Manual: no social heading when Company details has no accounts (#247) | Done |
| REQ-024 | 0015, 0025 | #65, #68, #76, #70 | #71, #74, #78, #79 | – | `import/snapshot.spec.ts` › REQ-024, `import/lists.spec.ts` › REQ-024, `import/review.spec.ts` › REQ-024 | Done |
| REQ-030 | 0005, 0026 | #87, #89, #201, #291 | #102, #292 | – | `web/seo.spec.ts` › REQ-030, `search.spec.ts` › REQ-030 | Done |
| REQ-031 | 0005, 0026 | #17, #87, #89 | #26, #102 | – | `redirects.spec.ts` › REQ-031, `web/seo.spec.ts` › REQ-031 | Done |
| REQ-032 | 0005, 0021, 0026, 0029 | #87, #89, #201 | #102 | – | `web/seo.spec.ts` › REQ-032 | Done |
| REQ-040 | 0002, 0019, 0032 | #293 | – | – | – | Accepted |
| REQ-041 | 0019, 0032 | #293 | – | – | – | Accepted |
| REQ-042 | 0013, 0019, 0024 | #48 | #56 | – | `cms/lead-statuses.spec.ts` › REQ-042 | Done |
| REQ-043 | 0018, 0032 | #293 | – | – | `web/crm-headers.spec.ts` › REQ-043 | Accepted |
| REQ-044 | 0005 | – | – | – | – | Accepted |
| REQ-050 | 0018, 0021, 0023, 0024 | #31, #42, #46, #61, #62, #109, #172, #176, #182, #184 | #41, #43, #54, #63, #106, #108, #173, #177, #183, #185 | – | `cms/action-log.spec.ts` › REQ-050, `cms/publishing.spec.ts` › REQ-050, `cms/going-public.spec.ts` › REQ-050, `cms/at-once.spec.ts` › REQ-050, `cms/lead-statuses.spec.ts` › REQ-050, `cms/admin-layout.spec.ts` › REQ-050, `cms/action-log-more.spec.ts` › REQ-050, `cms/live-preview.spec.ts` › REQ-050 | Done |
| REQ-051 | 0018, 0023 | #29, #42 | #37, #43 | – | `cms/password.spec.ts` › REQ-051, `redirects.spec.ts` › REQ-051 | Done |
| REQ-052 | 0018 | – | – | – | – | Accepted |
| REQ-053 | 0018, 0021, 0026, 0029 | #86, #89, #107, #193, #216, #252 | #101, #105, #197, #254 | – | `web/consent.spec.ts` › REQ-053, `accessibility.spec.ts` › REQ-053, `office-map.spec.ts` › REQ-053, `consent-banner.spec.ts` › REQ-053 | Done |
| REQ-054 | 0018, 0021 | – | – | – | – | Accepted |
| REQ-055 | 0007, 0008, 0030 | #3, #6, #28, #221 | #9, #21, #36 | – | `no-secrets.spec.ts` › REQ-055, `cms/accounts.spec.ts` › REQ-055, `cms/env.spec.ts` › REQ-055 | Accepted |
| REQ-056 | 0018, 0029 | #218, #227 | #256 | – | `cms/headers.spec.ts` › REQ-056, `security-headers.spec.ts` › REQ-056, Manual: `docs/security-review.md` (#256) | Accepted |
| REQ-060 | 0016, 0030 | #220, #221, #224 | – | – | `release/pack.spec.ts` › REQ-060, `release/check-copy.spec.ts` › REQ-060, `release/notes.spec.ts` › REQ-060, `release/setup-check.spec.ts` › REQ-060 | Accepted |
| REQ-061 | 0016, 0030 | #221, #222, #236 | – | – | `release/deploy.spec.ts` › REQ-061, `release/setup-check.spec.ts` › REQ-061 | Accepted |
| REQ-062 | 0014, 0018 | – | – | – | – | Accepted |
| REQ-063 | 0018, 0021, 0030 | #223 | – | – | `web/health.spec.ts` › REQ-063 | Accepted |
| REQ-064 | 0018, 0021, 0026 | #88, #89, #104, #200, #205 | #105 | – | `web/test-dirs-and-try-again.spec.ts` › REQ-064, `accessibility.spec.ts` › REQ-064, `web/brand.spec.ts` › REQ-064 | Done |
| REQ-065 | 0018 | – | – | – | – | Accepted |
| REQ-066 | 0029 | #132, #134, #136, #138, #155, #165, #190, #191, #192, #198, #199, #205, #248 | #133, #135, #137, #139, #156, #166, #194, #195, #196, #253 | – | `web/service-choice.spec.ts` › REQ-066, `web/post-filter.spec.ts` › REQ-066, `site-text.spec.ts` › REQ-066, `no-fixed-text.spec.ts` › REQ-066, `web/rich-text.spec.ts` › REQ-066, `web/no-fixed-text-code.spec.ts` › REQ-066, `web/lead-problems.spec.ts` › REQ-066, `web/ui-layer.spec.ts` › REQ-066 | Done |
| REQ-067 | 0029 | #122, #155, #163, #199 | #123, #156, #164 | – | `web/source.spec.ts` › REQ-067, `web/ui-layer.spec.ts` › REQ-067 | Done |
| REQ-068 | 0029 | #124, #157, #163 | #125, #158, #164 | – | `web/copy.spec.ts` › REQ-068, `web/site-refresh.spec.ts` › REQ-068, `import/run.spec.ts` › REQ-068, `web/server-start.spec.ts` › REQ-068 | Done |
| REQ-069 | 0029, 0030 | #126, #225 | #127 | – | `web/pictures.spec.ts` › REQ-069, `cms/s3-storage.spec.ts` › REQ-069, `cms/s3-off.spec.ts` › REQ-069 | Done |
| REQ-070 | 0029 | #130, #155, #157, #303 | #131, #156, #158 | – | `web/warm.spec.ts` › REQ-070, `ready-made.spec.ts` › REQ-070, `web/known.spec.ts` › REQ-070 | Done |
| REQ-071 | 0029 | #126 | #127 | – | `web/pictures.spec.ts` › REQ-071 | Done |
| REQ-072 | 0029 | #128, #203, #251, #291 | #129, #255, #292 | – | `cms/picture-sizes.spec.ts` › REQ-072, `cms/missing-sizes.spec.ts` › REQ-072, `web/picture-sources.spec.ts` › REQ-072, `pictures.spec.ts` › REQ-072 | Done |
| REQ-073 | 0029 | #140 | #141 | – | `web/seo.spec.ts` › REQ-073, `search.spec.ts` › REQ-073 | Done |
| REQ-074 | 0029 | #140 | #141 | – | `web/seo.spec.ts` › REQ-074 | Done |
| REQ-075 | 0029 | #140, #174 | #141, #175 | – | `web/seo.spec.ts` › REQ-075, `search.spec.ts` › REQ-075 | Done |
| REQ-076 | 0029 | #142, #174 | #143, #175 | – | `web/schema.spec.ts` › REQ-076, `search.spec.ts` › REQ-076 | Done |
| REQ-077 | 0029 | #142, #174, #274 | #143, #175, #275 | – | `web/schema.spec.ts` › REQ-077, `search.spec.ts` › REQ-077, `web/favicon.spec.ts` › REQ-077 | Done |
| REQ-078 | 0029 | #138 | #139 | – | `service-overview.spec.ts` › REQ-078, `import/lists.spec.ts` › REQ-078 | Done |
| REQ-079 | 0029 | #148, #157, #165, #176 | #149, #158, #166, #177 | – | `cms/schedule.spec.ts` › REQ-079, `web/server-start.spec.ts` › REQ-079, `cms/action-log-more.spec.ts` › REQ-079 | Done |
| REQ-080 | 0029 | #150, #163, #165 | #151, #164, #166 | – | `web/redirects.spec.ts` › REQ-080, `search.spec.ts` › REQ-080 | Done |
| REQ-081 | 0029 | #144 | #145 | – | `cms/search-preview.spec.ts` › REQ-081 | Done |
| REQ-082 | 0029 | #146 | #147 | – | `cms/authors.spec.ts` › REQ-082, `web/blog.spec.ts` › REQ-082, `site-text.spec.ts` › REQ-082 | Done |
| REQ-083 | 0029 | #152 | #153 | – | `cms/legal-drafts.spec.ts` › REQ-083 | Done |
| REQ-084 | 0029 | #77, #163 | #154, #164 | – | `import/leftovers.spec.ts` › REQ-084, `cms/in-use.spec.ts` › REQ-084 | Done |
| REQ-085 | 0029 | #169, #172, #186, #188 | #171, #173, #187, #189 | – | `cms/admin-layout.spec.ts` › REQ-085 | Done |
| REQ-086 | 0031 | #257, #258, #264 | #265, #266 | – | `cms/mcp-oauth-rules.spec.ts` › REQ-086, `cms/mcp-connector.spec.ts` › REQ-086, Manual: the whole sign-in over HTTP against a release-style build (#266) | Accepted |
| REQ-087 | 0031 | #257, #259, #260 | #265, #266, #267 | – | `cms/mcp-connector.spec.ts` › REQ-087 | Accepted |
| REQ-088 | 0031 | #257, #260, #261 | #265, #268, #269 | – | `cms/mcp-connector.spec.ts` › REQ-088, `cms/mcp-content-rules.spec.ts` › REQ-088 | Accepted |
| REQ-089 | 0031 | #257, #262 | #265, #270 | – | `cms/mcp-connector.spec.ts` › REQ-089, `cms/mcp-content-rules.spec.ts` › REQ-089 | Accepted |
| REQ-090 | 0031 | #257, #262 | #265, #270 | – | `cms/mcp-connector.spec.ts` › REQ-090 | Accepted |
| REQ-091 | 0031 | #257, #259, #272 | #265, #266, #267, #273 | – | `cms/mcp-connector.spec.ts` › REQ-091, `cms/action-log-claude.spec.ts` › REQ-091 | Accepted |
| REQ-092 | 0031 | #257, #258, #263 | #265, #266, #271 | – | `cms/mcp-oauth-rules.spec.ts` › REQ-092, `cms/mcp-connector.spec.ts` › REQ-092, `cms/mcp-off.spec.ts` › REQ-092 | Accepted |
| REQ-093 | 0031 | #276, #278 | #283, #284 | – | `cms/mcp-connector.spec.ts` › REQ-093 | Accepted |
| REQ-094 | 0031 | #276, #279 | #283, #285 | – | `cms/mcp-connector.spec.ts` › REQ-094 | Accepted |
| REQ-095 | 0031 | #276, #280 | #283, #286 | – | `cms/mcp-connector.spec.ts` › REQ-095 | Accepted |
| REQ-096 | 0031 | #276, #281, #289 | #283, #287, #290 | – | `cms/mcp-check.spec.ts` › REQ-096, `cms/mcp-connector.spec.ts` › REQ-096 | Accepted |
| REQ-097 | 0031 | #276, #282 | #283, #288 | – | `cms/mcp-connector.spec.ts` › REQ-097 | Accepted |
| REQ-098 | 0033 | #299 | – | – | `cms/crm-services.spec.ts` › REQ-098 | Accepted |
