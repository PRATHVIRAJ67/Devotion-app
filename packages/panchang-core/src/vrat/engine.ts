import { computeDay, pakshaOf, type Paksha, type PanchangDay, type Place } from '../day';
import { TITHI, spanAt, type Span } from '../elements';
import { lunarMonthAt, purnimantaMasa, type Masa } from '../masa';
import type { Interval } from '../muhurta';
import { VARAS, tithiName } from '../names';
import { MINUTE, addDays, dateRange, formatTime, zonedDate } from '../time';
import { VRAT_RULES, type Kaal, type VratRule } from './rules';

export type EkadashiSchool = 'smarta' | 'vaishnava';

export type ReasonCode =
  | 'sunrise'
  | 'moonrise'
  | 'kaal-full'
  | 'kaal-partial'
  | 'no-kaal-sunrise'
  | 'kshaya'
  | 'vriddhi'
  | 'dwadashi-kshaya'
  | 'dashami-viddha'
  | 'mahadwadashi-vyanjuli'
  | 'panchami-yukta';

export interface Parana extends Interval {
  /** Dwadashi ends before sunrise on the Parana day: break the fast after sunrise anyway. */
  dwadashiEndsBeforeSunrise: boolean;
}

export interface Observance {
  date: string;
  vratKey: string;
  name: string;
  /** Extra names for this occurrence: "Soma Pradosh", "Angaraki Sankashti", "Adhik". */
  labels: string[];
  tithi: { index: number; name: string; paksha: Paksha; start: Date; end: Date };
  masa: { amanta: Masa; purnimanta: Masa };
  kaal: Kaal;
  /** The kaal on the chosen day: a window, or an instant as a zero-length interval. */
  kaalTime: Interval | null;
  /** One line explaining the choice, for the UI: "Chaturthi is active when the moon rises …". */
  reason: { code: ReasonCode; text: string };
  school?: EkadashiSchool;
  parana?: Parana;
  /** Moonrise on the chosen day where the rule asks for it (Sankashti, Purnima). */
  moonrise?: Date | null;
  traditionDependent: boolean;
}

export interface ObservanceOptions {
  rules?: readonly VratRule[];
  /** Ekadashi rule set; default 'smarta'. */
  ekadashiSchool?: EkadashiSchool;
}

const KAAL_LABEL: Record<Kaal, string> = {
  sunrise: 'sunrise',
  arunodaya: 'Arunodaya',
  madhyahna: 'Madhyahna (midday)',
  aparahna: 'Aparahna (afternoon)',
  pradosh: 'Pradosh kaal',
  nishita: 'Nishita kaal (midnight)',
  moonrise: 'moonrise',
};

interface Choice {
  date: string;
  code: ReasonCode;
}

/**
 * Panchang for one place with a per-date cache: observance rules look at neighbouring days a lot.
 */
export class PanchangCalendar {
  private readonly days = new Map<string, PanchangDay>();

  constructor(readonly place: Place) {}

  day(date: string): PanchangDay {
    let day = this.days.get(date);
    if (!day) {
      day = computeDay(this.place, date);
      this.days.set(date, day);
    }
    return day;
  }

  /** The Hindu day (sunrise → next sunrise) containing `instant`. */
  dayOf(instant: Date): PanchangDay {
    const civil = zonedDate(instant, this.place.timeZone);
    const day = this.day(civil);
    return instant.getTime() < day.sunrise.getTime() ? this.day(addDays(civil, -1)) : day;
  }

  /** Observances whose date falls in [from, to] (inclusive civil dates). */
  observances(from: string, to: string, options: ObservanceOptions = {}): Observance[] {
    const rules = options.rules ?? VRAT_RULES;
    const school = options.ekadashiSchool ?? 'smarta';
    const results: Observance[] = [];
    for (const occurrence of this.tithiOccurrences(addDays(from, -2), addDays(to, 2))) {
      for (const rule of rules) {
        if (!rule.tithi.includes(occurrence.index)) continue;
        const observance = this.evaluate(rule, occurrence, school);
        if (observance && observance.date >= from && observance.date <= to) {
          results.push(observance);
        }
      }
    }
    return results.sort(
      (a, b) => a.date.localeCompare(b.date) || a.vratKey.localeCompare(b.vratKey),
    );
  }

  private tithiOccurrences(from: string, to: string): Span[] {
    const seen = new Map<number, Span>();
    for (const date of dateRange(from, to)) {
      for (const span of this.day(date).tithis) {
        seen.set(Math.round(span.start.getTime() / MINUTE), span);
      }
    }
    return [...seen.values()].sort((a, b) => a.start.getTime() - b.start.getTime());
  }

  private evaluate(rule: VratRule, tithi: Span, school: EkadashiSchool): Observance | null {
    const amanta = lunarMonthAt(new Date((tithi.start.getTime() + tithi.end.getTime()) / 2)).masa;
    if (rule.masa !== undefined && (rule.masa !== amanta.name || amanta.adhik)) return null;

    let choice: Choice;
    let parana: Parana | undefined;
    if (rule.method === 'ekadashi') {
      choice = school === 'vaishnava' ? this.vaishnavaEkadashi(tithi) : this.smartaEkadashi(tithi);
      parana = this.parana(tithi, choice.date);
    } else if (rule.method === 'panchami-viddha') {
      choice = this.panchamiViddha(tithi, rule);
    } else {
      choice = this.byKaal(tithi, rule);
    }

    const day = this.day(choice.date);
    const paksha = pakshaOf(tithi.index);
    const labels: string[] = [];
    if (rule.key === 'pradosh') labels.push(`${VARAS[day.weekday] ?? ''} Pradosh`);
    if (rule.key === 'sankashti_chaturthi' && day.weekday === 2) labels.push('Angaraki Sankashti');
    if (amanta.adhik) labels.push('Adhik');
    const wantsMoonrise = rule.kaal === 'moonrise' || rule.key === 'purnima';

    return {
      date: choice.date,
      vratKey: rule.key,
      name: rule.name,
      labels,
      tithi: {
        index: tithi.index,
        name: tithiName(tithi.index),
        paksha,
        start: tithi.start,
        end: tithi.end,
      },
      masa: { amanta, purnimanta: purnimantaMasa(amanta, paksha) },
      kaal: rule.kaal,
      kaalTime: kaalOn(day, rule.kaal),
      reason: { code: choice.code, text: this.reasonText(choice, tithi, rule, day) },
      ...(rule.method === 'ekadashi' ? { school } : {}),
      ...(parana ? { parana } : {}),
      ...(wantsMoonrise ? { moonrise: day.moonrise } : {}),
      traditionDependent: rule.traditionDependent ?? rule.method === 'ekadashi',
    };
  }

  /** Civil dates whose Hindu day overlaps the tithi, plus one each side. */
  private candidates(tithi: Span): PanchangDay[] {
    const first = this.dayOf(tithi.start).date;
    const last = this.dayOf(new Date(tithi.end.getTime() - 1)).date;
    return dateRange(addDays(first, -1), addDays(last, 1)).map((date) => this.day(date));
  }

  /** Days on which the tithi is in force at sunrise (0 = kshaya, 2 = vriddhi). */
  private udayaDays(tithi: Span): PanchangDay[] {
    return this.candidates(tithi).filter((day) => contains(tithi, day.sunrise));
  }

  private sunriseRule(tithi: Span, tie: 'first' | 'second'): Choice {
    const udaya = this.udayaDays(tithi);
    if (udaya.length === 0) return { date: this.dayOf(tithi.start).date, code: 'kshaya' };
    const pick = tie === 'second' ? udaya[udaya.length - 1] : udaya[0];
    return { date: (pick ?? udaya[0]!).date, code: udaya.length > 1 ? 'vriddhi' : 'sunrise' };
  }

  private byKaal(tithi: Span, rule: VratRule): Choice {
    const tie = rule.tie ?? 'first';
    if (rule.kaal === 'sunrise') return this.sunriseRule(tithi, tie);

    const days = this.candidates(tithi);
    if (rule.kaal === 'moonrise') {
      const hits = days.filter((day) => day.moonrise && contains(tithi, day.moonrise));
      const hit = tie === 'second' ? hits[hits.length - 1] : hits[0];
      if (hit) return { date: hit.date, code: 'moonrise' };
      return { ...this.sunriseRule(tithi, tie), code: 'no-kaal-sunrise' };
    }

    // Window kaals: full coverage beats partial; among partial overlaps the longest wins.
    const scored = days
      .map((day) => {
        const window = kaalOn(day, rule.kaal);
        const overlap = window ? overlapMs(tithi, window) : 0;
        const full = window !== null && overlap >= window.end.getTime() - window.start.getTime();
        return { day, overlap, full };
      })
      .filter((entry) => entry.overlap > 0);
    const full = scored.filter((entry) => entry.full);
    if (full.length > 0) {
      const pick = tie === 'second' ? full[full.length - 1] : full[0];
      return { date: pick!.day.date, code: 'kaal-full' };
    }
    if (scored.length > 0) {
      const best = scored.reduce((a, b) => (b.overlap > a.overlap ? b : a));
      return { date: best.day.date, code: 'kaal-partial' };
    }
    return { ...this.sunriseRule(tithi, tie), code: 'no-kaal-sunrise' };
  }

  /**
   * Smarta: Ekadashi at sunrise. Kshaya → the day it falls in; at two sunrises → the second day;
   * if the following Dwadashi does not reach the next sunrise (no Dwadashi left for Parana), the
   * fast moves to the previous day.
   */
  private smartaEkadashi(tithi: Span): Choice {
    const udaya = this.udayaDays(tithi);
    if (udaya.length === 0) return { date: this.dayOf(tithi.start).date, code: 'kshaya' };
    if (udaya.length > 1) return { date: udaya[1]!.date, code: 'vriddhi' };
    const day = udaya[0]!;
    const dwadashi = this.nextTithi(tithi);
    if (dwadashi.end.getTime() <= day.nextSunrise.getTime()) {
      return { date: addDays(day.date, -1), code: 'dwadashi-kshaya' };
    }
    return { date: day.date, code: 'sunrise' };
  }

  /**
   * Vaishnava (ISKCON): Ekadashi must be free of Dashami at Arunodaya (96 min before sunrise),
   * otherwise fast the next day. Kshaya → Dwadashi day. Unmilani (Ekadashi at two sunrises) → the
   * second day. Vyanjuli (Dwadashi at two sunrises) → fast on Dwadashi.
   */
  private vaishnavaEkadashi(tithi: Span): Choice {
    const udaya = this.udayaDays(tithi);
    if (udaya.length === 0) {
      return { date: addDays(this.dayOf(tithi.start).date, 1), code: 'kshaya' };
    }
    if (udaya.length > 1) return { date: udaya[1]!.date, code: 'vriddhi' };
    const day = udaya[0]!;
    if (tithi.start.getTime() > day.kaals.arunodaya.start.getTime()) {
      return { date: addDays(day.date, 1), code: 'dashami-viddha' };
    }
    const dwadashi = this.nextTithi(tithi);
    const next = this.day(addDays(day.date, 1));
    if (contains(dwadashi, next.sunrise) && contains(dwadashi, next.nextSunrise)) {
      return { date: next.date, code: 'mahadwadashi-vyanjuli' };
    }
    return { date: day.date, code: 'sunrise' };
  }

  /**
   * Parana (breaking the fast) on the day after the fast: after sunrise and after Hari Vasara (the
   * first quarter of Dwadashi), before Dwadashi ends, within Pratah kaal (first fifth of the day).
   */
  private parana(ekadashi: Span, fastDate: string): Parana {
    const day = this.day(addDays(fastDate, 1));
    const dwadashi = this.nextTithi(ekadashi);
    const hariVasaraEnd =
      dwadashi.start.getTime() + (dwadashi.end.getTime() - dwadashi.start.getTime()) / 4;
    const start = Math.max(day.sunrise.getTime(), hariVasaraEnd);
    const pratahEnd = day.kaals.pratah.end.getTime();
    const dwadashiEndsBeforeSunrise = dwadashi.end.getTime() <= day.sunrise.getTime();
    let end = pratahEnd;
    if (!dwadashiEndsBeforeSunrise && dwadashi.end.getTime() > start) {
      end = Math.min(pratahEnd, dwadashi.end.getTime());
    }
    return {
      start: new Date(start),
      end: new Date(Math.max(end, start)),
      dwadashiEndsBeforeSunrise,
    };
  }

  /** Shashthi: prefer the day it begins between sunrise and sunset (Panchami-yukta). */
  private panchamiViddha(tithi: Span, rule: VratRule): Choice {
    const yukta = this.candidates(tithi).find(
      (day) =>
        tithi.start.getTime() >= day.sunrise.getTime() &&
        tithi.start.getTime() < day.sunset.getTime(),
    );
    if (yukta) return { date: yukta.date, code: 'panchami-yukta' };
    return this.sunriseRule(tithi, rule.tie ?? 'first');
  }

  private nextTithi(tithi: Span): Span {
    return spanAt(TITHI, new Date(tithi.end.getTime() + MINUTE));
  }

  private reasonText(choice: Choice, tithi: Span, rule: VratRule, day: PanchangDay): string {
    const zone = this.place.timeZone;
    const t = (instant: Date) => formatTime(instant, zone);
    const name = tithiName(tithi.index);
    const window = kaalOn(day, rule.kaal);
    const range = window ? `${t(window.start)}–${t(window.end)}` : '';
    switch (choice.code) {
      case 'sunrise':
        return `${name} is in force at sunrise (${t(day.sunrise)}).`;
      case 'moonrise':
        return `${name} is active when the moon rises at ${day.moonrise ? t(day.moonrise) : ''}.`;
      case 'kaal-full':
        return `${name} covers the whole ${KAAL_LABEL[rule.kaal]} (${range}).`;
      case 'kaal-partial':
        return `${name} prevails during ${KAAL_LABEL[rule.kaal]} (${range}) longer on this day.`;
      case 'no-kaal-sunrise':
        return `${name} does not touch ${KAAL_LABEL[rule.kaal]} on either day, so it is kept on the day ${name} is in force at sunrise.`;
      case 'kshaya':
        return `${name} is kshaya this time: it begins after sunrise and ends before the next sunrise (${t(tithi.start)}–${t(tithi.end)}).`;
      case 'vriddhi':
        return `${name} is in force at two sunrises; this tradition keeps the ${rule.method === 'ekadashi' ? 'second' : (rule.tie ?? 'first')} day.`;
      case 'dwadashi-kshaya':
        return `Dwadashi ends before the following sunrise, so the fast is kept a day early to allow Parana in Dwadashi.`;
      case 'dashami-viddha':
        return `Dashami is still present at Arunodaya (${t(day.kaals.arunodaya.start)}) on the previous day, so Vaishnavas fast today.`;
      case 'mahadwadashi-vyanjuli':
        return `Dwadashi spans two sunrises (Vyanjuli Mahadwadashi), so Vaishnavas fast on Dwadashi.`;
      case 'panchami-yukta':
        return `${name} begins at ${t(tithi.start)}, after sunrise, so this Panchami-yukta day is preferred.`;
    }
  }
}

/** The kaal on `day`: windows as-is, instants as zero-length intervals. */
export function kaalOn(day: PanchangDay, kaal: Kaal): Interval | null {
  switch (kaal) {
    case 'sunrise':
      return { start: day.sunrise, end: day.sunrise };
    case 'moonrise':
      return day.moonrise ? { start: day.moonrise, end: day.moonrise } : null;
    default:
      return day.kaals[kaal];
  }
}

function contains(span: Interval, instant: Date): boolean {
  return span.start.getTime() <= instant.getTime() && instant.getTime() < span.end.getTime();
}

function overlapMs(a: Interval, b: Interval): number {
  return Math.max(
    0,
    Math.min(a.end.getTime(), b.end.getTime()) - Math.max(a.start.getTime(), b.start.getTime()),
  );
}

/** Convenience: observances for a place without keeping a calendar around. */
export function observancesBetween(
  place: Place,
  from: string,
  to: string,
  options?: ObservanceOptions,
): Observance[] {
  return new PanchangCalendar(place).observances(from, to, options);
}
