/**
 * One connector log line. The details go in the message itself, because the production log prints only the
 * message (#272). Never the content (ADR-0031 P21).
 */
export const logLine = (event: string, details: Record<string, unknown>) =>
  `[mcp] ${event} ${Object.entries(details)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${key}=${String(value).replace(/\s+/g, ' ').slice(0, 200)}`)
    .join(' ')}`.trim()
