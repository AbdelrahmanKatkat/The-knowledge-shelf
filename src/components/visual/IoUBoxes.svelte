<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Move a predicted box over a fixed ground-truth box and watch Intersection over Union change. */
  let {
    title = 'Intersection over Union',
    hint = 'Drag the amber box or use the sliders. IoU is the shared area divided by the total covered area.',
  }: { title?: string; hint?: string } = $props();

  const W = 400, H = 300;
  const gt = { x: 120, y: 90, w: 150, h: 120 };
  const PRESETS: Record<string, [number, number, number, number]> = {
    Perfect: [120, 90, 150, 120],
    'Half overlap': [195, 90, 150, 120],
    'Barely touching': [255, 195, 120, 90],
    'Box far too big': [40, 30, 320, 250],
  };
  let x = $state(170), y = $state(110), w = $state(150), h = $state(120);
  let thr = $state(0.5);
  let drag: { dx: number; dy: number } | null = null;
  let svg: SVGSVGElement | undefined = $state();

  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const m = $derived.by(() => {
    const iw = Math.max(0, Math.min(gt.x + gt.w, x + w) - Math.max(gt.x, x));
    const ih = Math.max(0, Math.min(gt.y + gt.h, y + h) - Math.max(gt.y, y));
    const inter = iw * ih;
    const union = gt.w * gt.h + w * h - inter;
    return { ix: Math.max(gt.x, x), iy: Math.max(gt.y, y), iw, ih, inter, union, iou: union ? inter / union : 0 };
  });
  const ok = $derived(m.iou >= thr);
  const verdict = $derived(
    m.inter === 0
      ? 'The boxes do not overlap at all, so IoU is 0: the model found nothing useful here.'
      : ok
        ? `IoU ${m.iou.toFixed(2)} is at or above ${thr.toFixed(2)}: this counts as a correct detection.`
        : w * h > gt.w * gt.h
          ? `IoU ${m.iou.toFixed(2)} is below ${thr.toFixed(2)}: too loose. The box covers the object but swallows lots of empty space.`
          : `IoU ${m.iou.toFixed(2)} is below ${thr.toFixed(2)}: too loose. The box misses too much of the object.`,
  );
  function applyPreset(p: [number, number, number, number]) { [x, y, w, h] = p; }
  function pt(e: PointerEvent) {
    const r = svg!.getBoundingClientRect();
    return { px: ((e.clientX - r.left) / r.width) * W, py: ((e.clientY - r.top) / r.height) * H };
  }
  function down(e: PointerEvent) {
    const { px, py } = pt(e);
    drag = { dx: px - x, dy: py - y };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    const { px, py } = pt(e);
    x = clamp(Math.round(px - drag.dx), 0, W - w);
    y = clamp(Math.round(py - drag.dy), 0, H - h);
  }
  const fix = () => { x = clamp(x, 0, W - w); y = clamp(y, 0, H - h); };
</script>

<Shell {title} {hint}>
  <div class="iou">
    <div class="pic">
      <svg bind:this={svg} viewBox="0 0 {W} {H}" role="img" aria-label="Ground truth box and predicted box with their overlap">
        <rect width={W} height={H} fill="rgba(0,0,0,0.25)" />
        <rect x={gt.x} y={gt.y} width={gt.w} height={gt.h} fill="rgba(134,211,148,0.12)" stroke="var(--green)" stroke-width="2.5" />
        <rect {x} {y} width={w} height={h} fill="rgba(242,184,102,0.14)" stroke="var(--warm)" stroke-width="2.5" />
        {#if m.inter > 0}<rect x={m.ix} y={m.iy} width={m.iw} height={m.ih} fill="rgba(255,255,255,0.4)" />{/if}
        <text x={gt.x + 6} y={gt.y - 6} fill="var(--green)" font-size="12">truth</text>
        <text x={x + 6} y={y + h + 14 > H ? y + h - 6 : y + h + 14} fill="var(--warm)" font-size="12">prediction</text>
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <rect class="grab" {x} {y} width={w} height={h} fill="transparent" onpointerdown={down} onpointermove={move} onpointerup={() => (drag = null)} onpointercancel={() => (drag = null)} />
      </svg>
      <div class="legend"><span class="k i"></span> intersection <span class="k u"></span> union = both boxes together</div>
    </div>
    <div class="ctl">
      <div class="big" class:good={ok}>{m.iou.toFixed(2)}<small>IoU</small></div>
      <div class="frac">{Math.round(m.inter)} shared ÷ {Math.round(m.union)} total</div>
      <label>x<input type="range" min="0" max={W - w} bind:value={x} /></label>
      <label>y<input type="range" min="0" max={H - h} bind:value={y} /></label>
      <label>width<input type="range" min="20" max={W} bind:value={w} oninput={fix} /></label>
      <label>height<input type="range" min="20" max={H} bind:value={h} oninput={fix} /></label>
      <label>threshold {thr.toFixed(2)}<input type="range" min="0.1" max="0.95" step="0.05" bind:value={thr} /></label>
      <div class="chips">{#each Object.entries(PRESETS) as [n, p]}<button class="chip" onclick={() => applyPreset(p)}>{n}</button>{/each}</div>
    </div>
  </div>
  <p class="verdict" aria-live="polite">{verdict}</p>
</Shell>

<style>
  .iou { display: grid; grid-template-columns: 1.3fr 1fr; gap: 20px; align-items: start; }
  svg { width: 100%; height: auto; display: block; border: 1px solid var(--line); border-radius: 6px; touch-action: none; }
  .grab { cursor: grab; }
  .legend { font-size: 0.8rem; color: var(--muted); margin-top: 6px; }
  .k { display: inline-block; width: 12px; height: 12px; vertical-align: -2px; margin: 0 4px 0 8px; border: 1px solid var(--line-strong); }
  .k.i { background: rgba(255, 255, 255, 0.5); } .k.u { background: rgba(242, 184, 102, 0.3); }
  .big { font: 600 3.2rem/1 var(--font-display); color: var(--hyper); }
  .big.good { color: var(--green); }
  .big small { font-size: 1rem; margin-left: 8px; color: var(--muted); }
  .frac { font-size: 0.85rem; color: var(--muted); margin-bottom: 10px; }
  label { display: grid; grid-template-columns: 90px 1fr; align-items: center; gap: 8px; font-size: 0.85rem; color: var(--muted); margin: 4px 0; }
  input[type='range'] { width: 100%; accent-color: var(--warm); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .chip { border: 1px solid var(--line); background: transparent; color: var(--text); border-radius: 999px; padding: 2px 10px; cursor: pointer; font: inherit; font-size: 0.82rem; }
  .verdict { margin: 12px 0 0; font: italic 1.05rem var(--font-display); color: var(--cream); }
  @media (max-width: 760px) { .iou { grid-template-columns: 1fr; } }
</style>
