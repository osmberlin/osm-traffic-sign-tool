export type SignValuePart = {
  value: string
  /** The separator before this part, `undefined` for the first one */
  separator: ',' | ';' | undefined
}

export const splitIntoSignValuePartsWithSeparator = (input: string): SignValuePart[] => {
  // Split on , or ; but NOT if inside [] brackets or "" quotes
  // Negative lookahead ensures we don't split inside brackets or quotes
  // The capture group keeps the separators: [part, separator, part, …]
  const split = input.split(/([,;])(?![^\[\]]*\])(?![^"]*"(?:[^"]*"[^"]*")*[^"]*$)/)
  const parts: SignValuePart[] = []
  for (let index = 0; index < split.length; index += 2) {
    parts.push({
      value: split[index]!.trim(),
      separator: split[index - 1] as SignValuePart['separator'],
    })
  }
  return parts
}

export const splitIntoSignValueParts = (input: string) => {
  return splitIntoSignValuePartsWithSeparator(input).map(({ value }) => value)
}
