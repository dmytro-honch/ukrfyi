import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson'
import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl'
import type { Language } from '../../shared/languages.ts'
import { GLYPHS_URL, TILES_URL } from '../config.ts'
import { NAMES_FONT, NAMES_FONT_FACES } from './names-font.ts'
import unitsJson from './ukraine-units.json'

export const POINTS_SOURCE = 'event-points'
export const AREAS_SOURCE = 'event-areas'
export const POINTS_LAYER = 'event-points'
export const AREAS_LAYER = 'event-areas'

export const UKRAINE_BOUNDS: [number, number, number, number] = [22.1, 44.3, 40.3, 52.4]

const NO_FEATURES: FeatureCollection = { type: 'FeatureCollection', features: [] }

const units = unitsJson as unknown as FeatureCollection<Polygon | MultiPolygon>

const COLORS = {
  land: '#4a5464',
  ukraine: '#65728a',
  water: '#1f4a80',
  border: '#2b3340',
  label: '#cdcdcd',
  labelHalo: '#2b3340',
  stateName: '#ffffff',
  stateNameHalo: '#04010a',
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
    'font-faces': { [NAMES_FONT]: NAMES_FONT_FACES },
    sources: {
      base: { type: 'vector', url: TILES_URL },
      ukraine: {
        type: 'geojson',
        data: units,
        attribution:
          '<a href="https://www.geoboundaries.org/" target="_blank">geoBoundaries</a> ' +
          '<a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap</a>',
      },
      // Simplified, the thin rings of a soft edge would cross each other and cover the whole area.
      [AREAS_SOURCE]: { type: 'geojson', data: NO_FEATURES, tolerance: 0 },
      [POINTS_SOURCE]: { type: 'geojson', data: NO_FEATURES },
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
        id: AREAS_LAYER,
        type: 'fill',
        source: AREAS_SOURCE,
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['get', 'opacity'],
          // Otherwise every part of a soft edge gets an outline.
          'fill-antialias': false,
        },
      },
      {
        id: 'event-area-borders',
        type: 'line',
        source: AREAS_SOURCE,
        filter: ['get', 'hasBorder'],
        layout: { 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 3, 1.5, 10, 4],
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
        id: POINTS_LAYER,
        type: 'circle',
        source: POINTS_SOURCE,
        paint: {
          'circle-color': ['get', 'color'],
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 6, 10, 10],
          'circle-stroke-color': '#000000',
          'circle-stroke-width': 1.5,
        },
      },
      {
        // The map places the names of the top layer first, so other labels give way to them.
        // States always have a name; another event has one while it is selected.
        id: 'state-names',
        type: 'symbol',
        source: POINTS_SOURCE,
        filter: ['get', 'hasName'],
        layout: {
          'text-field': ['get', 'title'],
          'text-font': [NAMES_FONT],
          'text-size': ['interpolate', ['linear'], ['zoom'], 3, 13, 10, 18],
          'text-max-width': 9,
          'text-anchor': 'top',
          'text-offset': [0, 0.8],
          'text-allow-overlap': true,
        },
        paint: {
          'text-color': COLORS.stateName,
          'text-halo-color': COLORS.stateNameHalo,
          'text-halo-width': 1.5,
        },
      },
    ],
  }
}
