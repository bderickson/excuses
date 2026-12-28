import '@fontsource-variable/hanken-grotesk';
import './style.css';
import { sameLocalDay, addDays, noonOf } from './astro';
import { bulletElement } from './bullets';
import { comingUp, excusesFor, lastDayOf, stormExcuse, type Excuse } from './excuses';
import { maxKpLast24h, timeoutSignal } from './spaceWeather';
import { explainerElement, explainerFor, renderOtherExplainers } from './explainers';
import { parseDateParam } from './dateParam';

/** `?date=YYYY-MM-DD` lets you consult the stars for another day. Invalid dates fall back to today. */
function pickDay(): { day: Date; isToday: boolean } {
  const day = parseDateParam(new URLSearchParams(location.search).get('date'));
  return day ? { day, isToday: false } : { day: new Date(), isToday: true };
}

const { day, isToday } = pickDay();
const fmtWeekday = new Intl.DateTimeFormat(undefined, { weekday: 'long' });
const fmtDay = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
const fmtShort = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const $ = (id: string) => document.getElementById(id)!;

/** "Today only", "Until tomorrow", "Until Jan 2". */
function howLong(e: Excuse): string {
  if (e.id === 'geomagnetic-storm') return 'In the last 24 hours';
  const last = lastDayOf(e, day);
  if (!last) return '';
  if (sameLocalDay(last, day)) return isToday ? 'Today only' : 'This day only';
  if (isToday && sameLocalDay(last, addDays(noonOf(day), 1))) return 'Until tomorrow';
  return `Until ${fmtShort.format(last)}`;
}

function row(e: Excuse): HTMLLIElement {
  const li = document.createElement('li');
  li.innerHTML = `
    <div class="name"><h2></h2><span></span></div>
    <p class="blurb"></p>
    <button class="copy" type="button">Copy</button>`;
  li.prepend(bulletElement(e.id));
  li.querySelector('h2')!.textContent = e.title;
  li.querySelector('.name span')!.textContent = howLong(e);
  li.querySelector('.blurb')!.textContent = e.blurb;
  const x = explainerFor(e.id);
  if (x) li.append(explainerElement(x, day, ['What does this mean?']));

  const btn = li.querySelector<HTMLButtonElement>('.copy')!;
  btn.setAttribute('aria-label', `Copy: ${e.title}`);
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(`${e.symbol} ${e.title}. ${e.blurb}`);
      btn.textContent = 'Copied';
    } catch {
      btn.textContent = 'Copy failed';
    }
    setTimeout(() => (btn.textContent = 'Copy'), 1500);
  });
  return li;
}

function stop(when: string, what: string): HTMLLIElement {
  const li = document.createElement('li');
  const b = document.createElement('strong');
  b.textContent = when;
  li.append(b, what);
  return li;
}

const todays = excusesFor(day);
const list = $('excuses');
const setCount = (n: number) =>
  ($('count').textContent = `${n} ${n === 1 ? 'thing' : 'things'} you could blame ${isToday ? 'today' : 'on this day'}`);

$('date').append(fmtWeekday.format(day), document.createElement('br'), fmtDay.format(day));
setCount(todays.length);
list.replaceChildren(...todays.map(row));
$('stops').replaceChildren(
  stop(isToday ? 'Today' : fmtShort.format(day), todays[0].title),
  ...comingUp(day).map(({ date, excuse }) => stop(fmtShort.format(date), excuse.title.replace('is in retrograde', 'goes retrograde'))),
);
renderOtherExplainers($('explainers'), day, todays.map((e) => e.id));

// Space weather is live data, so it only applies to today. Quietly skipped if NOAA is unreachable.
if (isToday) {
  const kpParam = new URLSearchParams(location.search).get('kp'); // ?kp=7 to preview a storm
  const kpPromise = kpParam ? Promise.resolve(Number(kpParam)) : maxKpLast24h(timeoutSignal(5000));
  kpPromise.then((kp) => {
    const storm = kp === null ? null : stormExcuse(kp);
    if (!storm) return;
    list.prepend(row(storm));
    setCount(todays.length + 1);
  });
}
