export interface Explainer {
  id: string;
  title: string;
  teaser: string;
  /** Excuse ids this explainer covers (used for "active today" and "What's this?" links). */
  covers: (excuseId: string) => boolean;
  /** Build the body. `isOpen` lets animations pause while the section is collapsed. */
  render: (el: HTMLElement, day: Date, isOpen: () => boolean) => void;
}

export const fmtDate = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
export const deg = (r: number) => (r * Math.PI) / 180;
/** Point at `angle` degrees (counter-clockwise from +x, like a math diagram) and radius r. */
export const polar = (cx: number, cy: number, r: number, angle: number): [number, number] => [
  cx + r * Math.cos(deg(angle)),
  cy - r * Math.sin(deg(angle)),
];
export const svg = (w: number, h: number, label: string, inner: string) =>
  `<svg class="viz" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${inner}</svg>`;
