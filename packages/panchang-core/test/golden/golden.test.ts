import { describe, expect, it } from 'vitest';

import {
  PanchangCalendar,
  TITHI,
  addDays,
  computeDay,
  spanAt,
  zonedMidnight,
  type Interval,
  type Observance,
} from '../../src';
import {
  CITIES,
  COMPLETE_LISTS,
  DAY_TIMES,
  KAAL_WINDOWS,
  SANKASHTI_MOONRISE,
  SINGLE_DATES,
  TITHI_STARTS_IST,
  type CityKey,
} from './data';
import { KNOWN_MISMATCHES } from './known-mismatches';

/** Published times are rounded to the minute; allow that plus a little model difference. */
const TOLERANCE_MIN = 2;

const calendars = new Map<CityKey, PanchangCalendar>();
function calendar(city: CityKey): PanchangCalendar {
  let cal = calendars.get(city);
  if (!cal) {
    cal = new PanchangCalendar(CITIES[city]);
    calendars.set(city, cal);
  }
  return cal;
}

/** "YYYY-MM-DDTHH:MM" local wall time (HH may run past 24 for after-midnight times). */
function local(city: CityKey, value: string): Date {
  const [date, time] = value.split('T') as [string, string];
  const [h, m] = time.split(':').map(Number) as [number, number];
  const days = Math.floor(h / 24);
  const midnight = zonedMidnight(addDays(date, days), CITIES[city].timeZone);
  return new Date(midnight.getTime() + ((h % 24) * 60 + m) * 60_000);
}

function minutesOff(actual: Date, expected: Date): number {
  return Math.round((actual.getTime() - expected.getTime()) / 60_000);
}

const yearCache = new Map<string, Observance[]>();
function observances(city: CityKey, year: number, school: 'smarta' | 'vaishnava'): Observance[] {
  const key = `${city}:${year}:${school}`;
  let list = yearCache.get(key);
  if (!list) {
    list = calendar(city).observances(`${year}-01-01`, `${year}-12-31`, { ekadashiSchool: school });
    yearCache.set(key, list);
  }
  return list;
}

const mismatches: string[] = [];
let checks = 0;
function check(id: string, ok: boolean, detail: string): void {
  checks += 1;
  if (!ok) mismatches.push(`${id}: ${detail}`);
}

describe('golden: observance dates vs Drik Panchang', () => {
  it('complete listing pages (no misses, no extras)', () => {
    for (const list of COMPLETE_LISTS) {
      const school = list.school ?? 'smarta';
      const from = `${list.year}-${list.from}`;
      const to = `${list.year}-${list.to}`;
      const actual = observances(list.city, list.year, school)
        .filter((o) => o.vratKey === list.vratKey && o.date >= from && o.date <= to)
        .map((o) => o.date);
      const expected = list.dates.map((d) => `${list.year}-${d}`);
      for (const date of expected) {
        check(
          `${list.city} ${list.vratKey}${list.school ? `/${school}` : ''} ${date}`,
          actual.includes(date),
          `missing (engine: ${actual.filter((d) => Math.abs(Date.parse(d) - Date.parse(date)) <= 3 * 864e5).join(', ') || 'none nearby'})`,
        );
      }
      for (const date of actual) {
        if (!expected.includes(date)) {
          check(
            `${list.city} ${list.vratKey}${list.school ? `/${school}` : ''} ${date}`,
            false,
            'extra date, not on the Drik list',
          );
        }
      }
    }
    expect(true).toBe(true);
  });

  it('festival dates and Vaishnava Ekadashis', () => {
    for (const single of SINGLE_DATES) {
      const year = Number(single.date.slice(0, 4));
      const school = single.school ?? 'smarta';
      const actual = observances(single.city, year, school)
        .filter((o) => o.vratKey === single.vratKey)
        .map((o) => o.date);
      const near = actual.filter(
        (d) => Math.abs(Date.parse(d) - Date.parse(single.date)) <= 3 * 864e5,
      );
      check(
        `${single.city} ${single.vratKey}${single.school ? `/${school}` : ''} ${single.date}`,
        actual.includes(single.date),
        `engine: ${near.join(', ') || 'none nearby'}`,
      );
    }
  });
});

describe('golden: times vs Drik Panchang', () => {
  it('daily panchang', () => {
    for (const ref of DAY_TIMES) {
      const day = computeDay(CITIES[ref.city], ref.date);
      const id = `${ref.city} ${ref.date}`;
      const time = (label: string, actual: Date | null | undefined, expected?: string) => {
        if (!expected) return;
        if (!actual) return check(`${id} ${label}`, false, 'engine: none');
        const off = minutesOff(
          actual,
          local(ref.city, expected.includes('T') ? expected : `${ref.date}T${expected}`),
        );
        check(`${id} ${label}`, Math.abs(off) <= TOLERANCE_MIN, `${off > 0 ? '+' : ''}${off} min`);
      };
      time('sunrise', day.sunrise, ref.sunrise);
      time('sunset', day.sunset, ref.sunset);
      time('moonrise', day.moonrise, ref.moonrise);
      time('moonset', day.moonset, ref.moonset);
      for (const [index, end] of ref.tithiEnds ?? []) {
        time(`tithi ${index} end`, day.tithis.find((t) => t.index === index)?.end, end);
      }
      for (const [index, end] of ref.nakshatraEnds ?? []) {
        time(`nakshatra ${index} end`, day.nakshatras.find((t) => t.index === index)?.end, end);
      }
      for (const [index, end] of ref.yogaEnds ?? []) {
        time(`yoga ${index} end`, day.yogas.find((t) => t.index === index)?.end, end);
      }
      for (const [name, end] of ref.karanaEnds ?? []) {
        time(`karana ${name} end`, day.karanas.find((t) => t.name === name)?.end, end);
      }
      const interval = (label: string, actual: Interval, expected?: [string, string]) => {
        if (!expected) return;
        time(`${label} start`, actual.start, expected[0]);
        time(`${label} end`, actual.end, expected[1]);
      };
      interval('rahu kaal', day.rahuKaal, ref.rahuKaal);
      interval('yamaganda', day.yamaganda, ref.yamaganda);
      interval('gulika', day.gulika, ref.gulika);
      interval('abhijit', day.abhijit, ref.abhijit);
      if (ref.amanta)
        check(
          `${id} amanta`,
          day.masa.amanta.name === ref.amanta,
          `engine: ${day.masa.amanta.name}`,
        );
      if (ref.purnimanta) {
        check(
          `${id} purnimanta`,
          day.masa.purnimanta.name === ref.purnimanta,
          `engine: ${day.masa.purnimanta.name}`,
        );
      }
    }
  });

  it('tithi start instants across 2026', () => {
    for (const [index, start] of TITHI_STARTS_IST) {
      const expected = local('bengaluru', start);
      const span = spanAt(TITHI, new Date(expected.getTime() + 30 * 60_000));
      const off = span.index === index ? minutesOff(span.start, expected) : NaN;
      check(
        `tithi ${index} start ${start} IST`,
        Math.abs(off) <= TOLERANCE_MIN,
        Number.isNaN(off) ? `engine has tithi ${span.index}` : `${off > 0 ? '+' : ''}${off} min`,
      );
    }
  });

  it('kaal windows', () => {
    for (const [city, kaal, start, end] of KAAL_WINDOWS) {
      const date = start.slice(0, 10);
      const window = computeDay(CITIES[city], date).kaals[kaal];
      for (const [label, actual, expected] of [
        ['start', window.start, start],
        ['end', window.end, end],
      ] as const) {
        const off = minutesOff(actual, local(city, expected));
        check(
          `${city} ${date} ${kaal} ${label}`,
          Math.abs(off) <= TOLERANCE_MIN,
          `${off > 0 ? '+' : ''}${off} min`,
        );
      }
    }
  });

  it('Sankashti moonrise times', () => {
    for (const [city, date, time] of SANKASHTI_MOONRISE) {
      const moonrise = computeDay(CITIES[city], date).moonrise;
      const off = moonrise ? minutesOff(moonrise, local(city, `${date}T${time}`)) : NaN;
      check(
        `${city} ${date} moonrise`,
        Math.abs(off) <= TOLERANCE_MIN,
        Number.isNaN(off) ? 'engine: none' : `${off > 0 ? '+' : ''}${off} min`,
      );
    }
  });
});

describe('golden: summary', () => {
  it('has no mismatches beyond the reviewed list', () => {
    const unexpected = mismatches.filter(
      (m) => !KNOWN_MISMATCHES.some((known) => m.startsWith(known.id)),
    );
    const fixed = KNOWN_MISMATCHES.filter(
      (known) => !mismatches.some((m) => m.startsWith(known.id)),
    );
    console.info(`Golden checks vs Drik Panchang: ${checks}, mismatches: ${mismatches.length}`);
    // Guards against the harness silently checking nothing.
    expect(checks).toBeGreaterThan(350);
    if (mismatches.length > 0) {
      console.info(
        `Golden mismatches vs Drik Panchang (${mismatches.length}):\n  ${mismatches.join('\n  ')}`,
      );
    }
    expect(unexpected, 'new mismatches vs Drik Panchang').toEqual([]);
    expect(
      fixed.map((k) => k.id),
      'listed as known but now matching: remove from known-mismatches.ts',
    ).toEqual([]);
  });
});
