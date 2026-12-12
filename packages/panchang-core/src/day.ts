import { riseSet, type Location } from './astro';
import { KARANA, NAKSHATRA, TITHI, YOGA, spansBetween, type Span } from './elements';
import { lunarMonthAt, purnimantaMasa, type Masa } from './masa';
import {
  abhijit,
  choghadiya,
  gulika,
  kaals,
  rahuKaal,
  yamaganda,
  type Choghadiya,
  type Interval,
  type Kaals,
} from './muhurta';
import { NAKSHATRAS, WEEKDAYS, YOGAS, karanaName, tithiName } from './names';
import { addDays, zonedMidnight } from './time';

export interface Place extends Location {
  /** IANA time zone, e.g. "Asia/Kolkata". */
  timeZone: string;
}

export type Paksha = 'shukla' | 'krishna';

export interface TithiSpan extends Span {
  name: string;
  paksha: Paksha;
  /** Never in force at a sunrise: begins after one sunrise and ends before the next. */
  kshaya: boolean;
}

export interface NamedSpan extends Span {
  name: string;
}

export interface PanchangDay {
  /** Civil date in the place's time zone. */
  date: string;
  /** 0 = Sunday … 6 = Saturday. */
  weekday: number;
  weekdayName: string;
  sunrise: Date;
  sunset: Date;
  /** Next day's sunrise: the Hindu day runs sunrise → sunrise. */
  nextSunrise: Date;
  /** Null when the Moon does not rise (or set) on this civil date. */
  moonrise: Date | null;
  moonset: Date | null;
  /** Udaya tithi: the tithi in force at sunrise, which names the day. */
  tithi: TithiSpan & { vriddhi: boolean };
  /** Every tithi touching sunrise → next sunrise. */
  tithis: TithiSpan[];
  paksha: Paksha;
  nakshatra: NamedSpan;
  nakshatras: NamedSpan[];
  yoga: NamedSpan;
  yogas: NamedSpan[];
  karanas: NamedSpan[];
  masa: { amanta: Masa; purnimanta: Masa };
  rahuKaal: Interval;
  yamaganda: Interval;
  gulika: Interval;
  abhijit: Interval;
  choghadiya: { day: Choghadiya[]; night: Choghadiya[] };
  kaals: Kaals;
}

export function pakshaOf(tithi: number): Paksha {
  return tithi <= 15 ? 'shukla' : 'krishna';
}

function sunriseOn(place: Place, date: string): Date {
  const sunrise = riseSet('sun', 1, place, zonedMidnight(date, place.timeZone), 1);
  if (!sunrise) {
    throw new RangeError(`No sunrise on ${date} at ${place.latitude}, ${place.longitude}`);
  }
  return sunrise;
}

function riseOnDate(
  body: 'moon',
  direction: 1 | -1,
  place: Place,
  midnight: Date,
  nextMidnight: Date,
): Date | null {
  const event = riseSet(body, direction, place, midnight, 1);
  return event && event.getTime() < nextMidnight.getTime() ? event : null;
}

/** Full panchang for one civil date at one place. */
export function computeDay(place: Place, date: string): PanchangDay {
  const midnight = zonedMidnight(date, place.timeZone);
  const nextMidnight = zonedMidnight(addDays(date, 1), place.timeZone);
  const sunrise = sunriseOn(place, date);
  const nextSunrise = sunriseOn(place, addDays(date, 1));
  const sunset = riseSet('sun', -1, place, sunrise, 1);
  if (!sunset) throw new RangeError(`No sunset on ${date}`);

  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();

  const tithis: TithiSpan[] = spansBetween(TITHI, sunrise, nextSunrise).map((span) => ({
    ...span,
    name: tithiName(span.index),
    paksha: pakshaOf(span.index),
    kshaya: span.start.getTime() > sunrise.getTime() && span.end.getTime() <= nextSunrise.getTime(),
  }));
  const first = tithis[0];
  if (!first) throw new Error('No tithi at sunrise');

  const named = (spans: Span[], name: (index: number) => string): NamedSpan[] =>
    spans.map((span) => ({ ...span, name: name(span.index) }));
  const nakshatras = named(
    spansBetween(NAKSHATRA, sunrise, nextSunrise),
    (i) => NAKSHATRAS[i - 1] ?? '',
  );
  const yogas = named(spansBetween(YOGA, sunrise, nextSunrise), (i) => YOGAS[i - 1] ?? '');
  const karanas = named(spansBetween(KARANA, sunrise, nextSunrise), karanaName);

  const paksha = first.paksha;
  const amanta = lunarMonthAt(sunrise).masa;

  return {
    date,
    weekday,
    weekdayName: WEEKDAYS[weekday] ?? '',
    sunrise,
    sunset,
    nextSunrise,
    moonrise: riseOnDate('moon', 1, place, midnight, nextMidnight),
    moonset: riseOnDate('moon', -1, place, midnight, nextMidnight),
    tithi: { ...first, vriddhi: first.end.getTime() > nextSunrise.getTime() },
    tithis,
    paksha,
    nakshatra: nakshatras[0] as NamedSpan,
    nakshatras,
    yoga: yogas[0] as NamedSpan,
    yogas,
    karanas,
    masa: { amanta, purnimanta: purnimantaMasa(amanta, paksha) },
    rahuKaal: rahuKaal(sunrise, sunset, weekday),
    yamaganda: yamaganda(sunrise, sunset, weekday),
    gulika: gulika(sunrise, sunset, weekday),
    abhijit: abhijit(sunrise, sunset),
    choghadiya: choghadiya(sunrise, sunset, nextSunrise, weekday),
    kaals: kaals(sunrise, sunset, nextSunrise),
  };
}
