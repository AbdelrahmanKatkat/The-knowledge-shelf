<script lang="ts">
  import { onMount } from 'svelte';
  import Shell from '../ui/Shell.svelte';
  import { loop, reducedMotion } from '../../lib/anim';

  /** Size, kernel, stride and padding decide the output size. Watch the window slide and the output fill in. */
  let {
    title = 'Stride and padding, step by step',
    hint = 'Change the sliders, then press Play or Step. Dashed cells are padding (zeros added around the edge).',
  }: { title?: string; hint?: string } = $props();

  let N = $state(7), K = $state(3), S = $state(1), P = $state(0);
  let pos = $state(0); // how many output cells are filled
  let playing = $state(false);
  let root: HTMLElement;

  const M = $derived(N + 2 * P);
  const fits = $derived(K <= M);
  const O = $derived(fits ? Math.floor((M - K) / S) + 1 : 0);
  const total = $derived(O * O);
  const exact = $derived(fits && (M - K) % S === 0);
  const cur = $derived(pos > 0 ? pos - 1 : -1); // output cell the window sits on
  const wr = $derived(cur >= 0 ? Math.floor(cur / O) * S : 0);
  const wc = $derived(cur >= 0 ? (cur % O) * S : 0);

  $effect(() => { void [N, K, S, P]; pos = 0; playing = false; });

  function step() { if (total) pos = pos >= total ? 1 : pos + 1; }
  onMount(() => {
    let acc = 0;
    return loop((dt) => {
      if (!playing) return;
      acc += dt;
      if (acc >= 0.45) {
        acc = 0;
        if (pos >= total) playing = false; else pos++;
      }
    }, root);
  });
  function play() {
    if (reducedMotion()) { pos = total; return; }
    if (pos >= total) pos = 0;
    playing = !playing;
  }
  const cs = 22;
  const inPad = (r: number, c: number) => r < P || c < P || r >= P + N || c >= P + N;
  const inWin = (r: number, c: number) => cur >= 0 && r >= wr && r < wr + K && c >= wc && c < wc + K;
</script>

<Shell {title} {hint}>
  <div class="sp" bind:this={root}>
    <div class="ctl">
      <label>Input size N <b>{N}</b><input type="range" min="4" max="12" bind:value={N} /></label>
      <label>Kernel size K <b>{K}</b><input type="range" min="1" max="5" bind:value={K} /></label>
      <label>Stride S <b>{S}</b><input type="range" min="1" max="3" bind:value={S} /></label>
      <label>Padding P <b>{P}</b><input type="range" min="0" max="3" bind:value={P} /></label>
      <div class="chips">
        <button class="chip" onclick={play} disabled={!fits}>{playing ? 'Pause' : 'Play'}</button>
        <button class="chip" onclick={step} disabled={!fits}>Step</button>
        <button class="chip" onclick={() => { pos = 0; playing = false; }}>Reset</button>
      </div>
      <p class="formula">out = floor(({N} + 2×{P} − {K}) / {S}) + 1 = <b>{fits ? O : '—'}</b></p>
    </div>
    <div class="vis">
      <div class="pair">
        <svg viewBox="0 0 {M * cs + 2} {M * cs + 2}" role="img" aria-label="padded input {M} by {M} with the kernel window">
          {#each { length: M * M } as _, i}
            {@const r = Math.floor(i / M)} {@const c = i % M}
            <rect x={c * cs + 1} y={r * cs + 1} width={cs - 1.5} height={cs - 1.5} rx="2"
              fill={inWin(r, c) ? 'rgba(242,184,102,0.45)' : inPad(r, c) ? 'transparent' : 'rgba(244,236,216,0.14)'}
              stroke={inPad(r, c) ? 'var(--faint)' : 'var(--line-strong)'} stroke-dasharray={inPad(r, c) ? '3 2' : ''} />
          {/each}
          {#if cur >= 0}<rect x={wc * cs + 1} y={wr * cs + 1} width={K * cs - 1.5} height={K * cs - 1.5} fill="none" stroke="var(--green)" stroke-width="2.5" />{/if}
        </svg>
        <svg viewBox="0 0 {Math.max(O, 1) * cs + 2} {Math.max(O, 1) * cs + 2}" role="img" aria-label="output {O} by {O}">
          {#each { length: total } as _, i}
            <rect x={(i % O) * cs + 1} y={Math.floor(i / O) * cs + 1} width={cs - 1.5} height={cs - 1.5} rx="2"
              fill={i < pos ? 'rgba(242,184,102,0.7)' : 'transparent'} stroke={i === cur ? 'var(--green)' : 'var(--line-strong)'} stroke-width={i === cur ? 2.5 : 1} />
          {/each}
        </svg>
      </div>
      <p class="verdict" aria-live="polite">
        {#if !fits}The {K}×{K} kernel is bigger than the {M}×{M} padded input, so it never fits and there is no output. Shrink K or add padding.
        {:else}A {N}×{N} picture becomes {O}×{O}. {S > 1 ? `Stride ${S} jumps ${S} cells at a time, so the output shrinks. ` : 'Stride 1 visits every position. '}{P > 0 ? `Padding ${P} lets the kernel reach the edge pixels.` : 'With no padding the edges are visited less and the map shrinks.'}{exact ? '' : ' The last stride does not land evenly, so the leftover edge cells are skipped.'}{/if}
      </p>
    </div>
  </div>
</Shell>

<style>
  .sp { display: grid; grid-template-columns: minmax(0, 260px) 1fr; gap: 22px; align-items: start; }
  label { display: block; font-size: 0.9rem; margin-bottom: 8px; width: auto; padding: 0; border: 0; }
  label b { color: var(--brass-2); margin-left: 6px; }
  input[type='range'] { display: block; width: 100%; accent-color: var(--green); }
  .chips { display: flex; gap: 6px; margin: 10px 0; flex-wrap: wrap; }
  .chip { border: 1px solid var(--line); background: transparent; color: var(--text); border-radius: 999px; padding: 2px 12px; cursor: pointer; font: inherit; font-size: 0.85rem; }
  .chip:disabled { opacity: 0.4; cursor: default; }
  .formula { font: 0.9rem ui-monospace, Consolas, monospace; color: var(--muted); margin: 6px 0 0; }
  .formula b { color: var(--green); }
  .pair { display: flex; gap: 18px; align-items: flex-start; flex-wrap: wrap; }
  .pair svg { width: 100%; height: auto; max-width: 300px; flex: 1 1 140px; }
  .verdict { margin: 10px 0 0; font: italic 1.02rem var(--font-display); color: var(--cream); }
  @media (max-width: 760px) { .sp { grid-template-columns: 1fr; } }
</style>
