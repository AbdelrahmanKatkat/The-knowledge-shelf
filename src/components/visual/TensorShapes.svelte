<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Tensors by rank: a number, a list, a table, a stack of tables, a stack of stacks. Change the sizes and see the shape. */
  let {
    title = 'Tensors: boxes of numbers',
    hint = 'Pick a rank, then change the sizes. The shape is just the length along each axis.',
  }: { title?: string; hint?: string } = $props();

  const RANKS = [
    { name: 'Scalar', axes: [] as string[], eg: 'One number: a temperature reading, a price.' },
    { name: 'Vector', axes: ['features'], eg: 'A list of numbers: one customer described by their age, income and visits.' },
    { name: 'Matrix', axes: ['rows', 'columns'], eg: 'A table: every customer (rows) × every feature (columns).' },
    { name: '3D', axes: ['samples', 'time steps', 'features'], eg: 'Sequences: many time series, each a list of readings with a few features per step.' },
    { name: '4D', axes: ['samples', 'height', 'width', 'channels'], eg: 'Images: a batch of pictures, each a grid of pixels with colour channels.' },
  ];
  let rank = $state(2);
  let dims = $state<number[][]>([[], [5], [3, 5], [2, 3, 4], [2, 3, 3, 2]]);
  const r = $derived(RANKS[rank]);
  const d = $derived(dims[rank]);
  const count = $derived(d.reduce((a, b) => a * b, 1));
  const maxes = [0, 8, 6, 5, 4];
  const idx = (n: number) => Array.from({ length: n }, (_, i) => i);
  const grid = $derived(rank === 1 ? { rows: 1, cols: d[0], stack: 1, outer: 1 } : rank === 2 ? { rows: d[0], cols: d[1], stack: 1, outer: 1 } : rank === 3 ? { rows: d[1], cols: d[2], stack: d[0], outer: 1 } : rank === 4 ? { rows: d[1], cols: d[2], stack: d[3], outer: d[0] } : { rows: 1, cols: 1, stack: 1, outer: 1 });
</script>

<Shell {title} {hint}>
  <div class="tabs" role="tablist" aria-label="Tensor rank">
    {#each RANKS as k, i}<button role="tab" aria-selected={rank === i} class="chip" class:on={rank === i} onclick={() => (rank = i)}>{i}D · {k.name}</button>{/each}
  </div>
  <div class="stage">
    <div class="viz" aria-hidden="true">
      {#each idx(grid.outer) as o}
        <div class="group">
          <div class="stack" style="--n:{grid.stack}">
            {#each idx(grid.stack) as s}
              <div class="sheet" style="--i:{s}; grid-template-columns: repeat({grid.cols}, 1fr)">
                {#each idx(grid.rows * grid.cols) as c}<i class="cell" style="--h:{(c * 37 + s * 53 + o * 91) % 100}"></i>{/each}
              </div>
            {/each}
          </div>
        </div>
      {/each}
    </div>
    <div class="info">
      <p class="shape">shape <code>({d.join(', ') || '—'}{d.length === 1 ? ',' : ''})</code></p>
      <p class="sub">{count} number{count === 1 ? '' : 's'} · rank {rank}</p>
      <p class="eg">{r.eg}</p>
      {#each r.axes as ax, i}
        <label class="ax"><span>{ax}</span><input type="range" min="1" max={maxes[rank]} bind:value={dims[rank][i]} aria-label="size of {ax}" /><b>{d[i]}</b></label>
      {/each}
    </div>
  </div>
</Shell>

<style>
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
  .chip { border: 1px solid var(--line); background: transparent; color: var(--text); border-radius: 999px; padding: 4px 12px; cursor: pointer; font: inherit; font-size: 0.88rem; }
  .chip.on { background: rgba(227, 197, 132, 0.18); border-color: var(--brass-2); }
  .stage { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 20px; align-items: center; }
  .viz { display: flex; flex-wrap: wrap; gap: 18px; justify-content: center; align-items: center; min-height: 170px; padding: 12px; border: 1px dashed var(--line); border-radius: 12px; background: rgba(0, 0, 0, 0.18); }
  .stack { display: grid; padding: calc(var(--n) * 5px) calc(var(--n) * 5px) 0 0; }
  .sheet { grid-area: 1 / 1; display: grid; gap: 2px; padding: 3px; background: var(--panel-2); border: 1px solid var(--line-strong); border-radius: 4px; width: max-content; height: max-content; align-self: end; transform: translate(calc(var(--i) * 5px), calc((var(--n) - 1 - var(--i)) * -5px)); }
  .cell { display: block; width: 14px; height: 14px; border-radius: 2px; background: hsl(calc(30 + var(--h) * 1.5) 55% calc(30% + var(--h) * 0.25%)); }
  .shape { margin: 0; font: 600 1.5rem var(--font-display); }
  code { font-family: ui-monospace, Consolas, monospace; color: var(--green); }
  .sub { margin: 0 0 8px; color: var(--muted); }
  .eg { margin: 0 0 12px; font-style: italic; color: var(--brass-2); }
  .ax { display: grid; grid-template-columns: 90px 1fr 24px; gap: 8px; align-items: center; font-size: 0.88rem; color: var(--muted); }
  .ax input { padding: 0; border: 0; background: none; accent-color: var(--brass-2); min-width: 0; }
  @media (max-width: 760px) { .stage { grid-template-columns: 1fr; } }
</style>
