<script lang="ts">
  import { onMount } from 'svelte';
  import Shell from '../ui/Shell.svelte';
  import { loop, reducedMotion } from '../../lib/anim';
  import { Persisted } from '../../lib/persisted.svelte';
  import { icon } from '../../data/icons';

  type Pattern = { name: string; phases: [string, number][] };
  const PATTERNS: Record<string, Pattern> = {
    box: { name: 'Box 4·4·4·4', phases: [['Breathe in', 4], ['Hold', 4], ['Breathe out', 4], ['Hold', 4]] },
    calm: { name: 'Long exhale 4·6', phases: [['Breathe in', 4], ['Breathe out', 6]] },
    '478': { name: '4·7·8', phases: [['Breathe in', 4], ['Hold', 7], ['Breathe out', 8]] },
  };
  let { id = 'breathing', title = 'Breathe with the shape', pattern = 'box', rounds = 4 }: { id?: string; title?: string; pattern?: keyof typeof PATTERNS; rounds?: number } = $props();

  let which = $state(pattern);
  let running = $state(false);
  let phase = $state(0);
  let tIn = $state(0);
  let round = $state(0);
  let root: HTMLElement | undefined = $state();
  const stats = new Persisted<{ sessions: number }>(`practice:${id}`, { sessions: 0 });
  const still = reducedMotion();

  const p = $derived(PATTERNS[which]);
  const [label, secs] = $derived(p.phases[phase]);
  const left = $derived(Math.max(1, Math.ceil(secs - tIn)));
  const k = $derived(Math.min(1, tIn / secs));
  // size of the breathing orb: grows on in, stays on hold, shrinks on out
  const scale = $derived.by(() => {
    if (label.startsWith('Breathe in')) return 0.55 + 0.45 * k;
    if (label.startsWith('Breathe out')) return 1 - 0.45 * k;
    const prev = p.phases[(phase + p.phases.length - 1) % p.phases.length][0];
    return prev.startsWith('Breathe in') ? 1 : 0.55;
  });
  // box pattern: dot travels around the square edges, one edge per phase
  const dot = $derived.by(() => {
    const s = 200, o = 20, e = Math.min(1, k);
    const pts = [[o, o + s], [o, o], [o + s, o], [o + s, o + s]];
    const a = pts[phase % 4], b = pts[(phase + 1) % 4];
    return { x: a[0] + (b[0] - a[0]) * e, y: a[1] + (b[1] - a[1]) * e };
  });

  function start() { phase = 0; tIn = 0; round = 0; running = true; }
  function stop() { running = false; }

  onMount(() =>
    loop((dt) => {
      if (!running) return;
      tIn += dt;
      if (tIn >= secs) {
        tIn = 0;
        phase = (phase + 1) % p.phases.length;
        if (phase === 0) {
          round++;
          if (round >= rounds) { running = false; stats.value = { sessions: stats.value.sessions + 1 }; }
        }
      }
    }, root),
  );
</script>

<div bind:this={root}>
<Shell kind="practice" anchor={id} {title} hint="Follow the shape with your breath. Stop any time; there is no wrong way to do this.">
  {#snippet tools()}
    <select bind:value={which} disabled={running} aria-label="Breathing pattern">
      {#each Object.entries(PATTERNS) as [k2, v]}<option value={k2}>{v.name}</option>{/each}
    </select>
  {/snippet}
  <div class="stage">
    <svg viewBox="0 0 240 240" aria-hidden="true">
      {#if which === 'box'}
        <rect x="20" y="20" width="200" height="200" rx="6" class="box" />
        {#if running}<circle cx={dot.x} cy={dot.y} r="9" class="dot" />{/if}
      {/if}
      <circle cx="120" cy="120" r={still ? 70 : 80 * scale} class="orb" class:hold={label === 'Hold'} />
    </svg>
    <div class="say" aria-live="polite">
      {#if running}
        <span class="phase">{label}</span>
        <span class="count">{left}</span>
        <span class="muted small">round {round + 1} of {rounds}</span>
      {:else if round >= rounds}
        <span class="phase">Well done</span>
        <span class="muted small">Notice how your body feels now.</span>
      {:else}
        <span class="phase">Ready when you are</span>
        <span class="muted small">{rounds} rounds · about {Math.round((p.phases.reduce((s, x) => s + x[1], 0) * rounds) / 6) / 10} min</span>
      {/if}
    </div>
  </div>
  <div class="row">
    {#if running}
      <button class="btn" onclick={stop}>{@html icon('pause', 16)} Stop</button>
    {:else}
      <button class="btn primary" onclick={start}>{@html icon('play', 16)} {round >= rounds ? 'Again' : 'Start'}</button>
    {/if}
    {#if stats.value.sessions}<span class="muted small">You've finished {stats.value.sessions} {stats.value.sessions === 1 ? 'session' : 'sessions'} here.</span>{/if}
  </div>
</Shell>
</div>

<style>
  .stage { display: grid; grid-template-columns: minmax(0, 260px) 1fr; gap: 24px; align-items: center; }
  svg { width: 100%; height: auto; }
  .box { fill: none; stroke: var(--line-strong); stroke-width: 2; }
  .dot { fill: var(--cream); filter: drop-shadow(0 0 8px var(--warm)); }
  .orb { fill: color-mix(in srgb, var(--green) 25%, transparent); stroke: var(--green); stroke-width: 2; }
  .orb.hold { stroke: var(--brass-2); fill: color-mix(in srgb, var(--brass) 18%, transparent); }
  .say { display: grid; gap: 4px; }
  .phase { font: italic 600 1.7rem var(--font-display); color: var(--brass-2); }
  .count { font: 600 3rem var(--font-display); line-height: 1; }
  .small { font-size: 0.85rem; }
  .row { display: flex; align-items: center; gap: 14px; margin-top: 12px; flex-wrap: wrap; }
  select { width: auto; padding: 5px 8px; font-size: 0.85rem; }
  @media (max-width: 560px) { .stage { grid-template-columns: 1fr; justify-items: center; text-align: center; } svg { max-width: 220px; } }
</style>
