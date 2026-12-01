<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** A small filter slides over a tiny picture and produces a feature map. Paint pixels, change the filter, try pooling. */
  let {
    title = 'A filter sliding over an image',
    hint = 'Click pixels to paint your own picture. Hover the result to see which patch of the picture produced each number.',
  }: { title?: string; hint?: string } = $props();

  const N = 10;
  const SHAPES: Record<string, string[]> = {
    Square: ['..........', '..........', '..######..', '..######..', '..######..', '..######..', '..######..', '..######..', '..........', '..........'],
    Plus: ['....##....', '....##....', '....##....', '..######..', '..######..', '....##....', '....##....', '....##....', '..........', '..........'],
    Diagonal: ['##........', '.##.......', '..##......', '...##.....', '....##....', '.....##...', '......##..', '.......##.', '........##', '..........'],
    Letter: ['..######..', '.##....##.', '.##....##.', '.##....##.', '.########.', '.##....##.', '.##....##.', '.##....##.', '..........', '..........'],
  };
  const KERNELS: Record<string, { k: number[]; note: string }> = {
    'Vertical edges': { k: [-1, 0, 1, -2, 0, 2, -1, 0, 1], note: 'Lights up where brightness changes left-to-right, so it finds vertical lines.' },
    'Horizontal edges': { k: [-1, -2, -1, 0, 0, 0, 1, 2, 1], note: 'Lights up where brightness changes top-to-bottom, so it finds horizontal lines.' },
    Blur: { k: [1, 1, 1, 1, 1, 1, 1, 1, 1].map((v) => v / 9), note: 'Averages each patch, smoothing sharp edges.' },
    Sharpen: { k: [0, -1, 0, -1, 5, -1, 0, -1, 0], note: 'Boosts the centre against its neighbours so edges pop.' },
  };
  let img = $state<number[]>(parse('Plus'));
  let kname = $state('Vertical edges');
  let relu = $state(true);
  let pool = $state(false);
  let hov = $state<[number, number] | null>(null);
  function parse(s: string) { return SHAPES[s].flatMap((r) => [...r].map((c) => (c === '#' ? 1 : 0))); }
  const k = $derived(KERNELS[kname].k);
  const fm = $derived.by(() => {
    const out: number[] = [];
    for (let r = 0; r < N - 2; r++) for (let c = 0; c < N - 2; c++) {
      let s = 0;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += img[(r + i) * N + c + j] * k[i * 3 + j];
      out.push(relu ? Math.max(0, s) : s);
    }
    return out;
  });
  const M = N - 2;
  const shown = $derived.by(() => {
    if (!pool) return { size: M, v: fm };
    const s = Math.floor(M / 2), v: number[] = [];
    for (let r = 0; r < s; r++) for (let c = 0; c < s; c++) v.push(Math.max(fm[2 * r * M + 2 * c], fm[2 * r * M + 2 * c + 1], fm[(2 * r + 1) * M + 2 * c], fm[(2 * r + 1) * M + 2 * c + 1]));
    return { size: s, v };
  });
  const peak = $derived(Math.max(0.001, ...shown.v.map(Math.abs)));
  const inWin = (i: number) => {
    if (!hov) return false;
    const [r, c] = hov; const pr = Math.floor(i / N), pc = i % N;
    const f = pool ? 2 : 1, span = pool ? 4 : 3; // a pooled cell looks at a 4×4 patch (2×2 windows of 3×3)
    return pr >= r * f && pr < r * f + span && pc >= c * f && pc < c * f + span;
  };
  const color = (v: number) => (v >= 0 ? `rgba(242, 184, 102, ${Math.min(1, v / peak)})` : `rgba(130, 169, 219, ${Math.min(1, -v / peak)})`);
</script>

<Shell {title} {hint}>
  <div class="cl">
    <div class="col">
      <h5>Picture</h5>
      <div class="grid" style="--n:{N}">
        {#each img as v, i}
          <button class="px" class:on={v} class:win={inWin(i)} aria-label="pixel {i}, {v ? 'on' : 'off'}" onclick={() => (img[i] = v ? 0 : 1)}></button>
        {/each}
      </div>
      <div class="chips">{#each Object.keys(SHAPES) as s}<button class="chip" onclick={() => (img = parse(s))}>{s}</button>{/each}</div>
    </div>
    <div class="col mid">
      <h5>Filter</h5>
      <div class="kern">{#each k as v}<span class:neg={v < 0} class:pos={v > 0}>{Number.isInteger(v) ? v : v.toFixed(2)}</span>{/each}</div>
      <select bind:value={kname} aria-label="Filter">{#each Object.keys(KERNELS) as s}<option>{s}</option>{/each}</select>
      <p class="note">{KERNELS[kname].note}</p>
      <label class="tg"><input type="checkbox" bind:checked={relu} /> ReLU (drop negatives)</label>
      <label class="tg"><input type="checkbox" bind:checked={pool} /> Max-pool 2×2</label>
    </div>
    <div class="col">
      <h5>Feature map {shown.size}×{shown.size}</h5>
      <div class="grid out" style="--n:{shown.size}" role="presentation" onmouseleave={() => (hov = null)}>
        {#each shown.v as v, i}
          <button class="px" style="background:{color(v)}" aria-label="feature value {v.toFixed(1)}" onmouseenter={() => (hov = [Math.floor(i / shown.size), i % shown.size])} onfocus={() => (hov = [Math.floor(i / shown.size), i % shown.size])}></button>
        {/each}
      </div>
      <p class="note">Bright = the pattern is here. {pool ? 'Pooling keeps the strongest value in each 2×2 block, so the map shrinks and small shifts matter less.' : 'Each number scores how well one 3×3 patch matches the filter.'}</p>
    </div>
  </div>
</Shell>

<style>
  .cl { display: grid; grid-template-columns: 1fr 0.8fr 1fr; gap: 20px; align-items: start; }
  h5 { margin: 0 0 8px; font: 600 1.05rem var(--font-display); color: var(--brass-2); }
  .grid { display: grid; grid-template-columns: repeat(var(--n), 1fr); gap: 2px; max-width: 280px; }
  .px { aspect-ratio: 1; border: 1px solid rgba(201, 164, 92, 0.18); background: rgba(0, 0, 0, 0.3); padding: 0; cursor: pointer; border-radius: 2px; }
  .px.on { background: var(--cream); }
  .px.win { outline: 2px solid var(--green); outline-offset: -2px; }
  .out .px { cursor: default; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .chip { border: 1px solid var(--line); background: transparent; color: var(--text); border-radius: 999px; padding: 2px 10px; cursor: pointer; font: inherit; font-size: 0.82rem; }
  .kern { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; max-width: 150px; margin-bottom: 8px; }
  .kern span { text-align: center; padding: 6px 0; border: 1px solid var(--line); border-radius: 4px; font: 600 0.9rem ui-monospace, Consolas, monospace; }
  .kern .pos { background: rgba(242, 184, 102, 0.18); } .kern .neg { background: rgba(130, 169, 219, 0.18); }
  select { width: 100%; max-width: 200px; }
  .note { margin: 8px 0; font-size: 0.86rem; color: var(--muted); }
  .tg { display: flex; justify-content: flex-start; gap: 8px; align-items: center; font-size: 0.88rem; margin-top: 6px; width: auto; padding: 0; border: 0; }
  .tg input { width: auto; flex: none; margin: 0; accent-color: var(--green); }
  @media (max-width: 760px) { .cl { grid-template-columns: 1fr; } }
</style>
