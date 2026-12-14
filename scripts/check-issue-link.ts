/** Run by the "Issue link" check. The PR text arrives as data in env vars, never as code. */
import { hasIssueLink } from '../src/issue-link/check'

if (!hasIssueLink(process.env.PR_BODY ?? '', process.env.PR_AUTHOR ?? '')) {
  console.error('::error::Link the issue this closes in the description, for example "Closes #12".')
  process.exit(1)
}
console.log('This pull request links an issue.')
