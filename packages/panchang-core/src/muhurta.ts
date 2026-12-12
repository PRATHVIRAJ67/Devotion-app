import { MINUTE } from './time';

export interface Interval {
  start: Date;
  end: Date;
}

function part(start: Date, end: Date, parts: number, index: number): Interval {
  const length = (end.getTime() - start.getTime()) / parts;
  return {
    start: new Date(Math.round(start.getTime() + length * index)),
    end: new Date(Math.round(start.getTime() + length * (index + 1))),
  };
}

/** 1-based eighth of the day (sunrise → sunset) per weekday, Sunday first. */
const RAHU_KAAL_PART = [8, 2, 7, 5, 6, 4, 3];
const YAMAGANDA_PART = [5, 4, 3, 2, 1, 7, 6];
const GULIKA_PART = [7, 6, 5, 4, 3, 2, 1];

export function rahuKaal(sunrise: Date, sunset: Date, weekday: number): Interval {
  return part(sunrise, sunset, 8, (RAHU_KAAL_PART[weekday] ?? 1) - 1);
}

export function yamaganda(sunrise: Date, sunset: Date, weekday: number): Interval {
  return part(sunrise, sunset, 8, (YAMAGANDA_PART[weekday] ?? 1) - 1);
}

export function gulika(sunrise: Date, sunset: Date, weekday: number): Interval {
  return part(sunrise, sunset, 8, (GULIKA_PART[weekday] ?? 1) - 1);
}

/** Abhijit: the 8th of 15 day muhurtas, centred on local noon (sunrise–sunset midpoint). */
export function abhijit(sunrise: Date, sunset: Date): Interval {
  return part(sunrise, sunset, 15, 7);
}

export const CHOGHADIYA_NAMES = ['Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'] as const;
export type ChoghadiyaName = (typeof CHOGHADIYA_NAMES)[number];
export type ChoghadiyaQuality = 'good' | 'neutral' | 'bad';

const QUALITY: Record<ChoghadiyaName, ChoghadiyaQuality> = {
  Udveg: 'bad',
  Char: 'neutral',
  Labh: 'good',
  Amrit: 'good',
  Kaal: 'bad',
  Shubh: 'good',
  Rog: 'bad',
};

export interface Choghadiya extends Interval {
  name: ChoghadiyaName;
  quality: ChoghadiyaQuality;
}

/**
 * Choghadiya: 8 day parts (sunrise → sunset) and 8 night parts (sunset → next sunrise). The first
 * day part starts at Udveg on Sunday and advances 3 places per weekday; each day part advances 1
 * place. Night parts start at Shubh on Sunday (also +3 per weekday) and step back 2 places.
 */
export function choghadiya(
  sunrise: Date,
  sunset: Date,
  nextSunrise: Date,
  weekday: number,
): { day: Choghadiya[]; night: Choghadiya[] } {
  const build = (start: Date, end: Date, first: number, step: number): Choghadiya[] =>
    Array.from({ length: 8 }, (_, i) => {
      const name = CHOGHADIYA_NAMES[(((first + step * i) % 7) + 7) % 7] ?? 'Udveg';
      return { ...part(start, end, 8, i), name, quality: QUALITY[name] };
    });
  return {
    day: build(sunrise, sunset, (0 + 3 * weekday) % 7, 1),
    night: build(sunset, nextSunrise, (5 + 3 * weekday) % 7, -2),
  };
}

/** Arunodaya: 4 ghatis (96 min) before sunrise; the Vaishnava Ekadashi test uses its start. */
export const ARUNODAYA_MINUTES = 96;

export interface Kaals {
  arunodaya: Interval;
  /** Day divided into five: pratah, sangava, madhyahna, aparahna, sayahna. */
  pratah: Interval;
  madhyahna: Interval;
  aparahna: Interval;
  /** Sunset plus 3 night muhurtas (a fifth of the night). */
  pradosh: Interval;
  /** The 8th of 15 night muhurtas, centred on the sunset–sunrise midpoint. */
  nishita: Interval;
}

export function kaals(sunrise: Date, sunset: Date, nextSunrise: Date): Kaals {
  return {
    arunodaya: {
      start: new Date(sunrise.getTime() - ARUNODAYA_MINUTES * MINUTE),
      end: sunrise,
    },
    pratah: part(sunrise, sunset, 5, 0),
    madhyahna: part(sunrise, sunset, 5, 2),
    aparahna: part(sunrise, sunset, 5, 3),
    pradosh: part(sunset, nextSunrise, 5, 0),
    nishita: part(sunset, nextSunrise, 15, 7),
  };
}
