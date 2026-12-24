import type { SignType } from '../../TrafficSignDataTypes.js'

export const _panels: SignType[] = [
  {
    osmValuePart: 'T-5',
    signId: 'T-5',
    name: 'T-5',
    descriptiveName: 'T-5: droga kręta',
    description: null,
    kind: 'condition_modifier',
    tagRecommendationsByGeometry: [
      {
        geometries: ['way'],
        uniqueTags: [
          { key: 'hazard', value: 'curves' },
          { key: 'curves', value: 'extended' },
        ],
      },
    ],
    catalogue: { signCategory: 'condition_modifier' },
    image: {
      kind: 'remote',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:PL_road_sign_T-5.svg',
      licence: 'Public Domain',
    },
  },
  {
    osmValuePart: 'T-16',
    signId: 'T-16',
    name: 'T-16',
    descriptiveName: 'T-16: miejsce wyjazdu pojazdów uprzywilejowanych straży pożarnej',
    description: null,
    kind: 'exception_modifier',
    tagRecommendationsByGeometry: [
      {
        geometries: ['way'],
        uniqueTags: [{ key: 'hazard', value: 'emergency_vehicles' }],
      },
    ],
    catalogue: { signCategory: 'condition_modifier' },
    image: {
      kind: 'remote',
      sourceUrl: 'https://wiki.openstreetmap.org/wiki/File:PL_road_sign_T-16.svg',
      licence: 'Public Domain',
    },
  },
  {
    osmValuePart: 'T-16a',
    signId: 'T-16a',
    name: 'T-16a',
    descriptiveName: 'T-16: miejsce wyjazdu pojazdów uprzywilejowanych pogotowia ratunkowego',
    description: null,
    kind: 'exception_modifier',
    tagRecommendationsByGeometry: [
      {
        geometries: ['way'],
        uniqueTags: [{ key: 'hazard', value: 'emergency_vehicles' }],
      },
    ],
    catalogue: { signCategory: 'condition_modifier' },
    image: {
      kind: 'remote',
      sourceUrl: 'https://wiki.openstreetmap.org/wiki/File:PL_road_sign_T-16a.svg',
      licence: 'Public Domain',
    },
  },
  {
    osmValuePart: 'T-22',
    signId: 'T-22',
    name: 'T-22',
    descriptiveName: 'T-22: nie dotyczy rowerów jednośladowych',
    description: null,
    kind: 'exception_modifier',
    tagRecommendationsByGeometry: [
      {
        geometries: ['way'],
        accessTags: [{ key: 'bicycle', value: 'yes' }],
      },
    ],
    catalogue: { signCategory: 'exception_modifier' },
    image: {
      kind: 'remote',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:PL_road_sign_T-22.svg',
      licence: 'Public Domain',
    },
  },
]
