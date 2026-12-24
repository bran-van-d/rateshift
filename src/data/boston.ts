// City of Boston, Table 16, 2025 single-family column. Asterisks denote zero sales.
// Longwood on the planning map corresponds to Longwood Medical Area in the table.
export const salesPeriod = {
  start: '2025-01-01',
  end: '2025-12-05',
  source:
    'https://content.boston.gov/sites/default/files/file/2026/08/2026_CityofBoston_OS.pdf#page=283',
}

export const MIN_SALES = 10

export type Area = {
  id: string
  name: string
  sales: number
  medianCents: number | null
}

// Neighborhood, number of sales, reported median in whole dollars.
const table = [
  ['Allston', 10, 888950],
  ['Back Bay', 0, null],
  ['Bay Village', 4, 2390000],
  ['Beacon Hill', 13, 3950000],
  ['Brighton', 30, 925000],
  ['Charlestown', 44, 1729250],
  ['Chinatown', 0, null],
  ['Dorchester', 90, 800000],
  ['Downtown', 1, 2250000],
  ['East Boston', 27, 730000],
  ['Fenway', 0, null],
  ['Hyde Park', 88, 685000],
  ['Jamaica Plain', 57, 1256250],
  ['Leather District', 0, null],
  ['Longwood', 0, null],
  ['Mattapan', 28, 622500],
  ['Mission Hill', 3, 863000],
  ['North End', 1, 1350000],
  ['Roslindale', 75, 803000],
  ['Roxbury', 13, 735000],
  ['South Boston', 57, 1050000],
  ['South Boston Waterfront', 0, null],
  ['South End', 17, 4200000],
  ['West End', 0, null],
  ['West Roxbury', 195, 870000],
] as const

export const neighborhoods: readonly Area[] = table.map(([name, sales, dollars]) => ({
  id: name.toLowerCase().replaceAll(' ', '-'),
  name,
  sales,
  medianCents: dollars === null ? null : dollars * 100,
}))
