<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  /** MoSCoW prioritisation against a fixed capacity. Cards start in the pool; move them with the buttons. Saved on this device only. */
  let {
    id,
    title = 'Sort the requirements',
    hint = 'Give every card a home: Must, Should, Could or Won\'t this time. Watch the budget bar: too many Musts leaves no room to move.',
    items = [
      { label: 'Customers can reset their own password', cost: 2 },
      { label: 'Order confirmation email', cost: 2 },
      { label: 'Checkout with card payment', cost: 5 },
      { label: 'Guest checkout', cost: 3 },
      { label: 'Wish lists', cost: 4 },
      { label: 'Product reviews with photos', cost: 6 },
      { label: 'Dark mode', cost: 2 },
      { label: 'Live chat with support', cost: 5 },
      { label: 'Weekly sales dashboard for managers', cost: 4 },
    ],
    capacity = 20,
  }: { id: string; title?: string; hint?: string; items?: { label: string; cost: number }[]; capacity?: number } = $props();

  const COLS = [
    { k: 'must', name: 'Must', color: 'var(--warm)' },
    { k: 'should', name: 'Should', color: 'var(--brass-2)' },
    { k: 'could', name: 'Could', color: 'var(--green)' },
    { k: 'wont', name: "Won't", color: 'var(--faint)' },
  ];
  const st = new Persisted<{ a: Record<number, string> }>(`practice:${id}`, { a: {} });
  const col = (i: number) => st.value.a[i] ?? 'pool';
  const inCol = (k: string) => items.map((it, i) => ({ ...it, i })).filter((x) => col(x.i) === k);
  const sum = (k: string) => inCol(k).reduce((s, x) => s + x.cost, 0);
  const must = $derived(sum('must'));
  const committed = $derived(must + sum('should') + sum('could'));
  const pool = $derived(inCol('pool'));
  const warn = $derived(committed > capacity ? `Committed work (${committed}) is over capacity (${capacity}). Something has to move to Won't.` : must > capacity * 0.6 ? `Musts take ${Math.round((must / capacity) * 100)}% of capacity. Above about 60% there is no slack for surprises; re-check what is truly a Must.` : pool.length ? `${pool.length} card${pool.length > 1 ? 's' : ''} still unsorted.` : 'Balanced: Musts leave room for the rest.');
  const move = (i: number, k: string) => (st.value.a = { ...st.value.a, [i]: k });
  const md = $derived(`# Priorities (MoSCoW)\n\nCapacity: ${capacity} · Musts: ${must} · Committed: ${committed}\n\n` + [...COLS, { k: 'pool', name: 'Unsorted', color: '' }].map((c) => `## ${c.name}\n` + (inCol(c.k).map((x) => `- ${x.label} (${x.cost})`).join('\n') || '- (none)')).join('\n\n') + '\n');
  const pct = (v: number) => Math.min(100, (v / capacity) * 100);
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  {#snippet tools()}
    <button class="btn small" onclick={() => downloadText('priorities.md', md)}>{@html icon('download', 14)} Save file</button>
  {/snippet}
  <div class="pb-meter" role="img" aria-label="Musts {must} and committed {committed} of capacity {capacity}">
    <div class="pb-track"><i class="pb-c" style="width:{pct(committed)}%"></i><i class="pb-m" style="width:{pct(must)}%"></i><u style="left:60%"></u></div>
    <small>Musts {must} · committed {committed} / capacity {capacity}</small>
  </div>
  <p class="pb-warn" class:bad={committed > capacity || must > capacity * 0.6} aria-live="polite">{warn}</p>
  {#if pool.length}
    <div class="pb-pool">
      {#each pool as x (x.i)}
        <div class="pb-card"><span>{x.label} <em>{x.cost}</em></span>
          <span class="pb-mv">{#each COLS as c}<button class="chip" onclick={() => move(x.i, c.k)} aria-label="Move {x.label} to {c.name}">{c.name[0]}</button>{/each}</span>
        </div>
      {/each}
    </div>
  {/if}
  <div class="pb-cols">
    {#each COLS as c}
      <section style="--cc:{c.color}">
        <h4>{c.name} <small>{sum(c.k)}</small></h4>
        {#each inCol(c.k) as x (x.i)}
          <div class="pb-card"><span>{x.label} <em>{x.cost}</em></span>
            <span class="pb-mv">{#each COLS.filter((o) => o.k !== c.k) as o}<button class="chip" onclick={() => move(x.i, o.k)} aria-label="Move {x.label} to {o.name}">{o.name[0]}</button>{/each}<button class="chip" onclick={() => move(x.i, 'pool')} aria-label="Return {x.label} to the pool">×</button></span>
          </div>
        {/each}
      </section>
    {/each}
  </div>
</Shell>

<style>
  .pb-track { position: relative; height: 12px; border-radius: 6px; background: rgba(0, 0, 0, 0.35); border: 1px solid var(--line); overflow: hidden; }
  .pb-track i { position: absolute; left: 0; top: 0; bottom: 0; }
  .pb-c { background: var(--brass-2); opacity: 0.5; } .pb-m { background: var(--warm); }
  .pb-track u { position: absolute; top: 0; bottom: 0; width: 2px; background: var(--cream); opacity: 0.7; }
  .pb-meter small { color: var(--muted); font-size: 0.82rem; }
  .pb-warn { margin: 8px 0 12px; font-family: var(--font-display); font-style: italic; color: var(--green); }
  .pb-warn.bad { color: var(--warm); }
  .pb-pool { display: grid; gap: 6px; margin-bottom: 14px; padding: 10px; border: 1px dashed var(--line-strong); border-radius: 10px; }
  .pb-cols { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; align-items: start; }
  section { border-top: 3px solid var(--cc); background: rgba(0, 0, 0, 0.2); border-radius: 8px; padding: 8px; min-height: 80px; display: grid; gap: 6px; align-content: start; }
  h4 { margin: 0; font-family: var(--font-display); color: var(--cc); display: flex; justify-content: space-between; }
  h4 small { color: var(--muted); }
  .pb-card { display: grid; gap: 4px; padding: 7px 9px; border: 1px solid var(--line); border-radius: 8px; background: rgba(255, 255, 255, 0.03); font-size: 0.88rem; }
  .pb-card em { color: var(--brass-2); font-style: normal; font-weight: 700; margin-left: 4px; }
  .pb-mv { display: flex; gap: 4px; flex-wrap: wrap; }
  .chip { border: 1px solid var(--line); background: transparent; color: var(--text); border-radius: 999px; padding: 1px 9px; cursor: pointer; font: inherit; font-size: 0.8rem; }
  .chip:hover { border-color: var(--brass-2); }
  @media (max-width: 760px) { .pb-cols { grid-template-columns: 1fr 1fr; } }
  @media (max-width: 460px) { .pb-cols { grid-template-columns: 1fr; } }
</style>
