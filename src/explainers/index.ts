import { earthlyExplainers } from './earthly';
import { eventExplainers } from './events';
import { skyExplainers } from './sky';
import type { Explainer } from './types';

export const EXPLAINERS: Explainer[] = [...skyExplainers, ...earthlyExplainers, ...eventExplainers];

export const explainerFor = (excuseId: string) => EXPLAINERS.find((x) => x.covers(excuseId));

/** A collapsed explainer. The body (and its diagrams) renders the first time it's opened. */
export function explainerElement(x: Explainer, day: Date, summary: Array<string | Node>): HTMLDetailsElement {
  const details = document.createElement('details');
  details.className = 'explainer';
  const head = document.createElement('summary');
  head.append(...summary);
  const body = document.createElement('div');
  body.className = 'x-body';
  details.append(head, body);
  let rendered = false;
  details.addEventListener('toggle', () => {
    if (details.open && !rendered) {
      rendered = true;
      x.render(body, day, () => details.open);
    }
  });
  return details;
}

/** Everything that isn't going on today, so the page still works as a reference. */
export function renderOtherExplainers(root: HTMLElement, day: Date, activeExcuseIds: string[]): void {
  const others = EXPLAINERS.filter((x) => !activeExcuseIds.some((id) => x.covers(id)));
  root.replaceChildren(...others.map((x) => {
    const title = document.createElement('strong');
    title.textContent = x.title;
    const teaser = document.createElement('span');
    teaser.textContent = x.teaser;
    return explainerElement(x, day, [title, teaser]);
  }));
}
