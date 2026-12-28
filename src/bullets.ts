/** Round route badges, like the ones on a transit map: a color per kind of event, with a letter, number or drawing inside. */
export type Bullet = { line: 'moon' | 'space' | 'planet' | 'calendar'; text: string } | { line: 'moon' | 'space' | 'planet' | 'calendar'; art: string };

const line = (d: string) => `<path d="${d}" class="b-line"/>`;
const disc = (cx: number, cy: number, r: number, cls = 'b-fill') => `<circle cx="${cx}" cy="${cy}" r="${r}" class="${cls}"/>`;

// Drawings sit in a 48x48 box. `b-fill` is white and `b-cut` is the badge's own color.
const BULLETS: Record<string, Bullet> = {
  'full-moon': { line: 'moon', art: disc(24, 24, 14) },
  'new-moon': { line: 'moon', art: disc(24, 24, 13, 'b-line') },
  supermoon: { line: 'moon', art: disc(24, 24, 19) + disc(17, 19, 4, 'b-cut') + disc(29, 30, 5.5, 'b-cut') + disc(31, 15, 2.5, 'b-cut') },
  'blue-moon': { line: 'moon', text: '2' },

  'solar-eclipse': { line: 'space', art: disc(24, 24, 17) + disc(24, 24, 11, 'b-cut') },
  'lunar-eclipse': { line: 'space', art: disc(24, 24, 16) + disc(33, 19, 14, 'b-cut') },
  'eclipse-season': { line: 'space', art: disc(18, 24, 11) + disc(31, 24, 11, 'b-line') },
  'meteor-shower': { line: 'space', art: line('M42 6 L22 26 M44 18 L30 32 M30 4 L16 18') + disc(15, 33, 8.5) },
  'geomagnetic-storm': { line: 'space', art: line('M27 5 L13 27 H24 L20 43 L35 20 H24 Z') },
  'march-equinox': { line: 'space', art: disc(24, 24, 15, 'b-line') + '<path d="M24 9a15 15 0 0 1 0 30z" class="b-fill"/>' },
  'september-equinox': { line: 'space', art: disc(24, 24, 15, 'b-line') + '<path d="M24 9a15 15 0 0 0 0 30z" class="b-fill"/>' },
  'june-solstice': { line: 'space', art: disc(24, 24, 9) + line('M24 4V9 M24 39V44 M4 24H9 M39 24H44 M10 10L13 13 M35 35L38 38 M38 10L35 13 M13 35L10 38') },
  'december-solstice': { line: 'space', art: disc(24, 26, 9) + line('M5 38H43') + '<path d="M4 38H44V48H4z" class="b-cut"/>' + line('M5 38H43') },

  'mercury-retrograde': { line: 'planet', art: disc(24, 22, 8, 'b-line') + line('M16 6a8 8 0 0 0 16 0 M24 30V43 M18 37H30') },
  'venus-retrograde': { line: 'planet', art: disc(24, 17, 10, 'b-line') + line('M24 27V43 M17 35H31') },
  'mars-retrograde': { line: 'planet', art: disc(20, 28, 11, 'b-line') + line('M28 20L39 9 M29 9H39V19') },
  'jupiter-retrograde': { line: 'planet', art: line('M10 13C14 5 25 8 23 18C22 25 15 30 9 31H40 M32 8V42') },
  'saturn-retrograde': { line: 'planet', art: line('M16 5V36 M10 12H24 M16 24C20 17 31 18 31 26C31 32 25 34 27 39C28 42 31 42 33 40') },
  'uranus-retrograde': { line: 'planet', art: line('M12 6V26 M36 6V26 M12 16H36 M24 6V31') + disc(24, 37, 6, 'b-line') },
  'neptune-retrograde': { line: 'planet', art: line('M11 9V16a13 13 0 0 0 26 0V9 M24 6V43 M17 36H31') },
  'pluto-retrograde': { line: 'planet', art: line('M17 42V7H26a8.5 8.5 0 0 1 0 17H17 M17 42H32') },
  'retrograde-pileup': { line: 'planet', art: line('M22 12 L10 24 L22 36 M38 12 L26 24 L38 36') },
  'all-direct': { line: 'planet', art: line('M10 12 L22 24 L10 36 M26 12 L38 24 L26 36') },

  'friday-13': { line: 'calendar', text: '13' },
  'patch-tuesday': { line: 'calendar', art: line('M24 7V31 M13 21L24 32L35 21 M10 41H38') },
  'clocks-changed': { line: 'calendar', art: disc(24, 24, 17, 'b-line') + line('M24 13V24L32 29') },
  'quarter-end': { line: 'calendar', text: '¼' },
  'year-end': { line: 'calendar', text: '31' },
  'new-year': { line: 'calendar', text: '1' },
  'groundhog-day': { line: 'calendar', art: line('M38 17A16 16 0 1 0 40 26 M39 6V18H27') },
  valentines: { line: 'calendar', art: '<path d="M24 41C8 29 6 21 8 15.500C11 7 21 8 24 16C27 8 37 7 40 15.500C42 21 40 29 24 41z" class="b-fill"/>' },
  'leap-day': { line: 'calendar', text: '29' },
  'pi-day': { line: 'calendar', text: 'π' },
  'april-fools': { line: 'calendar', text: '?' },
  'tax-day': { line: 'calendar', text: '$' },
  halloween: { line: 'calendar', art: '<path d="M9 42V22a15 15 0 0 1 30 0V42l-7.5-6L24 42l-7.5-6z" class="b-fill"/>' + disc(18, 22, 3, 'b-cut') + disc(30, 22, 3, 'b-cut') },
  'programmers-day': { line: 'calendar', text: '256' },
  'black-friday': { line: 'calendar', text: '%' },
  'cyber-monday': { line: 'calendar', text: '@' },
  'holiday-freeze': { line: 'calendar', art: line('M24 5V43 M7.5 14.500L40.5 33.5 M40.5 14.500L7.5 33.5 M18 8L24 13L30 8 M18 40L24 35L30 40') },
};

export const bulletFor = (excuseId: string): Bullet | undefined => BULLETS[excuseId];

/** The badge as an element. Decorative: the event's name is always next to it. */
export function bulletElement(excuseId: string): HTMLSpanElement {
  const el = document.createElement('span');
  const b = bulletFor(excuseId);
  el.className = `bullet ${b?.line ?? 'calendar'}`;
  el.setAttribute('aria-hidden', 'true');
  if (b && 'art' in b) el.innerHTML = `<svg viewBox="0 0 48 48">${b.art}</svg>`;
  else if (b) {
    el.textContent = b.text;
    if (b.text.length > 2) el.classList.add('long');
  }
  return el;
}
