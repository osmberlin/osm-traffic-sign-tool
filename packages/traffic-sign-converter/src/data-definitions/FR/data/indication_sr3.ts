import type { SignType } from '../../TrafficSignDataTypes.js'

export const _indication_sr3: SignType[] = [
  {
    osmValuePart: 'SR3b',
    signId: 'SR3b',
    name: 'SR3b',
    description: null,
    kind: 'traffic_sign',
    tagRecommendationsByGeometry: [
      {
        geometries: ['node'],
        highwayValues: ['speed_camera'],
      },
    ],
    catalogue: { signCategory: 'signpost' },
    image: {
      kind: 'remote',
      sourceUrl: 'https://wiki.openstreetmap.org/wiki/File:France_road_sign_SR3b.svg',
      licence: 'Public Domain',
    },
  },
]
