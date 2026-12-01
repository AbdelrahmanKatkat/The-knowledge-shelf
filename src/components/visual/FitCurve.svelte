<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /**
   * Fit a curve of adjustable flexibility to noisy points. Too stiff misses the pattern (underfitting);
   * too flexible memorises the noise (overfitting). Hollow dots are data the model never saw.
   */
  let {
    title = 'Too stiff, too flexible, just right',
    hint = 'Slide the flexibility. Filled dots are training data; hollow dots are new data the curve has never seen.',
  }: { title?: string; hint?: string } = $props();

  // deterministic data
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const truth = (x: number) => Math.sin(2.4 * x) * 0.8 + 0.25 * x;
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.55;
  const pool = Array.from({ length: 40 }, () => { const x = rnd() * 2 - 1; return { x, y: truth(x) + gauss() * 0.7 }; });
  const held = Array.from({ length: 80 }, () => { const x = rnd() * 2 - 1; return { x, y: truth(x) + gauss() * 0.7 }; });

  let degree = $state(3);
  let n = $state(10);
  let reg = $state(false);
  const train = $derived(pool.slice(0, n));

  function fit(pts: { x: number; y: number }[], d: number, lam: number) {
    const m = d + 1;
    const A = Array.from({ length: m }, () => new Array(m + 1).fill(0));
    for (const p of pts) {
      const pw = Array.from({ length: m }, (_, k) => p.x ** k);
      for (let i = 0; i < m; i++) { for (let j = 0; j < m; j++) A[i][j] += pw[i] * pw[j]; A[i][m] += pw[i] * p.y; }
    }
    for (let i = 1; i < m; i++) A[i][i] += lam;
    for (let i = 0; i < m; i++) {
      let piv = i;
      for (let r = i + 1; r < m; r++) if (Math.abs(A[r][i]) > Math.abs(A[piv][i])) piv = r;
      [A[i], A[piv]] = [A[piv], A[i]];
      const dv = A[i][i] || 1e-9;
      for (let j = i; j <= m; j++) A[i][j] /= dv;
      for (let r = 0; r < m; r++) if (r !== i) { const f = A[r][i]; for (let j = i; j <= m; j++) A[r][j] -= f * A[i][j]; }
    }
    return A.map((row) => row[m]);
  }
  const ev = (c: number[], x: number) => c.reduce((s, v, k) => s + v * x ** k, 0);
  const mse = (c: number[], pts: { x: number; y: number }[]) => pts.reduce((s, p) => s + (ev(c, p.x) - p.y) ** 2, 0) / pts.length;
  const lam = $derived(reg ? 0.35 : 1e-6);
  const coef = $derived(fit(train, degree, lam));
  const trErr = $derived(mse(coef, train));
  const vaErr = $derived(mse(coef, held));
  const all = $derived(Array.from({ length: 10 }, (_, i) => { const c = fit(train, i + 1, lam); return { d: i + 1, tr: mse(c, train), va: mse(c, held) }; }));
  const best = $derived(all.reduce((a, b) => (b.va < a.va ? b : a)).d);
  const verdict = $derived(degree < best - 1 ? 'Underfitting: too stiff to follow the pattern. Both errors are high.' : degree > best + 1 ? 'Overfitting: it chases the noise. Training error is tiny but new data does badly.' : 'Close to the sweet spot: it follows the pattern and not the noise.');

  const W = 420, H = 250;
  const sx = (x: number) => 14 + ((x + 1) / 2) * (W - 28);
  const sy = (y: number) => H / 2 - Math.max(-2.2, Math.min(2.2, y)) * 52;
  const curve = $derived('M' + Array.from({ length: 80 }, (_, i) => { const x = -1 + (i / 79) * 2; return `${sx(x).toFixed(1)} ${sy(ev(coef, x)).toFixed(1)}`; }).join(' L'));
  const tru = 'M' + Array.from({ length: 60 }, (_, i) => { const x = -1 + (i / 59) * 2; return `${sx(x).toFixed(1)} ${sy(truth(x)).toFixed(1)}`; }).join(' L');
  // mini chart of error vs flexibility
  const cx = (d: number) => 16 + ((d - 1) / 9) * 128;
  const cy = (e: number) => 84 - Math.min(1, Math.log10(1 + e * 9) / 2.4) * 72;
  const line = (k: 'tr' | 'va') => 'M' + all.map((a) => `${cx(a.d).toFixed(1)} ${cy(a[k]).toFixed(1)}`).join(' L');
</script>

<Shell {title} {hint}>
  <div class="fc">
    <svg viewBox="0 0 {W} {H}" role="img" aria-label="Polynomial of degree {degree} fitted to {n} points">
      <path d={tru} class="truth" />
      <path d={curve} class="fit" />
      {#each held as p}<circle cx={sx(p.x)} cy={sy(p.y)} r="3" class="held" />{/each}
      {#each train as p}<circle cx={sx(p.x)} cy={sy(p.y)} r="4.5" class="tr" />{/each}
    </svg>
    <div class="side">
      <label class="sl"><span>Flexibility: <b>{degree}</b></span><input type="range" min="1" max="10" bind:value={degree} aria-label="Flexibility of the curve" /></label>
      <div class="opts">
        <span>Training points</span>
        {#each [6, 10, 25, 40] as k}<button class="chip" class:on={n === k} aria-pressed={n === k} onclick={() => (n = k)}>{k}</button>{/each}
        <button class="chip" class:on={reg} aria-pressed={reg} onclick={() => (reg = !reg)}>Penalise wild curves</button>
      </div>
      <div class="errs">
        <span class="e tr2">Training error <b>{trErr.toFixed(2)}</b></span>
        <span class="e va2">New-data error <b>{vaErr.toFixed(2)}</b></span>
      </div>
      <svg viewBox="0 0 160 96" class="mini" role="img" aria-label="Error as flexibility grows">
        <path d="M16 12V84H148" class="axis" />
        <path d={line('tr')} class="l1" /><path d={line('va')} class="l2" />
        <line x1={cx(degree)} x2={cx(degree)} y1="10" y2="84" class="mark" />
        <text x="82" y="95" text-anchor="middle" class="ax">more flexible →</text>
      </svg>
      <p class="verdict" aria-live="polite">{verdict}</p>
    </div>
  </div>
</Shell>

<style>
  .fc { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 18px; align-items: start; }
  svg { width: 100%; height: auto; display: block; }
  .truth { fill: none; stroke: var(--faint); stroke-width: 1.5; stroke-dasharray: 4 4; }
  .fit { fill: none; stroke: var(--warm); stroke-width: 3; }
  .tr { fill: var(--green); stroke: var(--ink); stroke-width: 1; }
  .held { fill: none; stroke: var(--hypo); stroke-width: 1.5; }
  .sl { display: grid; gap: 4px; font-weight: 600; }
  .sl input { padding: 0; border: 0; background: none; accent-color: var(--warm); }
  .opts { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 10px 0; font-size: 0.88rem; color: var(--muted); }
  .chip { border: 1px solid var(--line); background: transparent; color: var(--text); border-radius: 999px; padding: 3px 11px; cursor: pointer; font: inherit; font-size: 0.85rem; }
  .chip.on { background: rgba(227, 197, 132, 0.18); border-color: var(--brass-2); }
  .errs { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.92rem; }
  .tr2 b { color: var(--green); } .va2 b { color: var(--hypo); }
  .mini { max-width: 240px; margin-top: 8px; }
  .axis { fill: none; stroke: var(--line-strong); } .mark { stroke: var(--warm); stroke-dasharray: 3 3; opacity: 0.7; }
  .l1 { fill: none; stroke: var(--green); stroke-width: 2; } .l2 { fill: none; stroke: var(--hypo); stroke-width: 2; }
  .ax { fill: var(--faint); font: 11px var(--font-body); }
  .verdict { margin: 8px 0 0; font-family: var(--font-display); font-style: italic; color: var(--brass-2); min-height: 3em; }
  @media (max-width: 760px) { .fc { grid-template-columns: 1fr; } }
</style>
