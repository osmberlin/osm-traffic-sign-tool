import { useLoadedSvg } from '@app/app/(signs)/_components/useLoadedSvg'
import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

vi.mock('@app/app/(signs)/_components/svgLoaders', () => ({
  getCachedSvg: () => undefined,
  loadSvgForSign: () => Promise.reject(new Error('blocked')),
}))

describe('useLoadedSvg', () => {
  test('reports a failed load as attempted', async () => {
    const { result } = renderHook(() => useLoadedSvg('DE', 'DE_240'))

    await waitFor(() => expect(result.current.loadAttempted).toBe(true))
    expect(result.current.file).toBeUndefined()
  })
})
