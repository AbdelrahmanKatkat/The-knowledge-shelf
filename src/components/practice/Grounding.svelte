<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';

  let { id = 'grounding', title = '5 · 4 · 3 · 2 · 1 grounding' }: { id?: string; title?: string } = $props();

  const SENSES = [
    { n: 5, sense: 'see', verb: 'things you can see', tip: 'Small details count: a crack in the paint, the colour of a cup.', color: 'var(--green)' },
    { n: 4, sense: 'feel', verb: 'things you can feel', tip: 'Your feet on the floor, the weight of your clothes, air on your skin.', color: 'var(--hypo)' },
    { n: 3, sense: 'hear', verb: 'things you can hear', tip: 'Near and far: your breath, a fridge humming, traffic outside.', color: 'var(--warm)' },
    { n: 2, sense: 'smell', verb: 'things you can smell', tip: 'If nothing comes, name two smells you like.', color: 'var(--fawn)' },
    { n: 1, sense: 'taste', verb: 'thing you can taste', tip: 'Or take a sip of water and notice it.', color: 'var(--brass-2)' },
  ];
  let step = $state(0);
  let answers = $state<string[][]>(SENSES.map((s) => Array(s.n).fill('')));
  const log = new Persisted<{ times: number }>(`practice:${id}`, { times: 0 });

  const s = $derived(SENSES[Math.min(step, 4)]);
  const filled = $derived(answers[Math.min(step, 4)].filter((a) => a.trim()).length);
  function next() {
    if (step === 4) log.value = { times: log.value.times + 1 };
    step++;
  }
  function restart() { step = 0; answers = SENSES.map((x) => Array(x.n).fill('')); }
</script>

<Shell kind="practice" anchor={id} {title} hint="Brings you back to the room you're in, through your senses. You can type, or just say them in your head and tap Next." private>
  <div class="senses" aria-hidden="true">
    {#each SENSES as x, i}
      <span class="sn" class:on={i === step} class:done={i < step} style="--c:{x.color}"><b>{x.n}</b>{x.sense}</span>
    {/each}
  </div>
  {#if step < 5}
    {#key step}
      <div class="q">
        <h5 style="color:{s.color}">Name {s.n} {s.verb}</h5>
        <p class="muted">{s.tip}</p>
        <div class="inputs">
          {#each answers[step] as _, i}
            <input bind:value={answers[step][i]} placeholder="{i + 1}." aria-label="{s.sense} {i + 1}" />
          {/each}
        </div>
      </div>
    {/key}
    <div class="row">
      <button class="btn small" disabled={step === 0} onclick={() => step--}>Back</button>
      <span class="muted small">{filled}/{s.n}</span>
      <button class="btn small primary" onclick={next}>{step === 4 ? 'Finish' : 'Next'}</button>
    </div>
  {:else}
    <div class="end">
      <h5>You're here. In this room, right now.</h5>
      <p class="muted">Take one slow breath. If you still feel far away, go round again, more slowly. You've done this {log.value.times} {log.value.times === 1 ? 'time' : 'times'}.</p>
      <button class="btn small" onclick={restart}>Go again</button>
    </div>
  {/if}
</Shell>

<style>
  .senses { display: flex; gap: 8px; margin-bottom: 14px; flex-wrap: wrap; }
  .sn { display: flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px; border: 1px solid var(--line); font-size: 0.85rem; color: var(--muted); transition: all 0.3s; }
  .sn b { font: 600 1.1rem var(--font-display); color: var(--c); }
  .sn.on { border-color: var(--c); background: color-mix(in srgb, var(--c) 15%, transparent); color: var(--text); transform: scale(1.06); }
  .sn.done { opacity: 0.55; }
  .q { animation: in 0.35s ease; }
  .q h5 { font: 600 1.3rem var(--font-display); margin: 0 0 4px; }
  .inputs { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 8px; }
  .row { display: flex; align-items: center; justify-content: space-between; margin-top: 12px; }
  .small { font-size: 0.85rem; }
  .end h5 { font: italic 600 1.4rem var(--font-display); color: var(--green); margin: 0 0 6px; }
  @keyframes in { from { opacity: 0; transform: translateY(6px); } }
</style>
