import { type Look, paint } from './look.js';

/** The logo, drawn from the same file as on the site, for a window with room for it. The dot is the seed, so it is green. */
const BIG = [
  '                          ▄▟▖',
  '                          ▐█▌',
  '▗█  ▝▌ ▄▛  █▙ ▗▛▘ ▜▙ ▗▟▘  ▜█▌      ▜█▖   ▛ ▗▟▘ ▝▜▘',
  '▝▜█▙▄▖▐█▛▀▀▀▀ █▛▀▀▀▀ ██   ▐█▌       ▜█▖ ▞  ▟█',
  '▗  ▝▜█▝█▙     █▙     ██▖  ▐█▌ ▟█▙    ▜█▄▘  ▜█▖',
  '▝▚  ▝▘ ▝▀██▀▘ ▝▀██▛▘ ▝▀██▀▜█▘ ▝▀▘     ▜▘    ▀▜█▛▀',
];
const DOT = [30, 33] as const;
export const LOGO_WIDE = 50;
export const bigLogo = (l: Look): string[] => BIG.map((x, i) => (i < 4 ? x : `${x.slice(0, DOT[0])}${paint(l, 'green', x.slice(...DOT))}${x.slice(DOT[1])}`));
