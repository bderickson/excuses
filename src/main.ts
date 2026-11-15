import './style.css';
import { excusesFor, type Excuse } from './excuses';

/** `?date=YYYY-MM-DD` lets you consult the stars for another day. */
function pickDay(): Date {
  const param = new URLSearchParams(location.search).get('date');
  const m = param?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
  return new Date();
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
    </div>
    <button class="copy" type="button" aria-label="Copy this excuse">Copy</button>`;
  li.querySelector('.symbol')!.textContent = e.symbol;
  li.querySelector('h2')!.textContent = e.title;
  li.querySelector('.until')!.textContent = e.until ? `until ${fmtShort.format(e.until)}` : '';
  li.querySelector('.blurb')!.textContent = e.blurb;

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

const day = pickDay();
document.getElementById('date')!.textContent = `✦ ${fmtLong.format(day)} ✦`;
document.getElementById('excuses')!.replaceChildren(...excusesFor(day).map(card));
