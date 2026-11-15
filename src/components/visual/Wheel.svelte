<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  interface Seg { label: string; color?: string; items: string[] }
  let {
    title,
    hint = 'Click a part of the wheel to see what lives there.',
    segments,
    center = '',
  }: { title: string; hint?: string; segments: Seg[]; center?: string } = $props();

  let active = $state(0);
  const palette = ['var(--green)', 'var(--hypo)', 'var(--warm)', 'var(--fawn)', 'var(--brass-2)', 'var(--hyper)'];
  const col = (i: number) => segments[i].color ?? palette[i % palette.length];
  const C = 150, R1 = 62, R2 = 138;

  function arc(i: number) {
    const n = segments.length, gap = 0.03;
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2 + gap, a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2 - gap;
    const p = (r: number, a: number) => `${C + Math.cos(a) * r} ${C + Math.sin(a) * r}`;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M${p(R2, a0)} A${R2} ${R2} 0 ${large} 1 ${p(R2, a1)} L${p(R1, a1)} A${R1} ${R1} 0 ${large} 0 ${p(R1, a0)} Z`;
  }
  function mid(i: number) {
    const a = ((i + 0.5) / segments.length) * Math.PI * 2 - Math.PI / 2;
    return { x: C + Math.cos(a) * 100, y: C + Math.sin(a) * 100 };
  }
</script>

<Shell {title} {hint}>
  <div class="wrap">
    <svg viewBox="0 0 300 300" role="img" aria-label={title}>
      {#each segments as s, i}
        {@const m = mid(i)}
        <path d={arc(i)} style="--c:{col(i)}" class:on={i === active} role="button" tabindex="0" aria-label={s.label}
          onclick={() => (active = i)} onkeydown={(e) => e.key === 'Enter' && (active = i)} />
        <text x={m.x} y={m.y + 4} text-anchor="middle" class:on={i === active}>{s.label}</text>
      {/each}
      {#if center}<text x={C} y={C + 5} text-anchor="middle" class="ctr">{center}</text>{/if}
    </svg>
    <div class="detail" aria-live="polite">
      <h5 style="color:{col(active)}">{segments[active].label}</h5>
      <ul>
        {#each segments[active].items as it}<li>{it}</li>{/each}
      </ul>
    </div>
  </div>
</Shell>

<style>
  .wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; align-items: center; }
  svg { width: 100%; max-width: 340px; height: auto; display: block; margin: 0 auto; }
  path { fill: color-mix(in srgb, var(--c) 14%, transparent); stroke: var(--c); stroke-width: 1.5; cursor: pointer; transition: all 0.3s; outline: none; transform-origin: 150px 150px; }
  path:hover, path:focus-visible { fill: color-mix(in srgb, var(--c) 26%, transparent); }
  path.on { fill: color-mix(in srgb, var(--c) 40%, transparent); transform: scale(1.04); }
  text { font: 600 12.5px var(--font-body); fill: var(--muted); pointer-events: none; }
  text.on { fill: var(--text); }
  .ctr { font: italic 600 15px var(--font-display); fill: var(--brass-2); }
  .detail h5 { font: 600 1.3rem var(--font-display); margin: 0 0 8px; }
  ul { margin: 0; padding-left: 1.1em; display: grid; gap: 6px; }
  li { animation: in 0.35s ease backwards; }
  li:nth-child(2) { animation-delay: 0.05s; } li:nth-child(3) { animation-delay: 0.1s; } li:nth-child(4) { animation-delay: 0.15s; } li:nth-child(5) { animation-delay: 0.2s; }
  @keyframes in { from { opacity: 0; transform: translateX(8px); } }
  @media (max-width: 700px) { .wrap { grid-template-columns: 1fr; } }
</style>
