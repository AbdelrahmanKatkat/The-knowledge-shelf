<script lang="ts">
  import { onMount } from 'svelte';
  import Shell from '../ui/Shell.svelte';
  import { loop, reducedMotion } from '../../lib/anim';

  /**
   * A ball rolling downhill on a loss curve. Pick the learning rate, then step or run.
   * Too small = crawls; too big = overshoots and bounces. The curve is a toy, the behaviour is real.
   */
  let {
    title = 'Rolling downhill: gradient descent',
    hint = 'Click the curve to drop the ball, then press Step or Run. Try a tiny and a huge learning rate.',
    lrLabel = 'Learning rate',
  }: { title?: string; hint?: string; lrLabel?: string } = $props();

  const W = 560, H = 260, X0 = -3, X1 = 3;
  const f = (w: number) => 0.28 * w * w + 0.55 * Math.sin(1.7 * w + 0.4) + 1.3;
  const df = (w: number) => 0.56 * w + 0.935 * Math.cos(1.7 * w + 0.4);
  const ys = Array.from({ length: 121 }, (_, i) => f(X0 + (i / 120) * (X1 - X0)));
  const yMin = Math.min(...ys) - 0.2, yMax = Math.max(...ys) + 0.2;
  const sx = (w: number) => 20 + ((w - X0) / (X1 - X0)) * (W - 40);
  const sy = (y: number) => H - 24 - ((y - yMin) / (yMax - yMin)) * (H - 50);
  const path = 'M' + ys.map((y, i) => `${sx(X0 + (i / 120) * (X1 - X0)).toFixed(1)} ${sy(y).toFixed(1)}`).join(' L');

  let w = $state(2.4);
  let lr = $state(0.25);
  let trail = $state<number[]>([2.4]);
  let running = $state(false);
  const loss = $derived(f(w));
  const steps = $derived(trail.length - 1);
  const slope = $derived(df(w));
  const verdict = $derived(
    steps < 3 ? '' :
    Math.abs(slope) < 0.08 ? 'The slope is almost flat: the ball has settled in a valley.' :
    lr > 0.9 ? 'Steps this big jump over the valley and bounce around.' :
    lr < 0.03 ? 'Steps this small are safe but very slow.' : 'Each step moves downhill, and the steps shrink as the slope flattens.'
  );

  function step() {
    const nw = Math.max(X0, Math.min(X1, w - lr * df(w)));
    w = nw; trail = [...trail.slice(-40), nw];
  }
  function reset(at = 2.4) { running = false; w = at; trail = [at]; }
  function pick(e: MouseEvent) {
    const r = (e.currentTarget as SVGElement).getBoundingClientRect();
    reset(X0 + (((e.clientX - r.left) / r.width) * W - 20) / (W - 40) * (X1 - X0));
  }

  let el: HTMLElement;
  onMount(() => {
    let acc = 0;
    return loop((dt) => {
      if (!running) return;
      acc += dt;
      const every = reducedMotion() ? 0.5 : 0.18;
      while (acc > every) { acc -= every; step(); if (Math.abs(df(w)) < 0.01) running = false; }
    }, el);
  });
</script>

<Shell {title} {hint}>
  <div bind:this={el} class="gd">
    <svg viewBox="0 0 {W} {H}" role="img" aria-label="Loss curve with a ball rolling toward a valley" onclick={pick} onkeydown={() => {}} tabindex="-1">
      <path d="{path} L{sx(X1)} {H - 24} L{sx(X0)} {H - 24} Z" class="fill" />
      <path d={path} class="curve" />
      {#each trail.slice(0, -1) as t, i}<circle cx={sx(t)} cy={sy(f(t))} r="3.5" class="trail" opacity={0.25 + (i / trail.length) * 0.5} />{/each}
      {#each trail.slice(1) as t, i}<line x1={sx(trail[i])} y1={sy(f(trail[i]))} x2={sx(t)} y2={sy(f(t))} class="hop" />{/each}
      <circle cx={sx(w)} cy={sy(loss)} r="9" class="ball" />
      <text x={W - 20} y="20" class="t" text-anchor="end">loss</text>
      <text x={W / 2} y={H - 6} class="t" text-anchor="middle">a weight in the model →</text>
    </svg>
    <div class="ctl">
      <label class="lr"><span>{lrLabel}: <b>{lr.toFixed(2)}</b></span><input type="range" min="0.01" max="1.4" step="0.01" bind:value={lr} aria-label={lrLabel} /></label>
      <div class="btns">
        <button class="btn" onclick={step}>Step</button>
        <button class="btn" onclick={() => (running = !running)}>{running ? 'Pause' : 'Run'}</button>
        <button class="btn" onclick={() => reset()}>Reset</button>
      </div>
      <p class="stat">Loss <b>{loss.toFixed(2)}</b> · steps {steps} · slope {slope.toFixed(2)}</p>
    </div>
    <p class="verdict" aria-live="polite">{verdict}</p>
  </div>
</Shell>

<style>
  svg { width: 100%; height: auto; display: block; cursor: crosshair; }
  .fill { fill: rgba(143, 214, 148, 0.07); }
  .curve { fill: none; stroke: var(--green); stroke-width: 2.5; }
  .ball { fill: var(--warm); stroke: var(--cream); stroke-width: 2; filter: drop-shadow(0 0 8px rgba(242, 184, 102, 0.7)); transition: cx 0.15s, cy 0.15s; }
  .trail { fill: var(--brass-2); }
  .hop { stroke: var(--brass); stroke-width: 1.2; stroke-dasharray: 3 3; opacity: 0.6; }
  .t { fill: var(--muted); font: 600 12px var(--font-body); }
  .ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; margin-top: 10px; }
  .lr { display: grid; gap: 4px; flex: 1 1 220px; font-weight: 600; }
  .lr input { padding: 0; border: 0; background: none; accent-color: var(--brass-2); }
  .btns { display: flex; gap: 8px; }
  .stat { margin: 0; color: var(--muted); font-size: 0.9rem; flex-basis: 100%; }
  .verdict { margin: 4px 0 0; min-height: 1.5em; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
</style>
