import './style.css';
import { excusesFor, stormExcuse, type Excuse } from './excuses';
import { maxKpLast24h } from './spaceWeather';
import { explainersFor, openExplainer, renderExplainers } from './explainers';

/** `?date=YYYY-MM-DD` lets you consult the stars for another day. */
function pickDay(): { day: Date; isToday: boolean } {
  const param = new URLSearchParams(location.search).get('date');
  const m = param?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return { day: new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12), isToday: false };
  return { day: new Date(), isToday: true };
}

const fmtLong = new Intl.DateTimeFormat(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const fmtShort = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });

function card(e: Excuse): HTMLLIElement {
  const li = document.createElement('li');
  li.className = 'excuse';
  li.innerHTML = `
    <div class="symbol" aria-hidden="true"></div>
    <div class="body">
      <div class="head"><h2></h2><span class="until"></span></div>
      <p class="blurb"></p>
      <button class="whats-this" type="button">What's this?</button>
    </div>
    <button class="copy" type="button" aria-label="Copy this excuse">Copy</button>`;
  li.querySelector('.symbol')!.textContent = e.symbol;
  li.querySelector('h2')!.textContent = e.title;
  li.querySelector('.until')!.textContent = e.until ? `until ${fmtShort.format(e.until)}` : '';
  li.querySelector('.blurb')!.textContent = e.blurb;

  const why = li.querySelector<HTMLButtonElement>('.whats-this')!;
  const targets = explainersFor(e.id);
  if (targets.length) why.addEventListener('click', () => openExplainer(targets[0].id));
  else why.remove();

  const btn = li.querySelector<HTMLButtonElement>('.copy')!;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(`${e.symbol} ${e.title}. ${e.blurb}`);
      btn.textContent = 'Copied ✓';
    } catch {
      btn.textContent = 'Copy failed';
    }
    setTimeout(() => (btn.textContent = 'Copy'), 1500);
  });
  return li;
}

const { day, isToday } = pickDay();
const list = document.getElementById('excuses')!;
document.getElementById('date')!.textContent = `✦ ${fmtLong.format(day)} ✦`;
const todays = excusesFor(day);
list.replaceChildren(...todays.map(card));
renderExplainers(document.getElementById('explainers')!, day, todays.map((e) => e.id));

// Space weather is live data, so it only applies to today. Quietly skipped if NOAA is unreachable.
if (isToday) {
  const kpParam = new URLSearchParams(location.search).get('kp'); // ?kp=7 to preview a storm
  const kpPromise = kpParam ? Promise.resolve(Number(kpParam)) : maxKpLast24h(AbortSignal.timeout(5000));
  kpPromise.then((kp) => {
    const storm = kp === null ? null : stormExcuse(kp);
    if (storm) list.prepend(card(storm));
  });
}
