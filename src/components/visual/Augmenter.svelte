<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Data augmentation: the same scene, many slightly different pictures. The label stays the same. */
  let {
    title = 'Augmentation: more data from the same picture',
    hint = 'Move the sliders to transform the scene, or press Random batch to see six variants a training run might feed the network.',
  }: { title?: string; hint?: string } = $props();

  type P = { rot: number; dx: number; dy: number; zoom: number; flip: boolean; bright: number; noise: number };
  const ZERO: P = { rot: 0, dx: 0, dy: 0, zoom: 1, flip: false, bright: 0, noise: 0 };
  let p = $state<P>({ ...ZERO });
  let batch = $state<P[]>([]);
  let main: HTMLCanvasElement | undefined = $state();
  let cells: HTMLCanvasElement[] = $state([]);

  const SZ = 128;
  function rng(seed: number) { // mulberry32
    return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function draw(cv: HTMLCanvasElement, q: P, seed: number) {
    const g = cv.getContext('2d');
    if (!g) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#1b2430'; g.fillRect(0, 0, SZ, SZ);
    g.translate(SZ / 2 + q.dx, SZ / 2 + q.dy);
    g.rotate((q.rot * Math.PI) / 180);
    g.scale(q.zoom * (q.flip ? -1 : 1), q.zoom);
    g.translate(-SZ / 2, -SZ / 2);
    g.fillStyle = '#6f9a62'; g.fillRect(-60, 96, SZ + 120, 80); // grass
    g.fillStyle = '#8fb8e0'; g.fillRect(-60, -60, SZ + 120, 156); // sky
    g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(104, 24, 11, 0, 7); g.fill(); // sun
    g.fillStyle = '#c96a4b'; g.fillRect(28, 66, 44, 34); // house
    g.fillStyle = '#7a3b2e'; g.beginPath(); g.moveTo(22, 68); g.lineTo(50, 42); g.lineTo(78, 68); g.fill(); // roof
    g.fillStyle = '#3a2a22'; g.fillRect(44, 80, 12, 20); // door
    g.fillStyle = '#6b4a2f'; g.fillRect(93, 82, 6, 20); // trunk
    g.fillStyle = '#2f7a43'; g.beginPath(); g.arc(96, 72, 15, 0, 7); g.fill(); // leaves
    const im = g.getImageData(0, 0, SZ, SZ), d = im.data, r = rng(seed);
    const k = 1 + q.bright;
    for (let i = 0; i < d.length; i += 4) {
      const n = q.noise ? (r() - 0.5) * q.noise * 2 : 0;
      for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, d[i + c] * k + n));
    }
    g.putImageData(im, 0, 0);
  }
  $effect(() => { if (main) draw(main, { ...p }, 7); });
  $effect(() => { batch.forEach((q, i) => { const c = cells[i]; if (c) draw(c, q, 100 + i); }); });

  function randomBatch() {
    const u = (a: number, b: number) => a + Math.random() * (b - a);
    batch = Array.from({ length: 6 }, () => ({ rot: u(-30, 30), dx: u(-14, 14), dy: u(-14, 14), zoom: u(0.85, 1.25), flip: Math.random() < 0.5, bright: u(-0.3, 0.3), noise: Math.random() < 0.5 ? u(0, 30) : 0 }));
  }
  const changed = $derived(Object.keys(ZERO).filter((k) => p[k as keyof P] !== ZERO[k as keyof P]).length);
</script>

<Shell {title} {hint}>
  <div class="au">
    <div class="left">
      <canvas bind:this={main} width={SZ} height={SZ} aria-label="scene with house, sun and tree, with the current transformations applied"></canvas>
      <div class="chips">
        <button class="chip" class:on={p.flip} onclick={() => (p.flip = !p.flip)}>Flip horizontal</button>
        <button class="chip" onclick={() => (p = { ...ZERO })}>Reset</button>
      </div>
    </div>
    <div class="ctl">
      <label>Rotation <b>{p.rot}°</b><input type="range" min="-45" max="45" bind:value={p.rot} /></label>
      <label>Shift x <b>{p.dx}</b><input type="range" min="-30" max="30" bind:value={p.dx} /></label>
      <label>Shift y <b>{p.dy}</b><input type="range" min="-30" max="30" bind:value={p.dy} /></label>
      <label>Zoom <b>{p.zoom.toFixed(2)}×</b><input type="range" min="0.6" max="1.5" step="0.05" bind:value={p.zoom} /></label>
      <label>Brightness <b>{p.bright.toFixed(2)}</b><input type="range" min="-0.5" max="0.5" step="0.05" bind:value={p.bright} /></label>
      <label>Noise <b>{p.noise}</b><input type="range" min="0" max="60" bind:value={p.noise} /></label>
    </div>
  </div>
  <div class="chips"><button class="chip go" onclick={randomBatch}>Random batch</button></div>
  {#if batch.length}
    <div class="batch">{#each batch as _, i}<canvas bind:this={cells[i]} width={SZ} height={SZ} aria-label="random variant {i + 1}"></canvas>{/each}</div>
  {/if}
  <p class="verdict" aria-live="polite">
    {changed ? `${changed} change${changed > 1 ? 's' : ''} applied, and it is still a house with a sun and a tree.` : 'The original scene.'} The pixels differ a lot, but the label does not change. Showing the network many such versions teaches it what really matters, without collecting new photos.
  </p>
</Shell>

<style>
  .au { display: grid; grid-template-columns: minmax(0, 260px) 1fr; gap: 22px; align-items: start; }
  canvas { width: 100%; height: auto; aspect-ratio: 1; border: 1px solid var(--line-strong); border-radius: 4px; display: block; image-rendering: auto; }
  label { display: block; font-size: 0.88rem; margin-bottom: 6px; width: auto; padding: 0; border: 0; }
  label b { color: var(--brass-2); margin-left: 6px; }
  input[type='range'] { display: block; width: 100%; accent-color: var(--green); }
  .chips { display: flex; gap: 6px; margin: 8px 0; flex-wrap: wrap; }
  .chip { border: 1px solid var(--line); background: transparent; color: var(--text); border-radius: 999px; padding: 2px 12px; cursor: pointer; font: inherit; font-size: 0.85rem; }
  .chip.on, .chip.go { border-color: var(--green); color: var(--green); }
  .batch { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin-top: 8px; }
  .verdict { margin: 10px 0 0; font: italic 1.02rem var(--font-display); color: var(--cream); }
  @media (max-width: 760px) { .au { grid-template-columns: 1fr; } .left { max-width: 260px; } .batch { grid-template-columns: repeat(3, 1fr); } }
</style>
