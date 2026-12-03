/** Line-art motifs drawn on generated covers. Each is SVG markup in a 100x100 box, stroke = currentColor. */
export const MOTIF_ART = {
  wave: '<path d="M8 60 C22 30 34 30 46 55 S70 80 92 40"/><path d="M8 70 C22 45 34 45 46 65 S70 88 92 52" opacity=".55"/><path d="M8 50 C22 18 34 18 46 45 S70 70 92 28" opacity=".35"/><line x1="8" y1="38" x2="92" y2="38" stroke-dasharray="3 4" opacity=".5"/><line x1="8" y1="72" x2="92" y2="72" stroke-dasharray="3 4" opacity=".5"/>',
  balance: '<circle cx="50" cy="50" r="34"/><path d="M50 16 A17 17 0 0 1 50 50 A17 17 0 0 0 50 84"/><circle cx="50" cy="33" r="4"/><circle cx="50" cy="67" r="4" fill="currentColor"/>',
  network: '<circle cx="50" cy="22" r="6"/><circle cx="22" cy="55" r="6"/><circle cx="78" cy="55" r="6"/><circle cx="38" cy="84" r="6"/><circle cx="66" cy="84" r="6"/><path d="M50 28 L24 50 M50 28 L76 50 M26 60 L36 78 M74 60 L68 78 M28 55 L72 55 M44 84 L60 84"/>',
  brain: '<path d="M50 20 C36 14 22 24 24 38 C14 44 16 60 26 64 C26 78 42 84 50 76 C58 84 74 78 74 64 C84 60 86 44 76 38 C78 24 64 14 50 20 Z"/><path d="M50 20 V76 M36 34 C42 38 42 46 36 50 M64 34 C58 38 58 46 64 50 M34 62 C40 60 44 64 46 68 M66 62 C60 60 56 64 54 68"/>',
  tree: '<path d="M50 88 V46 M50 62 L34 48 M50 56 L66 42 M50 46 L42 32 M50 46 L58 30"/><circle cx="50" cy="34" r="22" opacity=".45"/><path d="M36 88 H64"/>',
  spiral: '<path d="M50 50 m0 0 a4 4 0 0 1 8 0 a8 8 0 0 1 -16 0 a12 12 0 0 1 24 0 a16 16 0 0 1 -32 0 a20 20 0 0 1 40 0 a24 24 0 0 1 -48 0 a28 28 0 0 1 56 0"/>',
  flame: '<path d="M50 86 C30 86 22 70 28 56 C32 46 40 42 40 30 C50 36 54 44 52 52 C58 48 60 42 60 36 C72 46 78 60 72 72 C68 80 60 86 50 86 Z"/><path d="M50 86 C42 86 40 78 44 72 C46 68 50 66 50 60 C56 66 58 74 54 80" opacity=".6"/>',
  gear: '<circle cx="50" cy="50" r="14"/><path d="M50 18 V28 M50 72 V82 M18 50 H28 M72 50 H82 M27 27 L34 34 M66 66 L73 73 M27 73 L34 66 M66 34 L73 27"/><circle cx="50" cy="50" r="26" opacity=".5"/>',
  eye: '<path d="M8 50 C26 24 74 24 92 50 C74 76 26 76 8 50 Z"/><circle cx="50" cy="50" r="13"/><circle cx="50" cy="50" r="5" fill="currentColor"/>',
  blueprint: '<rect x="12" y="14" width="30" height="22" rx="3"/><rect x="58" y="14" width="30" height="22" rx="3"/><rect x="35" y="64" width="30" height="22" rx="3"/><path d="M42 25h16M27 36v14h46V36M50 50v14"/><circle cx="27" cy="25" r="3" fill="currentColor"/>',
  orbit: '<circle cx="50" cy="50" r="10" fill="currentColor"/><ellipse cx="50" cy="50" rx="38" ry="16"/><ellipse cx="50" cy="50" rx="38" ry="16" transform="rotate(60 50 50)" opacity=".6"/><ellipse cx="50" cy="50" rx="38" ry="16" transform="rotate(-60 50 50)" opacity=".4"/><circle cx="88" cy="50" r="4" fill="currentColor"/>',
  chart: '<path d="M14 84 H88 M14 84 V16"/><path d="M20 72 L36 58 L50 64 L66 40 L84 28"/><circle cx="84" cy="28" r="3" fill="currentColor"/>',
} as const;

export type Motif = keyof typeof MOTIF_ART;
export const MOTIFS = Object.keys(MOTIF_ART) as [Motif, ...Motif[]];
