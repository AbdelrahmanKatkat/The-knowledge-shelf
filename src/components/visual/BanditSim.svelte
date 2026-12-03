<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Fixed A/B split versus a Thompson-sampling bandit over three prompt variants (seeded, deterministic). */
  let {
    title = 'A/B test or bandit?',
    hint = 'Three prompts have hidden success rates (set them with the sliders). Run the same users through a fixed split and through a bandit that learns as it goes.',
  }: { title?: string; hint?: string } = $props();

  const NAMES = ['A', 'B', 'C'];
  let rates = $state([40, 50, 62]);
  let n = $state(1500);
  let seed = $state(7);
  type Res = { n: number; p: number[]; ab: { cum: number[]; reg: number[]; share: number[]; succ: number }; bd: { cum: number[]; reg: number[]; share: number[]; succ: number } };
  let res = $state<Res | null>(null);
  let usedKey = $state('');
  const key = $derived(`${rates.join(',')}|${n}|${seed}`);
  const stale = $derived(res !== null && usedKey !== key);

  function rng(s: number) {
    let a = s >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function normal(r: () => number) {
    return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  }
  function gamma(r: () => number, k: number): number {
    if (k < 1) return gamma(r, k + 1) * Math.pow(r() || 1e-12, 1 / k);
    const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      let x: number, v: number;
      do { x = normal(r); v = 1 + c * x; } while (v <= 0);
      v = v * v * v;
      const u = r();
      if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  }
  const beta = (r: () => number, a: number, b: number) => { const x = gamma(r, a), y = gamma(r, b); return x / (x + y); };

  function run() {
    const p = rates.map((v) => v / 100);
    const best = Math.max(...p);
    const N = n;
    const outcomes = rng(seed * 101 + 1); // same stream of "user luck" shape for both strategies
    const pick = rng(seed * 977 + 3);
    const mk = () => ({ cum: [0], reg: [0], share: [0, 0, 0], succ: 0 });
    const ab = mk(), bd = mk();
    const wins = [0, 0, 0], loss = [0, 0, 0];
    const stepSample = Math.max(1, Math.floor(N / 120));
    let regAB = 0, regBD = 0;
    for (let t = 0; t < N; t++) {
      const luck = outcomes(); // one uniform per user, shared: fair comparison
      // A/B: fixed even split
      const a = t % 3;
      ab.share[a]++;
      if (luck < p[a]) ab.succ++;
      regAB += best - p[a];
      // bandit: sample each arm's belief, play the highest
      let b = 0, top = -1;
      for (let i = 0; i < 3; i++) {
        const s = beta(pick, wins[i] + 1, loss[i] + 1);
        if (s > top) { top = s; b = i; }
      }
      bd.share[b]++;
      const ok = luck < p[b];
      if (ok) { bd.succ++; wins[b]++; } else loss[b]++;
      regBD += best - p[b];
      if ((t + 1) % stepSample === 0 || t === N - 1) {
        ab.cum.push(ab.succ); ab.reg.push(regAB);
        bd.cum.push(bd.succ); bd.reg.push(regBD);
      }
    }
    res = { n: N, p, ab, bd };
    usedKey = key;
  }
  const newSeed = () => { seed = (seed * 7 + 13) % 9973; };
  const clear = () => { res = null; };

  const W = 300, H = 160, L = 34, R = 8, T = 10, B = 22;
  function path(ys: number[], max: number) {
    const m = ys.length - 1 || 1;
    return 'M' + ys.map((y, i) => `${(L + (i / m) * (W - L - R)).toFixed(1)} ${(H - B - (y / (max || 1)) * (H - T - B)).toFixed(1)}`).join(' L');
  }
  const maxSucc = $derived(res ? Math.max(res.ab.succ, res.bd.succ, 1) : 1);
  const maxReg = $derived(res ? Math.max(res.ab.reg[res.ab.reg.length - 1], res.bd.reg[res.bd.reg.length - 1], 1) : 1);
  const bestIdx = $derived(rates.indexOf(Math.max(...rates)));
  const sum = $derived.by(() => {
    if (!res) return '';
    const share = Math.round((res.bd.share[bestIdx] / res.n) * 100);
    const abShare = Math.round((res.ab.share[bestIdx] / res.n) * 100);
    const diff = res.bd.succ - res.ab.succ;
    const more = diff >= 0 ? `${diff} more successes` : `${-diff} fewer successes (luck can swing a short run, so try other seeds)`;
    if (Math.max(...rates) - [...rates].sort((x, y) => y - x)[1] < 3) return `The top two variants are almost tied, so there is little to learn: the bandit sent ${share}% to variant ${NAMES[bestIdx]} and earned ${more}.`;
    return `The bandit served ${share}% of traffic to the best variant (${NAMES[bestIdx]}) against ${abShare}% for the fixed split, and earned ${more}.`;
  });
</script>

<Shell {title} {hint}>
  <div class="bs">
    <div class="bs-ctl">
      {#each NAMES as nm, i (nm)}
        <label class="bs-row"><span>Prompt {nm} true success rate <b>{rates[i]}%</b></span>
          <input type="range" min="5" max="95" step="1" bind:value={rates[i]} /></label>
      {/each}
      <label class="bs-row"><span>Users <b>{n}</b></span>
        <input type="range" min="200" max="5000" step="100" bind:value={n} /></label>
    </div>
    <div class="bs-btns">
      <button class="btn" type="button" onclick={run}>{res ? (stale ? 'Run with new settings' : 'Run again') : 'Run simulation'}</button>
      <button class="btn" type="button" onclick={() => { newSeed(); run(); }}>New random seed</button>
      <button class="btn" type="button" onclick={clear}>Reset</button>
      <span class="bs-seed">seed {seed}</span>
    </div>

    {#if res}
      <div class="bs-charts" class:stale>
        <figure>
          <figcaption>Cumulative successes (higher is better)</figcaption>
          <svg viewBox="0 0 {W} {H}" role="img" aria-label="Cumulative successes for A/B split versus bandit: {res.ab.succ} versus {res.bd.succ}">
            <line x1={L} x2={W - R} y1={H - B} y2={H - B} class="bs-ax" /><line x1={L} x2={L} y1={T} y2={H - B} class="bs-ax" />
            <path d={path(res.ab.cum, maxSucc)} class="bs-l ab" /><path d={path(res.bd.cum, maxSucc)} class="bs-l bd" />
            <text x={L - 4} y={T + 4} text-anchor="end" class="bs-t">{maxSucc}</text>
            <text x={L - 4} y={H - B} text-anchor="end" class="bs-t">0</text>
            <text x={W - R} y={H - 6} text-anchor="end" class="bs-t">{res.n} users</text>
          </svg>
        </figure>
        <figure>
          <figcaption>Cumulative regret (lower is better)</figcaption>
          <svg viewBox="0 0 {W} {H}" role="img" aria-label="Cumulative regret for A/B split versus bandit">
            <line x1={L} x2={W - R} y1={H - B} y2={H - B} class="bs-ax" /><line x1={L} x2={L} y1={T} y2={H - B} class="bs-ax" />
            <path d={path(res.ab.reg, maxReg)} class="bs-l ab" /><path d={path(res.bd.reg, maxReg)} class="bs-l bd" />
            <text x={L - 4} y={T + 4} text-anchor="end" class="bs-t">{Math.round(maxReg)}</text>
            <text x={L - 4} y={H - B} text-anchor="end" class="bs-t">0</text>
            <text x={W - R} y={H - 6} text-anchor="end" class="bs-t">{res.n} users</text>
          </svg>
        </figure>
      </div>
      <p class="bs-key"><i class="ab"></i>Fixed A/B split <i class="bd"></i>Thompson bandit</p>

      <div class="bs-share">
        {#each [{ k: 'Fixed split', d: res.ab }, { k: 'Bandit', d: res.bd }] as s (s.k)}
          <div class="bs-sr">
            <span class="bs-sk">{s.k}</span>
            <div class="bs-bar" role="img" aria-label="{s.k} traffic share: {NAMES.map((nm, i) => `${nm} ${Math.round((s.d.share[i] / res!.n) * 100)}%`).join(', ')}">
              {#each NAMES as nm, i (nm)}
                <span class="v{i}" style="flex:{Math.max(s.d.share[i], 0.0001)}">{s.d.share[i] / res.n >= 0.08 ? `${nm} ${Math.round((s.d.share[i] / res.n) * 100)}%` : ''}</span>
              {/each}
            </div>
          </div>
        {/each}
      </div>
      <p class="bs-sum" aria-live="polite">{stale ? 'Settings changed since this run. Press the run button again.' : sum}</p>
    {:else}
      <p class="bs-sum" aria-live="polite">Press Run to send {n} users through both strategies.</p>
    {/if}
  </div>
</Shell>

<style>
  .bs { min-width: 0; }
  .bs-ctl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 18px; }
  .bs-row { display: grid; gap: 3px; font-weight: 600; font-size: 0.88rem; margin-bottom: 6px; min-width: 0; }
  .bs-row b { color: var(--brass-2); }
  .bs-row input[type='range'] { width: 100%; padding: 0; border: 0; background: none; margin: 0; accent-color: var(--warm); }
  .bs-btns { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 6px 0 12px; }
  .bs-seed { font-size: 0.8rem; color: var(--faint); }
  .bs-charts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; transition: opacity 0.2s; }
  .bs-charts.stale { opacity: 0.45; }
  figure { margin: 0; min-width: 0; }
  figcaption { font-size: 0.82rem; font-weight: 600; color: var(--muted); margin-bottom: 2px; }
  svg { width: 100%; height: auto; display: block; }
  .bs-ax { stroke: var(--line-strong); }
  .bs-t { fill: var(--muted); font: 10px var(--font-body); }
  .bs-l { fill: none; stroke-width: 2.2; }
  .bs-l.ab { stroke: var(--hypo); } .bs-l.bd { stroke: var(--warm); }
  .bs-key { margin: 4px 0 10px; font-size: 0.82rem; color: var(--muted); }
  .bs-key i { display: inline-block; width: 14px; height: 4px; border-radius: 2px; margin: 0 5px 3px 10px; }
  .bs-key i:first-child { margin-left: 0; }
  .bs-key i.ab { background: var(--hypo); } .bs-key i.bd { background: var(--warm); }
  .bs-sr { display: grid; grid-template-columns: 5.5em minmax(0, 1fr); align-items: center; gap: 8px; margin-bottom: 6px; font-size: 0.82rem; }
  .bs-sk { font-weight: 600; color: var(--muted); }
  .bs-bar { display: flex; height: 24px; border-radius: 6px; overflow: hidden; border: 1px solid var(--line); min-width: 0; }
  .bs-bar span { display: flex; align-items: center; justify-content: center; font-size: 0.72rem; font-weight: 700; color: #15110c; overflow: hidden; white-space: nowrap; min-width: 0; }
  .bs-bar .v0 { background: var(--hypo); } .bs-bar .v1 { background: var(--calm); } .bs-bar .v2 { background: var(--green); }
  .bs-sum { margin: 8px 0 0; font-family: var(--font-display); font-style: italic; color: var(--brass-2); min-height: 2.6em; }
  @media (max-width: 640px) { .bs-ctl, .bs-charts { grid-template-columns: 1fr; } }
</style>
