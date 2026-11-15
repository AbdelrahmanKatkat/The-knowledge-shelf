<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  interface Item { title: string; color?: string; glyph?: string; tagline?: string; rows: string[] }
  let {
    title,
    hint = 'Click a card to focus on it. Switch to "row by row" to compare one question across all of them.',
    items,
    rowLabels,
  }: { title: string; hint?: string; items: Item[]; rowLabels: string[] } = $props();

  let focus = $state<number | null>(null);
  let mode = $state<'cards' | 'rows'>('cards');
  let row = $state(0);
</script>

<Shell {title} {hint}>
  {#snippet tools()}
    <button class="btn small" class:primary={mode === 'cards'} onclick={() => (mode = 'cards')}>Cards</button>
    <button class="btn small" class:primary={mode === 'rows'} onclick={() => (mode = 'rows')}>Row by row</button>
  {/snippet}

  {#if mode === 'cards'}
    <div class="cards" style="--n:{items.length}">
      {#each items as it, i}
        <button class="card" class:dim={focus !== null && focus !== i} class:focus={focus === i} style="--c:{it.color ?? 'var(--brass)'}"
          onclick={() => (focus = focus === i ? null : i)} aria-pressed={focus === i}>
          {#if it.glyph}<span class="glyph" aria-hidden="true">{it.glyph}</span>{/if}
          <span class="ct">{it.title}</span>
          {#if it.tagline}<span class="tag">{it.tagline}</span>{/if}
          <dl>
            {#each rowLabels as lbl, r}
              <dt>{lbl}</dt><dd>{it.rows[r]}</dd>
            {/each}
          </dl>
        </button>
      {/each}
    </div>
  {:else}
    <div class="rowtabs" role="tablist">
      {#each rowLabels as lbl, r}
        <button role="tab" aria-selected={row === r} class:on={row === r} onclick={() => (row = r)}>{lbl}</button>
      {/each}
    </div>
    <div class="rowgrid" style="--n:{items.length}">
      {#each items as it}
        <div class="cell" style="--c:{it.color ?? 'var(--brass)'}">
          <b>{it.glyph ?? ''} {it.title}</b>
          <p>{it.rows[row]}</p>
        </div>
      {/each}
    </div>
  {/if}
</Shell>

<style>
  .cards { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 12px; }
  @container (max-width: 760px) { .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @container (max-width: 440px) { .cards { grid-template-columns: 1fr; } }
  .card { text-align: left; cursor: pointer; border: 1px solid var(--line); border-top: 4px solid var(--c); border-radius: 12px; padding: 14px; background: rgba(0, 0, 0, 0.15); display: flex; flex-direction: column; gap: 4px; transition: opacity 0.3s, transform 0.3s, box-shadow 0.3s; }
  .card:hover { transform: translateY(-2px); }
  .card.focus { box-shadow: 0 0 0 1px var(--c), 0 10px 24px rgba(0, 0, 0, 0.35); }
  .card.dim { opacity: 0.38; }
  .glyph { font-size: 1.6rem; line-height: 1; color: var(--c); }
  .ct { font: 600 1.15rem var(--font-display); color: var(--c); }
  .tag { font-size: 0.85rem; color: var(--muted); font-style: italic; }
  dl { margin: 8px 0 0; display: grid; gap: 2px; }
  dt { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--faint); margin-top: 6px; }
  dd { margin: 0; font-size: 0.9rem; }
  .rowtabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .rowtabs button { border: 1px solid var(--line); background: none; border-radius: 999px; padding: 6px 12px; cursor: pointer; font-size: 0.88rem; }
  .rowtabs button.on { background: var(--cream); color: var(--ink); border-color: transparent; }
  .rowgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; }
  .cell { border-left: 3px solid var(--c); padding: 8px 12px; background: rgba(0, 0, 0, 0.12); border-radius: 0 10px 10px 0; animation: in 0.35s ease; }
  .cell b { color: var(--c); }
  .cell p { margin: 4px 0 0; font-size: 0.92rem; }
  @keyframes in { from { opacity: 0; transform: translateY(6px); } }
</style>
