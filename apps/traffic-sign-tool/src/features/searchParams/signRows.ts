import {
  combineSignIdSignValue,
  type SignStateType,
  splitSignIdSignValue,
} from '@osm-traffic-signs/converter'

/**
 * One key per selected sign: `signId` plus its occurrence, so the same sign can be selected twice.
 * The value is not part of the key, so editing a value keeps the row.
 */
export const getSignRowKeys = (signs: SignStateType[]) => {
  const occurrences = new Map<string, number>()
  return signs.map((sign) => {
    const { signId } = splitSignIdSignValue(sign.osmValuePart)
    const occurrence = occurrences.get(signId) ?? 0
    occurrences.set(signId, occurrence + 1)
    return `${signId}#${occurrence}`
  })
}

export const removeSignRow = (signs: SignStateType[], rowKey: string) => {
  const rowKeys = getSignRowKeys(signs)
  return signs.filter((_, index) => rowKeys[index] !== rowKey)
}

export const reorderSignRows = (signs: SignStateType[], orderedRowKeys: string[]) => {
  const rowKeys = getSignRowKeys(signs)
  return orderedRowKeys.flatMap((rowKey) => signs[rowKeys.indexOf(rowKey)] ?? [])
}

export const updateSignRowValue = (
  signs: SignStateType[],
  rowKey: string,
  newValue: string,
): SignStateType[] => {
  const rowKeys = getSignRowKeys(signs)
  return signs.map((sign, index) => {
    if (rowKeys[index] !== rowKey) return sign

    const { signId } = splitSignIdSignValue(sign.osmValuePart)
    const defaultValue =
      'valuePrompt' in sign && sign.valuePrompt ? sign.valuePrompt.defaultValue : undefined

    return {
      ...sign,
      signValue: newValue,
      osmValuePart: combineSignIdSignValue(signId, newValue || defaultValue),
    } as SignStateType
  })
}
