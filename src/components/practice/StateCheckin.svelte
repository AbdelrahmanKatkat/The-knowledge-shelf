<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';

  interface S { id: string; label: string; color: string; meaning: string; try: string[] }
  let {
    id = 'checkin',
    title = 'Which state am I in right now?',
    hint = 'Tap every signal you notice in your body and mind right now. There are no wrong answers.',
    states,
    signals,
  }: { id?: string; title?: string; hint?: string; states: S[]; signals: { label: string; state: string }[] } = $props();

  let picked = $state<boolean[]>([]);
  const hist = new Persisted<{ at: number; state: string }[]>(`practice:${id}`, []);

  const scores = $derived(states.map((s) => ({ s, n: signals.filter((g, i) => picked[i] && g.state === s.id).length })));
  const total = $derived(scores.reduce((a, b) => a + b.n, 0));
  const top = $derived(total ? [...scores].sort((a, b) => b.n - a.n)[0].s : null);
  // shuffle once so signals aren't grouped by state (deterministic for SSR)
  const order = signals.map((_, i) => i).sort((a, b) => ((a * 7919) % 13) - ((b * 7919) % 13));

  function logIt() { if (top) hist.value = [...hist.value.slice(-59), { at: Date.now(), state: top.id }]; }
  const recent = $derived(hist.value.slice(-14));
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  <div class="sig">
    {#each order as i}
      <button class="s" class:on={picked[i]} aria-pressed={!!picked[i]} onclick={() => (picked[i] = !picked[i])}>{signals[i].label}</button>
    {/each}
  </div>

  <div class="bars" aria-hidden={!total}>
    {#each scores as { s, n }}
      <div class="b"><span style="color:{s.color}">{s.label}</span><div class="bar"><i style="width:{total ? (n / total) * 100 : 0}%;background:{s.color}"></i></div></div>
    {/each}
  </div>

  {#if top}
    <div class="res" style="--c:{top.color}" aria-live="polite">
      <span class="eyebrow" style="color:{top.color}">Looks most like</span>
      <h5>{top.label}</h5>
      <p>{top.meaning}</p>
      <p class="tl">Things to try:</p>
      <ul>{#each top.try as t}<li>{t}</li>{/each}</ul>
      <button class="btn small" onclick={logIt}>Log this check-in</button>
    </div>
  {:else}
    <p class="muted">Pick a few signals to see which state they point to.</p>
  {/if}

  {#if recent.length}
    <div class="hist" aria-label="Your recent check-ins">
      <span class="muted small">Recent check-ins:</span>
      {#each recent as h}
        {@const s = states.find((x) => x.id === h.state)}
        <i style="background:{s?.color}" title="{new Date(h.at).toLocaleString()}: {s?.label}"></i>
      {/each}
    </div>
  {/if}
</Shell>

<style>
  .sig { display: flex; flex-wrap: wrap; gap: 8px; }
  .s { border: 1px solid var(--line); background: none; border-radius: 999px; padding: 6px 12px; font-size: 0.88rem; cursor: pointer; transition: all 0.2s; }
  .s:hover { border-color: var(--brass); }
  .s.on { background: var(--cream); color: var(--ink); border-color: transparent; }
  .bars { display: grid; gap: 6px; margin: 16px 0; }
  .b { display: grid; grid-template-columns: 150px 1fr; gap: 10px; align-items: center; font-size: 0.86rem; font-weight: 600; }
  .b .bar i { transition: width 0.5s ease; }
  .res { border: 1px solid var(--c); border-radius: 12px; padding: 14px; background: color-mix(in srgb, var(--c) 8%, transparent); animation: in 0.4s ease; }
  .res h5 { font: 600 1.35rem var(--font-display); color: var(--c); margin: 2px 0 6px; }
  .tl { margin: 0 0 4px; font-weight: 600; }
  ul { margin: 0 0 12px; padding-left: 1.2em; }
  .hist { display: flex; gap: 4px; align-items: center; margin-top: 12px; flex-wrap: wrap; }
  .hist i { width: 14px; height: 14px; border-radius: 4px; }
  .small { font-size: 0.82rem; margin-right: 6px; }
  @keyframes in { from { opacity: 0; transform: translateY(6px); } }
  @media (max-width: 560px) { .b { grid-template-columns: 1fr; gap: 2px; } }
</style>
