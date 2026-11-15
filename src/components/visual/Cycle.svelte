<script lang="ts">
  import { onMount } from 'svelte';
  import Shell from '../ui/Shell.svelte';
  import { loop, reducedMotion, ease } from '../../lib/anim';
  import { icon } from '../../data/icons';

  interface Step { label: string; desc: string; color?: string }
  let {
    title,
    hint = 'Watch the loop run, or click any step to stop and look at it.',
    steps,
    center = '',
    exit,
    seconds = 3.2,
  }: {
    title: string; hint?: string; steps: Step[]; center?: string;
    /** Optional way out of the loop, drawn as a branch after step `at` (0-based). */
    exit?: { at: number; label: string; desc: string };
    /** seconds spent on each step while playing */ seconds?: number;
  } = $props();

  const R = 118, C = 170;
  let active = $state(0);
  let frac = $state(0);
  let playing = $state(true);
  let showExit = $state(false);
  let root: HTMLElement | undefined = $state();

  const pos = (i: number, r = R) => {
    const a = (i / steps.length) * Math.PI * 2 - Math.PI / 2;
    return { x: C + Math.cos(a) * r, y: C + Math.sin(a) * r, a };
  };
  // the travelling dot moves along the arc from the active step to the next
  const dot = $derived.by(() => {
    const a0 = (active / steps.length) * Math.PI * 2 - Math.PI / 2;
    const a = a0 + (ease(frac) * Math.PI * 2) / steps.length;
    return { x: C + Math.cos(a) * R, y: C + Math.sin(a) * R };
  });
  const cur = $derived(showExit && exit ? null : steps[active]);
  const exitPos = $derived(exit ? pos(exit.at + 0.5, R + 105) : null);

  function pick(i: number) { active = i; frac = 0; playing = false; showExit = false; }

  onMount(() => {
    if (reducedMotion()) playing = false;
    return loop((dt) => {
      if (!playing) return;
      frac += dt / seconds;
      if (frac >= 1) { frac = 0; active = (active + 1) % steps.length; }
    }, root);
  });
</script>

<div bind:this={root}>
<Shell {title} {hint}>
  {#snippet tools()}
    <button class="btn small" onclick={() => (playing = !playing)} aria-label={playing ? 'Pause' : 'Play'}>{@html icon(playing ? 'pause' : 'play', 14)}</button>
    <button class="btn small" onclick={() => pick((active + 1) % steps.length)}>Next step</button>
  {/snippet}
  <div class="wrap">
    <svg viewBox="0 0 {exit ? 460 : 340} 340" class="cyc" role="img" aria-label="{title}: a loop of {steps.length} steps">
      <circle cx={C} cy={C} r={R} class="ring" />
      {#each steps as s, i}
        {@const p = pos(i)}
        {@const n = pos(i + 0.5)}
        <path d="M{n.x - 5} {n.y - 5} l5 5 l-5 5" transform="rotate({(n.a * 180) / Math.PI + 90} {n.x} {n.y})" class="arrow" />
        <g class="node" class:on={i === active && !showExit} role="button" tabindex="0" aria-label={s.label}
          onclick={() => pick(i)} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && pick(i)}>
          <circle cx={p.x} cy={p.y} r="30" style="--c:{s.color ?? 'var(--brass)'}" />
          <text x={p.x} y={p.y + 4} text-anchor="middle" class="n">{i + 1}</text>
          <text x={p.x} y={p.y + (p.y > C ? 48 : -40)} text-anchor="middle" class="lbl">{s.label}</text>
        </g>
      {/each}
      {#if playing}<circle cx={dot.x} cy={dot.y} r="6" class="dot" />{/if}
      {#if center}
        <text x={C} y={C - 4} text-anchor="middle" class="ctr">{center}</text>
        <text x={C} y={C + 16} text-anchor="middle" class="ctr-s">round and round</text>
      {/if}
      {#if exit && exitPos}
        {@const from = pos(exit.at + 0.5)}
        <path d="M{from.x} {from.y} Q {from.x + 60} {from.y} {exitPos.x - 38} {exitPos.y}" class="exit-ln" />
        <g class="node exit" class:on={showExit} role="button" tabindex="0" aria-label={exit.label}
          onclick={() => { showExit = true; playing = false; }} onkeydown={(e) => e.key === 'Enter' && (showExit = true)}>
          <rect x={exitPos.x - 38} y={exitPos.y - 22} width="96" height="44" rx="22" />
          <text x={exitPos.x + 10} y={exitPos.y + 5} text-anchor="middle" class="lbl">Way out</text>
        </g>
      {/if}
    </svg>
    <div class="detail" aria-live="polite">
      {#if cur}
        <span class="eyebrow">Step {active + 1} of {steps.length}</span>
        <h5 style="color:{cur.color ?? 'var(--brass-2)'}">{cur.label}</h5>
        <p>{cur.desc}</p>
      {:else if exit}
        <span class="eyebrow" style="color:var(--green)">The way out</span>
        <h5 style="color:var(--green)">{exit.label}</h5>
        <p>{exit.desc}</p>
      {/if}
      <div class="dots">{#each steps as _, i}<i class:on={i === active && !showExit}></i>{/each}</div>
    </div>
  </div>
</Shell>
</div>

<style>
  .wrap { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 18px; align-items: center; }
  .cyc { width: 100%; height: auto; overflow: visible; }
  .ring { fill: none; stroke: var(--line-strong); stroke-width: 2; stroke-dasharray: 3 6; }
  .arrow { fill: none; stroke: var(--brass); stroke-width: 2; }
  .node { cursor: pointer; outline: none; }
  .node circle { fill: var(--panel-3); stroke: var(--c); stroke-width: 2; transition: all 0.3s; }
  .node.on circle { fill: var(--c); filter: drop-shadow(0 0 10px var(--c)); }
  .node:focus-visible circle { stroke-width: 4; }
  .n { font: 700 16px var(--font-body); fill: var(--text); pointer-events: none; }
  .node.on .n { fill: var(--ink); }
  .lbl { font: 600 12.5px var(--font-body); fill: var(--text); pointer-events: none; }
  .dot { fill: var(--cream); filter: drop-shadow(0 0 6px var(--warm)); }
  .ctr { font: italic 600 17px var(--font-display); fill: var(--brass-2); }
  .ctr-s { font: 11px var(--font-body); fill: var(--muted); }
  .exit-ln { fill: none; stroke: var(--green); stroke-width: 2; stroke-dasharray: 5 5; }
  .exit rect { fill: var(--panel-3); stroke: var(--green); stroke-width: 2; transition: all 0.3s; }
  .exit.on rect { fill: var(--green-deep); filter: drop-shadow(0 0 10px var(--green)); }
  .detail { border-left: 2px solid var(--line-strong); padding-left: 16px; min-height: 170px; }
  .detail h5 { font: 600 1.3rem var(--font-display); margin: 4px 0 8px; }
  .detail p { color: var(--muted); margin: 0; }
  .dots { display: flex; gap: 6px; margin-top: 14px; }
  .dots i { width: 8px; height: 8px; border-radius: 50%; background: var(--line-strong); transition: all 0.3s; }
  .dots i.on { background: var(--brass-2); width: 22px; border-radius: 4px; }
  @media (max-width: 700px) { .wrap { grid-template-columns: 1fr; } .detail { border-left: 0; border-top: 2px solid var(--line-strong); padding: 12px 0 0; min-height: 0; } }
</style>
