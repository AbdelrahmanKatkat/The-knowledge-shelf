<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Business-case maths: cost, benefit, time and the discount rate become NPV, ROI and payback. */
  let {
    title = 'Does the business case clear the bar?',
    hint = 'Change the numbers and watch the cumulative cash flow. Money later is worth less than money now, so the discounted bars sit lower.',
  }: { title?: string; hint?: string } = $props();

  let cost = $state(120);
  let benefit = $state(70);
  let running = $state(20);
  let years = $state(5);
  let rate = $state(10);

  const net = $derived(benefit - running);
  const rows = $derived.by(() => {
    let c = -cost, d = -cost;
    const r = [{ y: 0, c, d }];
    for (let y = 1; y <= years; y++) { c += net; d += net / Math.pow(1 + rate / 100, y); r.push({ y, c, d }); }
    return r;
  });
  const npv = $derived(rows[rows.length - 1].d);
  const roi = $derived(cost > 0 ? (rows[rows.length - 1].c / cost) * 100 : 0);
  const payback = $derived.by(() => {
    if (net <= 0) return null;
    const t = cost / net;
    return t <= years ? t : null;
  });
  const money = (v: number) => (v < 0 ? '−' : '') + '$' + Math.abs(Math.round(v)) + 'k';
  const verdict = $derived(npv >= 0
    ? `Clears the bar: worth ${money(npv)} in today's money. ${payback !== null && payback > years * 0.6 ? 'But payback eats most of the period, so a delay would hurt.' : net / cost > 0.4 ? 'Yearly net benefit is strong against the upfront cost.' : 'It works, but only because it runs for several years.'}`
    : net <= 0 ? 'Never pays back: running cost swallows the benefit. Fix that before anything else.'
    : `Does not clear the bar: ${rate}% discounting and only ${years} years leave it ${money(npv)} short. ${years < 10 ? 'A longer horizon or lower upfront cost would change that.' : 'Cut cost or raise the benefit.'}`);

  const W = 460, H = 210;
  const lo = $derived(Math.min(0, ...rows.map((r) => Math.min(r.c, r.d))));
  const hi = $derived(Math.max(1, ...rows.map((r) => Math.max(r.c, r.d))));
  const sy = (v: number) => 12 + ((hi - v) / (hi - lo)) * (H - 40);
  const bw = $derived((W - 30) / rows.length);
</script>

<Shell {title} {hint}>
  <div class="vc">
    <div>
      <svg viewBox="0 0 {W} {H}" role="img" aria-label="Cumulative cash flow by year, discounted and not">
        <line x1="10" x2={W - 10} y1={sy(0)} y2={sy(0)} class="axis" />
        {#each rows as r, i}
          {@const x = 16 + i * bw}
          <rect x={x} y={Math.min(sy(0), sy(r.c))} width={bw * 0.4} height={Math.abs(sy(r.c) - sy(0))} class="b1" />
          <rect x={x + bw * 0.42} y={Math.min(sy(0), sy(r.d))} width={bw * 0.4} height={Math.abs(sy(r.d) - sy(0))} class="b2" />
          <text x={x + bw * 0.4} y={H - 6} text-anchor="middle" class="lab">{r.y}</text>
        {/each}
      </svg>
      <p class="key"><i class="k1"></i>cumulative cash <i class="k2"></i>discounted · years along the bottom</p>
      <div class="out">
        <div><b class:neg={npv < 0}>{money(npv)}</b><span>NPV: all future cash, shrunk to today's value, minus the upfront cost</span></div>
        <div><b class:neg={roi < 0}>{Math.round(roi)}%</b><span>ROI: total net gain over the period as a share of the cost</span></div>
        <div><b>{payback === null ? 'not in period' : payback.toFixed(1) + ' yr'}</b><span>Payback: how long until the cash gained covers the cost</span></div>
      </div>
    </div>
    <div class="side">
      <label class="sl"><span>Upfront cost <b>{money(cost)}</b></span><input type="range" min="10" max="400" step="10" bind:value={cost} /></label>
      <label class="sl"><span>Annual benefit <b>{money(benefit)}</b></span><input type="range" min="0" max="200" step="5" bind:value={benefit} /></label>
      <label class="sl"><span>Annual running cost <b>{money(running)}</b></span><input type="range" min="0" max="150" step="5" bind:value={running} /></label>
      <label class="sl"><span>Years <b>{years}</b></span><input type="range" min="1" max="10" bind:value={years} /></label>
      <label class="sl"><span>Discount rate <b>{rate}%</b></span><input type="range" min="0" max="25" bind:value={rate} /></label>
      <p class="verdict" aria-live="polite">{verdict}</p>
    </div>
  </div>
</Shell>

<style>
  .vc { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 18px; align-items: start; }
  svg { width: 100%; height: auto; display: block; }
  .axis { stroke: var(--line-strong); }
  .b1 { fill: var(--green); } .b2 { fill: var(--hypo); }
  .lab { fill: var(--muted); font: 11px var(--font-body); }
  .key { margin: 4px 0 8px; font-size: 0.82rem; color: var(--muted); }
  .key i { display: inline-block; width: 12px; height: 12px; border-radius: 3px; margin: 0 5px -2px 8px; }
  .k1 { background: var(--green); } .k2 { background: var(--hypo); }
  .out { display: grid; gap: 6px; }
  .out div { display: grid; grid-template-columns: 96px 1fr; gap: 10px; align-items: baseline; font-size: 0.85rem; color: var(--muted); }
  .out b { color: var(--green); font-size: 1.05rem; } .out b.neg { color: var(--warm); }
  .sl { display: grid; gap: 3px; font-weight: 600; margin-bottom: 8px; }
  .sl b { color: var(--brass-2); }
  .sl input { padding: 0; border: 0; background: none; accent-color: var(--warm); }
  .verdict { margin: 8px 0 0; font-family: var(--font-display); font-style: italic; color: var(--brass-2); min-height: 4.5em; }
  @media (max-width: 760px) { .vc { grid-template-columns: 1fr; } }
</style>
