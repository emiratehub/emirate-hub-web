/** The shape every web name has: lowercase letters and numbers in groups joined by single hyphens, at most 60 long. */
export const isWebName = (value: string) => value.length <= 60 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)
