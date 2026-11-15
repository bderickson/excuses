import { earthlyExplainers } from './earthly';
import { skyExplainers } from './sky';
import type { Explainer } from './types';

export const EXPLAINERS: Explainer[] = [...skyExplainers, ...earthlyExplainers];

export const explainersFor = (excuseId: string) => EXPLAINERS.filter((x) => x.covers(excuseId));

/** Build the collapsed explainer list. Bodies (and their diagrams) render on first open. */
export function renderExplainers(root: HTMLElement, day: Date, activeExcuseIds: string[]): void {
  root.replaceChildren(
    ...EXPLAINERS.map((x) => {
      const details = document.createElement('details');
      details.className = 'explainer';
      details.id = `explain-${x.id}`;
      const active = activeExcuseIds.some((id) => x.covers(id));
      details.innerHTML = `
        <summary>
          <span class="x-title"></span>${active ? '<span class="pill">active today</span>' : ''}
          <span class="x-teaser"></span>
        </summary>
        <div class="x-body"></div>`;
      details.querySelector('.x-title')!.textContent = x.title;
      details.querySelector('.x-teaser')!.textContent = x.teaser;
      const body = details.querySelector<HTMLElement>('.x-body')!;
      let rendered = false;
      details.addEventListener('toggle', () => {
        if (details.open && !rendered) {
          rendered = true;
          x.render(body, day, () => details.open);
        }
      });
      return details;
    }),
  );
}

/** Open an explainer (and render it) and scroll it into view. */
export function openExplainer(id: string): void {
  const el = document.getElementById(`explain-${id}`) as HTMLDetailsElement | null;
  if (!el) return;
  el.open = true;
  el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
