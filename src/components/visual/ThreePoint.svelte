<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Three-point (PERT) estimation: three honest guesses become an expected value and a range. */
  let {
    title = 'Three guesses beat one',
    hint = 'Set a best case, a most likely case and a worst case. The curve shows where the real answer probably lands.',
  }: { title?: string; hint?: string } = $props();

  const uid = 'tp-sd';
  let o = $state(8);
  let m = $state(12);
  let p = $state(26);

  const setO = (v: number) => { o = v; if (m < o) m = o; if (p < m) p = m; };
  const setM = (v: number) => { m = Math.min(p, Math.max(o, v)); };
  const setP = (v: number) => { p = v; if (m > p) m = p; if (o > m) o = m; };

  const mean = $derived((o + 4 * m + p) / 6);
  const sd = $derived((p - o) / 6);
  const avg = $derived((o + m + p) / 3);
  const MAXV = 60;
  const W = 460, H = 190, L = 14, B = 150;
  const sx = (v: number) => L + (v / MAXV) * (W - 2 * L);

  const pts = $derived.by(() => {
    const out: { x: number; y: number }[] = [];
    const span = p - o;
    if (span <= 0) return out;
    const a = 1 + (4 * (m - o)) / span, b = 1 + (4 * (p - m)) / span;
    const f = (t: number) => Math.pow(t, a - 1) * Math.pow(1 - t, b - 1);
    const N = 60;
    let mx = 0;
    const raw = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; const y = f(Math.min(0.999, Math.max(0.001, t))); mx = Math.max(mx, y); return { t, y }; });
    for (const r of raw) out.push({ x: sx(o + r.t * span), y: B - (r.y / mx) * 120 });
    return out;
  });
  const area = $derived(pts.length ? `M${pts[0].x} ${B} L` + pts.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' L') + ` L${pts[pts.length - 1].x} ${B} Z` : '');
  const clip = (k: number) => ({ x: sx(Math.max(0, mean - k * sd)), w: sx(mean + k * sd) - sx(Math.max(0, mean - k * sd)) });
  const fmt = (v: number) => (Math.round(v * 10) / 10).toString();
  const verdict = $derived(p === o ? 'No spread at all: that is a promise, not an estimate. Ask what could go wrong.' : p - o > 2 * m ? 'Huge spread. Break the work into smaller pieces and estimate again before committing.' : p - m > 2 * (m - o) ? `The worst case is far longer than the best case is short. Quote ${fmt(mean - sd)} to ${fmt(mean + 2 * sd)} days, not ${fmt(m)}.` : `Quote a range: about ${fmt(mean - sd)} to ${fmt(mean + sd)} days is likely, and ${fmt(mean + 2 * sd)} covers nearly everything.`);
</script>

<Shell {title} {hint}>
  <div class="tp">
    <div>
      <svg viewBox="0 0 {W} {H}" role="img" aria-label="Estimate distribution with expected value {fmt(mean)} days">
        <defs>
          <clipPath id="{uid}-2"><rect x={clip(2).x} y="0" width={clip(2).w} height={H} /></clipPath>
          <clipPath id="{uid}-1"><rect x={clip(1).x} y="0" width={clip(1).w} height={H} /></clipPath>
        </defs>
        <line x1={L} x2={W - L} y1={B} y2={B} class="axis" />
        {#if area}
          <path d={area} class="base" />
          <path d={area} class="s2" clip-path="url(#{uid}-2)" />
          <path d={area} class="s1" clip-path="url(#{uid}-1)" />
        {/if}
        <line x1={sx(mean)} x2={sx(mean)} y1="14" y2={B} class="mean" />
        <line x1={sx(avg)} x2={sx(avg)} y1="30" y2={B} class="avg" />
        <text x={sx(mean)} y="10" text-anchor="middle" class="lab hot">expected {fmt(mean)}</text>
        <text x={sx(avg)} y="26" text-anchor={avg > mean ? 'start' : 'end'} dx={avg > mean ? 4 : -4} class="lab">plain average {fmt(avg)}</text>
        {#each [0, 10, 20, 30, 40, 50, 60] as t}<text x={sx(t)} y={B + 16} text-anchor="middle" class="lab">{t}</text>{/each}
        <text x={W / 2} y={H - 4} text-anchor="middle" class="lab">days</text>
      </svg>
      <p class="key"><i class="k1"></i>±1 SD (about 68%) <i class="k2"></i>±2 SD (about 95%)</p>
    </div>
    <div class="side">
      <label class="sl"><span>Optimistic (best case): <b>{o}</b> d</span><input type="range" min="1" max={MAXV} value={o} oninput={(e) => setO(+e.currentTarget.value)} /></label>
      <label class="sl"><span>Most likely: <b>{m}</b> d</span><input type="range" min="1" max={MAXV} value={m} oninput={(e) => setM(+e.currentTarget.value)} /></label>
      <label class="sl"><span>Pessimistic (worst case): <b>{p}</b> d</span><input type="range" min="1" max={MAXV} value={p} oninput={(e) => setP(+e.currentTarget.value)} /></label>
      <dl>
        <dt>Expected (O + 4M + P) / 6</dt><dd>{fmt(mean)} d</dd>
        <dt>Std. deviation (P − O) / 6</dt><dd>{fmt(sd)} d</dd>
      </dl>
      <p class="verdict" aria-live="polite">{verdict}</p>
    </div>
  </div>
</Shell>

<style>
  .tp { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 18px; align-items: start; }
  svg { width: 100%; height: auto; display: block; }
  .axis { stroke: var(--line-strong); }
  .base { fill: rgba(227, 197, 132, 0.1); stroke: var(--faint); stroke-width: 1; }
  .s2 { fill: var(--hypo); opacity: 0.3; }
  .s1 { fill: var(--green); opacity: 0.45; }
  .mean { stroke: var(--warm); stroke-width: 2; }
  .avg { stroke: var(--fawn); stroke-width: 1.5; stroke-dasharray: 4 3; }
  .lab { fill: var(--muted); font: 11px var(--font-body); } .hot { fill: var(--warm); font-weight: 600; }
  .key { margin: 4px 0 0; font-size: 0.82rem; color: var(--muted); }
  .key i { display: inline-block; width: 12px; height: 12px; border-radius: 3px; margin: 0 5px -2px 8px; }
  .k1 { background: var(--green); } .k2 { background: var(--hypo); }
  .sl { display: grid; gap: 3px; font-weight: 600; margin-bottom: 8px; }
  .sl input { padding: 0; border: 0; background: none; accent-color: var(--warm); }
  dl { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; margin: 8px 0; font-size: 0.9rem; }
  dt { color: var(--muted); } dd { margin: 0; font-weight: 700; color: var(--brass-2); }
  .verdict { margin: 8px 0 0; font-family: var(--font-display); font-style: italic; color: var(--brass-2); min-height: 3.5em; }
  @media (max-width: 760px) { .tp { grid-template-columns: 1fr; } }
</style>
