<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  let {
    id = 'thought-catcher',
    title = 'Catch a thought',
    traps,
  }: { id?: string; title?: string; traps: { label: string; ask: string }[] } = $props();

  type T = { at: number; thought: string; trap: string; evidence: string; kinder: string };
  const st = new Persisted<T[]>(`practice:${id}`, []);
  let step = $state(0);
  let cur = $state<Omit<T, 'at'>>({ thought: '', trap: '', evidence: '', kinder: '' });
  const trap = $derived(traps.find((t) => t.label === cur.trap));

  function finish() {
    st.value = [{ at: Date.now(), ...cur }, ...st.value];
    cur = { thought: '', trap: '', evidence: '', kinder: '' };
    step = 0;
  }
  function exportMd() {
    downloadText(`${id}.md`, [`# ${title}`, '', ...st.value.flatMap((t) => [`## “${t.thought}”`, '', `- Trap: ${t.trap || '—'}`, `- What the facts say: ${t.evidence || '—'}`, `- Kinder, truer thought: ${t.kinder || '—'}`, ''])].join('\n'));
  }
  const STEPS = ['Write the thought', 'Name the trap', 'Check the facts', 'Rewrite it kindly'];
</script>

<Shell kind="practice" anchor={id} {title} hint="Four small steps. The aim isn't to force a positive thought, just a more accurate and kinder one." private>
  {#snippet tools()}
    <button class="btn small" onclick={exportMd} disabled={!st.value.length}>{@html icon('download', 14)} Save file</button>
  {/snippet}
  <ol class="stepper">
    {#each STEPS as s, i}<li class:on={i === step} class:done={i < step}><span>{i + 1}</span>{s}</li>{/each}
  </ol>
  {#key step}
    <div class="pane">
      {#if step === 0}
        <label><span class="q">What is your mind telling you?</span><textarea rows="2" bind:value={cur.thought} placeholder="e.g. I always ruin everything"></textarea></label>
      {:else if step === 1}
        <p class="q">Which trap does “{cur.thought}” fall into?</p>
        <div class="traps">
          {#each traps as t}<button class:on={cur.trap === t.label} onclick={() => (cur.trap = t.label)}>{t.label}</button>{/each}
        </div>
      {:else if step === 2}
        <label><span class="q">{trap?.ask ?? 'What would the facts say?'}</span><textarea rows="3" bind:value={cur.evidence}></textarea></label>
      {:else}
        <p class="old">“{cur.thought}”</p>
        <label><span class="q">Say it again, the way a kind friend who knows the facts would.</span><textarea rows="2" bind:value={cur.kinder}></textarea></label>
      {/if}
    </div>
  {/key}
  <div class="row">
    <button class="btn small" disabled={step === 0} onclick={() => step--}>Back</button>
    {#if step < 3}
      <button class="btn small primary" disabled={step === 0 && !cur.thought.trim()} onclick={() => step++}>Next</button>
    {:else}
      <button class="btn small primary" onclick={finish}>Keep this</button>
    {/if}
  </div>
  {#if st.value.length}
    <ul class="kept">
      {#each st.value.slice(0, 5) as t}
        <li><s>{t.thought}</s><span>→ {t.kinder || '…'}</span></li>
      {/each}
    </ul>
  {/if}
</Shell>

<style>
  .stepper { list-style: none; padding: 0; margin: 0 0 14px; display: flex; gap: 6px; flex-wrap: wrap; }
  .stepper li { display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--faint); padding: 4px 10px 4px 4px; border-radius: 99px; border: 1px solid var(--line); }
  .stepper span { width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; background: var(--line); font-weight: 700; font-size: 0.75rem; color: var(--text); }
  .stepper li.on { color: var(--text); border-color: var(--brass); }
  .stepper li.on span { background: var(--brass); color: var(--ink); }
  .stepper li.done span { background: var(--green-2); }
  .pane { animation: in 0.35s ease; min-height: 110px; }
  label { display: grid; gap: 6px; }
  .q { font-family: var(--font-display); font-size: 1.08rem; color: var(--brass-2); margin: 0 0 8px; }
  .traps { display: flex; flex-wrap: wrap; gap: 6px; }
  .traps button { border: 1px solid var(--line); background: none; border-radius: 999px; padding: 6px 12px; cursor: pointer; font-size: 0.88rem; }
  .traps button.on { background: var(--hyper); color: #fff; border-color: transparent; }
  .old { text-decoration: line-through; color: var(--muted); font-style: italic; margin: 0 0 8px; }
  .row { display: flex; justify-content: space-between; margin-top: 12px; }
  .kept { list-style: none; padding: 0; margin: 14px 0 0; display: grid; gap: 6px; border-top: 1px solid var(--line); padding-top: 12px; }
  .kept li { display: grid; gap: 2px; font-size: 0.9rem; }
  .kept s { color: var(--faint); }
  .kept span { color: var(--green); }
  @keyframes in { from { opacity: 0; transform: translateY(6px); } }
</style>
