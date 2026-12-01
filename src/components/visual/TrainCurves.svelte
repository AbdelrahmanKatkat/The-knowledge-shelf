<script lang="ts">
  import { onMount } from 'svelte';
  import Shell from '../ui/Shell.svelte';
  import { loop, reducedMotion } from '../../lib/anim';

  /** Illustrative training curves: loss on training data vs held-out data as epochs pass. Toggle remedies and watch the gap. */
  let {
    title = 'Watching a model train',
    hint = 'Press Train, or drag the epoch slider. Then try the remedies: the gap between the two curves is overfitting.',
  }: { title?: string; hint?: string } = $props();

  const E = 60;
  let epoch = $state(1);
  let playing = $state(false);
  let more = $state(false), drop = $state(false), small = $state(false);

  const curves = $derived.by(() => {
    const tau = small ? 7 : 5;
    const floorTr = small ? 0.16 : 0.03;
    const base = (small ? 0.34 : 0.28) - (more ? 0.05 : 0);
    const e0 = 9 * (more ? 2.6 : 1) * (drop ? 1.9 : 1) * (small ? 1.7 : 1);
    const rate = 0.011 * (small ? 0.45 : 1) * (drop ? 0.5 : 1) * (more ? 0.45 : 1);
    return Array.from({ length: E }, (_, i) => {
      const e = i + 1;
      const tr = floorTr + 0.95 * Math.exp(-e / tau) + (drop ? 0.07 : 0) * (1 - Math.exp(-e / 10));
      const va = base + 0.7 * Math.exp(-e / (tau + 1)) + rate * Math.max(0, e - e0) ** 1.15;
      return { e, tr, va };
    });
  });
  const bestE = $derived(curves.reduce((a, c) => (c.va < a.va ? c : a)).e);
  const cur = $derived(curves[epoch - 1]);
  const W = 460, H = 220;
  const sx = (e: number) => 34 + ((e - 1) / (E - 1)) * (W - 50);
  const sy = (v: number) => H - 28 - (Math.min(1.7, v) / 1.7) * (H - 46);
  const line = (k: 'tr' | 'va', upTo: number) => 'M' + curves.slice(0, upTo).map((c) => `${sx(c.e).toFixed(1)} ${sy(c[k]).toFixed(1)}`).join(' L');
  const gap = $derived(cur.va - cur.tr);
  const note = $derived(epoch < bestE - 2 ? 'Still learning: both curves fall together.' : epoch <= bestE + 2 ? 'This is about the best moment: new-data loss is at its lowest. Early stopping would keep this one.' : 'Past the best point: training keeps improving while new-data loss climbs. That is overfitting.');

  let el: HTMLElement;
  onMount(() => {
    let acc = 0;
    return loop((dt) => {
      if (!playing) return;
      acc += dt * (reducedMotion() ? 40 : 12);
      const k = Math.floor(acc);
      if (k >= 1) { acc -= k; epoch = Math.min(E, epoch + k); if (epoch >= E) playing = false; }
    }, el);
  });
  function play() { if (epoch >= E) epoch = 1; playing = !playing; }
</script>

<Shell {title} {hint}>
  <div bind:this={el} class="tc">
    <svg viewBox="0 0 {W} {H}" role="img" aria-label="Training and validation loss over {E} epochs">
      <path d="M34 12V{H - 28}H{W - 16}" class="axis" />
      <path d={line('tr', epoch)} class="l1" /><path d={line('va', epoch)} class="l2" />
      <line x1={sx(bestE)} x2={sx(bestE)} y1="12" y2={H - 28} class="best" />
      <text x={sx(bestE)} y="10" class="lb" text-anchor="middle">best</text>
      <circle cx={sx(cur.e)} cy={sy(cur.tr)} r="4.5" fill="var(--green)" /><circle cx={sx(cur.e)} cy={sy(cur.va)} r="4.5" fill="var(--hypo)" />
      <text x="40" y="24" class="lb" fill="var(--green)">training loss</text>
      <text x="40" y="40" class="lb" fill="var(--hypo)">new-data loss</text>
      <text x={W / 2} y={H - 6} class="lb" text-anchor="middle">epochs (full passes over the data) →</text>
    </svg>
    <div class="ctl">
      <button class="btn" onclick={play}>{playing ? 'Pause' : epoch >= E ? 'Replay' : 'Train'}</button>
      <input type="range" min="1" max={E} bind:value={epoch} aria-label="Epoch" oninput={() => (playing = false)} />
      <span class="ep">epoch <b>{epoch}</b></span>
    </div>
    <div class="opts" role="group" aria-label="Remedies">
      <button class="chip" class:on={more} aria-pressed={more} onclick={() => (more = !more)}>More training data</button>
      <button class="chip" class:on={drop} aria-pressed={drop} onclick={() => (drop = !drop)}>Dropout</button>
      <button class="chip" class:on={small} aria-pressed={small} onclick={() => (small = !small)}>Smaller network</button>
    </div>
    <p class="stat">Gap now: <b>{gap.toFixed(2)}</b> · best epoch for this setup: <b>{bestE}</b></p>
    <p class="verdict" aria-live="polite">{note}</p>
    <p class="fine">An illustration of the typical shape, not a real training run.</p>
  </div>
</Shell>

<style>
  svg { width: 100%; height: auto; display: block; }
  .axis { fill: none; stroke: var(--line-strong); }
  .l1 { fill: none; stroke: var(--green); stroke-width: 2.6; } .l2 { fill: none; stroke: var(--hypo); stroke-width: 2.6; }
  .best { stroke: var(--warm); stroke-dasharray: 3 4; opacity: 0.75; }
  .lb { font: 600 11.5px var(--font-body); fill: var(--muted); }
  .ctl { display: flex; align-items: center; gap: 12px; margin-top: 10px; }
  .ctl input { flex: 1; padding: 0; border: 0; background: none; accent-color: var(--brass-2); }
  .ep { min-width: 80px; color: var(--muted); }
  .opts { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0 6px; }
  .chip { border: 1px solid var(--line); background: transparent; color: var(--text); border-radius: 999px; padding: 4px 13px; cursor: pointer; font: inherit; font-size: 0.88rem; }
  .chip.on { background: rgba(143, 214, 148, 0.16); border-color: var(--green); }
  .stat { margin: 4px 0; color: var(--muted); font-size: 0.9rem; }
  .verdict { margin: 4px 0; font-family: var(--font-display); font-style: italic; color: var(--brass-2); min-height: 2.8em; }
  .fine { margin: 0; font-size: 0.78rem; color: var(--faint); }
</style>
