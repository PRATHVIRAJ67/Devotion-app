# panchang-core

A Hindu calendar (Panchang) and vrat date engine in pure TypeScript. It runs offline. Tests run in
Node.js, and it is designed for React Native and Cloudflare Workers too.

Astronomy comes from [`astronomy-engine`](https://github.com/cosinekitty/astronomy) (MIT). There is
no Swiss Ephemeris and no network call.

## What it calculates

- Sunrise, sunset, moonrise and moonset for any location
- Tithi, nakshatra, yoga and karana, with start and end times
- Amanta and Purnimanta months, including Adhik masa
- Rahu Kaal, Yamaganda, Gulika, Abhijit and Choghadiya
- Vrat and festival dates: Ekadashi (Smarta and Vaishnava), Sankashti Chaturthi, Pradosh, Masik
  Shivaratri, Purnima, Amavasya, Ganesh Chaturthi, Diwali and more

It uses the Lahiri ayanamsa and the Udaya tithi rule: the tithi at sunrise names the day.

## Install

The package is not on npm yet. To build it from this repository:

```bash
pnpm install
pnpm --filter @mantra/panchang-core run build:npm
```

Then, in your own project:

```bash
npm install /path/to/Devotion-app/packages/panchang-core/dist
```

## Use

```ts
import { PanchangCalendar, computeDay, formatTime } from 'panchang-core';

const bengaluru = { latitude: 12.97194, longitude: 77.59369, timeZone: 'Asia/Kolkata' };

const day = computeDay(bengaluru, '2026-12-12');
console.log(day.tithi.name, day.nakshatra.name);
console.log(formatTime(day.rahuKaal.start, bengaluru.timeZone));

const calendar = new PanchangCalendar(bengaluru);
for (const vrat of calendar.observances('2026-12-01', '2026-12-31')) {
  console.log(vrat.date, vrat.name, vrat.reason.text);
}
```

For Vaishnava Ekadashi dates, pass `{ ekadashiSchool: 'vaishnava' }` as the third argument.

Vrat rules are data (`VRAT_RULES`), so you can pass your own list in `options.rules`.

## Accuracy

Tests compare the engine with published Drik Panchang data for Bengaluru, Mangaluru, Mumbai,
Chennai, New Delhi, New Jersey and London. They cover the 2026 Ekadashi, Sankashti, Masik
Shivaratri and Pradosh lists, and Ganesh Chaturthi, Diwali and Maha Shivaratri for 2025 to 2027.

Festival dates can differ between traditions and regions. Results marked `traditionDependent` are
the ones to check with a local Panchang.

## Contributing

Bug reports and pull requests are welcome. For a wrong date, please include the city, the date and
the Panchang you compared with. Run the tests with:

```bash
pnpm --filter @mantra/panchang-core run test
```

## License

[MIT](./LICENSE). The licence covers this folder only, not the rest of the repository.
