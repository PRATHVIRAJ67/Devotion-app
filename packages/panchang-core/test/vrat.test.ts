import {
  EKADASHI_SCHOOLS,
  KAALS as SHARED_KAALS,
  TRADITION_SCOPES as SHARED_SCOPES,
} from '@mantra/shared-types';
import { describe, expect, it } from 'vitest';

import {
  KAALS,
  MASAS,
  PanchangCalendar,
  TRADITION_SCOPES,
  VRAT_RULES,
  type EkadashiSchool,
  type Place,
} from '../src';

const BENGALURU: Place = { latitude: 12.97194, longitude: 77.59369, timeZone: 'Asia/Kolkata' };
const MANGALURU: Place = { latitude: 12.91722, longitude: 74.85583, timeZone: 'Asia/Kolkata' };
const blr = new PanchangCalendar(BENGALURU);

function find(
  cal: PanchangCalendar,
  key: string,
  from: string,
  to: string,
  school?: EkadashiSchool,
) {
  const found = cal
    .observances(from, to, school ? { ekadashiSchool: school } : {})
    .filter((o) => o.vratKey === key);
  expect(found, `${key} between ${from} and ${to}`).toHaveLength(1);
  return found[0]!;
}

describe('rule data', () => {
  it('uses the same vocabularies as the database and the shared Zod schemas', () => {
    expect([...KAALS]).toEqual([...SHARED_KAALS]);
    expect([...TRADITION_SCOPES]).toEqual([...SHARED_SCOPES]);
    expect(['smarta', 'vaishnava'] satisfies EkadashiSchool[]).toEqual([...EKADASHI_SCHOOLS]);
  });

  it('has valid, unique rows that fit the vrat_rules table', () => {
    const keys = VRAT_RULES.map((r) => r.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const rule of VRAT_RULES) {
      expect(rule.key).toMatch(/^[a-z][a-z0-9_]*$/);
      expect(rule.tithi.length).toBeGreaterThan(0);
      expect(rule.tithi.every((t) => Number.isInteger(t) && t >= 1 && t <= 30)).toBe(true);
      if (rule.masa !== undefined) expect(MASAS).toContain(rule.masa);
      if (rule.festival) expect(rule.masa).toBeDefined();
    }
  });
});

describe('observances', () => {
  it('explains a moonrise decision in one line (Sankashti, 26 Dec 2026)', () => {
    const sankashti = find(blr, 'sankashti_chaturthi', '2026-12-20', '2026-12-31');
    expect(sankashti.date).toBe('2026-12-26');
    expect(sankashti.reason.code).toBe('moonrise');
    expect(sankashti.reason.text).toMatch(
      /^Chaturthi is active when the moon rises at 8:4\d PM\.$/,
    );
    expect(sankashti.moonrise).toBeInstanceOf(Date);
    expect(sankashti.masa.purnimanta.name).toBe('Pausha');
  });

  it('labels Angaraki Sankashti and the weekday of Pradosh', () => {
    const mangaluru = new PanchangCalendar(MANGALURU);
    // Drik (Mangaluru): Tue 6 Jan 2026 "Angarki" Sankashti.
    expect(find(mangaluru, 'sankashti_chaturthi', '2026-01-01', '2026-01-10').labels).toContain(
      'Angaraki Sankashti',
    );
    // Drik (Bengaluru): Thu 1 Jan 2026 "Guru Pradosh", Mon 16 Mar "Soma Pradosh".
    expect(find(blr, 'pradosh', '2026-01-01', '2026-01-05').labels).toEqual(['Guru Pradosh']);
    expect(find(blr, 'pradosh', '2026-03-10', '2026-03-20').labels).toEqual(['Soma Pradosh']);
  });

  it('marks observances in an Adhik month', () => {
    expect(find(blr, 'masik_shivaratri', '2026-06-10', '2026-06-20').labels).toContain('Adhik');
  });

  it('skips annual festivals in an Adhik month and finds them once a year', () => {
    const year = blr.observances('2026-01-01', '2026-12-31');
    for (const rule of VRAT_RULES.filter((r) => r.festival)) {
      expect(
        year.filter((o) => o.vratKey === rule.key),
        rule.key,
      ).toHaveLength(1);
    }
  });

  it('chooses the longer Pradosh overlap (1 Mar 2026: 40 min vs ~15 min the evening before)', () => {
    const pradosh = find(blr, 'pradosh', '2026-02-27', '2026-03-03');
    expect(pradosh).toMatchObject({ date: '2026-03-01', reason: { code: 'kaal-partial' } });
  });

  it('applies the Smarta and Vaishnava Ekadashi rules', () => {
    // Kshaya Ekadashi (10–11 Jul 2026): Smarta on the day it falls, Vaishnava on Dwadashi.
    expect(find(blr, 'ekadashi', '2026-07-08', '2026-07-12', 'smarta')).toMatchObject({
      date: '2026-07-10',
      reason: { code: 'kshaya' },
    });
    expect(find(blr, 'ekadashi', '2026-07-08', '2026-07-12', 'vaishnava')).toMatchObject({
      date: '2026-07-11',
      reason: { code: 'kshaya' },
    });
    // 20–21 Nov 2026: Dwadashi does not reach 22 Nov sunrise, so Smartas fast on 20 Nov.
    expect(find(blr, 'ekadashi', '2026-11-18', '2026-11-23', 'smarta')).toMatchObject({
      date: '2026-11-20',
      reason: { code: 'dwadashi-kshaya' },
    });
    // 23–24 Aug 2026: Dwadashi spans two sunrises, so Vaishnavas fast on 24 Aug.
    expect(find(blr, 'ekadashi', '2026-08-21', '2026-08-26', 'vaishnava')).toMatchObject({
      date: '2026-08-24',
      reason: { code: 'mahadwadashi-vyanjuli' },
    });
  });

  it('gives a Parana window on the next morning, inside Dwadashi and after Hari Vasara', () => {
    const ekadashi = find(blr, 'ekadashi', '2026-12-18', '2026-12-22', 'smarta');
    expect(ekadashi.date).toBe('2026-12-20');
    const next = blr.day('2026-12-21');
    const { parana } = ekadashi;
    expect(parana).toBeDefined();
    expect(parana!.start.getTime()).toBeGreaterThanOrEqual(next.sunrise.getTime());
    expect(parana!.end.getTime()).toBeLessThanOrEqual(next.kaals.pratah.end.getTime());
    expect(parana!.end.getTime()).toBeGreaterThan(parana!.start.getTime());
    expect(parana!.dwadashiEndsBeforeSunrise).toBe(false);
  });

  it('prefers the Panchami-yukta day for Shashthi and marks it tradition-dependent', () => {
    for (const shashthi of blr
      .observances('2026-01-01', '2026-12-31')
      .filter((o) => o.vratKey === 'shashthi')) {
      expect(shashthi.traditionDependent).toBe(true);
      if (shashthi.reason.code === 'panchami-yukta') {
        const day = blr.day(shashthi.date);
        expect(shashthi.tithi.start.getTime()).toBeGreaterThanOrEqual(day.sunrise.getTime());
        expect(shashthi.tithi.start.getTime()).toBeLessThan(day.sunset.getTime());
      }
    }
  });

  it('returns sorted results inside the requested range only', () => {
    const list = blr.observances('2026-12-01', '2026-12-31');
    expect(list.length).toBeGreaterThan(5);
    expect(list.every((o) => o.date >= '2026-12-01' && o.date <= '2026-12-31')).toBe(true);
    expect(list.map((o) => o.date)).toEqual([...list.map((o) => o.date)].sort());
    expect(list.every((o) => o.reason.text.length > 10)).toBe(true);
  });

  it('accepts a custom rule set (rules are data)', () => {
    const custom = blr.observances('2026-12-01', '2026-12-31', {
      rules: [
        {
          key: 'saptami',
          name: 'Saptami',
          tithi: [7],
          kaal: 'sunrise',
          method: 'kaal',
          traditionScope: 'all',
        },
      ],
    });
    expect(custom.length).toBeGreaterThanOrEqual(1);
    expect(custom.every((o) => o.vratKey === 'saptami' && o.tithi.index === 7)).toBe(true);
  });
});
