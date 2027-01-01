import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson'
import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from 'maplibre-gl'
import type { Language } from '../../shared/languages.ts'
import { GLYPHS_URL, TILES_URL } from '../config.ts'
import { NAME_SIZE } from './measure-names.ts'
import { NAME_LINE_HEIGHT } from './merge-events.ts'
import { NAMES_FONT, NAMES_FONT_FACES } from './names-font.ts'
import unitsJson from './ukraine-units.json'

export const POINTS_SOURCE = 'event-points'
export const AREAS_SOURCE = 'event-areas'
export const HIGHLIGHT_SOURCE = 'event-highlight'
export const POINTS_LAYER = 'event-points'
export const MERGED_LAYER = 'merged-events'
export const MORE_LAYER = 'show-more'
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
  highlight: '#ffffff',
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
      [HIGHLIGHT_SOURCE]: { type: 'geojson', data: NO_FEATURES },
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
        id: 'event-highlight',
        type: 'fill',
        source: HIGHLIGHT_SOURCE,
        paint: { 'fill-color': COLORS.highlight, 'fill-opacity': 0.2 },
      },
      {
        id: 'event-highlight-border',
        type: 'line',
        source: HIGHLIGHT_SOURCE,
        layout: { 'line-join': 'round' },
        paint: { 'line-color': COLORS.highlight, 'line-width': 2 },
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
      // The names stand under the icons, so that every icon can be clicked.
      {
        id: 'state-names',
        type: 'symbol',
        source: POINTS_SOURCE,
        filter: ['has', 'name'],
        layout: {
          'text-field': ['get', 'name'],
          'text-font': [NAMES_FONT],
          'text-size': NAME_SIZE,
          // `merge-events.ts` breaks the names into lines and places them.
          'text-max-width': 100,
          'text-line-height': NAME_LINE_HEIGHT / NAME_SIZE,
          'text-anchor': ['get', 'anchor'],
          'text-offset': ['array', 'number', 2, ['get', 'offset']],
          'text-allow-overlap': true,
        },
        paint: {
          'text-color': COLORS.stateName,
          'text-halo-color': COLORS.stateNameHalo,
          'text-halo-width': 1.5,
        },
      },
      {
        id: MORE_LAYER,
        type: 'symbol',
        source: POINTS_SOURCE,
        filter: ['has', 'moreOf'],
        layout: {
          'icon-image': ['get', 'image'],
          'icon-offset': ['array', 'number', 2, ['get', 'offset']],
          'icon-allow-overlap': true,
        },
      },
      ...[
        { id: MERGED_LAYER, filter: ['has', 'ids'] satisfies ExpressionSpecification },
        { id: POINTS_LAYER, filter: ['has', 'id'] satisfies ExpressionSpecification },
      ].map(
        ({ id, filter }): LayerSpecification => ({
          id,
          type: 'symbol',
          source: POINTS_SOURCE,
          filter,
          // The map places the top layers first, so the labels of the base map give way to them.
          layout: { 'icon-image': ['get', 'image'], 'icon-allow-overlap': true },
        }),
      ),
    ],
  }
}
