<script lang="ts">
  import { onMount } from 'svelte';
  import Shell from '../ui/Shell.svelte';
  import { loop, reducedMotion } from '../../lib/anim';

  /**
   * A 1-D toy GAN: the real data has two humps, the forger's output starts far away.
   * Each step the forger improves; the detective's best possible accuracy is computed from the real overlap of the two curves.
   */
  let {
    title = 'Forger versus detective',
    hint = 'Press Step or Run and watch the forger\'s curve (green) slide onto the real data (gold). Then switch on the strong detective.',
  }: { title?: string; hint?: string } = $props();

  const W = 560, H = 210, X0 = -5, X1 = 5, N = 100, STAGES = 6;
  const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
  const gauss = (x: number, m: number, s: number) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
  const real = (x: number) => 0.5 * gauss(x, -1.5, 0.6) + 0.5 * gauss(x, 1.5, 0.6);
  const fake = (x: number, p: number) => 0.5 * gauss(x, lerp(-3.8, -1.5, p), lerp(0.35, 0.6, p)) + 0.5 * gauss(x, lerp(-3.2, 1.5, p), lerp(0.35, 0.6, p));
  const xs = Array.from({ length: N + 1 }, (_, i) => X0 + (i / N) * (X1 - X0));
  const sx = (x: number) => 15 + ((x - X0) / (X1 - X0)) * (W - 30);
  const sy = (d: number) => H - 26 - d * 0.82 * (H - 50) / 0.4;
  const line = (f: (x: number) => number) => 'M' + xs.map((x) => `${sx(x).toFixed(1)} ${sy(f(x)).toFixed(1)}`).join(' L');
  const realPath = line(real);

  let p = $state(0); // how close the forger is, 0..1
  let stage = $state(0);
  let strong = $state(false);
  let running = $state(false);
  const CAP = 0.22; // a too-strong detective leaves the forger with no useful signal
  const fakePath = $derived(line((x) => fake(x, p)));
  // best possible detective accuracy = 0.5 + half the total-variation distance between the two curves
  const acc = $derived.by(() => {
    let tv = 0;
    for (const x of xs) tv += Math.abs(real(x) - fake(x, p)) * ((X1 - X0) / N);
    return 0.5 + 0.25 * tv;
  });
  const done = $derived(!strong && stage >= STAGES);
  const stalled = $derived(strong && p >= CAP - 0.005);
  const verdict = $derived(
    stage === 0 ? 'Round 0: the forger draws junk far from the real data. The detective is almost never fooled.' :
    stalled ? 'The detective is so sharp that every fake gets caught the same way. The forger gets no useful hint about how to improve, so it stalls. That is a training imbalance.' :
    strong ? 'With a very strong detective each round gains only a sliver. Switch it off to see healthy progress.' :
    acc > 0.85 ? 'The detective still wins easily, but the forger has learned where real data lives and is moving toward it.' :
    acc > 0.65 ? 'Getting close. The detective starts to make mistakes on fakes that land on a hump.' :
    acc > 0.53 ? 'Both humps are covered. The detective is nearly guessing.' :
    'The detective is at a coin flip: it cannot tell real from fake. That is the goal.'
  );

  function step() {
    if (strong) p = Math.min(CAP, p + 0.012);
    else p = Math.min(1, p + 1 / STAGES);
    stage = Math.min(stage + 1, 99);
    if (!strong && stage >= STAGES) running = false;
    if (strong && p >= CAP) running = false;
  }
  function reset() { running = false; p = 0; stage = 0; }

  let el: HTMLElement;
  onMount(() => {
    let acc2 = 0;
    return loop((dt) => {
      if (!running) return;
      acc2 += dt;
      const every = reducedMotion() ? 1.2 : 0.7;
      while (acc2 > every) { acc2 -= every; step(); }
    }, el);
  });
</script>

<Shell {title} {hint}>
  <div bind:this={el} class="gt">
    <svg viewBox="0 0 {W} {H}" role="img" aria-label="Real two-humped distribution and the generated distribution moving toward it">
      <path d="{realPath} L{sx(X1)} {H - 26} L{sx(X0)} {H - 26} Z" class="rfill" />
      <path d={realPath} class="real" />
      <path d={fakePath} class="fake" />
      <line x1="15" x2={W - 15} y1={H - 26} y2={H - 26} class="axis" />
      <text x="20" y="18" class="t real-t">real data</text>
      <text x="100" y="18" class="t fake-t">forger's output</text>
      <text x={W / 2} y={H - 6} class="t" text-anchor="middle">the value being generated →</text>
    </svg>
    <div class="gt-meter" role="img" aria-label="Detective accuracy {Math.round(acc * 100)} percent">
      <span>Detective accuracy <b>{Math.round(acc * 100)}%</b></span>
      <div class="gt-track"><i style="width:{(acc - 0.5) * 200}%"></i><em></em></div>
      <small>50% = pure guessing</small>
    </div>
    <div class="ctl">
      <button class="btn" onclick={step} disabled={done || stalled}>Step</button>
      <button class="btn" onclick={() => (running = !running)} disabled={done || stalled}>{running ? 'Pause' : 'Run'}</button>
      <button class="btn" onclick={reset}>Reset</button>
      <label class="tog"><input type="checkbox" bind:checked={strong} onchange={reset} /> Detective gets too strong</label>
      <span class="muted">round {stage}</span>
    </div>
    <p class="verdict" aria-live="polite">{verdict}</p>
  </div>
</Shell>

<style>
  svg { width: 100%; height: auto; display: block; }
  .rfill { fill: rgba(242, 184, 102, 0.08); }
  .real { fill: none; stroke: var(--warm); stroke-width: 2.5; }
  .fake { fill: none; stroke: var(--green); stroke-width: 2.5; stroke-dasharray: 6 3; }
  .axis { stroke: var(--line-strong); }
  .t { fill: var(--muted); font: 600 12px var(--font-body); }
  .real-t { fill: var(--warm); } .fake-t { fill: var(--green); }
  .gt-meter { display: grid; gap: 4px; margin-top: 10px; font-weight: 600; }
  .gt-meter small { color: var(--faint); font-weight: 400; }
  .gt-track { position: relative; height: 12px; border-radius: 6px; background: var(--panel-2); border: 1px solid var(--line); overflow: hidden; }
  .gt-track i { display: block; height: 100%; background: var(--hyper); transition: width 0.4s; }
  .gt-track em { position: absolute; left: 0; top: 0; bottom: 0; width: 2px; background: var(--brass-2); }
  .ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin-top: 10px; }
  .verdict { margin: 8px 0 0; min-height: 3em; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
  .tog { display: flex; justify-content: flex-start; align-items: center; gap: 8px; width: auto; padding: 0; border: 0; font-size: 0.9rem; }
  .tog input { width: auto; flex: none; margin: 0; accent-color: var(--green); }
</style>
