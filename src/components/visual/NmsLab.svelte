<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Non-maximum suppression: many overlapping guesses per object get reduced to one box each. */
  let {
    title = 'Non-maximum suppression',
    hint = 'Several boxes fire on the same object. Press Step to run the greedy procedure one pick at a time, or change the sliders.',
  }: { title?: string; hint?: string } = $props();

  type B = { x: number; y: number; w: number; h: number; s: number };
  // Two objects: a car on the left (50,70,120x90) and a dog on the right (230,100,110x110). Hand-seeded guesses.
  const objs = [{ x: 50, y: 70, w: 120, h: 90, n: 'car' }, { x: 230, y: 100, w: 110, h: 110, n: 'dog' }];
  const boxes: B[] = [
    { x: 52, y: 72, w: 118, h: 88, s: 0.94 },
    { x: 40, y: 62, w: 130, h: 100, s: 0.81 },
    { x: 66, y: 84, w: 112, h: 84, s: 0.67 },
    { x: 228, y: 102, w: 112, h: 108, s: 0.9 },
    { x: 240, y: 92, w: 104, h: 120, s: 0.74 },
    { x: 214, y: 112, w: 100, h: 90, s: 0.58 },
    { x: 150, y: 20, w: 70, h: 60, s: 0.22 },
  ];
  const iou = (a: B, b: B) => {
    const iw = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
    const ih = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    const i = iw * ih;
    return i / (a.w * a.h + b.w * b.h - i);
  };
  let iouT = $state(0.5), minC = $state(0.3), n = $state(0);
  const label = (i: number) => String.fromCharCode(65 + i);

  const sim = $derived.by(() => {
    const low = new Set(boxes.map((b, i) => (b.s < minC ? i : -1)).filter((i) => i >= 0));
    let pool = boxes.map((_, i) => i).filter((i) => !low.has(i)).sort((a, b) => boxes[b].s - boxes[a].s);
    const steps: { pick: number; drop: number[]; text: string }[] = [];
    while (pool.length) {
      const p = pool[0];
      const drop = pool.slice(1).filter((j) => iou(boxes[p], boxes[j]) >= iouT);
      const dropTxt = drop.length ? `it overlaps ${drop.map(label).join(', ')} with IoU at least ${iouT.toFixed(2)}, so ${drop.length > 1 ? 'those are' : 'that is'} suppressed.` : 'nothing left overlaps it enough, so nothing is suppressed.';
      steps.push({ pick: p, drop, text: `Keep ${label(p)} (score ${boxes[p].s.toFixed(2)}, the best remaining): ${dropTxt}` });
      pool = pool.slice(1).filter((j) => !drop.includes(j));
    }
    return { low, steps };
  });
  const done = $derived(Math.min(n, sim.steps.length));
  const status = $derived.by(() => {
    const st: string[] = boxes.map((_, i) => (sim.low.has(i) ? 'low' : 'wait'));
    sim.steps.slice(0, done).forEach((s) => { st[s.pick] = 'kept'; s.drop.forEach((d) => (st[d] = 'gone')); });
    return st;
  });
  const finished = $derived(done >= sim.steps.length);
  const kept = $derived(status.filter((s) => s === 'kept').length);
  const verdict = $derived(
    done === 0
      ? `${boxes.length - sim.low.size} boxes pass the confidence filter (${sim.low.size} dropped as too unsure). Press Step to start.`
      : finished
        ? `Done: ${kept} boxes kept for ${objs.length} objects. ${kept > objs.length ? 'Some duplicates survived because they overlap too little to count as the same object. Lower the overlap limit.' : kept < objs.length ? 'Too aggressive: a real object lost its box. Raise the overlap limit or lower the minimum confidence.' : 'One box per object, which is the goal.'}`
        : sim.steps[done - 1].text,
  );
  const col = (s: string) => (s === 'kept' ? 'var(--green)' : s === 'gone' ? 'var(--hyper)' : s === 'low' ? 'var(--faint)' : 'var(--cream)');
  const reset = () => (n = 0);
</script>

<Shell {title} {hint}>
  <div class="nms">
    <svg viewBox="0 0 400 260" role="img" aria-label="Overlapping predicted boxes around a car and a dog">
      <rect width="400" height="260" fill="rgba(0,0,0,0.25)" />
      {#each objs as o}
        <rect x={o.x + 10} y={o.y + 10} width={o.w - 20} height={o.h - 20} rx="10" fill="rgba(255,255,255,0.08)" />
        <text x={o.x + o.w / 2} y={o.y + o.h / 2 + 4} text-anchor="middle" fill="var(--faint)" font-size="12">{o.n}</text>
      {/each}
      {#each boxes as b, i}
        <g opacity={status[i] === 'gone' ? 0.45 : status[i] === 'low' ? 0.3 : 1}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="none" stroke={col(status[i])} stroke-width={status[i] === 'kept' ? 3 : 1.8} stroke-dasharray={status[i] === 'gone' || status[i] === 'low' ? '6 4' : undefined} />
          <text x={b.x + 3} y={b.y + 12} fill={col(status[i])} font-size="11">{label(i)} {b.s.toFixed(2)}</text>
        </g>
      {/each}
    </svg>
    <div class="ctl">
      <label>overlap limit (IoU) {iouT.toFixed(2)}<input type="range" min="0.1" max="0.9" step="0.05" bind:value={iouT} oninput={reset} /></label>
      <label>minimum confidence {minC.toFixed(2)}<input type="range" min="0" max="0.9" step="0.05" bind:value={minC} oninput={reset} /></label>
      <div class="btns">
        <button class="btn" onclick={() => (n = done + 1)} disabled={finished}>Step</button>
        <button class="btn" onclick={() => (n = 99)} disabled={finished}>Run all</button>
        <button class="btn" onclick={reset}>Reset</button>
      </div>
      <ul class="key">
        <li><i style="border-color:var(--green)"></i> kept</li>
        <li><i class="d" style="border-color:var(--hyper)"></i> suppressed (duplicate)</li>
        <li><i class="d" style="border-color:var(--faint)"></i> below confidence</li>
      </ul>
    </div>
  </div>
  <p class="verdict" aria-live="polite">{verdict}</p>
</Shell>

<style>
  .nms { display: grid; grid-template-columns: 1.3fr 1fr; gap: 20px; align-items: start; }
  svg { width: 100%; height: auto; display: block; border: 1px solid var(--line); border-radius: 6px; }
  label { display: grid; gap: 4px; font-size: 0.85rem; color: var(--muted); margin-bottom: 10px; }
  input[type='range'] { width: 100%; accent-color: var(--green); }
  .btns { display: flex; gap: 8px; flex-wrap: wrap; margin: 6px 0 12px; }
  .key { list-style: none; margin: 0; padding: 0; font-size: 0.82rem; color: var(--muted); display: grid; gap: 4px; }
  .key i { display: inline-block; width: 22px; height: 0; border-top: 3px solid; margin-right: 8px; vertical-align: middle; }
  .key i.d { border-top-style: dashed; }
  .verdict { margin: 12px 0 0; font: italic 1.05rem var(--font-display); color: var(--cream); }
  @media (max-width: 760px) { .nms { grid-template-columns: 1fr; } }
</style>
