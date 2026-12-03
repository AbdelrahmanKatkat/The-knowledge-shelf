<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Discount decision with 3 conditions, 8 rules, hit policy Unique. */
  let {
    title = 'A decision as a table: who gets what discount',
    hint = 'Flip the three conditions and watch the matching rule light up. Then remove that rule and see what completeness means.',
  }: { title?: string; hint?: string } = $props();

  const conds = [
    { name: 'Customer', opts: ['Member', 'Guest'] },
    { name: 'Order total', opts: ['100 or more', 'Under 100'] },
    { name: 'Coupon', opts: ['Yes', 'No'] },
  ];
  const out = ['20% off', '15% off', '10% off', '5% off', '10% off', '5% off', '5% off', 'No discount'];
  // rule i: bit pattern over (customer, total, coupon); option index 0 or 1
  const rules = out.map((o, i) => ({ n: i + 1, v: [(i >> 2) & 1, (i >> 1) & 1, i & 1], out: o }));

  let pick = $state([0, 0, 0]);
  let removed = $state(false);

  const hitIdx = $derived(pick[0] * 4 + pick[1] * 2 + pick[2]);
  const missing = $derived(removed ? hitIdx : -1);
  const verdict = $derived(
    removed
      ? `Rule R${hitIdx + 1} is gone, so this exact case matches nothing. The table is incomplete: a real order could arrive with no answer. Completeness means every combination has a row.`
      : `Rule R${hitIdx + 1} matches: ${rules[hitIdx].out}. All 8 combinations (2 x 2 x 2) have a row and no two rows share a combination, so the table is complete and the Unique hit policy holds: exactly one rule fires.`
  );
</script>

<Shell {title} {hint}>
  <div class="dt">
    <div class="dt-ctl">
      {#each conds as c, i}
        <div class="dt-grp">
          <span>{c.name}</span>
          <div class="dt-tog" role="group" aria-label={c.name}>
            {#each c.opts as o, k}
              <button class="chip" class:on={pick[i] === k} aria-pressed={pick[i] === k} onclick={() => (pick[i] = k)}>{o}</button>
            {/each}
          </div>
        </div>
      {/each}
    </div>
    <div class="dt-out" class:none={removed}>
      <span>Outcome</span><strong>{removed ? 'No rule applies' : rules[hitIdx].out}</strong>
    </div>
    <div class="dt-wrap">
      <table>
        <thead><tr><th>Rule</th>{#each conds as c}<th>{c.name}</th>{/each}<th>Discount</th></tr></thead>
        <tbody>
          {#each rules as r, i}
            {#if i !== missing}
              <tr class:hit={i === hitIdx}>
                <td>R{r.n}</td>{#each r.v as v, k}<td>{conds[k].opts[v]}</td>{/each}<td>{r.out}</td>
              </tr>
            {:else}
              <tr class="gap"><td>R{r.n}</td><td colspan="4">missing rule: this combination has no answer</td></tr>
            {/if}
          {/each}
        </tbody>
      </table>
    </div>
    <div class="dt-foot">
      <span class="dt-badge" class:bad={removed}>{removed ? 'Incomplete: 7 of 8 combinations covered' : 'Complete: 8 of 8 combinations covered'}</span>
      <span class="dt-badge">Hit policy: Unique (one rule matches)</span>
      <button class="btn" onclick={() => (removed = !removed)}>{removed ? 'Restore the rule' : 'Remove the matching rule'}</button>
    </div>
    <p class="dt-verdict" aria-live="polite">{verdict}</p>
  </div>
</Shell>

<style>
  .dt { display: grid; gap: 12px; }
  .dt-ctl { display: flex; flex-wrap: wrap; gap: 14px 22px; }
  .dt-grp { display: grid; gap: 4px; font-weight: 600; color: var(--muted); font-size: 0.85rem; }
  .dt-tog { display: flex; gap: 6px; flex-wrap: wrap; }
  .chip { cursor: pointer; padding: 5px 14px; font: 600 0.9rem var(--font-body); }
  .chip.on { background: color-mix(in srgb, var(--brass-2) 30%, transparent); border-color: var(--brass-2); color: var(--cream); }
  .dt-out { display: flex; align-items: baseline; gap: 12px; padding: 8px 14px; border: 1px solid var(--green); border-radius: 8px; background: color-mix(in srgb, var(--green) 12%, transparent); }
  .dt-out span { color: var(--muted); font-size: 0.85rem; }
  .dt-out strong { font-family: var(--font-display); font-size: 1.3rem; color: var(--cream); }
  .dt-out.none { border-color: var(--hyper); background: color-mix(in srgb, var(--hyper) 12%, transparent); }
  .dt-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
  th, td { text-align: left; padding: 5px 10px; border-bottom: 1px solid var(--line); white-space: nowrap; }
  th { color: var(--brass-2); font-family: var(--font-display); }
  tr.hit td { background: color-mix(in srgb, var(--green) 22%, transparent); color: var(--cream); font-weight: 600; }
  tr.gap td { background: color-mix(in srgb, var(--hyper) 20%, transparent); color: var(--hyper); font-style: italic; }
  .dt-foot { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .dt-badge { font-size: 0.82rem; padding: 3px 10px; border-radius: 999px; border: 1px solid var(--green); color: var(--green); }
  .dt-badge:nth-child(2) { border-color: var(--line-strong); color: var(--muted); }
  .dt-badge.bad { border-color: var(--hyper); color: var(--hyper); }
  .dt-verdict { margin: 0; min-height: 3em; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
</style>
