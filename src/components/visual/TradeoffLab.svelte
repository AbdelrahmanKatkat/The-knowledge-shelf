<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /**
   * Agent design trade-offs. Toy but deterministic model:
   *  per-step latency / price by model size; accuracy climbs with steps toward a model ceiling (diminishing returns);
   *  parallel workers split the work (latency down, cost up, small voting gain); cache skips a share of calls;
   *  retry re-runs failed steps (reliability up, cost and latency up by the failure rate).
   */
  let {
    title = 'The agent design triangle',
    hint = 'Move the dials and watch four gauges react. Fast, cheap and right never all come together. Pick a preset, then bend it.',
  }: { title?: string; hint?: string } = $props();

  type Size = 'small' | 'medium' | 'large';
  const MODELS: Record<Size, { lat: number; price: number; start: number; cap: number; step: number }> = {
    small: { lat: 0.6, price: 0.4, start: 0.4, cap: 0.72, step: 0.97 },
    medium: { lat: 1.4, price: 3, start: 0.55, cap: 0.86, step: 0.985 },
    large: { lat: 3.2, price: 15, start: 0.68, cap: 0.95, step: 0.992 },
  };
  const SIZES: Size[] = ['small', 'medium', 'large'];

  const PRESETS = [
    { name: 'Chatbot', size: 'small' as Size, steps: 1, workers: 1, cache: 60, retry: false },
    { name: 'Research agent', size: 'large' as Size, steps: 6, workers: 3, cache: 20, retry: true },
    { name: 'Batch pipeline', size: 'medium' as Size, steps: 3, workers: 6, cache: 70, retry: true },
    { name: 'Safety-critical', size: 'large' as Size, steps: 8, workers: 2, cache: 0, retry: true },
  ];

  let size = $state<Size>('medium');
  let steps = $state(3);
  let workers = $state(1);
  let cache = $state(30);
  let retry = $state(false);
  let preset = $state('');

  function load(p: (typeof PRESETS)[number]) {
    size = p.size; steps = p.steps; workers = p.workers; cache = p.cache; retry = p.retry; preset = p.name;
  }
  const touch = () => { preset = ''; };

  const calc = $derived.by(() => {
    const m = MODELS[size];
    const c = cache / 100;
    const accBase = m.cap - (m.cap - m.start) * Math.exp(-0.6 * (steps - 1));
    const accuracy = Math.min(0.99, accBase + (1 - accBase) * 0.06 * Math.log2(workers));
    const oneShot = Math.pow(m.step, steps);
    const reliability = retry ? 1 - Math.pow(1 - oneShot, 2) : oneShot;
    const failRate = 1 - oneShot;
    const retryMult = retry ? 1 + failRate : 1;
    const effCalls = steps * (1 - c * 0.9);
    const latency = ((effCalls * m.lat) / (1 + 0.7 * (workers - 1)) + 0.15 * (workers - 1)) * retryMult;
    const cost = effCalls * m.price * workers * retryMult;
    return { accuracy, reliability, latency, cost };
  });

  const fmtS = (v: number) => (v < 10 ? v.toFixed(1) : Math.round(v).toString());
  const fmtC = (v: number) => (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.round(v).toString());
  const pct = (v: number) => (v * 100).toFixed(v > 0.995 ? 1 : 0);

  // gauges: fill 0..1, "good" = high fill for accuracy/reliability, low for latency/cost (log scale)
  const gauges = $derived([
    { id: 'lat', label: 'Latency', value: `${fmtS(calc.latency)} s`, fill: Math.min(1, Math.log10(1 + calc.latency) / Math.log10(61)), good: false },
    { id: 'cost', label: 'Cost per 1k tasks', value: `$${fmtC(calc.cost)}`, fill: Math.min(1, Math.log10(1 + calc.cost) / Math.log10(801)), good: false },
    { id: 'acc', label: 'Accuracy', value: `${pct(calc.accuracy)}%`, fill: calc.accuracy, good: true },
    { id: 'rel', label: 'Reliability', value: `${pct(calc.reliability)}%`, fill: calc.reliability, good: true },
  ]);

  const warnings = $derived.by(() => {
    const w: string[] = [];
    if (size === 'small' && steps >= 5) w.push('A small model plateaus near its ceiling. Extra steps add cost and delay but little accuracy. Use a larger model or fewer steps.');
    if (size === 'large' && steps <= 1) w.push('A large model with one step pays top price for its depth but never gets to plan or check itself.');
    if (workers >= 4 && size === 'large') w.push('Many large-model workers multiply the bill for a small accuracy gain.');
    if (workers > 1 && steps === 1) w.push('Parallel workers on a one-step task mostly add cost. They help when the work splits into independent pieces.');
    if (!retry && steps >= 6) w.push('Long chains fail somewhere. Without retry, one bad step spoils the whole task.');
    if (cache >= 80) w.push('A very high cache hit rate assumes repeated questions. If answers go stale, you serve old results fast.');
    if (calc.latency > 20 && workers === 1 && steps >= 5) w.push('Latency is high and all steps run in sequence. Parallel workers or a smaller model for easy steps would help.');
    return w;
  });

  const paying = $derived.by(() => {
    const parts: string[] = [];
    parts.push(size === 'large' ? 'a large model for the best ceiling' : size === 'small' ? 'a small model, cheap and quick but capped' : 'a mid-size model as a balanced choice');
    parts.push(steps >= 5 ? `${steps} reasoning steps for careful work, paid for in time and tokens` : steps >= 3 ? `${steps} steps for some planning` : steps === 1 ? 'a single step with no room to plan' : `${steps} steps`);
    if (workers > 1) parts.push(`${workers} workers in parallel, buying speed with a larger bill`);
    if (cache >= 50) parts.push(`caching (${cache}%) to dodge repeat work`);
    if (retry) parts.push('retries as insurance against failures');
    return 'You are paying for ' + parts.join('; ') + '.';
  });
</script>

<Shell {title} {hint}>
  <div class="tl-wrap">
    <div class="tl-presets" role="group" aria-label="Presets">
      {#each PRESETS as p (p.name)}
        <button type="button" class="tl-pre" class:on={preset === p.name} aria-pressed={preset === p.name} onclick={() => load(p)}>{p.name}</button>
      {/each}
    </div>

    <div class="tl-grid">
      <div class="tl-ctl">
        <div class="tl-row">
          <span class="tl-lab" id="tl-size">Model size</span>
          <div class="tl-seg" role="radiogroup" aria-labelledby="tl-size">
            {#each SIZES as s (s)}
              <button type="button" role="radio" aria-checked={size === s} class:on={size === s} onclick={() => { size = s; touch(); }}>{s}</button>
            {/each}
          </div>
        </div>
        <label class="tl-row"><span class="tl-lab">Reasoning steps per task <b>{steps}</b></span>
          <input type="range" min="1" max="8" step="1" bind:value={steps} oninput={touch} /></label>
        <label class="tl-row"><span class="tl-lab">Parallel workers <b>{workers}</b></span>
          <input type="range" min="1" max="6" step="1" bind:value={workers} oninput={touch} /></label>
        <label class="tl-row"><span class="tl-lab">Cache hit rate <b>{cache}%</b></span>
          <input type="range" min="0" max="90" step="5" bind:value={cache} oninput={touch} /></label>
        <label class="tl-tog"><input type="checkbox" bind:checked={retry} onchange={touch} /> Retry on failure</label>
      </div>

      <div class="tl-out">
        {#each gauges as g (g.id)}
          <div class="tl-g" role="img" aria-label="{g.label}: {g.value}">
            <div class="tl-gh"><span>{g.label}</span><b>{g.value}</b></div>
            <div class="tl-track"><i class:good={g.good} class:bad={!g.good} style="width:{Math.max(3, g.fill * 100)}%"></i></div>
          </div>
        {/each}
        <p class="tl-key">Latency and cost: shorter is better. Accuracy and reliability: longer is better.</p>
      </div>
    </div>

    <p class="tl-pay" aria-live="polite">{paying}</p>
    {#if warnings.length}
      <ul class="tl-warn" aria-live="polite">
        {#each warnings as w (w)}<li>{w}</li>{/each}
      </ul>
    {/if}
  </div>
</Shell>

<style>
  .tl-wrap { min-width: 0; }
  .tl-presets { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  .tl-pre { font: 600 0.85rem var(--font-body); color: var(--text); background: var(--panel-2); border: 1px solid var(--line); border-radius: 8px; padding: 6px 12px; cursor: pointer; }
  .tl-pre.on { border-color: var(--warm); color: var(--warm); }
  .tl-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 18px; align-items: start; }
  .tl-ctl, .tl-out { min-width: 0; }
  .tl-row { display: grid; gap: 4px; margin-bottom: 10px; }
  .tl-lab { font-weight: 600; font-size: 0.9rem; display: flex; justify-content: space-between; gap: 8px; }
  .tl-lab b { color: var(--brass-2); }
  .tl-row input[type='range'] { width: 100%; padding: 0; border: 0; background: none; margin: 0; accent-color: var(--warm); }
  .tl-seg { display: flex; flex-wrap: wrap; gap: 6px; }
  .tl-seg button { flex: 1 1 0; min-width: 70px; font: 600 0.85rem var(--font-body); text-transform: capitalize; color: var(--text); background: var(--panel-2); border: 1px solid var(--line); border-radius: 8px; padding: 6px 8px; cursor: pointer; }
  .tl-seg button.on { border-color: var(--warm); color: var(--warm); }
  .tl-tog { display: flex; align-items: center; justify-content: flex-start; gap: 8px; width: auto; padding: 0; border: 0; font-size: 0.9rem; font-weight: 600; }
  .tl-tog input { width: auto; flex: none; margin: 0; accent-color: var(--green); }
  .tl-g { margin-bottom: 12px; }
  .tl-gh { display: flex; justify-content: space-between; gap: 8px; font-weight: 600; font-size: 0.9rem; margin-bottom: 4px; }
  .tl-gh b { color: var(--brass-2); }
  .tl-track { height: 12px; border-radius: 6px; background: var(--panel-2); border: 1px solid var(--line); overflow: hidden; }
  .tl-track i { display: block; height: 100%; transition: width 0.3s; }
  .tl-track i.good { background: var(--green); }
  .tl-track i.bad { background: var(--hyper); }
  .tl-key { margin: 0; font-size: 0.8rem; color: var(--faint); }
  .tl-pay { margin: 12px 0 0; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
  .tl-warn { margin: 10px 0 0; padding: 0; list-style: none; display: grid; gap: 6px; }
  .tl-warn li { font-size: 0.85rem; color: var(--text); border-left: 3px solid var(--warm); background: var(--panel-2); padding: 6px 10px; border-radius: 0 6px 6px 0; }
  @media (max-width: 700px) { .tl-grid { grid-template-columns: 1fr; } }
</style>
