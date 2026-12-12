import { describe, expect, it } from 'vitest';

import { addDays, dateRange, formatTime, weekdayOf, zonedDate, zonedMidnight } from '../src';
import { parseIsoDate, zoneOffset } from '../src/time';

describe('time zones', () => {
  it('finds local midnight in fixed and DST zones', () => {
    expect(zonedMidnight('2026-12-12', 'Asia/Kolkata').toISOString()).toBe(
      '2026-12-11T18:30:00.000Z',
    );
    expect(zonedMidnight('2026-07-01', 'America/New_York').toISOString()).toBe(
      '2026-07-01T04:00:00.000Z',
    );
    expect(zonedMidnight('2026-12-01', 'America/New_York').toISOString()).toBe(
      '2026-12-01T05:00:00.000Z',
    );
    expect(zonedMidnight('2026-07-01', 'Europe/London').toISOString()).toBe(
      '2026-06-30T23:00:00.000Z',
    );
  });

  it('handles the days clocks change', () => {
    // US clocks spring forward at 02:00 on 2026-03-08; midnight itself still exists at UTC−5.
    expect(zonedMidnight('2026-03-08', 'America/New_York').toISOString()).toBe(
      '2026-03-08T05:00:00.000Z',
    );
    expect(zonedMidnight('2026-03-09', 'America/New_York').toISOString()).toBe(
      '2026-03-09T04:00:00.000Z',
    );
    expect(zonedMidnight('2026-10-25', 'Europe/London').toISOString()).toBe(
      '2026-10-24T23:00:00.000Z',
    );
  });

  it('reads offsets and civil dates', () => {
    expect(zoneOffset(new Date('2026-01-01T00:00:00Z'), 'Asia/Kolkata')).toBe(5.5 * 3_600_000);
    expect(zonedDate(new Date('2026-12-11T18:29:59Z'), 'Asia/Kolkata')).toBe('2026-12-11');
    expect(zonedDate(new Date('2026-12-11T18:30:00Z'), 'Asia/Kolkata')).toBe('2026-12-12');
  });

  it('does calendar arithmetic', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
    expect(weekdayOf('2026-12-12')).toBe(6);
    expect(dateRange('2026-02-27', '2026-03-02')).toEqual([
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
    ]);
  });

  it('rejects malformed and impossible dates', () => {
    expect(() => parseIsoDate('2026-2-1')).toThrow(RangeError);
    expect(() => parseIsoDate('2026-02-30')).toThrow(/Not a calendar date/);
  });

  it('formats wall-clock times for reason lines', () => {
    expect(formatTime(new Date('2026-12-26T15:12:00Z'), 'Asia/Kolkata')).toBe('8:42 PM');
  });
});
