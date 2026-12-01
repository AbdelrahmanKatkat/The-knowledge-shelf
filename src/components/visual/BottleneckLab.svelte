<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Squeeze a picture through a small code and rebuild it: the autoencoder idea, shown with a linear (SVD) bottleneck. */
  let {
    title = 'The bottleneck: squeeze, then rebuild',
    hint = 'Pick a picture and shrink the code. The fewer numbers you keep, the blurrier the rebuilt picture gets.',
  }: { title?: string; hint?: string } = $props();

  const N = 24, MAXR = 16;
  const make: Record<string, (r: number, c: number) => number> = {
    Face: (r, c) => {
      const d = Math.hypot(r - 11.5, c - 11.5);
      if (Math.abs(d - 10) < 1.2) return 0.9;
      if (Math.hypot(r - 9, c - 8) < 2.2 || Math.hypot(r - 9, c - 15) < 2.2) return 1;
      if (r >= 15 && r <= 17 && c >= 7 && c <= 16 && Math.abs(r - (16.5 - 0.04 * (c - 11.5) ** 2)) < 1.1) return 0.9;
      return 0.12;
    },
    'Stripes + circle': (r, c) => (Math.hypot(r - 12, c - 12) < 6 ? 1 : c % 6 < 3 ? 0.55 : 0.1),
    'Blocky digit': (r, c) => {
      const top = r >= 3 && r < 7 && c >= 5 && c < 19, diag = c >= 17 - (r - 6) * 0.6 && c < 21 - (r - 6) * 0.6 && r >= 6 && r < 21;
      return top || diag ? 1 : 0.05;
    },
  };
  let pic = $state('Face');
  let rank = $state(4);

  const mulT = (A: number[][], v: number[]) => Array.from({ length: N }, (_, j) => { let s = 0; for (let i = 0; i < N; i++) s += A[i][j] * v[i]; return s; });
  const svd = $derived.by(() => {
    const A = Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => make[pic](r, c)));
    const R = A.map((row) => [...row]);
    const comps: { s: number; u: number[]; v: number[] }[] = [];
    for (let k = 0; k < MAXR; k++) {
      let v = Array.from({ length: N }, (_, j) => Math.sin(j * 1.7 + k + 1) + 1.5), u: number[] = [], s = 0;
      for (let it = 0; it < 60; it++) {
        u = R.map((row) => row.reduce((a, x, j) => a + x * v[j], 0));
        v = mulT(R, u);
        const nv = Math.hypot(...v) || 1; v = v.map((x) => x / nv);
      }
      u = R.map((row) => row.reduce((a, x, j) => a + x * v[j], 0));
      s = Math.hypot(...u) || 1e-9; u = u.map((x) => x / s);
      comps.push({ s, u, v });
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) R[i][j] -= s * u[i] * v[j];
    }
    return { A, comps };
  });
  const recon = $derived.by(() => {
    const out = Array.from({ length: N }, () => new Array(N).fill(0));
    for (let k = 0; k < rank; k++) { const { s, u, v } = svd.comps[k]; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) out[i][j] += s * u[i] * v[j]; }
    return out;
  });
  const err = $derived.by(() => {
    let e = 0, t = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { e += (svd.A[i][j] - recon[i][j]) ** 2; t += svd.A[i][j] ** 2; }
    return Math.sqrt(e / t) * 100;
  });
  const kept = $derived(rank * (2 * N)); // numbers stored: code row + decoder row per component
  const grey = (v: number) => { const g = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${g},${g},${g})`; };
</script>

{#snippet img(m: number[][], label: string)}
  <svg viewBox="0 0 {N} {N}" role="img" aria-label={label} shape-rendering="crispEdges">
    {#each m as row, i}{#each row as v, j}<rect x={j} y={i} width="1.02" height="1.02" fill={grey(v)} />{/each}{/each}
  </svg>
{/snippet}

<Shell {title} {hint}>
  <div class="bl">
    <div class="chips">{#each Object.keys(make) as k}<button class="chip" class:on={pic === k} onclick={() => (pic = k)}>{k}</button>{/each}</div>
    <div class="pair">
      <figure>{@render img(svd.A, 'original picture')}<figcaption>Original (576 numbers)</figcaption></figure>
      <figure>{@render img(recon, 'reconstruction')}<figcaption>Rebuilt from {rank}-part code</figcaption></figure>
    </div>
    <label class="sl">Code size <b>{rank}</b><input type="range" min="1" max={MAXR} bind:value={rank} /></label>
    <div class="stats"><span>Error <b>{err.toFixed(1)}%</b></span><span>Numbers kept <b>{kept}</b> of 576 (<b>{(576 / kept).toFixed(1)}×</b> smaller)</span></div>
    <p class="verdict" aria-live="polite">
      {#if err > 40}With only {rank} part{rank > 1 ? 's' : ''} the code keeps just the broadest shapes, so the rebuild is a smear.
      {:else if err > 12}The main structure is back, but fine detail is still lost. The squeeze forces the code to keep what matters most.
      {:else}Almost everything survives: a small code describes this picture well, because its pixels are highly redundant.{/if}
      This is the autoencoder idea: squeeze to a small code, then rebuild. Here the squeeze is linear; a real autoencoder learns a non-linear version and can keep much more in the same space.
    </p>
  </div>
</Shell>

<style>
  .chips { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
  .chip { border: 1px solid var(--line); background: transparent; color: var(--text); border-radius: 999px; padding: 2px 12px; cursor: pointer; font: inherit; font-size: 0.85rem; }
  .chip.on { border-color: var(--green); color: var(--green); }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; max-width: 560px; }
  figure { margin: 0; }
  figure :global(svg) { width: 100%; height: auto; display: block; border: 1px solid var(--line-strong); border-radius: 4px; }
  figcaption { font-size: 0.82rem; color: var(--muted); margin-top: 4px; }
  .sl { display: block; margin-top: 12px; max-width: 560px; font-size: 0.9rem; width: auto; padding: 0; border: 0; }
  .sl b { color: var(--brass-2); margin-left: 6px; }
  input[type='range'] { display: block; width: 100%; accent-color: var(--green); }
  .stats { display: flex; gap: 20px; flex-wrap: wrap; margin-top: 8px; font-size: 0.9rem; color: var(--muted); }
  .stats b { color: var(--green); }
  .verdict { margin: 10px 0 0; font: italic 1.02rem var(--font-display); color: var(--cream); }
</style>
