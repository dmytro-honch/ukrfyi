import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson'
import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl'
import type { Language } from '../../shared/languages.ts'
import { GLYPHS_URL, TILES_URL } from '../config.ts'
import unitsJson from './ukraine-units.json'

export const EVENTS_SOURCE = 'events'

export const UKRAINE_BOUNDS: [number, number, number, number] = [22.1, 44.3, 40.3, 52.4]

const units = unitsJson as unknown as FeatureCollection<Polygon | MultiPolygon>

const COLORS = {
  land: '#4a5464',
  ukraine: '#65728a',
  water: '#1f4a80',
  border: '#2b3340',
  label: '#cdcdcd',
  labelHalo: '#2b3340',
}

const LABEL_PAINT = {
  'text-color': COLORS.label,
  'text-halo-color': COLORS.labelHalo,
  'text-halo-width': 1,
}

/** City names as the tiles spell them, each followed by the official Ukrainian romanization to show instead. */
const SPELLING_FIXES = ['Yevpatoriya', 'Yevpatoriia'] as const

const IN_UKRAINE: ExpressionSpecification = ['within', units]

/**
 * The base map: modern borders as a quiet background to the events (AD-2).
 * Ukraine's area and unit borders come from our own file, which includes Crimea (AD-15).
 */
export function mapStyle(language: Language): StyleSpecification {
  // Without a name in this language there is no label: the default name can be Russian in Crimea.
  const name: ExpressionSpecification = ['coalesce', ['get', `name:${language}`], '']
  const cityName: ExpressionSpecification = ['match', name, ...SPELLING_FIXES, name]

  return {
    version: 8,
    glyphs: GLYPHS_URL,
    sources: {
      base: { type: 'vector', url: TILES_URL },
      ukraine: {
        type: 'geojson',
        data: units,
        attribution:
          '<a href="https://www.geoboundaries.org/" target="_blank">geoBoundaries</a> ' +
          '<a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap</a>',
      },
      [EVENTS_SOURCE]: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': COLORS.land } },
      {
        id: 'ukraine',
        type: 'fill',
        source: 'ukraine',
        paint: { 'fill-color': COLORS.ukraine },
      },
      {
        id: 'water',
        type: 'fill',
        source: 'base',
        'source-layer': 'water',
        filter: ['!=', ['get', 'brunnel'], 'tunnel'],
        paint: { 'fill-color': COLORS.water },
      },
      {
        id: 'unit-borders',
        type: 'line',
        source: 'ukraine',
        layout: { 'line-join': 'round' },
        paint: {
          'line-color': COLORS.border,
          'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.6, 10, 1.6],
        },
      },
      {
        id: 'country-borders',
        type: 'line',
        source: 'base',
        'source-layer': 'boundary',
        // Russia's claims are among the disputed lines (AD-3).
        filter: [
          'all',
          ['==', ['get', 'admin_level'], 2],
          ['!=', ['get', 'maritime'], 1],
          ['!=', ['get', 'disputed'], 1],
          ['!', ['has', 'claimed_by']],
        ],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': COLORS.border,
          'line-width': ['interpolate', ['linear'], ['zoom'], 3, 1, 10, 3],
        },
      },
      {
        id: 'cities',
        type: 'symbol',
        source: 'base',
        'source-layer': 'place',
        // Only cities: the tiles name many Crimean towns in English after their Russian names.
        filter: ['all', ['==', ['get', 'class'], 'city'], IN_UKRAINE],
        layout: {
          'text-field': cityName,
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 4, 10, 10, 14],
          'text-max-width': 8,
          'symbol-sort-key': ['get', 'rank'],
        },
        paint: LABEL_PAINT,
      },
      {
        id: 'countries',
        type: 'symbol',
        source: 'base',
        'source-layer': 'place',
        maxzoom: 7,
        filter: ['==', ['get', 'class'], 'country'],
        layout: {
          'text-field': name,
          'text-font': ['Noto Sans Bold'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 3, 10, 7, 16],
          'text-max-width': 7,
          'symbol-sort-key': ['get', 'rank'],
        },
        paint: LABEL_PAINT,
      },
      {
        id: 'event-points',
        type: 'circle',
        source: EVENTS_SOURCE,
        paint: {
          'circle-color': ['get', 'color'],
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 6, 10, 10],
          'circle-stroke-color': '#000000',
          'circle-stroke-width': 1.5,
        },
      },
    ],
  }
}
