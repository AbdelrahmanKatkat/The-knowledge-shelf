<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** A 10x10 picture is just 100 numbers. Paint it, flatten it, shift it, and see why a plain network is thrown off. */
  let {
    title = 'A picture is a list of numbers',
    hint = 'Click and drag to paint. Show the numbers, flatten the grid into one row, then nudge the picture by one pixel.',
  }: { title?: string; hint?: string } = $props();

  const N = 10;
  const DIGITS: Record<string, string[]> = {
    '0': ['..........', '...####...', '..##..##..', '.##....##.', '.##....##.', '.##....##.', '.##....##.', '..##..##..', '...####...', '..........'],
    '1': ['..........', '....##....', '...###....', '..####....', '....##....', '....##....', '....##....', '....##....', '..######..', '..........'],
    '7': ['..........', '.########.', '.......##.', '......##..', '.....##...', '....##....', '....##....', '...##.....', '...##.....', '..........'],
  };
  const parse = (k: string) => DIGITS[k].flatMap((r) => [...r].map((c) => (c === '#' ? 255 : 0)));
  let img = $state<number[]>(parse('7'));
  let ref = $state<number[]>(parse('7'));
  let showNums = $state(false);
  let showFlat = $state(false);
  let painting = $state<number | null>(null); // value being painted (255 or 0)

  const changed = $derived(img.reduce((n, v, i) => n + (v !== ref[i] ? 1 : 0), 0));
  const moved = $derived(img.some((v, i) => v !== ref[i]));

  function shift(dx: number, dy: number) {
    const out = new Array(N * N).fill(0);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const nr = r + dy, nc = c + dx;
      if (nr >= 0 && nr < N && nc >= 0 && nc < N) out[nr * N + nc] = img[r * N + c];
    }
    img = out;
  }
  function load(k: string) { img = parse(k); ref = [...img]; }
  function cellAt(e: PointerEvent) {
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const i = el?.dataset?.i;
    return i === undefined ? -1 : +i;
  }
  function down(e: PointerEvent) {
    const i = cellAt(e);
    if (i < 0) return;
    e.preventDefault();
    painting = img[i] ? 0 : 255;
    img[i] = painting;
  }
  function move(e: PointerEvent) {
    if (painting === null) return;
    const i = cellAt(e);
    if (i >= 0 && img[i] !== painting) img[i] = painting;
  }
  function up() { if (painting !== null) { painting = null; ref = [...img]; } }
  function key(i: number, e: MouseEvent) { if (e.detail === 0) { img[i] = img[i] ? 0 : 255; ref = [...img]; } }
</script>

<Shell {title} {hint}>
  <div class="pg">
    <div class="left">
      <div class="grid" role="presentation" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onpointerleave={up}>
        {#each img as v, i}
          <button class="px" class:chg={moved && v !== ref[i]} data-i={i} style="background:rgb({v},{v},{v})" aria-label="pixel {i}, value {v}" onclick={(e) => key(i, e)}>
            {#if showNums}<span style="color:{v > 127 ? '#000' : '#fff'}">{v}</span>{/if}
          </button>
        {/each}
      </div>
      <div class="chips">
        {#each Object.keys(DIGITS) as k}<button class="chip" onclick={() => load(k)}>Digit {k}</button>{/each}
        <button class="chip" onclick={() => { img = new Array(100).fill(0); ref = [...img]; }}>Clear</button>
      </div>
    </div>
    <div class="right">
      <div class="chips">
        <button class="chip" onclick={() => shift(1, 0)}>Shift right</button>
        <button class="chip" onclick={() => shift(0, 1)}>Shift down</button>
        <button class="chip" onclick={() => (img = [...ref])} disabled={!moved}>Undo shifts</button>
      </div>
      <label class="tg"><input type="checkbox" bind:checked={showNums} /> Show pixel numbers (0 = black, 255 = white)</label>
      <label class="tg"><input type="checkbox" bind:checked={showFlat} /> Flatten into one long row</label>
      {#if showFlat}
        <div class="flat" aria-label="flattened image, 100 numbers">
          {#each img as v, i}<span class:chg={moved && v !== ref[i]} class:lit={v > 0}>{v}</span>{/each}
        </div>
      {/if}
      <p class="verdict" aria-live="polite">
        {#if !moved}A plain fully connected network reads this as 100 separate inputs, in a fixed order. Push the picture one pixel over and watch.
        {:else}Same picture, moved one pixel: {changed} of 100 positions in the row now hold a different number. The network wired each position to its own weights, so to it this is a brand new input. A convolution reuses one filter everywhere and does not mind.{/if}
      </p>
    </div>
  </div>
</Shell>

<style>
  .pg { display: grid; grid-template-columns: minmax(0, 320px) 1fr; gap: 22px; align-items: start; }
  .grid { display: grid; grid-template-columns: repeat(10, 1fr); gap: 2px; touch-action: none; user-select: none; }
  .px { aspect-ratio: 1; padding: 0; border: 1px solid rgba(201, 164, 92, 0.2); border-radius: 2px; cursor: crosshair; display: grid; place-items: center; min-width: 0; }
  .px span { font: 600 0.62rem ui-monospace, Consolas, monospace; pointer-events: none; }
  .px.chg { outline: 2px solid var(--warm); outline-offset: -2px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
  .chip { border: 1px solid var(--line); background: transparent; color: var(--text); border-radius: 999px; padding: 2px 10px; cursor: pointer; font: inherit; font-size: 0.82rem; }
  .chip:disabled { opacity: 0.4; cursor: default; }
  .tg { display: flex; gap: 8px; align-items: center; font-size: 0.88rem; margin-top: 6px; width: auto; padding: 0; border: 0; }
  .tg input { width: auto; flex: none; margin: 0; accent-color: var(--green); }
  .flat { display: flex; flex-wrap: wrap; gap: 1px; margin-top: 10px; max-height: 190px; overflow: auto; border: 1px solid var(--line); padding: 4px; border-radius: 4px; }
  .flat span { font: 0.62rem ui-monospace, Consolas, monospace; color: var(--faint); min-width: 2.1em; text-align: center; padding: 1px 0; }
  .flat span.lit { color: var(--cream); }
  .flat span.chg { background: rgba(242, 184, 102, 0.35); color: var(--ink); }
  .verdict { margin: 10px 0 0; font: italic 1.02rem var(--font-display); color: var(--cream); }
  @media (max-width: 760px) { .pg { grid-template-columns: 1fr; } .grid { max-width: 320px; } }
</style>
