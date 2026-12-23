import { describe, expect, test } from 'vitest'
import { writeWikiSnapshot } from './generateWikiSnapshots.js'

describe('writeWikiSnapshot()', () => {
  test('refuses to overwrite a snapshot with no signs', async () => {
    await expect(writeWikiSnapshot('DE', [])).rejects.toThrow('No wiki signs for DE')
  })
})
