<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';

  type Kind = 'business' | 'stakeholder' | 'functional' | 'nonfunctional' | 'transition';
  /** Sort requirement statements into the five kinds. Picks are saved on this device only. */
  let {
    id,
    title = 'Sort the requirement',
    hint = 'Read each statement and decide what kind of requirement it is. You get the reason straight away.',
    items,
  }: { id: string; title?: string; hint?: string; items: { text: string; kind: Kind; why: string }[] } = $props();

  const BUCKETS: { k: Kind; label: string; def: string; color: string }[] = [
    { k: 'business', label: 'Business', def: 'Why the organisation wants the change: goals and outcomes.', color: 'var(--brass-2)' },
    { k: 'stakeholder', label: 'Stakeholder', def: 'What a person or group needs from the solution.', color: 'var(--hyper)' },
    { k: 'functional', label: 'Functional', def: 'What the solution must do: behaviour and features.', color: 'var(--green)' },
    { k: 'nonfunctional', label: 'Non-functional', def: 'How well it must work: speed, security, usability.', color: 'var(--calm, var(--hypo))' },
    { k: 'transition', label: 'Transition', def: 'What is needed only to move from old to new: training, migration.', color: 'var(--warm)' },
  ];

  const st = new Persisted<{ picks: (Kind | null)[] }>(`practice:${id}`, { picks: [] });
  const picks = $derived(items.map((_, i) => st.value.picks?.[i] ?? null));
  const idx = $derived(picks.findIndex((p) => p === null));
  const done = $derived(idx === -1);
  let shown = $state<number | null>(null); // index whose feedback is on screen
  const answered = $derived(picks.filter((p) => p !== null).length);
  const right = $derived(picks.filter((p, i) => p === items[i].kind).length);
  const missed = $derived(items.map((it, i) => ({ it, p: picks[i] })).filter((x) => x.p !== x.it.kind));
  const label = (k: Kind | null) => BUCKETS.find((b) => b.k === k)?.label ?? '';

  // the card in view: the one just answered (until Next) or the first unanswered
  const cur = $derived(shown !== null ? shown : idx);
  function pick(k: Kind) {
    if (idx === -1 || shown !== null) return;
    const p = [...picks];
    p[idx] = k;
    st.value.picks = p;
    shown = idx;
  }
  function next() { shown = null; }
  function reset() { st.value.picks = []; shown = null; }
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  {#snippet tools()}
    <button class="btn small" onclick={reset}>Reset</button>
  {/snippet}
  <div class="rs-meter"><div class="bar"><i style="width:{(answered / items.length) * 100}%"></i></div><span>{right} right of {answered} · {items.length} in all</span></div>

  {#if !done || shown !== null}
    {@const it = items[cur]}
    <p class="rs-stmt">“{it.text}”</p>
    <div class="rs-buckets" role="group" aria-label="Kind of requirement">
      {#each BUCKETS as b}
        <button class="rs-b" class:picked={shown !== null && picks[cur] === b.k} class:correct={shown !== null && it.kind === b.k} style="--c:{b.color}" disabled={shown !== null} onclick={() => pick(b.k)}>
          <strong>{b.label}</strong><small>{b.def}</small>
        </button>
      {/each}
    </div>
    <div aria-live="polite" class="rs-fb">
      {#if shown !== null}
        <p class:ok={picks[cur] === it.kind} class:no={picks[cur] !== it.kind}>
          {picks[cur] === it.kind ? 'Right.' : `Not quite: this is ${label(it.kind)}.`} {it.why}
        </p>
        <button class="btn small" onclick={next}>{idx === -1 ? 'See the summary' : 'Next statement'}</button>
      {/if}
    </div>
  {:else}
    <div class="rs-sum" aria-live="polite">
      <p class="rs-score">You sorted {right} of {items.length} correctly.</p>
      {#if missed.length}
        <p class="muted">Worth another look:</p>
        <ul>
          {#each missed as m}<li><em>“{m.it.text}”</em> you said {label(m.p)}; it is <strong>{label(m.it.kind)}</strong>. {m.it.why}</li>{/each}
        </ul>
      {:else}<p>No misses. Clean sort.</p>{/if}
    </div>
  {/if}
</Shell>

<style>
  .rs-meter { display: flex; align-items: center; gap: 10px; font-size: 0.85rem; color: var(--muted); margin-bottom: 12px; }
  .rs-meter .bar { flex: 1; }
  .rs-stmt { font-family: var(--font-display); font-size: 1.25rem; margin: 0 0 14px; }
  .rs-buckets { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
  .rs-b { display: grid; gap: 4px; align-content: start; text-align: left; padding: 10px; border-radius: 10px; border: 1px solid var(--line); border-top: 3px solid var(--c); background: rgba(0, 0, 0, 0.18); color: var(--text); cursor: pointer; font: inherit; }
  .rs-b small { color: var(--muted); font-size: 0.78rem; line-height: 1.3; }
  .rs-b:hover:not(:disabled) { background: rgba(255, 255, 255, 0.06); }
  .rs-b:focus-visible { outline: 2px solid var(--brass-2); }
  .rs-b:disabled { cursor: default; opacity: 0.55; }
  .rs-b.correct { opacity: 1; border-color: var(--green); background: rgba(134, 211, 148, 0.1); }
  .rs-b.picked:not(.correct) { opacity: 1; border-color: var(--warm); }
  .rs-fb { min-height: 24px; margin-top: 12px; display: grid; gap: 8px; justify-items: start; }
  .rs-fb p { margin: 0; font-family: var(--font-display); font-style: italic; }
  .ok { color: var(--green); } .no { color: var(--warm); }
  .rs-score { font-family: var(--font-display); font-size: 1.2rem; color: var(--brass-2); margin: 0 0 6px; }
  .rs-sum ul { margin: 6px 0 0; padding-left: 18px; display: grid; gap: 8px; }
  @media (max-width: 760px) { .rs-buckets { grid-template-columns: 1fr; } }
</style>
