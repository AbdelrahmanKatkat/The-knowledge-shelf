<script lang="ts">
  import { onMount } from 'svelte';
  import Shell from '../ui/Shell.svelte';
  import { loop, reducedMotion } from '../../lib/anim';

  interface Zone { label: string; color: string; desc: string }
  let {
    title = 'Your window of tolerance',
    hint = 'The line is your arousal moving through a day. Turn up the load, then tick tools to widen the window and watch more of the day stay inside it.',
    above,
    within,
    below,
    tools = [],
    loadLabel = 'How much is going on',
    base = 0.16,
    step = 0.05,
  }: {
    title?: string; hint?: string; above: Zone; within: Zone; below: Zone;
    tools?: string[]; loadLabel?: string;
    /** half-height of the window (0..0.5 of the chart) before any tools */ base?: number;
    /** how much each ticked tool widens it */ step?: number;
  } = $props();

  const W = 640, H = 280, S = 160;
  let load = $state(0.55);
  let checked = $state<boolean[]>([]);
  let t = $state(0);
  let root: HTMLElement | undefined = $state();

  const half = $derived(Math.min(0.42, base + step * checked.filter(Boolean).length));
  const top = $derived(H * (0.5 - half));
  const bot = $derived(H * (0.5 + half));

  // deterministic "day": a few slow waves plus spikes, scaled by load
  function wave(x: number) {
    const a = Math.sin(x * 2.1 + t * 0.6) * 0.55 + Math.sin(x * 5.3 - t * 0.9) * 0.3 + Math.sin(x * 11.7 + t * 1.3) * 0.15;
    return H / 2 - a * load * H * 0.46;
  }
  const pts = $derived(Array.from({ length: S }, (_, i) => ({ x: (i / (S - 1)) * W, y: wave((i / (S - 1)) * 6.28) })));
  const outside = $derived(Math.round((pts.filter((p) => p.y < top || p.y > bot).length / S) * 100));
  const colorAt = (yy: number) => (yy < top ? above.color : yy > bot ? below.color : within.color);
  const now = $derived(pts[pts.length - 1]);
  const nowZone = $derived(now.y < top ? above : now.y > bot ? below : within);

  onMount(() => {
    if (reducedMotion()) return;
    return loop((dt) => { t += dt * 0.5; }, root);
  });
</script>

<div bind:this={root}>
<Shell {title} {hint}>
  <svg viewBox="0 0 {W} {H}" class="chart" role="img" aria-label="Arousal wave with a window of tolerance; {outside}% of the time is outside the window">
    <rect x="0" y="0" width={W} height={top} fill={above.color} opacity=".1" />
    <rect x="0" y={top} width={W} height={bot - top} fill={within.color} opacity=".14" class="win" />
    <rect x="0" y={bot} width={W} height={H - bot} fill={below.color} opacity=".1" />
    <line x1="0" x2={W} y1={top} y2={top} stroke={within.color} stroke-dasharray="6 6" class="win" />
    <line x1="0" x2={W} y1={bot} y2={bot} stroke={within.color} stroke-dasharray="6 6" class="win" />
    <text x="12" y="22" fill={above.color} class="zl">▲ {above.label}</text>
    <text x="12" y={(top + bot) / 2 + 5} fill={within.color} class="zl">{within.label}</text>
    <text x="12" y={H - 12} fill={below.color} class="zl">▼ {below.label}</text>
    {#each pts.slice(1) as p, i}
      <line x1={pts[i].x} y1={pts[i].y} x2={p.x} y2={p.y} stroke={colorAt((p.y + pts[i].y) / 2)} stroke-width="3" stroke-linecap="round" />
    {/each}
    <circle cx={now.x - 4} cy={now.y} r="7" fill={nowZone.color} stroke="var(--text)" stroke-width="2" />
  </svg>

  <div class="grid">
    <label class="slider">
      <span>{loadLabel}: <b>{load < 0.35 ? 'a calm day' : load < 0.7 ? 'a busy day' : 'a very hard day'}</b></span>
      <input type="range" min="0.1" max="1" step="0.01" bind:value={load} />
    </label>
    <div class="meter">
      <span class="big" style="color:{outside > 40 ? above.color : within.color}">{outside}%</span>
      <span class="muted">of this day outside the window</span>
    </div>
  </div>

  {#if tools.length}
    <fieldset class="tools">
      <legend>Tools that widen the window</legend>
      {#each tools as tool, i}
        <label class="tool" class:on={checked[i]}><input type="checkbox" bind:checked={checked[i]} /> {tool}</label>
      {/each}
    </fieldset>
  {/if}

  <div class="zones">
    {#each [above, within, below] as z}
      <div class="z" class:cur={z === nowZone} style="--c:{z.color}"><b>{z.label}</b><span>{z.desc}</span></div>
    {/each}
  </div>
</Shell>
</div>

<style>
  .chart { width: 100%; height: auto; border-radius: 10px; background: rgba(0, 0, 0, 0.18); }
  .win { transition: all 0.6s ease; }
  .zl { font: 600 13px var(--font-body); }
  .grid { display: grid; grid-template-columns: 1fr auto; gap: 18px; align-items: center; margin-top: 14px; }
  .slider { display: grid; gap: 6px; font-size: 0.92rem; }
  .slider input { padding: 0; accent-color: var(--brass); background: none; border: 0; }
  .meter { text-align: right; display: grid; }
  .meter .big { font: 600 2rem var(--font-display); line-height: 1; transition: color 0.4s; }
  .meter .muted { font-size: 0.8rem; }
  .tools { border: 1px solid var(--line); border-radius: 10px; margin: 14px 0 0; padding: 10px 12px; display: flex; flex-wrap: wrap; gap: 8px; }
  .tools legend { font-size: 0.8rem; color: var(--muted); padding: 0 6px; }
  .tool { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border: 1px solid var(--line); border-radius: 999px; font-size: 0.88rem; cursor: pointer; }
  .tool input { width: auto; accent-color: var(--green); }
  .tool.on { border-color: var(--green); background: rgba(134, 211, 148, 0.1); }
  .zones { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 14px; }
  .z { border: 1px solid var(--line); border-top: 3px solid var(--c); border-radius: 10px; padding: 10px; font-size: 0.86rem; display: grid; gap: 4px; transition: background 0.3s; }
  .z b { color: var(--c); }
  .z span { color: var(--muted); }
  .z.cur { background: color-mix(in srgb, var(--c) 10%, transparent); }
  @media (max-width: 640px) { .zones { grid-template-columns: 1fr; } .grid { grid-template-columns: 1fr; } .meter { text-align: left; } }
</style>
