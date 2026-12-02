export const TEST_MODE = true;
export const SHOW_BABY_FACE = true;

export const C = {
  title: 'Naming Ceremony | Smt. Laxmi & Sri Janardhan',
  description: 'Naming Ceremony · Thursday 10 December 2026, 4:00 PM · Ibrahimpatnam Village',
  blessing: 'Smt. Laxmi & Sri Janardhan',
  hosts: 'Sunitha & Srihari',
  occasion: 'Naming Ceremony',
  child: 'of our little prince',
  grandson: 'of our grandson',
  relation: ['Son of Sunitha & Srihari', 'Grandson of Smt. Laxmi & Sri Janardhan'],
  invitation: 'with joy, invite you and your family to the',
  /** Phone for the closing page. Left empty until it is known: the line is hidden while empty. */
  phone: '' as string,
  event: {
    day: 'Thursday',
    date: '10 December 2026',
    time: '4:00 PM',
    iso: '2026-12-10T16:00:00+05:30',
    village: 'Ibrahimpatnam Village',
    address: 'Marikal Mandal, Narayanpet District',
  },
  closing: 'Your presence and blessings will make our joy complete',
  ui: {musicPlay: 'Play music', musicPause: 'Pause music'},
} as const;
