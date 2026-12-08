/** Original line icons for the pairing cards (48×48, stroked, drawn in with DrawSVG). */
const P = {
  cheese: 'M6 32 L38 14 L42 32 Z M6 32 V38 H42 V32 M14 27 a2.5 2.5 0 1 0 0.1 0 M30 24 a3 3 0 1 0 0.1 0 M22 35 a1.8 1.8 0 1 0 0.1 0',
  bread: 'M8 22 C8 12 40 12 40 22 C40 26 37 27 36 27 V39 H12 V27 C11 27 8 26 8 22 Z M18 20 l4 5 M24 19 l4 5 M30 20 l3 4',
  cup: 'M10 20 H34 V30 C34 36 29 40 22 40 C15 40 10 36 10 30 Z M34 23 C40 23 41 31 34 32 M8 43 H36 M17 15 C15 12 19 10 17 6 M24 15 C22 12 26 10 24 6',
  glass: 'M14 6 H34 C35 18 31 26 24 26 C17 26 13 18 14 6 Z M24 26 V40 M16 42 H32 M15 14 H33 M21 18 a1 1 0 1 0 0.1 0 M27 11 a1 1 0 1 0 0.1 0',
  bowl: 'M6 24 H42 C42 34 34 40 24 40 C14 40 6 34 6 24 Z M18 40 l-1 3 H31 l-1 -3 M16 24 C16 18 22 17 24 20 C26 16 33 18 32 24 M30 8 L22 20',
  fruit: 'M24 14 C14 8 6 16 8 26 C10 36 18 42 24 40 C30 42 38 36 40 26 C42 16 34 8 24 14 Z M24 14 C24 10 25 7 27 5 M26 10 C30 5 36 6 37 9 C33 11 29 11 26 10',
};
export const pairingIcon = (k) =>
  `<svg class="pair__icon" viewBox="0 0 48 48" aria-hidden="true"><path d="${P[k] || P.bowl}"/></svg>`;
