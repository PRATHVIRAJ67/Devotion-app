/**
 * Golden reference data, transcribed from drikpanchang.com (fetched 2026-12-12). Only values read
 * verbatim from the pages are included; rows the fetch could only summarise are left out.
 *
 * Drik geoname-ids: Bengaluru 1277333, Mangaluru 1263780, Mumbai 1275339, Chennai 1264527,
 * New Delhi 1261481, London 2643743, and 5097598 (labelled "Elizabeth, New Jersey" on the site).
 *
 * Sources (year and geoname-id vary in the query string):
 *   /vrats/ekadashidates.html  /vrats/sankashti-chaturthi-dates.html
 *   /vrats/masik-shivaratri-dates.html  /vrats/pradoshdates.html
 *   /festivals/ganesh-chaturthi/ganesh-chaturthi-date-time.html
 *   /festivals/maha-shivaratri/maha-shivaratri-date-time.html
 *   /festivals/lakshmipuja/festivals-lakshmipuja-timings.html
 *   /panchang/day-panchang.html
 */
import type { Place } from '../../src';

export type CityKey =
  'bengaluru' | 'mangaluru' | 'mumbai' | 'chennai' | 'delhi' | 'newJersey' | 'london';

/** Coordinates as Drik shows them for each geoname-id (elevation ignored, as Drik does). */
export const CITIES: Record<CityKey, Place & { label: string }> = {
  bengaluru: {
    label: 'Bengaluru',
    latitude: 12.97194,
    longitude: 77.59369,
    timeZone: 'Asia/Kolkata',
  },
  mangaluru: {
    label: 'Mangaluru',
    latitude: 12.91722,
    longitude: 74.85583,
    timeZone: 'Asia/Kolkata',
  },
  mumbai: { label: 'Mumbai', latitude: 19.07278, longitude: 72.8825, timeZone: 'Asia/Kolkata' },
  chennai: { label: 'Chennai', latitude: 13.08778, longitude: 80.27833, timeZone: 'Asia/Kolkata' },
  delhi: { label: 'New Delhi', latitude: 28.63576, longitude: 77.22445, timeZone: 'Asia/Kolkata' },
  newJersey: {
    label: 'Elizabeth, NJ',
    latitude: 40.66389,
    longitude: -74.21056,
    timeZone: 'America/New_York',
  },
  london: { label: 'London', latitude: 51.50833, longitude: -0.12556, timeZone: 'Europe/London' },
};

/**
 * Complete lists from a listing page: the engine must produce exactly these dates within
 * [from, to] — no misses and no extras. Dates are MM-DD in `year`.
 */
export interface CompleteList {
  city: CityKey;
  vratKey: string;
  school?: 'smarta' | 'vaishnava';
  year: number;
  from: string;
  to: string;
  dates: string[];
}

const BLR_EKADASHI_SMARTA = [
  '01-14',
  '01-29',
  '02-13',
  '02-27',
  '03-15',
  '03-29',
  '04-13',
  '04-27',
  '05-13',
  '05-27',
  '06-11',
  '06-25',
  '07-10',
  '07-25',
  '08-09',
  '08-23',
  '09-07',
  '09-22',
  '10-06',
  '10-22',
  '11-05',
  '11-20',
  '12-04',
  '12-20',
];

const BLR_SANKASHTI = [
  '01-06',
  '02-05',
  '03-06',
  '04-05',
  '05-05',
  '06-03',
  '07-03',
  '08-02',
  '08-31',
  '09-29',
  '10-29',
  '11-27',
  '12-26',
];

export const COMPLETE_LISTS: CompleteList[] = [
  // Ekadashi (Smarta lists). Mangaluru's Dec 20 and the NJ/London December rows were summarised
  // by the fetch, so those lists stop before them.
  {
    city: 'bengaluru',
    vratKey: 'ekadashi',
    school: 'smarta',
    year: 2026,
    from: '01-01',
    to: '12-31',
    dates: BLR_EKADASHI_SMARTA,
  },
  {
    city: 'mangaluru',
    vratKey: 'ekadashi',
    school: 'smarta',
    year: 2026,
    from: '01-01',
    to: '12-15',
    dates: BLR_EKADASHI_SMARTA.filter((d) => d < '12-15'),
  },
  {
    city: 'newJersey',
    vratKey: 'ekadashi',
    school: 'smarta',
    year: 2026,
    from: '01-01',
    to: '12-15',
    dates: [
      '01-14',
      '01-28',
      '02-12',
      '02-27',
      '03-14',
      '03-28',
      '04-13',
      '04-27',
      '05-12',
      '05-26',
      '06-11',
      '06-25',
      '07-10',
      '07-24',
      '08-08',
      '08-23',
      '09-06',
      '09-22',
      '10-06',
      '10-21',
      '11-04',
      '11-20',
      '12-04',
    ],
  },
  {
    city: 'london',
    vratKey: 'ekadashi',
    school: 'smarta',
    year: 2026,
    from: '01-01',
    to: '11-30',
    dates: [
      '01-14',
      '01-28',
      '02-13',
      '02-27',
      '03-14',
      '03-28',
      '04-13',
      '04-27',
      '05-13',
      '05-26',
      '06-11',
      '06-25',
      '07-10',
      '07-25',
      '08-08',
      '08-23',
      '09-07',
      '09-22',
      '10-06',
      '10-22',
      '11-04',
      '11-20',
    ],
  },
  // Sankashti Chaturthi (moonrise rule).
  {
    city: 'bengaluru',
    vratKey: 'sankashti_chaturthi',
    year: 2026,
    from: '01-01',
    to: '12-31',
    dates: BLR_SANKASHTI,
  },
  {
    city: 'mangaluru',
    vratKey: 'sankashti_chaturthi',
    year: 2026,
    from: '01-01',
    to: '12-31',
    dates: BLR_SANKASHTI,
  },
  {
    city: 'newJersey',
    vratKey: 'sankashti_chaturthi',
    year: 2026,
    from: '01-01',
    to: '12-31',
    dates: [
      '01-06',
      '02-04',
      '03-06',
      '04-05',
      '05-04',
      '06-03',
      '07-03',
      '08-01',
      '08-31',
      '09-29',
      '10-28',
      '11-27',
      '12-26',
    ],
  },
  // Masik Shivaratri (Nishita rule).
  {
    city: 'bengaluru',
    vratKey: 'masik_shivaratri',
    year: 2026,
    from: '01-01',
    to: '12-31',
    dates: [
      '01-16',
      '02-15',
      '03-17',
      '04-15',
      '05-15',
      '06-13',
      '07-12',
      '08-11',
      '09-09',
      '10-08',
      '11-07',
      '12-07',
    ],
  },
  // Pradosh (Pradosh kaal rule).
  {
    city: 'bengaluru',
    vratKey: 'pradosh',
    year: 2026,
    from: '01-01',
    to: '12-31',
    dates: [
      '01-01',
      '01-16',
      '01-30',
      '02-14',
      '03-01',
      '03-16',
      '03-30',
      '04-15',
      '04-28',
      '05-14',
      '05-28',
      '06-12',
      '06-27',
      '07-12',
      '07-26',
      '08-10',
      '08-25',
      '09-08',
      '09-24',
      '10-08',
      '10-23',
      '11-06',
      '11-22',
      '12-06',
      '12-21',
    ],
  },
];

/** Single published dates (festival pages and Vaishnava rows of the Ekadashi lists). */
export interface SingleDate {
  city: CityKey;
  vratKey: string;
  school?: 'smarta' | 'vaishnava';
  date: string;
}

const festival = (vratKey: string, date: string, cities: CityKey[]): SingleDate[] =>
  cities.map((city) => ({ city, vratKey, date }));

const INDIA_SECONDARY: CityKey[] = ['mangaluru', 'mumbai', 'chennai'];

export const SINGLE_DATES: SingleDate[] = [
  // Vaishnava Ekadashi rows (labelled "Vaishnava" on the Smarta lists).
  ...['2026-07-11', '2026-08-24', '2026-11-21'].flatMap((date) =>
    (['bengaluru', 'mangaluru'] as const).map((city) => ({
      city,
      vratKey: 'ekadashi',
      school: 'vaishnava' as const,
      date,
    })),
  ),
  ...['2026-01-29', '2026-05-13', '2026-09-07'].map((date) => ({
    city: 'newJersey' as const,
    vratKey: 'ekadashi',
    school: 'vaishnava' as const,
    date,
  })),
  ...['2026-01-29', '2026-08-09', '2026-11-05'].map((date) => ({
    city: 'london' as const,
    vratKey: 'ekadashi',
    school: 'vaishnava' as const,
    date,
  })),

  // Ganesh Chaturthi (Madhyahna).
  ...festival('ganesh_chaturthi', '2025-08-27', ['delhi', ...INDIA_SECONDARY]),
  ...festival('ganesh_chaturthi', '2026-09-14', [
    'delhi',
    'newJersey',
    'london',
    'mumbai',
    'chennai',
    'bengaluru',
  ]),
  ...festival('ganesh_chaturthi', '2027-09-04', ['delhi', ...INDIA_SECONDARY]),
  // Diwali Lakshmi Puja (Amavasya in Pradosh kaal).
  ...festival('diwali_lakshmi_puja', '2025-10-20', ['delhi', ...INDIA_SECONDARY]),
  ...festival('diwali_lakshmi_puja', '2026-11-08', [
    'delhi',
    'newJersey',
    'london',
    'mumbai',
    'chennai',
    'bengaluru',
  ]),
  ...festival('diwali_lakshmi_puja', '2027-10-29', ['delhi', ...INDIA_SECONDARY]),
  // Maha Shivaratri (Nishita).
  ...festival('maha_shivaratri', '2025-02-26', ['delhi', ...INDIA_SECONDARY]),
  ...festival('maha_shivaratri', '2026-02-15', ['delhi', 'newJersey', 'london', 'bengaluru']),
  ...festival('maha_shivaratri', '2027-03-06', ['delhi', ...INDIA_SECONDARY]),
];

/** Published local times, "HH:MM" 24-hour on the given date unless the value says otherwise. */
export interface DayTimes {
  city: CityKey;
  date: string;
  sunrise?: string;
  sunset?: string;
  moonrise?: string;
  moonset?: string;
  /** Tithi changes: [tithi number, "YYYY-MM-DDTHH:MM" local end]. */
  tithiEnds?: [number, string][];
  nakshatraEnds?: [number, string][];
  yogaEnds?: [number, string][];
  karanaEnds?: [string, string][];
  amanta?: string;
  purnimanta?: string;
  rahuKaal?: [string, string];
  yamaganda?: [string, string];
  gulika?: [string, string];
  abhijit?: [string, string];
}

export const DAY_TIMES: DayTimes[] = [
  {
    city: 'bengaluru',
    date: '2026-12-12',
    sunrise: '06:32',
    sunset: '17:55',
    moonrise: '09:08',
    moonset: '20:37',
    tithiEnds: [[3, '2026-12-12T14:06']],
    nakshatraEnds: [[21, '2026-12-13T06:12']],
    yogaEnds: [[11, '2026-12-12T11:17']],
    karanaEnds: [
      ['Gara', '2026-12-12T14:06'],
      ['Vanija', '2026-12-13T03:27'],
    ],
    amanta: 'Margashirsha',
    purnimanta: 'Margashirsha',
    rahuKaal: ['09:23', '10:48'],
    yamaganda: ['13:39', '15:04'],
    gulika: ['06:32', '07:57'],
    abhijit: ['11:51', '12:36'],
  },
  {
    city: 'bengaluru',
    date: '2026-03-19',
    sunrise: '06:25',
    sunset: '18:30',
    moonrise: '06:27',
    moonset: '18:47',
    tithiEnds: [
      [30, '2026-03-19T06:52'],
      [1, '2026-03-20T04:52'],
    ],
    nakshatraEnds: [[26, '2026-03-20T04:05']],
    yogaEnds: [[24, '2026-03-20T01:17']],
    karanaEnds: [
      ['Naga', '2026-03-19T06:52'],
      ['Kimstughna', '2026-03-19T17:55'],
      ['Bava', '2026-03-20T04:52'],
    ],
    amanta: 'Phalguna',
    purnimanta: 'Chaitra',
    rahuKaal: ['13:58', '15:29'],
    yamaganda: ['06:25', '07:55'],
    gulika: ['09:26', '10:57'],
    abhijit: ['12:03', '12:52'],
  },
  {
    city: 'mumbai',
    date: '2026-12-12',
    sunrise: '07:02',
    sunset: '18:02',
    moonrise: '09:40',
    moonset: '20:45',
    tithiEnds: [[3, '2026-12-12T14:06']],
    nakshatraEnds: [[21, '2026-12-13T06:12']],
    rahuKaal: ['09:47', '11:10'],
  },
  {
    city: 'chennai',
    date: '2026-12-12',
    sunrise: '06:21',
    sunset: '17:44',
    moonrise: '08:58',
    moonset: '20:26',
    tithiEnds: [[3, '2026-12-12T14:06']],
    nakshatraEnds: [[21, '2026-12-13T06:12']],
    rahuKaal: ['09:12', '10:37'],
  },
];

/**
 * Tithi start instants from the Bengaluru Ekadashi list ("begins" column, IST): a dense check of
 * the Sun–Moon elongation across the year. [tithi, local start].
 */
export const TITHI_STARTS_IST: [number, string][] = [
  [26, '2026-01-13T15:17'],
  [27, '2026-01-14T17:52'],
  [11, '2026-01-28T16:35'],
  [12, '2026-01-29T13:55'],
  [26, '2026-02-12T12:22'],
  [27, '2026-02-13T14:25'],
  [11, '2026-02-27T00:33'],
  [12, '2026-02-27T22:32'],
  [26, '2026-03-14T08:10'],
  [27, '2026-03-15T09:16'],
  [11, '2026-03-28T08:45'],
  [12, '2026-03-29T07:46'],
  [26, '2026-04-13T01:16'],
  [27, '2026-04-14T01:08'],
  [11, '2026-04-26T18:06'],
  [12, '2026-04-27T18:15'],
  [26, '2026-05-12T14:52'],
  [27, '2026-05-13T13:29'],
  [11, '2026-05-26T05:10'],
  [12, '2026-05-27T06:21'],
  [26, '2026-06-11T00:57'],
  [27, '2026-06-11T22:36'],
  [11, '2026-06-24T18:12'],
  [12, '2026-06-25T20:09'],
  [26, '2026-07-10T08:16'],
  [27, '2026-07-11T05:22'],
  [11, '2026-07-24T09:12'],
  [12, '2026-07-25T11:34'],
  [26, '2026-08-08T13:59'],
  [27, '2026-08-09T11:04'],
  [11, '2026-08-23T02:00'],
  [12, '2026-08-24T04:18'],
  [26, '2026-09-06T19:29'],
  [27, '2026-09-07T17:03'],
  [11, '2026-09-21T20:00'],
  [12, '2026-09-22T21:43'],
  [26, '2026-10-06T02:07'],
  [27, '2026-10-07T00:34'],
  [11, '2026-10-21T14:11'],
  [12, '2026-10-22T14:47'],
  [26, '2026-11-04T11:03'],
  [27, '2026-11-05T10:35'],
  [11, '2026-11-20T07:15'],
  [12, '2026-11-21T06:31'],
  [26, '2026-12-03T23:03'],
  [27, '2026-12-04T23:44'],
  [11, '2026-12-19T22:09'],
  [12, '2026-12-20T20:14'],
];

/** Kaal windows printed on the festival / vrat pages: [city, kaal, local start, local end]. */
export const KAAL_WINDOWS: [CityKey, 'madhyahna' | 'pradosh' | 'nishita', string, string][] = [
  ['delhi', 'madhyahna', '2026-09-14T11:02', '2026-09-14T13:31'],
  ['delhi', 'madhyahna', '2025-08-27T11:05', '2025-08-27T13:40'],
  ['newJersey', 'madhyahna', '2026-09-14T11:37', '2026-09-14T14:07'],
  ['london', 'madhyahna', '2026-09-14T11:39', '2026-09-14T14:12'],
  ['mangaluru', 'madhyahna', '2025-08-27T11:17', '2025-08-27T13:46'],
  ['delhi', 'pradosh', '2025-10-20T17:46', '2025-10-20T20:18'],
  ['delhi', 'pradosh', '2026-11-08T17:31', '2026-11-08T20:09'],
  ['london', 'pradosh', '2026-11-08T16:22', '2026-11-08T19:19'],
  ['newJersey', 'pradosh', '2026-11-08T16:45', '2026-11-08T19:32'],
  ['bengaluru', 'pradosh', '2026-01-01T18:05', '2026-01-01T20:36'],
  ['bengaluru', 'pradosh', '2026-10-23T17:57', '2026-10-23T20:24'],
  ['delhi', 'nishita', '2026-02-15T24:09', '2026-02-15T25:01'],
  ['bengaluru', 'nishita', '2026-01-16T24:04', '2026-01-16T24:55'],
  ['bengaluru', 'nishita', '2026-12-07T23:46', '2026-12-07T24:37'],
  ['london', 'nishita', '2026-02-15T23:46', '2026-02-15T24:42'],
  ['mumbai', 'nishita', '2025-02-26T24:27', '2025-02-26T25:16'],
];

/** Sankashti moonrise times shown on the Bengaluru list (local). */
export const SANKASHTI_MOONRISE: [CityKey, string, string][] = [
  ['bengaluru', '2026-01-06', '21:14'],
  ['bengaluru', '2026-02-05', '21:33'],
  ['bengaluru', '2026-03-06', '20:59'],
  ['bengaluru', '2026-04-05', '21:22'],
  ['bengaluru', '2026-05-05', '21:52'],
  ['bengaluru', '2026-06-03', '21:26'],
  ['bengaluru', '2026-07-03', '21:31'],
  ['bengaluru', '2026-08-02', '21:24'],
  ['bengaluru', '2026-08-31', '20:43'],
  ['bengaluru', '2026-09-29', '20:11'],
  ['bengaluru', '2026-10-29', '20:55'],
  ['bengaluru', '2026-11-27', '20:52'],
  ['bengaluru', '2026-12-26', '20:42'],
  ['newJersey', '2026-02-04', '20:42'],
  ['newJersey', '2026-03-06', '21:39'],
  ['newJersey', '2026-05-04', '23:25'],
  ['newJersey', '2026-08-01', '21:47'],
  ['newJersey', '2026-10-28', '19:36'],
  ['newJersey', '2026-12-26', '20:03'],
  ['mangaluru', '2026-06-03', '21:37'],
  ['mangaluru', '2026-01-06', '21:26'],
];
