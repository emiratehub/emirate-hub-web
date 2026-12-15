import type { Copy } from './copy'
import { lists } from './lists'
import { pages } from './pages'
import { pictures } from './pictures'
import type { Item } from './run'

/** Turns a saved copy of Sanity into Payload items, in an order where each one's links exist. */
export const buildItems = (copy: Copy): Item[] => [...pictures(copy), ...lists(copy), ...pages(copy)]
