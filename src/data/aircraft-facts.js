// Real measures of the game's planes (official manufacturer and US Air Force
// sheets), for the plane riddles (game/challenges.js, type 17) and the
// comparisons (type 7). `real` is the published value; `len`, `span`,
// `speed` are rounded for mental maths, and the questions say « environ » /
// « about ». Speeds and ranges change with the version and the load.
//   len: length (m), span: wingspan (m), speed: top speed (km/h)
export const AIRCRAFT_FACTS = {
  t6:   { name: 'T-6',     len: 10, span: 10, speed: 600,  real: { len: 10.2, span: 10.2, speed: 585, ceiling: 9400, range: 1670 } },
  pc21: { name: 'PC-21',   len: 11, span: 9,  speed: 700,  real: { len: 11.2, span: 9.1, speed: 685, ceiling: 11600, range: 1330 } },
  c130: { name: 'C-130',   len: 30, span: 40, speed: 650,  real: { len: 29.8, span: 40.4, speed: 670, ceiling: 8600, range: 3300 } },
  a10:  { name: 'A-10',    len: 16, span: 18, speed: 700,  real: { len: 16.3, span: 17.5, speed: 706, ceiling: 13700, range: 4000 } },
  f16:  { name: 'F-16',    len: 15, span: 10, speed: 2100, real: { len: 15.0, span: 9.8, speed: 2120, ceiling: 15200, range: 3200 } },
  f18:  { name: 'F/A-18',  len: 17, span: 12, speed: 1900, real: { len: 17.1, span: 12.3, speed: 1900, ceiling: 15000, range: 3300 } },
  f22:  { name: 'F-22',    len: 19, span: 14, speed: 2400, real: { len: 18.9, span: 13.6, speed: 2410, ceiling: 19800, range: 3000 } },
  f35:  { name: 'F-35',    len: 16, span: 11, speed: 1900, real: { len: 15.7, span: 10.7, speed: 1930, ceiling: 15200, range: 2200 } },
  b2:   { name: 'B-2',     len: 21, span: 52, speed: 1000, real: { len: 21.0, span: 52.4, speed: 1010, ceiling: 15200, range: 11000 } },
  sr71: { name: 'SR-71',   len: 33, span: 17, speed: 3500, real: { len: 32.7, span: 16.9, speed: 3540, ceiling: 25900, range: 5400 } },
  f117: { name: 'F-117',   len: 20, span: 13, speed: 1000, real: { len: 20.1, span: 13.2, speed: 993, ceiling: 13700, range: 1700 } },
};
export const FACT_IDS = Object.keys(AIRCRAFT_FACTS);
