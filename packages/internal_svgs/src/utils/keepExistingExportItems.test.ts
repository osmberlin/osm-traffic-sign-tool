import { describe, expect, test } from 'vitest'
import { keepExistingExportItems } from './keepExistingExportItems.js'

describe('keepExistingExportItems()', () => {
  test('keeps only items whose file exists', async () => {
    const items = [
      { importName: 'DE_240', fileName: 'DE_240.svg' },
      { importName: 'DE_241', fileName: 'DE_241.svg' },
    ]
    const result = await keepExistingExportItems(items, async (name) => name === 'DE_240.svg')

    expect(result).toEqual([items[0]])
  })
})
