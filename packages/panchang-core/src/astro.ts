import {
  Body,
  GeoMoon,
  GeoVector,
  MakeTime,
  Observer,
  RotateVector,
  Rotation_EQJ_ECL,
  SearchAltitude,
  SearchRiseSet,
  SphereFromVector,
} from 'astronomy-engine';

import { DAY } from './time';

/**
 * Sun and Moon positions from astronomy-engine (MIT, pure TS). Longitudes are measured in the fixed
 * J2000 ecliptic frame: differences (tithi, karana) are frame-independent, and the sidereal
 * zodiac is fixed to the stars, so one constant ayanamsa offset applies (see ayanamsa.ts).
 */

const EQJ_TO_ECL = Rotation_EQJ_ECL();

/** Apparent geocentric ecliptic longitude of the Sun (J2000 frame), degrees 0–360. */
export function sunLongitude(instant: Date): number {
  const vector = GeoVector(Body.Sun, MakeTime(instant), true);
  return SphereFromVector(RotateVector(EQJ_TO_ECL, vector)).lon;
}

/** Geocentric ecliptic longitude of the Moon (J2000 frame), degrees 0–360. */
export function moonLongitude(instant: Date): number {
  const vector = GeoMoon(MakeTime(instant));
  return SphereFromVector(RotateVector(EQJ_TO_ECL, vector)).lon;
}

/** Moon − Sun, degrees 0–360. Tithi = 12° of this; karana = 6°. */
export function elongation(instant: Date): number {
  return normalize(moonLongitude(instant) - sunLongitude(instant));
}

export function normalize(degrees: number): number {
  const value = degrees % 360;
  return value < 0 ? value + 360 : value;
}

/** Signed smallest difference a − b in degrees, in (−180, 180]. */
export function angleDiff(a: number, b: number): number {
  const d = normalize(a - b);
  return d > 180 ? d - 360 : d;
}

/**
 * Instant near `guess` at which the monotonically increasing angle `angle(t)` equals `target`.
 * Newton iteration with a numeric derivative; converges to well under a second.
 */
export function solveAngle(angle: (t: Date) => number, target: number, guess: Date): Date {
  let t = guess.getTime();
  const h = 600_000; // 10 min for the derivative
  for (let i = 0; i < 20; i += 1) {
    const value = angle(new Date(t));
    const error = angleDiff(target, value);
    if (Math.abs(error) < 1e-7) break;
    const rate = angleDiff(angle(new Date(t + h)), angle(new Date(t - h))) / (2 * h);
    const step = error / rate;
    t += Math.max(-3 * DAY, Math.min(3 * DAY, step));
    if (Math.abs(step) < 50) break;
  }
  return new Date(Math.round(t));
}

export interface Location {
  latitude: number;
  longitude: number;
  /** Metres above sea level. Defaults to 0, which is what most published panchangs use. */
  elevation?: number;
}

function observer(location: Location): Observer {
  return new Observer(location.latitude, location.longitude, location.elevation ?? 0);
}

/**
 * Moon's centre altitude that counts as rise/set. +0.125° is the classical h₀ = 0.7275π − 34′ for
 * the Moon; it reproduces Drik Panchang moonrise and moonset to the minute (Bengaluru, Mumbai,
 * Chennai), whereas the upper-limb-with-refraction rule runs ~4 min wide. Sankashti depends on it.
 */
const MOON_RISE_ALTITUDE = 0.125;

/**
 * Next rise (direction +1) or set (−1) after `from`, within `limitDays`. The Sun uses the upper
 * limb with standard refraction (matches published sunrise); the Moon uses MOON_RISE_ALTITUDE.
 */
export function riseSet(
  body: 'sun' | 'moon',
  direction: 1 | -1,
  location: Location,
  from: Date,
  limitDays: number,
): Date | null {
  const result =
    body === 'sun'
      ? SearchRiseSet(Body.Sun, observer(location), direction, MakeTime(from), limitDays)
      : SearchAltitude(
          Body.Moon,
          observer(location),
          direction,
          MakeTime(from),
          limitDays,
          MOON_RISE_ALTITUDE,
        );
  return result ? result.date : null;
}
