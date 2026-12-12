import { elongation, normalize, solveAngle } from './astro';
import { siderealMoon, siderealSun } from './ayanamsa';
import { DAY } from './time';

/**
 * Tithi, nakshatra, yoga and karana are all equal slices of an angle that only ever increases, so
 * one span finder serves all four: element k covers [ (k−1)·size, k·size ).
 */
export interface ElementDef {
  readonly count: number;
  readonly angle: (instant: Date) => number;
  /** Mean daily motion of the angle, degrees/day: only seeds the root finder. */
  readonly meanRate: number;
}

export const TITHI: ElementDef = { count: 30, angle: elongation, meanRate: 12.19 };
export const KARANA: ElementDef = { count: 60, angle: elongation, meanRate: 12.19 };
export const NAKSHATRA: ElementDef = { count: 27, angle: siderealMoon, meanRate: 13.18 };
export const YOGA: ElementDef = {
  count: 27,
  angle: (instant) => normalize(siderealSun(instant) + siderealMoon(instant)),
  meanRate: 14.17,
};

export interface Span {
  /** 1-based element number. */
  index: number;
  start: Date;
  end: Date;
}

function size(def: ElementDef): number {
  return 360 / def.count;
}

export function indexAt(def: ElementDef, instant: Date): number {
  return Math.min(def.count, Math.floor(def.angle(instant) / size(def)) + 1);
}

/** Instant at which element `index` begins, searching near `near`. */
export function startOf(def: ElementDef, index: number, near: Date): Date {
  const target = (index - 1) * size(def);
  const offsetDays = normalizeSigned(def.angle(near) - target) / def.meanRate;
  return solveAngle(def.angle, target, new Date(near.getTime() - offsetDays * DAY));
}

function normalizeSigned(degrees: number): number {
  const d = normalize(degrees);
  return d > 180 ? d - 360 : d;
}

function next(def: ElementDef, index: number): number {
  return (index % def.count) + 1;
}

/** The span of the element in force at `instant`. */
export function spanAt(def: ElementDef, instant: Date): Span {
  const index = indexAt(def, instant);
  const start = startOf(def, index, instant);
  const end = startOf(
    def,
    next(def, index),
    new Date(start.getTime() + (size(def) / def.meanRate) * DAY),
  );
  return { index, start, end };
}

/** Every element span that overlaps [from, to), in order, with exact start and end instants. */
export function spansBetween(def: ElementDef, from: Date, to: Date): Span[] {
  const spans: Span[] = [];
  let span = spanAt(def, from);
  spans.push(span);
  while (span.end.getTime() < to.getTime()) {
    const index = next(def, span.index);
    const start = span.end;
    const end = startOf(
      def,
      next(def, index),
      new Date(start.getTime() + (size(def) / def.meanRate) * DAY),
    );
    span = { index, start, end };
    spans.push(span);
  }
  return spans;
}
