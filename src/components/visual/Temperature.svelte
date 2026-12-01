<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /**
   * How a generative model picks the next item. It scores each candidate; temperature controls how
   * strongly the highest score wins. Low = predictable, high = adventurous.
   */
  interface Cand { word: string; score: number }
  let {
    title = 'Temperature: how adventurous should the model be?',
    hint = 'Slide the temperature, then press Sample a few times. Low temperature repeats the favourite; high temperature spreads its bets.',
    prompt = 'The weather today is',
    candidates = [
      { word: 'sunny', score: 3.2 }, { word: 'cloudy', score: 2.6 }, { word: 'rainy', score: 2.1 },
      { word: 'windy', score: 1.4 }, { word: 'strange', score: 0.4 }, { word: 'purple', score: -1.2 },
    ],
  }: { title?: string; hint?: string; prompt?: string; candidates?: Cand[] } = $props();

  let temp = $state(1);
  let picks = $state<string[]>([]);
  const probs = $derived.by(() => {
    const t = Math.max(0.05, temp);
    const ex = candidates.map((c) => Math.exp(c.score / t - Math.max(...candidates.map((d) => d.score)) / t));
    const s = ex.reduce((a, b) => a + b, 0);
    return ex.map((v) => v / s);
  });
  const top = $derived(Math.max(...probs));
  const mood = $derived(temp < 0.35 ? 'Almost always the favourite: safe, repetitive.' : temp < 1.2 ? 'Mostly sensible, with some variety.' : 'Even unlikely words get real chances: surprising, sometimes nonsense.');
  function sample() {
    let r = Math.random(), i = 0;
    for (; i < probs.length - 1; i++) { r -= probs[i]; if (r <= 0) break; }
    picks = [...picks.slice(-7), candidates[i].word];
  }
</script>

<Shell {title} {hint}>
  <div class="tp">
    <p class="prompt">“{prompt} <b class="blank">{picks.length ? picks[picks.length - 1] : '…'}</b>”</p>
    <div class="tbars">
      {#each candidates as c, i}
        <div class="tbar">
          <span class="w">{c.word}</span>
          <div class="ttrack"><i style="width:{probs[i] * 100}%" class:lead={probs[i] === top}></i></div>
          <span class="p">{(probs[i] * 100).toFixed(0)}%</span>
        </div>
      {/each}
    </div>
    <div class="ctl">
      <label class="t"><span>Temperature <b>{temp.toFixed(2)}</b></span><input type="range" min="0.1" max="2.5" step="0.05" bind:value={temp} aria-label="Temperature" /></label>
      <button class="btn" onclick={sample}>Sample</button>
    </div>
    <p class="mood" aria-live="polite">{mood}</p>
    {#if picks.length}<p class="hist">Recent picks: {picks.join(' · ')}</p>{/if}
  </div>
</Shell>

<style>
  .prompt { font: 600 1.3rem var(--font-display); margin: 0 0 12px; }
  .blank { color: var(--warm); border-bottom: 2px solid var(--warm); }
  .tbars { display: grid; gap: 6px; }
  .tbar { display: grid; grid-template-columns: 74px 1fr 44px; gap: 10px; align-items: center; font-size: 0.92rem; }
  .ttrack { height: 16px; border-radius: 8px; background: rgba(0, 0, 0, 0.3); overflow: hidden; }
  .ttrack i { display: block; height: 100%; background: var(--hypo); transition: width 0.3s ease; border-radius: 8px; }
  .ttrack i.lead { background: var(--green); }
  .p { text-align: right; color: var(--muted); font-variant-numeric: tabular-nums; }
  .ctl { display: flex; align-items: end; gap: 16px; margin-top: 14px; }
  .t { flex: 1; display: grid; gap: 4px; font-weight: 600; }
  .t input { padding: 0; border: 0; background: none; accent-color: var(--warm); }
  .mood { margin: 8px 0 0; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
  .hist { margin: 6px 0 0; color: var(--muted); font-size: 0.9rem; }
</style>
