<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Traceability sample: an online shop wants faster checkout. Links run need -> requirement -> design / test. */
  let {
    title = 'Tracing a need to the finish line',
    hint = 'Click any item to light up its whole chain. Switch on "What if this changes?" and click a requirement to see what it would shake loose.',
  }: { title?: string; hint?: string } = $props();

  type Item = { id: string; col: 0 | 1 | 2; label: string; up: string[] };
  const items: Item[] = [
    { id: 'N1', col: 0, label: 'Customers abandon slow checkouts', up: [] },
    { id: 'N2', col: 0, label: 'Customers want to pay from their phone wallet', up: [] },
    { id: 'N3', col: 0, label: 'Cut losses from fraudulent orders', up: [] },
    { id: 'R1', col: 1, label: 'Checkout fits on one page', up: ['N1'] },
    { id: 'R2', col: 1, label: 'Returning buyers can reuse a saved card', up: ['N1'] },
    { id: 'R3', col: 1, label: 'Accept wallet payments', up: ['N2'] },
    { id: 'R4', col: 1, label: 'Export a monthly loyalty report', up: [] },
    { id: 'D1', col: 2, label: 'Single-page form design', up: ['R1'] },
    { id: 'D2', col: 2, label: 'Card vault service', up: ['R2'] },
    { id: 'T1', col: 2, label: 'Test: checkout in under 60 seconds', up: ['R1', 'R2'] },
    { id: 'D3', col: 2, label: 'Wallet payment connector', up: ['R3'] },
    { id: 'T2', col: 2, label: 'Test: wallet sandbox payment', up: ['R3'] },
  ];
  const names = ['Business needs', 'Requirements', 'Design and tests'];
  const byId = Object.fromEntries(items.map((i) => [i.id, i]));
  const downOf = (id: string) => items.filter((i) => i.up.includes(id)).map((i) => i.id);

  function reach(id: string, next: (x: string) => string[]) {
    const seen = new Set<string>(); const stack = [id];
    while (stack.length) for (const n of next(stack.pop()!)) if (!seen.has(n)) { seen.add(n); stack.push(n); }
    return seen;
  }

  let sel = $state<string | null>(null);
  let what = $state(false);

  const ups = $derived(sel ? reach(sel, (x) => byId[x].up) : new Set<string>());
  const downs = $derived(sel ? reach(sel, downOf) : new Set<string>());
  const orphans = $derived(items.filter((i) => i.col === 1 && i.up.length === 0).map((i) => i.id));
  const uncovered = $derived(items.filter((i) => i.col === 0 && downOf(i.id).length === 0).map((i) => i.id));

  function role(id: string): 'self' | 'up' | 'down' | 'dim' | '' {
    if (!sel) return '';
    if (id === sel) return 'self';
    if (what) return downs.has(id) ? 'down' : ups.has(id) ? 'up' : 'dim';
    return ups.has(id) ? 'up' : downs.has(id) ? 'down' : 'dim';
  }
  function pick(id: string) {
    if (what && byId[id].col !== 1) return;
    sel = sel === id ? null : id;
  }
  const verdict = $derived(
    !sel ? 'Traceability means every requirement can be followed back to a reason and forward to a design and a test. Pick something to walk the chain.' :
    what ? `Impact analysis: if ${sel} changes, ${downs.size} item${downs.size === 1 ? '' : 's'} downstream must be re-checked${ups.size ? ' and the need behind it (' + [...ups].join(', ') + ') should be told' : ''}. Without links you would be guessing.` :
    orphans.includes(sel) ? `${sel} has no business need behind it. Either someone knows why it exists and the link is missing, or it is scope creep to question.` :
    uncovered.includes(sel) ? `${sel} is a need nobody has written a requirement for. Coverage gap: the project could finish and still miss it.` :
    `The lit chain shows why ${sel} exists (${ups.size ? [...ups].join(', ') : 'it is a root need'}) and what delivers or checks it (${downs.size ? [...downs].join(', ') : 'nothing yet'}).`
  );
</script>

<Shell {title} {hint}>
  <div class="tg">
    <div class="tg-top">
      <button class="chip" class:on={what} aria-pressed={what} onclick={() => { what = !what; if (what && sel && byId[sel].col !== 1) sel = null; }}>What if this changes?</button>
      <span class="tg-flags">
        {#if orphans.length}<span class="tg-flag warn">Warning: {orphans.join(', ')} has no business need (orphan)</span>{/if}
        {#if uncovered.length}<span class="tg-flag gap">Gap: {uncovered.join(', ')} has no requirement (uncovered)</span>{/if}
      </span>
    </div>
    <div class="tg-cols">
      {#each names as n, c}
        <div class="tg-col">
          <h5>{n}</h5>
          {#each items.filter((i) => i.col === c) as it}
            {@const r = role(it.id)}
            {@const bad = orphans.includes(it.id) || uncovered.includes(it.id)}
            <button class="tg-item {r}" class:bad class:locked={what && c !== 1} aria-pressed={sel === it.id} onclick={() => pick(it.id)}>
              <b>{it.id}</b> {it.label}
              <small>{it.up.length ? '← ' + it.up.join(', ') : c === 0 ? (downOf(it.id).length ? '' : 'no requirement yet') : 'no linked need'}</small>
            </button>
          {/each}
        </div>
      {/each}
    </div>
    <p class="tg-verdict" aria-live="polite">{verdict}</p>
  </div>
</Shell>

<style>
  .tg { display: grid; gap: 12px; }
  .tg-top { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
  .chip { cursor: pointer; padding: 5px 14px; font: 600 0.9rem var(--font-body); }
  .chip.on { background: color-mix(in srgb, var(--warm) 28%, transparent); border-color: var(--warm); color: var(--cream); }
  .tg-flags { display: flex; flex-wrap: wrap; gap: 8px; font-size: 0.85rem; }
  .tg-flag { padding: 2px 10px; border-radius: 999px; border: 1px solid; }
  .tg-flag.warn { color: var(--hyper); border-color: var(--hyper); }
  .tg-flag.gap { color: var(--warm); border-color: var(--warm); }
  .tg-cols { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; align-items: start; }
  .tg-col { display: grid; gap: 8px; }
  .tg-col h5 { margin: 0; font-family: var(--font-display); color: var(--brass-2); font-size: 1rem; }
  .tg-item { text-align: left; font: 0.88rem/1.3 var(--font-body); color: var(--text); background: var(--panel-2); border: 1px solid var(--line-strong); border-radius: 8px; padding: 8px 10px; cursor: pointer; transition: opacity 0.2s, border-color 0.2s, background 0.2s; }
  .tg-item b { color: var(--brass-2); margin-right: 4px; }
  .tg-item small { display: block; color: var(--muted); font-size: 0.75rem; margin-top: 2px; }
  .tg-item.bad { border-style: dashed; }
  .tg-item.locked { cursor: default; }
  .tg-item.self { border-color: var(--cream); background: color-mix(in srgb, var(--brass-2) 28%, transparent); }
  .tg-item.up { border-color: var(--green); background: color-mix(in srgb, var(--green) 16%, transparent); }
  .tg-item.down { border-color: var(--warm); background: color-mix(in srgb, var(--warm) 18%, transparent); }
  .tg-item.dim { opacity: 0.35; }
  .tg-verdict { margin: 0; min-height: 3em; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
  @media (max-width: 760px) { .tg-cols { grid-template-columns: 1fr; } }
</style>
