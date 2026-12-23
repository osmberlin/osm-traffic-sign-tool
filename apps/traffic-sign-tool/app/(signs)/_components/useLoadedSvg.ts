import { getCachedSvg, loadSvgForSign } from '@app/app/(signs)/_components/svgLoaders'
import type { CountryPrefixType } from '@osm-traffic-signs/converter'
import { useEffect, useState } from 'react'

/** Loads a country SVG by import name, with module-level cache deduplication. */
export const useLoadedSvg = (countryPrefix: CountryPrefixType, svgName: string) => {
  const cacheKey = `${countryPrefix}:${svgName}`
  const cachedFile = getCachedSvg(countryPrefix, svgName)
  const [loadedFileState, setLoadedFileState] = useState(() => ({
    cacheKey,
    file: cachedFile,
    loadAttempted: false,
  }))

  useEffect(() => {
    let isCancelled = false

    if (cachedFile) {
      return () => {
        isCancelled = true
      }
    }

    const finish = (file: string | undefined) => {
      if (!isCancelled) {
        setLoadedFileState({ cacheKey, file, loadAttempted: true })
      }
    }

    loadSvgForSign(countryPrefix, svgName).then(finish, () => finish(undefined))

    return () => {
      isCancelled = true
    }
  }, [cachedFile, cacheKey, countryPrefix, svgName])

  const file =
    cachedFile ?? (loadedFileState.cacheKey === cacheKey ? loadedFileState.file : undefined)
  const loadAttempted =
    loadedFileState.cacheKey === cacheKey ? loadedFileState.loadAttempted : false

  return { file, loadAttempted }
}
