'use client'

import { useAllFormFields } from '@payloadcms/ui'

import { BRAND_DEFAULTS, type Brand, contrastWarnings } from '../../web/brand'

/** REQ-012: warns, as colours are typed, when a pair would be hard to read. Publishing still works. */
export const ContrastWarning = () => {
  const [fields] = useAllFormFields()
  const brand: Brand = Object.fromEntries(
    Object.keys(BRAND_DEFAULTS).map((name) => [name, typeof fields[name]?.value === 'string' ? fields[name].value : null]),
  )
  const warnings = contrastWarnings(brand)
  if (warnings.length === 0) return null
  return (
    <div role="status" style={{ border: '1px solid var(--theme-warning-500)', borderRadius: 4, padding: '12px 16px', marginBottom: 24 }}>
      <strong>Some text would be hard to read</strong>
      <ul style={{ margin: '8px 0 0', paddingLeft: 20 }}>
        {warnings.map((warning) => (
          <li key={warning}>{warning}</li>
        ))}
      </ul>
    </div>
  )
}
