<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  interface Layer { label: string; desc: string; color?: string }
  let {
    title,
    hint = 'Click a layer to look closer.',
    layers,
    shape = 'rings',
    centerLabel = '',
  }: { title: string; hint?: string; layers: Layer[]; shape?: 'rings' | 'stack'; centerLabel?: string } = $props();

  let active = $state(0);
  const palette = ['var(--green)', 'var(--brass-2)', 'var(--hypo)', 'var(--fawn)', 'var(--warm)', 'var(--hyper)'];
  const col = (i: number) => layers[i].color ?? palette[i % palette.length];
  const n = $derived(layers.length);
</script>

<Shell {title} {hint}>
  <div class="wrap">
    {#if shape === 'rings'}
      <svg viewBox="0 0 300 300" class="rings" role="img" aria-label={title}>
        {#each [...layers].reverse() as l, ri}
          {@const i = n - 1 - ri}
          {@const r = 40 + (i * 105) / Math.max(n - 1, 1)}
          <circle cx="150" cy="150" {r} role="button" tabindex="0" aria-label={l.label}
            class:on={i === active} style="--c:{col(i)}"
            onclick={() => (active = i)} onkeydown={(e) => e.key === 'Enter' && (active = i)} />
        {/each}
        {#each layers as l, i}
          {@const r = 40 + (i * 105) / Math.max(n - 1, 1)}
          <text x="150" y={i === 0 ? 154 : 150 - r + 18} text-anchor="middle" class="rl" class:on={i === active}>{i === 0 && centerLabel ? centerLabel : l.label}</text>
        {/each}
      </svg>
    {:else}
      <div class="stack">
        {#each layers as l, i}
          <button class="bar-l" class:on={i === active} style="--c:{col(i)};--w:{40 + (i * 60) / Math.max(n - 1, 1)}%" onclick={() => (active = i)}>{l.label}</button>
        {/each}
      </div>
    {/if}
    <div class="detail" aria-live="polite">
      <span class="eyebrow" style="color:{col(active)}">Layer {active + 1} of {n}</span>
      <h5>{layers[active].label}</h5>
      <p>{layers[active].desc}</p>
      <div class="steps-nav">
        <button class="btn small" disabled={active === 0} onclick={() => active--}>Inward</button>
        <button class="btn small" disabled={active === n - 1} onclick={() => active++}>Outward</button>
      </div>
    </div>
  </div>
</Shell>

<style>
  .wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; align-items: center; }
  .rings { width: 100%; max-width: 360px; height: auto; margin: 0 auto; display: block; }
  circle { fill: color-mix(in srgb, var(--c) 8%, transparent); stroke: var(--c); stroke-width: 1.5; cursor: pointer; transition: all 0.3s; outline: none; }
  circle:hover, circle:focus-visible { stroke-width: 3; }
  circle.on { fill: color-mix(in srgb, var(--c) 26%, transparent); stroke-width: 3; }
  .rl { font: 600 11.5px var(--font-body); fill: var(--muted); pointer-events: none; }
  .rl.on { fill: var(--text); }
  .stack { display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .bar-l { width: var(--w); padding: 10px; border-radius: 10px; border: 1px solid var(--c); background: color-mix(in srgb, var(--c) 8%, transparent); cursor: pointer; font-weight: 600; transition: all 0.3s; }
  .bar-l.on { background: color-mix(in srgb, var(--c) 30%, transparent); transform: scale(1.03); }
  .detail h5 { font: 600 1.3rem var(--font-display); margin: 4px 0 8px; }
  .detail p { color: var(--muted); }
  .steps-nav { display: flex; gap: 8px; }
  @media (max-width: 700px) { .wrap { grid-template-columns: 1fr; } }
</style>
