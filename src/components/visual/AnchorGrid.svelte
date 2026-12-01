<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Anchor boxes: click a grid cell to see the preset boxes centred there and which one fits the object best. */
  let {
    title = 'Anchor boxes on a grid',
    hint = 'Click a cell. Anchors of several sizes and shapes are drawn around its centre; the best match for the object lights up.',
  }: { title?: string; hint?: string } = $props();

  const W = 400, H = 300, CS = 50, COLS = W / CS, ROWS = H / CS;
  const obj = { x: 150, y: 70, w: 150, h: 170 }; // a tall object, like a standing person
  const SCALES = [50, 100, 170];
  const RATIOS = [{ n: '1:2 tall', r: 0.5 }, { n: '1:1 square', r: 1 }, { n: '2:1 wide', r: 2 }];
  let cell = $state<[number, number]>([4, 3]);
  let onS = $state([true, true, true]);
  let onR = $state([true, true, true]);

  const iou = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => {
    const iw = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
    const ih = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    const i = iw * ih;
    return i / (a.w * a.h + b.w * b.h - i);
  };
  const anchors = $derived.by(() => {
    const cx = cell[0] * CS + CS / 2, cy = cell[1] * CS + CS / 2;
    const out: { x: number; y: number; w: number; h: number; iou: number; name: string }[] = [];
    SCALES.forEach((s, si) => RATIOS.forEach((r, ri) => {
      if (!onS[si] || !onR[ri]) return;
      const w = s * Math.sqrt(r.r), h = s / Math.sqrt(r.r);
      const a = { x: cx - w / 2, y: cy - h / 2, w, h };
      out.push({ ...a, iou: iou(a, obj), name: `size ${si + 1}, ${r.n}` });
    }));
    return out;
  });
  const best = $derived(anchors.reduce((b, a, i) => (a.iou > (anchors[b]?.iou ?? -1) ? i : b), 0));
  const bestIou = $derived(anchors[best]?.iou ?? 0);
  const verdict = $derived(
    !anchors.length
      ? 'Turn on at least one size and one shape.'
      : bestIou >= 0.5
        ? `Best anchor reaches IoU ${bestIou.toFixed(2)}: it is close enough to the object to be trained as its detector. A tall shape helped because the object is tall.`
        : `Best anchor only reaches IoU ${bestIou.toFixed(2)}. From this cell no anchor fits well: that is why every cell gets many sizes and shapes, so some cell and some shape will match each object.`,
  );
</script>

<Shell {title} {hint}>
  <div class="ag">
    <div class="wrap">
      <svg viewBox="0 0 {W} {H}" role="img" aria-label="Image grid with anchor boxes around the selected cell">
        <rect width={W} height={H} fill="rgba(0,0,0,0.25)" />
        {#each Array(ROWS) as _, r}{#each Array(COLS) as __, c}
          <rect x={c * CS} y={r * CS} width={CS} height={CS} fill={cell[0] === c && cell[1] === r ? 'rgba(242,184,102,0.25)' : 'none'} stroke="var(--line)" stroke-width="0.7" />
        {/each}{/each}
        <rect x={obj.x} y={obj.y} width={obj.w} height={obj.h} fill="rgba(134,211,148,0.12)" stroke="var(--green)" stroke-width="2.5" />
        <text x={obj.x + 4} y={obj.y - 5} fill="var(--green)" font-size="12">object</text>
        {#each anchors as a, i}
          {#if i !== best}<rect x={a.x} y={a.y} width={a.w} height={a.h} fill="none" stroke="var(--hypo)" stroke-width="1.2" opacity="0.6" />{/if}
        {/each}
        {#if anchors[best]}<rect x={anchors[best].x} y={anchors[best].y} width={anchors[best].w} height={anchors[best].h} fill="rgba(242,184,102,0.12)" stroke="var(--warm)" stroke-width="3" />{/if}
        <circle cx={cell[0] * CS + CS / 2} cy={cell[1] * CS + CS / 2} r="3.5" fill="var(--warm)" />
      </svg>
      <div class="pick" style="--cols:{COLS}">
        {#each Array(ROWS) as _, r}{#each Array(COLS) as __, c}
          <button class="cellbtn" aria-pressed={cell[0] === c && cell[1] === r} aria-label="cell column {c + 1}, row {r + 1}" onclick={() => (cell = [c, r])}></button>
        {/each}{/each}
      </div>
    </div>
    <div>
      <div class="chips">
        {#each SCALES as _, i}<button class="chip" class:sel={onS[i]} aria-pressed={onS[i]} onclick={() => (onS[i] = !onS[i])}>size {i + 1}</button>{/each}
        {#each RATIOS as r, i}<button class="chip" class:sel={onR[i]} aria-pressed={onR[i]} onclick={() => (onR[i] = !onR[i])}>{r.n}</button>{/each}
      </div>
      <ul class="list">
        {#each anchors as a, i}
          <li class:best={i === best}><span>{a.name}</span><span class="bar-ag"><i style="width:{a.iou * 100}%"></i></span><b>{a.iou.toFixed(2)}</b></li>
        {/each}
      </ul>
    </div>
  </div>
  <p class="verdict" aria-live="polite">{verdict}</p>
</Shell>

<style>
  .ag { display: grid; grid-template-columns: 1.3fr 1fr; gap: 20px; align-items: start; }
  svg { width: 100%; height: auto; display: block; border: 1px solid var(--line); border-radius: 6px; }
  .wrap { position: relative; }
  .pick { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(var(--cols), 1fr); grid-template-rows: repeat(6, 1fr); }
  .cellbtn { padding: 0; border: 0; background: transparent; cursor: pointer; }
  .cellbtn:hover { background: rgba(242, 184, 102, 0.12); }
  .cellbtn:focus-visible { outline: 2px solid var(--warm); outline-offset: -2px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  .chip { border: 1px solid var(--line); background: transparent; color: var(--muted); border-radius: 999px; padding: 2px 10px; cursor: pointer; font: inherit; font-size: 0.8rem; }
  .chip.sel { color: var(--text); border-color: var(--hypo); background: rgba(130, 169, 219, 0.15); }
  .list { list-style: none; margin: 0; padding: 0; display: grid; gap: 3px; font-size: 0.82rem; color: var(--muted); }
  .list li { display: grid; grid-template-columns: 1fr 70px 38px; gap: 8px; align-items: center; padding: 1px 4px; border-radius: 4px; }
  .list li.best { background: rgba(242, 184, 102, 0.15); color: var(--text); }
  .bar-ag { height: 6px; background: rgba(255, 255, 255, 0.08); border-radius: 3px; overflow: hidden; }
  .bar-ag i { display: block; height: 100%; background: var(--warm); }
  .list b { text-align: right; font-weight: 600; }
  .verdict { margin: 12px 0 0; font: italic 1.05rem var(--font-display); color: var(--cream); }
  @media (max-width: 760px) { .ag { grid-template-columns: 1fr; } }
</style>
