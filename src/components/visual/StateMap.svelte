<script lang="ts">
  import { onMount } from 'svelte';
  import Shell from '../ui/Shell.svelte';
  import { loop, clamp, reducedMotion } from '../../lib/anim';
  import { icon } from '../../data/icons';

  interface Zone { label: string; color: string; from: number; to: number; desc: string }
  interface Ev { label: string; delta: number }
  let {
    title = 'Watch the nervous system respond',
    hint = 'Press the buttons and watch arousal rise and settle. The heart and breath on the right follow it.',
    zones,
    events,
    baseline = 50,
    settle = 6,
    collapse,
  }: {
    title?: string; hint?: string; zones: Zone[]; events: Ev[]; baseline?: number;
    /** seconds for a push to fade by ~63% */ settle?: number;
    /** overwhelm: staying above `above` for `after` s drops the system to `to` */
    collapse?: { above: number; to: number; after?: number; label: string };
  } = $props();

  const W = 640, H = 260, N = 200; // 20 s of history at 10 samples/s
  let v = $state(baseline);
  let push = 0;
  let high = 0;
  let collapsedFor = 0;
  let history = $state<number[]>(Array(N).fill(baseline));
  let paused = $state(false);
  let beat = $state(0);
  let breath = $state(0);
  let note = $state('');
  let root: HTMLElement | undefined = $state();

  const y = (val: number) => H - (val / 100) * H;
  const zone = $derived(zones.find((z) => v >= z.from && v <= z.to) ?? zones[0]);
  const path = $derived(history.map((h, i) => `${i ? 'L' : 'M'}${(i / (N - 1)) * W},${y(h).toFixed(1)}`).join(''));

  function fire(e: Ev) {
    push += e.delta;
    note = '';
    if (paused) paused = false;
  }
  function reset() {
    v = baseline; push = 0; collapsedFor = 0; high = 0; note = '';
    history = Array(N).fill(baseline);
  }

  onMount(() => {
    let acc = 0, beatPhase = 0, breathPhase = 0;
    const still = reducedMotion();
    return loop((dt) => {
      if (paused) return;
      // pushes fade back toward baseline
      push *= Math.exp(-dt / settle);
      let target = clamp(baseline + push, 2, 98);
      if (collapse) {
        if (v > collapse.above) high += dt; else high = Math.max(0, high - dt);
        if (high > (collapse.after ?? 2.5)) { collapsedFor = 8; high = 0; push = 0; note = collapse.label; }
        if (collapsedFor > 0) { collapsedFor -= dt; target = collapse.to; }
      }
      v += (target - v) * (1 - Math.exp(-dt * 1.6));
      // heart and breath speed follow arousal (shutdown slows both)
      const rate = 0.6 + (v / 100) * 1.8;
      beatPhase += dt * rate; breathPhase += dt * (0.12 + (v / 100) * 0.35);
      if (!still) { beat = Math.pow(Math.max(0, Math.sin(beatPhase * Math.PI * 2)), 8); breath = (Math.sin(breathPhase * Math.PI * 2) + 1) / 2; }
      acc += dt;
      while (acc >= 0.1) { acc -= 0.1; history = [...history.slice(1), v]; }
    }, root);
  });
</script>

<div bind:this={root}>
<Shell {title} {hint}>
  {#snippet tools()}
    <button class="btn small" onclick={() => (paused = !paused)} aria-label={paused ? 'Play' : 'Pause'}>{@html icon(paused ? 'play' : 'pause', 14)}</button>
    <button class="btn small" onclick={reset}>Reset</button>
  {/snippet}
  <div class="wrap">
    <svg viewBox="0 0 {W} {H}" class="chart" role="img" aria-label="Arousal over the last 20 seconds, currently in {zone.label}">
      {#each zones as z}
        <rect x="0" y={y(z.to)} width={W} height={y(z.from) - y(z.to)} fill={z.color} opacity={zone === z ? 0.2 : 0.08} class="band" />
        <text x="10" y={y(z.to) + 20} fill={z.color} class="zl">{z.label}</text>
      {/each}
      <path d={path} fill="none" stroke="var(--text)" stroke-width="2.5" stroke-linejoin="round" />
      <circle cx={W} cy={y(v)} r="7" fill={zone.color} stroke="var(--text)" stroke-width="2" />
    </svg>
    <div class="body" aria-hidden="true">
      <div class="heart" style="color:{zone.color};transform:scale({1 + beat * 0.22})">{@html icon('heart', 44)}</div>
      <small>heart</small>
      <div class="lung"><i style="height:{20 + breath * 80}%;background:{zone.color}"></i></div>
      <small>breath</small>
    </div>
  </div>
  <div class="controls no-print">
    {#each events as e}
      <button class="btn small ev" class:up={e.delta > 0} onclick={() => fire(e)}>{e.delta > 0 ? '▲' : '▼'} {e.label}</button>
    {/each}
  </div>
  <p class="block-caption" aria-live="polite"><b style="color:{zone.color}">{zone.label}.</b> {note || zone.desc}</p>
</Shell>
</div>

<style>
  .wrap { display: grid; grid-template-columns: 1fr 74px; gap: 12px; align-items: stretch; }
  .chart { width: 100%; height: auto; border-radius: 10px; background: rgba(0, 0, 0, 0.18); }
  .band { transition: opacity 0.4s; }
  .zl { font: 600 13px var(--font-body); letter-spacing: 0.04em; }
  .body { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; color: var(--muted); }
  .body small { font-size: 0.72rem; }
  .heart { transition: color 0.4s; display: flex; }
  .lung { width: 26px; height: 70px; border: 1px solid var(--line-strong); border-radius: 13px; display: flex; align-items: flex-end; overflow: hidden; margin-top: 8px; }
  .lung i { display: block; width: 100%; opacity: 0.7; border-radius: 13px; }
  .controls { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .ev { border-color: rgba(127, 166, 216, 0.5); }
  .ev.up { border-color: rgba(232, 131, 95, 0.55); }
  @media (max-width: 600px) { .wrap { grid-template-columns: 1fr 50px; } }
</style>
