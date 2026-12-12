import { moonLongitude, normalize, sunLongitude } from './astro';

/**
 * Lahiri (Chitrapaksha) ayanamsa, as defined by the Indian Calendar Reform Committee: 23°15′00.658″
 * on 1956-03-21 00:00 TT, a true value. Without nutation (16.777″ that day) the mean ayanamsa is
 * 23.245522556°, the reference Swiss Ephemeris uses.
 *
 * Carried to J2000 with IAU 2006 general precession, p_A = 5028.796195″T + 1.1054348″T², from
 * T₀ = (2435553.5 − 2451545) / 36525. Because the engine measures longitudes in the fixed J2000
 * ecliptic, where the sidereal zero point does not move, this one constant is the whole offset:
 * sidereal = J2000 longitude − LAHIRI_J2000. Nutation cancels by construction.
 */
const T0 = (2435553.5 - 2451545.0) / 36525;
const PRECESSION_TO_J2000 = -(5028.796195 * T0 + 1.1054348 * T0 * T0) / 3600;

export const LAHIRI_J2000 = 23.245522556 + PRECESSION_TO_J2000;

export function siderealSun(instant: Date): number {
  return normalize(sunLongitude(instant) - LAHIRI_J2000);
}

export function siderealMoon(instant: Date): number {
  return normalize(moonLongitude(instant) - LAHIRI_J2000);
}
