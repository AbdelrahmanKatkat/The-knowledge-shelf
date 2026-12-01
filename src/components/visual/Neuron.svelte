<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** One artificial neuron: inputs × weights + bias, then an activation. Move the sliders and watch the output. */
  let {
    title = 'One neuron, up close',
    hint = 'Move the inputs and weights. The neuron adds up input × weight, adds the bias, then squashes the total.',
    inputs = ['x1', 'x2', 'x3'],
  }: { title?: string; hint?: string; inputs?: string[] } = $props();

  type Act = 'none' | 'relu' | 'sigmoid' | 'tanh';
  const ACTS: { id: Act; label: string; note: string; fn: (z: number) => number }[] = [
    { id: 'none', label: 'None', note: 'Output = the raw sum. Stacking these only ever gives another straight-line model.', fn: (z) => z },
    { id: 'relu', label: 'ReLU', note: 'Negative totals become 0, positive ones pass through. The usual choice inside deep networks.', fn: (z) => Math.max(0, z) },
    { id: 'sigmoid', label: 'Sigmoid', note: 'Squeezes any total into 0–1, so it reads like a probability. Common on a final yes/no unit.', fn: (z) => 1 / (1 + Math.exp(-z)) },
    { id: 'tanh', label: 'Tanh', note: 'Squeezes into −1…1, centred on zero.', fn: (z) => Math.tanh(z) },
  ];
  const n = $derived(inputs.length);
  let x = $state<number[]>([0.8, -0.4, 0.5]);
  let wts = $state<number[]>([1.2, -0.8, 0.6]);
  let bias = $state(-0.3);
  let act = $state<Act>('relu');
  const a = $derived(ACTS.find((k) => k.id === act)!);
  const z = $derived(inputs.reduce((s, _, i) => s + (x[i] ?? 0) * (wts[i] ?? 0), 0) + bias);
  const out = $derived(a.fn(z));

  const W = 360, H = 70 * Math.max(3, 3) + 20;
  const ys = (i: number) => 50 + i * (H - 90) / Math.max(1, n - 1);
  // activation plot
  const px = (v: number) => 12 + ((v + 4) / 8) * 136;
  const py = (v: number) => 74 - ((Math.max(-1.6, Math.min(4, v)) + 1.6) / 5.6) * 64;
  const plot = $derived('M' + Array.from({ length: 81 }, (_, i) => { const v = -4 + i * 0.1; return `${px(v).toFixed(1)} ${py(a.fn(v)).toFixed(1)}`; }).join(' L'));
</script>

<Shell {title} {hint}>
  <div class="nr">
    <svg viewBox="0 0 {W} {H}" role="img" aria-label="A neuron with {n} inputs">
      {#each inputs as lab, i}
        <line x1="70" y1={ys(i)} x2="250" y2={H / 2} stroke={(wts[i] ?? 0) >= 0 ? 'var(--green)' : 'var(--hyper)'} stroke-width={0.8 + Math.abs(wts[i] ?? 0) * 3} opacity="0.85" />
        <circle cx="56" cy={ys(i)} r="15" class="in" style="opacity:{0.35 + Math.abs(x[i] ?? 0) * 0.65}" />
        <text x="56" y={ys(i) + 4} text-anchor="middle" class="lb">{lab}</text>
      {/each}
      <circle cx="270" cy={H / 2} r="26" class="core" style="--g:{Math.min(1, Math.abs(out) / 2)}" />
      <text x="270" y={H / 2 + 5} text-anchor="middle" class="val">{out.toFixed(2)}</text>
      <text x="270" y={H / 2 + 44} text-anchor="middle" class="lb">output</text>
      <text x="160" y="16" text-anchor="middle" class="lb">Σ = {z.toFixed(2)}</text>
    </svg>
    <div class="side">
      <div class="rows">
        {#each inputs as lab, i}
          <div class="row">
            <b>{lab}</b>
            <label>input <input type="range" min="-1" max="1" step="0.05" bind:value={x[i]} aria-label="input {lab}" /> <em>{(x[i] ?? 0).toFixed(2)}</em></label>
            <label>weight <input type="range" min="-2" max="2" step="0.05" bind:value={wts[i]} aria-label="weight for {lab}" /> <em>{(wts[i] ?? 0).toFixed(2)}</em></label>
          </div>
        {/each}
        <div class="row"><b>bias</b><label>shift <input type="range" min="-2" max="2" step="0.05" bind:value={bias} aria-label="bias" /> <em>{bias.toFixed(2)}</em></label></div>
      </div>
      <div class="acts" role="group" aria-label="Activation function">
        {#each ACTS as k}<button class="chip" class:on={act === k.id} aria-pressed={act === k.id} onclick={() => (act = k.id)}>{k.label}</button>{/each}
      </div>
      <div class="plotrow">
        <svg viewBox="0 0 160 84" class="plot" role="img" aria-label="Activation curve">
          <path d="M12 10V74M12 {py(0)}H148" class="axis" /><path d={plot} class="ln" />
          <circle cx={px(Math.max(-4, Math.min(4, z)))} cy={py(out)} r="4.5" class="dot" />
        </svg>
        <p class="note">{a.note}</p>
      </div>
    </div>
  </div>
</Shell>

<style>
  .nr { display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.3fr); gap: 18px; align-items: start; }
  svg { width: 100%; height: auto; display: block; }
  .in { fill: rgba(130, 169, 219, 0.5); stroke: var(--hypo); stroke-width: 1.5; }
  .core { fill: color-mix(in srgb, var(--warm) calc(20% + var(--g) * 55%), transparent); stroke: var(--warm); stroke-width: 2.5; filter: drop-shadow(0 0 10px rgba(242, 184, 102, 0.5)); }
  .lb { fill: var(--muted); font: 600 12px var(--font-body); }
  .val { fill: var(--cream); font: 700 15px var(--font-body); }
  .rows { display: grid; gap: 8px; }
  .row { display: grid; grid-template-columns: 38px 1fr 1fr; gap: 8px; align-items: center; font-size: 0.85rem; }
  .row label { display: grid; grid-template-columns: auto 1fr 38px; gap: 6px; align-items: center; color: var(--muted); }
  .row input { padding: 0; border: 0; background: none; accent-color: var(--brass-2); min-width: 0; }
  em { font-style: normal; color: var(--cream); font-variant-numeric: tabular-nums; text-align: right; }
  .acts { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0 8px; }
  .chip { border: 1px solid var(--line); background: transparent; color: var(--text); border-radius: 999px; padding: 4px 12px; cursor: pointer; font: inherit; font-size: 0.88rem; }
  .chip.on { background: rgba(227, 197, 132, 0.18); border-color: var(--brass-2); }
  .plotrow { display: grid; grid-template-columns: 150px 1fr; gap: 12px; align-items: center; }
  .axis { stroke: var(--line-strong); fill: none; stroke-width: 1; }
  .ln { fill: none; stroke: var(--green); stroke-width: 2.2; }
  .dot { fill: var(--warm); stroke: var(--cream); stroke-width: 1.5; }
  .note { margin: 0; font-size: 0.9rem; color: var(--muted); }
  @media (max-width: 760px) { .nr { grid-template-columns: 1fr; } .row { grid-template-columns: 1fr; } }
</style>
