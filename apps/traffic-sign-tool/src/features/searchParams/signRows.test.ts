import { describe, expect, test } from 'vitest'
import { parseSignsParam } from './deSearch'
import { getSignRowKeys, removeSignRow, reorderSignRows, updateSignRowValue } from './signRows'

const signs = (value: string) => parseSignsParam(value, 'DE')
const parts = (list: ReturnType<typeof signs>) => list.map((sign) => sign.osmValuePart)

const twice = signs('DE:240,1001-30[800];241-30,1001-30[800]')

describe('signRows', () => {
  test('gives a sign that is selected twice two keys without the value', () => {
    expect(getSignRowKeys(twice)).toEqual(['240#0', '1001-30#0', '241-30#0', '1001-30#1'])
  })

  test('removes only the given row', () => {
    expect(parts(removeSignRow(twice, '1001-30#1'))).toEqual(['240', '1001-30[800]', '241-30'])
  })

  test('changes the value of only the given row and keeps its key', () => {
    const next = updateSignRowValue(twice, '1001-30#1', '900')
    expect(parts(next)).toEqual(['240', '1001-30[800]', '241-30', '1001-30[900]'])
    expect(getSignRowKeys(next)).toEqual(getSignRowKeys(twice))
  })

  test('keeps both rows of a repeated sign when reordering', () => {
    const next = reorderSignRows(twice, ['241-30#0', '1001-30#1', '240#0', '1001-30#0'])
    expect(parts(next)).toEqual(['241-30', '1001-30[800]', '240', '1001-30[800]'])
  })
})
