// Disposable prototype values: approximate periods in standard (Earth) days.
// spin is the sidereal rotation (negative = retrograde); orbit is around the Sun.
// For moons, spin equals the orbit around the planet and `year` names the planet.
export const HOMES = {
  earth: { name: 'Earth' },
  mars: { name: 'Mars', spin: 1.025957, orbit: 686.98 },
  venus: { name: 'Venus', spin: -243.023, orbit: 224.701 },
  mercury: { name: 'Mercury', spin: 58.646, orbit: 87.969 },
  io: { name: 'Io', spin: 1.769138, orbit: 4332.59, year: 'Jupiter' },
  titan: { name: 'Titan', spin: 15.945, orbit: 10759.22, year: 'Saturn' },
  oberon: { name: 'Oberon', spin: 13.4632, orbit: 30688.5, year: 'Uranus' },
  charon: { name: 'Charon', spin: 6.3872, orbit: 90560, year: 'Pluto' },
};

export const STANDARD_DATE = '4 January 2126';
export const MINED_STANDARD_YEARS = 11;

// Assumption: every world counts from the start of Mars Year 1.
const EPOCH = Date.parse('1955-04-11T00:00:00Z');
const NOW = Date.parse('2126-01-04T08:00:00Z');

export function calendar(id) {
  const { name, spin, orbit, year = name } = HOMES[id];
  if (!spin) return { name, date: null, span: null };
  const localDay = 1 / Math.abs(1 / spin - 1 / orbit);
  const elapsed = (NOW - EPOCH) / 86400000;
  const years = Math.floor(elapsed / orbit);
  const day = Math.floor((elapsed - years * orbit) / localDay) + 1;
  const mined = (MINED_STANDARD_YEARS * 365.25) / orbit;
  return {
    name,
    date: `day ${day} of ${year} year ${years + 1}`,
    span: mined >= 1 ? `about ${Math.round(mined)} ${year} years` : null,
    localDay,
  };
}
