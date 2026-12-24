import { describe, expect, test } from 'vitest'
import { countryDefinitions } from '../data-definitions/countryDefinitions.js'
import type { SignStateType } from '../data-definitions/TrafficSignDataTypes.js'
import { trafficSignTagToSigns } from '../trafficSignTagToSigns/trafficSignTagToSigns.js'
import { combineSignIdSignValue } from '../utils/combineSignIdSignValue.js'
import { signsStateByDescriptiveName } from '../utils/signsByDescriptiveName.js'
import { signsToOptionalTagsBySign } from './signsToOptionalTags.js'
import { signsToTags } from './signsToTags.js'

describe('signsToTags()', () => {
  const data = countryDefinitions.DE

  describe('highway tag', () => {
    test('Collects unique values with highway-class defaults', () => {
      const signs = signsStateByDescriptiveName('DE', data, [
        'Gehweg',
        'Gemeinsamer Fuß- und Radweg',
        'Getrennter Rad- und Gehweg',
      ])
      const result = signsToTags(signs, 'DE', 'way')
      expect(result.get('highway')).toMatchObject(['footway', 'path'])
    })

    test('No empty list', () => {
      const signs = signsStateByDescriptiveName('DE', data, ['Zulässige Höchstgeschwindigkeit'])
      const result = signsToTags(signs, 'DE', 'way')
      expect(result.has('highway')).toBeFalsy()
    })

    test('Handle valueTemplate', () => {
      const signs = signsStateByDescriptiveName('DE', data, ['Tempo ??-Zone'])
      const result = signsToTags(signs, 'DE', 'way')
      expect(result.get('zone:maxspeed')).toBe('DE:47')
    })
  })

  describe('access tag', () => {
    test('Merged access tags', () => {
      const signs = signsStateByDescriptiveName('DE', data, ['Fahrradstraße', 'Anlieger frei'])
      const result = signsToTags(signs, 'DE', 'way')
      expect(result.get('vehicle')).toBe('destination')
    })
  })

  describe('DE:245 Bussonderfahrstreifen', () => {
    test('separate way: highway=service, vehicle=no, bus=designated', () => {
      const signs = signsStateByDescriptiveName('DE', data, ['Bussonderfahrstreifen'])
      const result = signsToTags(signs, 'DE', 'way')
      expect(result.get('highway')).toStrictEqual(['service'])
      expect(result.get('vehicle')).toBe('no')
      expect(result.get('bus')).toBe('designated')
      expect(result.get('traffic_sign')).toBe('DE:245')
    })

    test('separate way: highway=busway when selected', () => {
      const signs = signsStateByDescriptiveName('DE', data, ['Bussonderfahrstreifen'])
      const result = signsToTags(signs, 'DE', 'way', { '245': { highwayClass: 'busway' } })
      expect(result.get('highway')).toStrictEqual(['busway'])
      expect(result.get('vehicle')).toBe('no')
      expect(result.get('bus')).toBe('designated')
    })

    test('separate way: optional lane tags with guidance', () => {
      const signs = signsStateByDescriptiveName('DE', data, ['Bussonderfahrstreifen'])
      const optionalTagsBySign = signsToOptionalTagsBySign(signs, 'way')
      const entry = optionalTagsBySign.get('245')
      expect(entry?.tags.get('lanes:bus')).toBe('*')
      expect(entry?.tags.get('bus:lanes')).toBe('yes|yes|designated')
      expect(entry?.guidance?.lang).toBe('de')
      expect(entry?.guidance?.link).toContain('Busfahrstreifen')
    })

    test('no centerline recommendations', () => {
      const signs = signsStateByDescriptiveName('DE', data, ['Bussonderfahrstreifen'])
      const result = signsToTags(signs, 'DE', 'way_centerline')
      expect(result.size).toBe(0)
    })
  })

  describe('unique tags', () => {
    test('One sign with unique tags', () => {
      const signs = signsStateByDescriptiveName('DE', data, ['Fahrradstraße'])
      const result = signsToTags(signs, 'DE', 'way')
      expect(result.get('bicycle_road')).toBe('yes')
      expect(result.get('bicycle')).toBe('designated')
    })

    test('Tag 2 overwrites Tag 1', () => {
      const signs = [
        {
          recognized: true,
          kind: 'traffic_sign',
          tagRecommendationsByGeometry: [
            { geometries: ['way'], uniqueTags: [{ key: 'foo', value: 'bar' }] },
          ],
        },
        {
          recognized: true,
          kind: 'traffic_sign',
          tagRecommendationsByGeometry: [
            { geometries: ['way'], uniqueTags: [{ key: 'foo', value: 'bar2' }] },
          ],
        },
      ] as SignStateType[]
      const result = signsToTags(signs, 'DE', 'way')
      expect(result.get('foo')).toBe('bar2')
    })

    test('highway tags on unique tags get ignored', () => {
      const signs = [
        {
          recognized: true,
          kind: 'traffic_sign',
          tagRecommendationsByGeometry: [
            {
              geometries: ['way'],
              highwayValues: ['winner1'],
              uniqueTags: [{ key: 'highway', value: 'gets-ignored' }],
            },
          ],
        },
        {
          recognized: true,
          kind: 'traffic_sign',
          tagRecommendationsByGeometry: [{ geometries: ['way'], highwayValues: ['winner2'] }],
        },
      ] as SignStateType[]
      const result = signsToTags(signs, 'DE', 'way')
      expect(result.get('highway')).toStrictEqual(['winner1', 'winner2'])
    })

    test('acces tag overwrite unique tags', () => {
      const signs = [
        {
          recognized: true,
          kind: 'traffic_sign',
          tagRecommendationsByGeometry: [
            {
              geometries: ['way'],
              accessTags: [{ key: 'vehicle', value: 'winner' }],
              uniqueTags: [{ key: 'vehicle', value: 'gets-ignored' }],
            },
          ],
        },
        {
          recognized: true,
          kind: 'traffic_sign',
          tagRecommendationsByGeometry: [
            {
              geometries: ['way'],
              accessTags: [{ key: 'vehicle', value: 'winner2' }],
              uniqueTags: [{ key: 'bicycle', value: 'this-is-intended' }],
            },
          ],
        },
      ] as SignStateType[]
      const result = signsToTags(signs, 'DE', 'way')
      expect(result.get('vehicle')).toBe('winner2')
      expect(result.get('bicycle')).toBe('this-is-intended')
    })
  })

  describe('conditional tag', () => {
    test('Single sign with conditional tag', () => {
      const signs = signsStateByDescriptiveName('DE', data, [
        'Überholverbot für Kraftfahrzeuge aller Art',
      ])
      const result = signsToTags(signs, 'DE', 'way')
      expect(result.get('overtaking')).toBe('no')
    })

    test('Sign group with conditional sign with prompt', () => {
      const signs = signsStateByDescriptiveName('DE', data, [
        'Überholverbot für Kraftfahrzeuge aller Art',
        'Zeitliche Beschränkung',
      ])
      const result = signsToTags(signs, 'DE', 'way')
      expect(result.get('overtaking')).toBeUndefined()
      expect(result.get('overtaking:conditional')).toBe('no @ (16:00-18:00)')
    })

    test('uses dual format for traffic_sign and conditional values', () => {
      const signs = signsStateByDescriptiveName('DE', data, [
        'Zulässige Höchstgeschwindigkeit',
        'Zeitliche Beschränkung',
      ])
      const speedSign = signs.find((sign) => sign.recognized && sign.kind === 'traffic_sign')!
      speedSign.signValue = 80
      speedSign.osmValuePart = combineSignIdSignValue(speedSign.signId, 80)
      const timeSign = signs.find((sign) => sign.recognized && sign.signId === '1040-30')!
      timeSign.signValue = '06:00-18:00'
      timeSign.osmValuePart = combineSignIdSignValue(timeSign.signId, '06:00-18:00')

      const result = signsToTags(signs, 'DE', 'way')
      expect(result.get('maxspeed:conditional')).toBe('80 @ (06:00-18:00)')
      expect(result.get('traffic_sign')).toBe('DE:274-5[80],1040-30[6-18]')
    })

    test('normalizes midnight ranges in conditional output', () => {
      const signs = signsStateByDescriptiveName('DE', data, [
        'Zulässige Höchstgeschwindigkeit',
        'Zeitliche Beschränkung',
      ])
      const speedSign = signs.find((sign) => sign.recognized && sign.kind === 'traffic_sign')!
      speedSign.signValue = 80
      speedSign.osmValuePart = combineSignIdSignValue(speedSign.signId, 80)
      const timeSign = signs.find((sign) => sign.recognized && sign.signId === '1040-30')!
      timeSign.signValue = '22-6'
      timeSign.osmValuePart = combineSignIdSignValue(timeSign.signId, '22-6')

      const result = signsToTags(signs, 'DE', 'way')
      expect(result.get('maxspeed:conditional')).toBe('80 @ (22:00-06:00)')
      expect(result.get('traffic_sign')).toBe('DE:274-5[80],1040-30[22-6]')
    })

    test('normalizes opening_hours-like modifier values for both outputs', () => {
      const signs = signsStateByDescriptiveName('DE', data, [
        'Überholverbot für Kraftfahrzeuge aller Art',
        'Zeitliche Beschränkung: werktags, von-bis',
      ])
      const timeSign = signs.find((sign) => sign.recognized && sign.signId === '1042-31')!
      timeSign.signValue = 'Mo-Sa 1:00-12:30'
      timeSign.osmValuePart = combineSignIdSignValue(timeSign.signId, 'Mo-Sa 1:00-12:30')

      const result = signsToTags(signs, 'DE', 'way')
      expect(result.get('overtaking:conditional')).toBe('no @ (Mo-Sa 01:00-12:30)')
      expect(result.get('traffic_sign')).toBe('DE:276,1042-31[Mo-Sa 1-12:30]')
    })
  })

  describe('https://github.com/osmberlin/osm-traffic-sign-tool/issues/67', () => {
    test('handle the exception_modifier (Verbot außer Lieferverkehr)', () => {
      const signs = signsStateByDescriptiveName('DE', data, [
        'Verbot für Kraftfahrzeuge mit einem zulässigen Gesamtgewicht über 3,5 t…',
        'Lieferverkehr frei',
      ])
      const result = signsToTags(signs, 'DE', 'way')
      expect(result).toMatchObject(
        new Map([
          ['hgv', 'delivery'],
          ['traffic_sign', 'DE:253,1026-35'],
        ]),
      )
    })
    test('handle the condition_modifier (Verbot ab 7.5 t)', () => {
      const signs = signsStateByDescriptiveName('DE', data, [
        'Verbot für Kraftfahrzeuge mit einem zulässigen Gesamtgewicht über 3,5 t…',
        'Massenangabe 7,5 t',
      ])
      const result = signsToTags(signs, 'DE', 'way')
      expect(Object.fromEntries(result)).toEqual({
        'hgv:conditional': 'no @ (maxweightrating>7.5)',
        traffic_sign: 'DE:253,1053-33',
      })
    })
    test('handle the combination of condition_modifier and exception_modifier (Verbot für Lieferverkehr ab 7,5 t)', () => {
      const signs = signsStateByDescriptiveName('DE', data, [
        'Verbot für Kraftfahrzeuge mit einem zulässigen Gesamtgewicht über 3,5 t…',
        'Massenangabe 7,5 t',
        'Lieferverkehr frei',
      ])
      const result = signsToTags(signs, 'DE', 'way')
      expect(Object.fromEntries(result)).toEqual({
        'hgv:conditional': 'delivery @ (maxweightrating>7.5)',
        traffic_sign: 'DE:253,1053-33,1026-35',
      })
    })
  })
})

describe('signsToTags() with several supplementary signs', () => {
  test.each([
    // The ban only applies under the condition (#87)
    [
      'DE:260,1040-31[08-11,16-18]',
      { 'motor_vehicle:conditional': 'no @ (08:00-11:00,16:00-18:00)' },
    ],
    // Several conditions all have to apply
    [
      'DE:253,1053-33,1040-30[22-6]',
      { 'hgv:conditional': 'no @ (maxweightrating>7.5 AND 22:00-06:00)' },
    ],
    [
      'DE:253,1042-30,1053-33',
      { 'hgv:conditional': 'no @ (maxweightrating>7.5 AND (Mo-Sa;PH off))' },
    ],
    ['DE:274-30,1010-51,1040-30[22-6]', { 'maxspeed:conditional': '30 @ (hgv AND 22:00-06:00)' }],
    // Vehicle classes are alternatives
    ['DE:274-30,1010-57,1010-51', { 'maxspeed:conditional': '30 @ (bus); 30 @ (hgv)' }],
    // An exception of a ban at night
    [
      'DE:250,1040-30[19-5],1020-12',
      { 'vehicle:conditional': 'destination @ (19:00-05:00)', bicycle: 'yes' },
    ],
    [
      'DE:250,1040-30[4-19],1024-14',
      { 'vehicle:conditional': 'no @ (04:00-19:00)', bus: 'yes', tourist_bus: 'yes' },
    ],
    [
      'DE:260,1020-30,1040-30[20-6]',
      { 'motor_vehicle:conditional': 'destination @ (20:00-06:00)' },
    ],
    // Deliveries are allowed at this time, the ban applies all day
    [
      'DE:260,1026-35,1040-30[6-10]',
      { motor_vehicle: 'no', 'motor_vehicle:conditional': 'delivery @ (06:00-10:00)' },
    ],
    [
      'DE:260,1020-30,1026-35,1040-30[7-11]',
      {
        motor_vehicle: 'destination',
        'motor_vehicle:conditional': 'destination;delivery @ (07:00-11:00)',
      },
    ],
    [
      'DE:242.1,1026-35,1040-30[7-11]',
      { foot: 'designated', 'access:conditional': 'delivery @ (07:00-11:00)' },
    ],
    // Two times are alternatives, days limit each of them
    [
      'DE:260,1040-30[6-9],1040-30[16-18]',
      { 'motor_vehicle:conditional': 'no @ (06:00-09:00); no @ (16:00-18:00)' },
    ],
    [
      'DE:260,1026-35,1042-38,1040-30[7-11]',
      {
        motor_vehicle: 'no',
        'motor_vehicle:conditional': 'delivery @ ((Mo-Fr;PH off) AND 07:00-11:00)',
      },
    ],
    [
      'DE:242.1,1026-35,1022-10,1040-30[7-11]',
      {
        foot: 'designated',
        'access:conditional': 'delivery @ (07:00-11:00)',
        'bicycle:conditional': 'yes @ (07:00-11:00)',
      },
    ],
    // The same for exceptions with tags of their own such as "Radfahrer frei"
    [
      'DE:242.1,1022-10,1040-30[18-10]',
      { foot: 'designated', 'bicycle:conditional': 'yes @ (18:00-10:00)' },
    ],
    [
      'DE:242.1,1022-10,1026-35,1040-30[6-10]',
      { foot: 'designated', bicycle: 'yes', 'access:conditional': 'delivery @ (06:00-10:00)' },
    ],
    // Next to a ban the time limits the ban
    [
      'DE:260,1022-10,1040-30[6-20]',
      { bicycle: 'yes', 'motor_vehicle:conditional': 'no @ (06:00-20:00)' },
    ],
    [
      'DE:260,1026-35,1022-10,1040-30[7-11]',
      {
        motor_vehicle: 'no',
        bicycle: 'yes',
        'motor_vehicle:conditional': 'delivery @ (07:00-11:00)',
      },
    ],
    [
      'DE:260,1042-38,1042-51,1040-30[7-11]',
      {
        'motor_vehicle:conditional':
          'no @ ((Mo-Fr;PH off) AND 07:00-11:00); no @ (Sa,Su AND 07:00-11:00)',
      },
    ],
    ['DE:274-80,1053-35,1010-51', { 'maxspeed:conditional': '80 @ (hgv AND wet)' }],
    // An empty time is no condition
    ['DE:260,1040-30[ ]', { motor_vehicle: 'no' }],
    ['DE:274-30,1020-30,1010-51', { 'maxspeed:conditional': '30 @ (hgv); none @ (destination)' }],
    // Limits keep their value, exceptions follow
    [
      'DE:262[7.5],1020-30,1026-36',
      {
        maxweight: '7.5',
        'source:maxweight': 'sign',
        'maxweight:conditional': 'none @ (destination); none @ (agricultural)',
      },
    ],
    [
      'DE:274-30,1040-30[22-6],1020-30',
      { 'maxspeed:conditional': '30 @ (22:00-06:00); none @ (destination)' },
    ],
  ])('%s', (value, expected) => {
    const result = Object.fromEntries(signsToTags(trafficSignTagToSigns(value, 'DE'), 'DE', 'way'))
    const { traffic_sign: _, highway: __, 'source:maxspeed': ___, ...rest } = result
    expect(rest).toEqual(expected)
  })
})

describe('signsToTags() from a traffic_sign value', () => {
  const tags = (value: string) => {
    const result = signsToTags(trafficSignTagToSigns(value, 'DE'), 'DE', 'way')
    return Object.fromEntries(result)
  }

  test.each(['DE:260,1026-32,1020-30', 'DE:260,1020-30,1026-32'])(
    'exceptions do not depend on their order: %s',
    (value) => {
      expect(tags(value)).toMatchObject({ motor_vehicle: 'destination', bus: 'yes' })
    },
  )

  test('does not repeat an exception', () => {
    expect(tags('DE:250,1020-12,1020-30').vehicle).toBe('destination')
  })

  test.each([
    ['DE:240,1020-30', 'destination'],
    ['DE:1020-30', 'destination'],
    ['DE:238,1026-36', 'agricultural'],
    ['DE:331.1,1026-36', undefined],
    ['DE:267,1020-30', undefined],
    ['DE:9999,1020-30', undefined],
  ])('an exception opens general access only next to the sign of a path: %s', (value, access) => {
    expect(tags(value).access).toBe(access)
  })

  test('an unknown sign after `;` does not change the sign before', () => {
    const value = 'DE:260,1020-30;9999,1020-30'
    const { highway: _, ...rest } = tags(value)
    expect(rest).toEqual({ motor_vehicle: 'destination', traffic_sign: value })
  })

  test.each([
    ['DE:253,1053-33', 'no @ (maxweightrating>7.5)'],
    ['DE:253,1053-33[7.5]', 'no @ (maxweightrating>7.5)'],
    ['DE:253,1053-33[12]', 'no @ (maxweightrating>12)'],
    ['DE:253,1053-33[2,8]', 'no @ (maxweightrating>2.8)'],
    ['DE:253,1053-33[foo]', 'no @ (maxweightrating>7.5)'],
    ['DE:253,1053-33[ab 12 t]', 'no @ (maxweightrating>12)'],
    ['DE:253[3.5],1040-30[6-18]', 'no @ (06:00-18:00)'],
  ])('keeps the condition of the modifier: %s', (value, conditional) => {
    expect(tags(value)['hgv:conditional']).toBe(conditional)
  })

  test('collects the conditions of several sign groups', () => {
    expect(tags('DE:274-30,1040-30[22-6];274-50,1040-30[6-22]')['maxspeed:conditional']).toBe(
      '30 @ (22:00-06:00); 50 @ (06:00-22:00)',
    )
  })

  test('lists a condition once when several sign groups repeat it', () => {
    const signs = trafficSignTagToSigns('DE:274-30,1010-51;274-30,1010-57;274-30,1010-51', 'DE')
    expect(signsToTags(signs, 'DE', 'way').get('maxspeed:conditional')).toBe(
      '30 @ (hgv); 30 @ (bus)',
    )
  })

  test.each([
    ['DE:262[7,5]', 'maxweight', '7.5'],
    ['DE:108[10%]', 'incline', '-10%'],
    ['DE:108[-12]', 'incline', '-12%'],
    ['DE:110[8]', 'incline', '8%'],
  ])('writes a valid number: %s', (value, key, expected) => {
    expect(tags(value)[key]).toBe(expected)
  })
})
