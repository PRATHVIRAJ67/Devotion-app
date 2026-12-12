import { elongation, solveAngle } from './astro';
import { siderealSun } from './ayanamsa';
import { MASAS } from './names';
import { DAY } from './time';

const SYNODIC_MONTH_DAYS = 29.530588;

export interface Masa {
  /** 0 = Chaitra … 11 = Phalguna. */
  index: number;
  name: string;
  /** Adhik (Mala) masa: a lunar month in which the Sun enters no new sign. */
  adhik: boolean;
}

export interface LunarMonth {
  /** New moon that opens the (Amanta) month. */
  start: Date;
  /** New moon that closes it. */
  end: Date;
  masa: Masa;
}

/** The new moon (elongation 0°) nearest `near`. */
function newMoonNear(near: Date): Date {
  return solveAngle(elongation, 0, near);
}

function rashiAt(instant: Date): number {
  return Math.floor(siderealSun(instant) / 30);
}

/**
 * The Amanta lunar month (new moon to new moon) containing `instant`.
 *
 * The month is named after the sign the Sun enters during it: the month in which the Sun enters
 * Mesha is Chaitra, so name = (Sun's sign at the opening new moon + 1). If the Sun enters no sign
 * (same sign at both new moons), the month is Adhik and carries the name of the month after it.
 */
export function lunarMonthAt(instant: Date): LunarMonth {
  const ageDays = elongation(instant) / (360 / SYNODIC_MONTH_DAYS);
  let start = newMoonNear(new Date(instant.getTime() - ageDays * DAY));
  if (start.getTime() > instant.getTime()) {
    start = newMoonNear(new Date(start.getTime() - SYNODIC_MONTH_DAYS * DAY));
  }
  let end = newMoonNear(new Date(start.getTime() + SYNODIC_MONTH_DAYS * DAY));
  if (end.getTime() <= instant.getTime()) {
    start = end;
    end = newMoonNear(new Date(start.getTime() + SYNODIC_MONTH_DAYS * DAY));
  }
  const opening = rashiAt(start);
  const closing = rashiAt(end);
  const index = (opening + 1) % 12;
  return { start, end, masa: { index, name: MASAS[index] ?? '', adhik: opening === closing } };
}

/**
 * Purnimanta month for a moment in the Amanta month `amanta`: the Shukla half keeps the Amanta
 * name, the Krishna half already belongs to the next month. An Adhik month keeps its name for both
 * halves (Nija Krishna, Adhik Shukla, Adhik Krishna, Nija Shukla).
 */
export function purnimantaMasa(amanta: Masa, paksha: 'shukla' | 'krishna'): Masa {
  if (paksha === 'shukla' || amanta.adhik) return amanta;
  const index = (amanta.index + 1) % 12;
  return { index, name: MASAS[index] ?? '', adhik: false };
}
