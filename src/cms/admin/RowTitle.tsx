'use client'

import { useRowLabel } from '@payloadcms/ui'

import { rowTitle } from './row-title'

/** REQ-085 (ADR-0029 Q58): the title a row shows while it's closed. */
export const RowTitle = ({ singular, from }: { singular: string; from?: string[] }) => {
  const { data, rowNumber } = useRowLabel<unknown>()
  return <span>{rowTitle(data, singular, rowNumber ?? 0, from)}</span>
}
