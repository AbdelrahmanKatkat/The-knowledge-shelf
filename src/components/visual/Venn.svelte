<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /**
   * Two or three overlapping circles. Drag the slider to bring them together and the overlap
   * (e.g. "wise mind") appears. Click any circle or the centre to read about it.
   */
  interface Circle { label: string; color: string; desc: string; traits?: string[] }
  let {
    title,
    hint = 'Slide them together to see where they meet. Click any part to read about it.',
    circles,
    overlap,
    start = 0.25,
  }: {
    title: string; hint?: string; circles: Circle[];
    overlap: { label: string; desc: string; traits?: string[] };
    /** how close the circles start (0 = apart, 1 = fully overlapping) */ start?: number;
  } = $props();

  let together = $state(start);
  let active = $state<number | 'mid' | null>(null);
  const n = $derived(Math.min(3, Math.max(2, circles.length)));
  const W = 560, H = 340, R = 112;
  // circle centres move from far apart to overlapping as `together` grows
  const centres = $derived.by(() => {
    const spread = 190 - together * 120;
    if (n === 2) return [{ x: W / 2 - spread / 2 - 10, y: H / 2 }, { x: W / 2 + spread / 2 + 10, y: H / 2 }];
    return [0, 1, 2].map((i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3 + Math.PI / 3;
      const d = spread * 0.62;
      return { x: W / 2 + Math.cos(a) * d, y: H / 2 + 8 + Math.sin(a) * d };
    });
  });
  const meets = $derived(together > 0.45);
  const sel = $derived(active === 'mid' ? overlap : typeof active === 'number' ? circles[active] : null);
  const selColor = $derived(active === 'mid' ? 'var(--green)' : typeof active === 'number' ? circles[active].color : 'var(--brass-2)');
  function pick(i: number | 'mid') { active = i; if (i === 'mid' && !meets) together = 0.75; }
</script>

<Shell {title} {hint}>
  <div class="wrap">
    <svg viewBox="0 0 {W} {H}" role="img" aria-label="{circles.map((c) => c.label).join(' and ')} overlap in {overlap.label}">
      {#each centres.slice(0, n) as c, i}
        <circle cx={c.x} cy={c.y} r={R} style="--c:{circles[i].color}" class="cir" class:on={active === i}
          role="button" tabindex="0" aria-label={circles[i].label} onclick={() => pick(i)} onkeydown={(e) => e.key === 'Enter' && pick(i)} />
      {/each}
      {#each centres.slice(0, n) as c, i}
        {@const dx = c.x - W / 2}
        {@const dy = c.y - (H / 2 + (n === 3 ? 8 : 0))}
        {@const len = Math.hypot(dx, dy) || 1}
        <text x={c.x + (dx / len) * 52} y={c.y + (dy / len) * 40 + 5} class="cl" style="fill:{circles[i].color}">{circles[i].label}</text>
      {/each}
      <g class="mid" class:show={meets} role="button" tabindex={meets ? 0 : -1} aria-label={overlap.label}
        onclick={() => pick('mid')} onkeydown={(e) => e.key === 'Enter' && pick('mid')}>
        <circle cx={W / 2} cy={H / 2 + (n === 3 ? 8 : 0)} r={20 + together * 26} class="mid-c" class:on={active === 'mid'} />
        <text x={W / 2} y={H / 2 + (n === 3 ? 13 : 5)} class="ml">{overlap.label}</text>
      </g>
    </svg>
    <div class="side">
      <label class="slider">
        <span>{meets ? 'Together' : 'Apart'}</span>
        <input type="range" min="0" max="1" step="0.01" bind:value={together} aria-label="Bring the circles together" />
      </label>
      <div class="detail" style="--c:{selColor}" aria-live="polite">
        {#if sel}
          <h5>{sel.label}</h5>
          <p>{sel.desc}</p>
          {#if sel.traits?.length}<ul>{#each sel.traits as t}<li>{t}</li>{/each}</ul>{/if}
        {:else}
          <p class="muted">Click a circle, or bring them together and click where they meet.</p>
        {/if}
      </div>
    </div>
  </div>
</Shell>

<style>
  .wrap { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 20px; align-items: center; }
  svg { width: 100%; height: auto; }
  .cir { fill: color-mix(in srgb, var(--c) 16%, transparent); stroke: var(--c); stroke-width: 2; cursor: pointer; mix-blend-mode: screen; transition: fill 0.25s; outline: none; }
  .cir:hover, .cir:focus-visible { fill: color-mix(in srgb, var(--c) 26%, transparent); }
  .cir.on { fill: color-mix(in srgb, var(--c) 34%, transparent); stroke-width: 3; }
  .cl { font: 600 17px var(--font-display); text-anchor: middle; pointer-events: none; }
  .mid { opacity: 0; transition: opacity 0.4s; pointer-events: none; cursor: pointer; outline: none; }
  .mid.show { opacity: 1; pointer-events: auto; }
  .mid-c { fill: rgba(143, 214, 148, 0.3); stroke: var(--green); stroke-width: 2.5; filter: drop-shadow(0 0 12px rgba(143, 214, 148, 0.7)); }
  .mid-c.on { fill: rgba(143, 214, 148, 0.5); }
  .ml { font: italic 700 17px var(--font-display); fill: var(--cream); text-anchor: middle; pointer-events: none; paint-order: stroke; stroke: rgba(6, 18, 12, 0.9); stroke-width: 4px; }
  .slider { display: grid; gap: 6px; font-weight: 600; margin-bottom: 14px; }
  .slider input { padding: 0; border: 0; background: none; accent-color: var(--green); }
  .detail { border-left: 3px solid var(--c); padding-left: 14px; min-height: 140px; }
  .detail h5 { font: 600 1.35rem var(--font-display); color: var(--c); margin: 0 0 6px; }
  .detail p { margin: 0 0 8px; }
  .detail ul { margin: 0; padding-left: 1.1em; color: var(--muted); }
  @media (max-width: 700px) { .wrap { grid-template-columns: 1fr; } }
</style>
