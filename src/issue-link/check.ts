/** ADR-0017: every pull request closes an issue. Dependabot's are the one exception. */
const LINK = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\s+(?:[\w.-]+\/[\w.-]+)?#\d+\b/i

export const hasIssueLink = (body: string, author: string): boolean =>
  author === 'dependabot[bot]' || LINK.test(body.replace(/<!--[\s\S]*?(?:-->|$)/g, ''))
