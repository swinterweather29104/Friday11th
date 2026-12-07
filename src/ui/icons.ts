import type { PropertyId } from '../game/types';

export type IconName = PropertyId | 'key' | 'vacant' | 'acquired';

/** Original line drawings on a 24x24 grid; no third-party artwork. */
const PATHS: Record<IconName, string> = {
  'apartment-community':
    '<path d="M5 21V4h9v17M14 9h5v12M3 21h18"/><path d="M8 7.5h.01M11 7.5h.01M8 11h.01M11 11h.01M8 14.5h.01M11 14.5h.01M16.5 12.5h.01M16.5 16h.01M8.5 21v-3h2v3"/>',
  hoa: '<path d="M2 21v-7l4.5-4 4.5 4v7zM13 21v-7l4.5-4 4.5 4v7z"/><path d="M5.5 21v-3h2v3M16.5 21v-3h2v3"/>',
  'mixed-use-building':
    '<path d="M4.5 12V3h15v9M2 21h20M5 15v6M19 15v6"/><path d="M4 12h16l1.5 3h-19z"/><path d="M8 6.5h2M14 6.5h2M8 9h2M14 9h2M10 21v-3.5h4V21"/>',
  townhomes:
    '<path d="M2 21V10l3.3-3 3.3 3L12 7l3.4 3 3.3-3L22 10v11z"/><path d="M8.6 10v11M15.4 10v11M4.8 21v-3h1.4v3M11.3 21v-3h1.4v3M17.8 21v-3h1.4v3"/>',
  duplex:
    '<path d="M3 21V11l9-7 9 7v10z"/><path d="M12 4v17M6.5 21v-4h2v4M15.5 21v-4h2v4"/>',
  key: '<circle cx="8" cy="8" r="4.5"/><path d="M11.2 11.2 20 20M15.5 15.5l2.5-2.5M18.5 18.5l2-2"/>',
  vacant:
    '<path d="M2 20h20M5 20c.8-2.6.8-4.6 0-6.5M9 20c0-4 .8-7 2.8-9M9 20c1-3 2.8-4.8 5-5M17 20c0-3 1-5 3-6M17 20c-.8-1.8-1.800-2.8-3-3"/>',
  acquired: '<circle cx="12" cy="12" r="9"/><path d="m7.5 12.5 3 3 6-7"/>',
};

const SVG_NS = 'http://www.w3.org/2000/svg';

export function icon(name: IconName): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add('icon', `icon-${name}`);
  svg.innerHTML = PATHS[name];
  return svg;
}
