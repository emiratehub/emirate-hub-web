import { FIELDS } from './fields'

/** `docs/import-fields.md`, made from the field map so the two can't disagree. */
export const fieldsDoc = () => {
  const lines = [
    '# Where each Sanity field goes',
    '',
    'Made from `src/import/fields.ts` by `npm run import:fields`. Don\'t edit it by hand.',
    'The import stops if Sanity has a field that isn\'t listed here (REQ-020, ADR-0025).',
    '',
  ]
  for (const [type, rules] of Object.entries(FIELDS)) {
    lines.push(`## ${type}`, '')
    if (typeof rules.dropped === 'string') {
      lines.push(`Dropped: ${rules.dropped}.`, '')
      continue
    }
    lines.push('| Sanity field | Goes to | Or dropped, because |', '|---|---|---|')
    for (const [path, rule] of Object.entries(rules)) {
      lines.push('to' in rule ? `| \`${path}\` | \`${rule.to}\` | |` : `| \`${path}\` | | ${rule.dropped} |`)
    }
    lines.push('')
  }
  return lines.join('\n')
}
