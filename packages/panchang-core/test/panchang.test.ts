import { describe, expect, it } from 'vitest';

import {
  CHOGHADIYA_NAMES,
  LAHIRI_J2000,
  NAKSHATRAS,
  YOGAS,
  computeDay,
  karanaName,
  lunarMonthAt,
  purnimantaMasa,
  tithiName,
  type Place,
} from '../src';

const BENGALURU: Place = { latitude: 12.97194, longitude: 77.59369, timeZone: 'Asia/Kolkata' };
const LONDON: Place = { latitude: 51.50833, longitude: -0.12556, timeZone: 'Europe/London' };

describe('names', () => {
  it('names tithis, nakshatras, yogas and karanas', () => {
    expect([1, 11, 15, 16, 26, 29, 30].map(tithiName)).toEqual([
      'Pratipada',
      'Ekadashi',
      'Purnima',
      'Pratipada',
      'Ekadashi',
      'Chaturdashi',
      'Amavasya',
    ]);
    expect(NAKSHATRAS).toHaveLength(27);
    expect(YOGAS).toHaveLength(27);
    // 60 karanas: Kimstughna, 8 rounds of the 7 movable ones, then the 3 fixed ones.
    const karanas = Array.from({ length: 60 }, (_, i) => karanaName(i + 1));
    expect(karanas.slice(0, 3)).toEqual(['Kimstughna', 'Bava', 'Balava']);
    expect(karanas.slice(55)).toEqual(['Vanija', 'Vishti', 'Shakuni', 'Chatushpada', 'Naga']);
    expect(karanas.filter((k) => k === 'Vishti')).toHaveLength(8);
  });
});

describe('ayanamsa', () => {
  it('is Lahiri: 23°51′25″ at J2000 (Swiss Ephemeris reference value)', () => {
    expect(LAHIRI_J2000 * 3600).toBeCloseTo(23 * 3600 + 51 * 60 + 25.4, 0);
  });
});

describe('computeDay', () => {
  const day = computeDay(BENGALURU, '2026-12-12');

  it('orders the day and keeps every element span contiguous', () => {
    expect(day.sunrise < day.sunset && day.sunset < day.nextSunrise).toBe(true);
    for (const spans of [day.tithis, day.nakshatras, day.yogas, day.karanas]) {
      expect(spans[0]!.start.getTime()).toBeLessThanOrEqual(day.sunrise.getTime());
      expect(spans.at(-1)!.end.getTime()).toBeGreaterThanOrEqual(day.nextSunrise.getTime());
      spans.slice(1).forEach((span, i) => expect(span.start).toEqual(spans[i]!.end));
    }
  });

  it('splits the day into eighths for Rahu Kaal / Yamaganda / Gulika (Saturday)', () => {
    const eighth = (day.sunset.getTime() - day.sunrise.getTime()) / 8;
    expect(day.rahuKaal.start.getTime() - day.sunrise.getTime()).toBeCloseTo(2 * eighth, -3);
    expect(day.yamaganda.start.getTime() - day.sunrise.getTime()).toBeCloseTo(5 * eighth, -3);
    expect(day.gulika.start).toEqual(day.sunrise);
  });

  it('follows the Choghadiya sequences', () => {
    // Saturday: day starts at Kaal, night at Labh.
    expect(day.choghadiya.day.map((c) => c.name)).toEqual([
      'Kaal',
      'Shubh',
      'Rog',
      'Udveg',
      'Char',
      'Labh',
      'Amrit',
      'Kaal',
    ]);
    expect(day.choghadiya.night.map((c) => c.name)).toEqual([
      'Labh',
      'Udveg',
      'Shubh',
      'Amrit',
      'Char',
      'Rog',
      'Kaal',
      'Labh',
    ]);
    expect(day.choghadiya.night.at(-1)!.end).toEqual(day.nextSunrise);
    const sunday = computeDay(BENGALURU, '2026-12-13').choghadiya;
    expect(sunday.day[0]!.name).toBe('Udveg');
    expect(sunday.night[0]!.name).toBe('Shubh');
    expect(new Set(sunday.day.map((c) => c.name)).size).toBeLessThanOrEqual(
      CHOGHADIYA_NAMES.length,
    );
  });

  it('derives kaal windows from sunrise, sunset and next sunrise', () => {
    const { kaals } = day;
    expect(day.sunrise.getTime() - kaals.arunodaya.start.getTime()).toBe(96 * 60_000);
    expect(kaals.pradosh.start).toEqual(day.sunset);
    expect(kaals.nishita.start < kaals.nishita.end).toBe(true);
    expect(kaals.madhyahna.start.getTime()).toBeGreaterThan(day.sunrise.getTime());
    expect(kaals.madhyahna.end.getTime()).toBeLessThan(day.sunset.getTime());
  });

  it('labels kshaya and vriddhi tithis', () => {
    // 19 Mar 2026 (Drik): Shukla Pratipada begins 06:52 and ends 04:52 the next morning, so it
    // never sees a sunrise.
    const kshaya = computeDay(BENGALURU, '2026-03-19');
    expect(kshaya.tithi.index).toBe(30);
    expect(kshaya.tithis.find((t) => t.index === 1)?.kshaya).toBe(true);
    // 26–27 May 2026 (Drik): Ekadashi from 05:10 May 26 to 06:21 May 27 spans two sunrises.
    const vriddhi = computeDay(BENGALURU, '2026-05-26');
    expect(vriddhi.tithi).toMatchObject({ index: 11, vriddhi: true });
  });

  it('works at high latitude in summer (London)', () => {
    const summer = computeDay(LONDON, '2026-06-21');
    expect(summer.sunset.getTime() - summer.sunrise.getTime()).toBeGreaterThan(16 * 3_600_000);
    expect(summer.choghadiya.night).toHaveLength(8);
  });

  it('rejects invalid dates', () => {
    expect(() => computeDay(BENGALURU, '2026-13-01')).toThrow(RangeError);
  });
});

describe('masa', () => {
  it('detects Adhik Jyeshtha in 2026 (Drik: "Adhika Masik Shivaratri", Jun 13)', () => {
    const adhik = lunarMonthAt(new Date('2026-06-13T12:00:00Z'));
    expect(adhik.masa).toEqual({ index: 2, name: 'Jyeshtha', adhik: true });
    const nija = lunarMonthAt(new Date('2026-07-01T12:00:00Z'));
    expect(nija.masa).toEqual({ index: 2, name: 'Jyeshtha', adhik: false });
    const before = lunarMonthAt(new Date('2026-05-05T12:00:00Z'));
    expect(before.masa).toEqual({ index: 1, name: 'Vaishakha', adhik: false });
    expect(adhik.start.getTime()).toBe(before.end.getTime());
  });

  it('shifts the Krishna half to the next month in Purnimanta, except in an Adhik month', () => {
    const phalguna = { index: 11, name: 'Phalguna', adhik: false };
    expect(purnimantaMasa(phalguna, 'shukla').name).toBe('Phalguna');
    expect(purnimantaMasa(phalguna, 'krishna').name).toBe('Chaitra');
    const adhikJyeshtha = { index: 2, name: 'Jyeshtha', adhik: true };
    expect(purnimantaMasa(adhikJyeshtha, 'krishna')).toEqual(adhikJyeshtha);
  });

  it('agrees with Drik on the Purnimanta month of a Krishna-paksha day', () => {
    // Drik: Sankashti on 6 Jan 2026 is "Magha Krishna Chaturthi" (Purnimanta).
    expect(computeDay(BENGALURU, '2026-01-06').masa).toMatchObject({
      amanta: { name: 'Pausha' },
      purnimanta: { name: 'Magha' },
    });
  });
});
