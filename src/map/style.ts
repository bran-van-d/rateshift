import type { FeatureCollection } from 'geojson'
import type { StyleSpecification } from 'maplibre-gl'
import { comparisonColors } from '../domain/explore'

export const fitPadding = 19
export const bounds: [[number, number], [number, number]] = [
  [-71.193, 42.227],
  [-70.986, 42.3975],
]

export function bostonStyle(districts: FeatureCollection): StyleSpecification {
  return {
    version: 8,
    sources: {
      context: { type: 'geojson', data: '/geo/context.geojson' },
      areas: { type: 'geojson', data: districts, promoteId: 'id', tolerance: 0 },
    },
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': '#f0eee6' } },
      {
        id: 'park',
        type: 'fill',
        source: 'context',
        filter: ['==', 'kind', 'park'],
        paint: { 'fill-color': '#d3e5cb' },
      },
      {
        id: 'water',
        type: 'fill',
        source: 'context',
        filter: ['==', 'kind', 'water'],
        paint: { 'fill-color': '#c1dfea' },
      },
      {
        id: 'roads',
        type: 'line',
        source: 'context',
        filter: ['in', 'kind', 'road', 'highway'],
        paint: {
          'line-color': '#fffefa',
          'line-width': ['match', ['get', 'kind'], 'highway', 2.7, 1.3],
        },
      },
      {
        id: 'district',
        type: 'fill',
        source: 'areas',
        paint: {
          'fill-color': ['coalesce', ['feature-state', 'color'], comparisonColors.sparse],
          'fill-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.8, 1],
        },
      },
      {
        id: 'borders',
        type: 'line',
        source: 'areas',
        paint: { 'line-color': '#fffefa', 'line-width': 1.5 },
      },
      {
        id: 'selection',
        type: 'line',
        source: 'areas',
        layout: { 'line-join': 'round' },
        paint: {
          'line-color': '#12342e',
          'line-width': 2.75,
          'line-opacity': ['case', ['boolean', ['feature-state', 'selected'], false], 1, 0],
        },
      },
    ],
  }
}
