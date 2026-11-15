import { MOTIF_ART, type Motif } from '../data/motifs';

export interface CoverData {
  title: string;
  author: string;
  color: string;
  motif: Motif;
  status?: 'live' | 'soon';
}

function wrap(text: string, max: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w; }
    else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  const r = c(n >> 16), g = c((n >> 8) & 255), b = c(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const isLight = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) > 160; };

/**
 * Front cover in the mockup's style: title top-left, line-art motif filling the lower half,
 * a spine edge on the left. Generated from metadata so no artwork is needed per book.
 */
export function coverSvg(b: CoverData, id: string): string {
  const light = isLight(b.color);
  const ink = light ? '#2a2114' : '#f3e6c4';
  const art = light ? '#6b5330' : '#d9bd7a';
  const lines = wrap(b.title, 12).slice(0, 4);
  const title = lines.map((l, i) => `<text x="30" y="${50 + i * 25}">${esc(l)}</text>`).join('');
  const author = esc(b.author.split('·')[0].split(',')[0].trim()).toUpperCase();
  return `<svg viewBox="0 0 200 290" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(b.title)} cover">
  <defs>
    <linearGradient id="g-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(b.color, 0.07)}"/><stop offset="1" stop-color="${shade(b.color, -0.1)}"/></linearGradient>
    <radialGradient id="l-${id}" cx=".65" cy=".7" r=".6"><stop offset="0" stop-color="${art}" stop-opacity=".18"/><stop offset="1" stop-color="${art}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="200" height="290" rx="3" fill="url(#g-${id})"/>
  <rect width="200" height="290" rx="3" fill="url(#l-${id})"/>
  <rect x="0" y="0" width="16" height="290" fill="#000" opacity=".28"/>
  <rect x="16" y="0" width="2" height="290" fill="#fff" opacity=".12"/>
  <path d="M5 20h6M5 26h6M5 264h6M5 270h6" stroke="${art}" stroke-opacity=".6"/>
  <rect x="22" y="8" width="170" height="274" rx="2" fill="none" stroke="${art}" stroke-opacity=".3"/>
  <g fill="${ink}" font-family="'Source Sans 3', Inter, sans-serif" font-weight="600" font-size="21">${title}</g>
  <g transform="translate(46 ${lines.length > 2 ? 140 : 124}) scale(1.22)" fill="none" stroke="${art}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" color="${art}">${MOTIF_ART[b.motif]}</g>
  <text x="30" y="270" fill="${art}" fill-opacity=".85" font-family="'Source Sans 3', sans-serif" font-size="9.5" letter-spacing=".1em">${author}</text>
</svg>`;
}
