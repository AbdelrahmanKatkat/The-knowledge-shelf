<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  interface Step { title: string; body: string; cue?: string }
  let {
    title,
    hint = 'One step at a time. Go at your own pace.',
    steps,
    kind = 'visual',
    id,
  }: { id?: string; title: string; hint?: string; steps: Step[]; kind?: 'visual' | 'practice' } = $props();

  let i = $state(0);
  const s = $derived(steps[i]);
</script>

<Shell anchor={id} {title} {hint} {kind}>
  <div class="track" aria-hidden="true">
    {#each steps as _, k}<button class:done={k < i} class:on={k === i} onclick={() => (i = k)} tabindex="-1" aria-label="Step {k + 1}"></button>{/each}
  </div>
  {#key i}
    <div class="step" aria-live="polite">
      <span class="eyebrow">Step {i + 1} of {steps.length}</span>
      <h5>{s.title}</h5>
      <p>{s.body}</p>
      {#if s.cue}<p class="cue">{s.cue}</p>{/if}
    </div>
  {/key}
  <div class="steps-nav">
    <button class="btn small" disabled={i === 0} onclick={() => i--}>Back</button>
    {#if i < steps.length - 1}
      <button class="btn small primary" onclick={() => i++}>Next</button>
    {:else}
      <button class="btn small" onclick={() => (i = 0)}>Start again</button>
    {/if}
  </div>
</Shell>

<style>
  .track { display: flex; gap: 6px; margin-bottom: 14px; }
  .track button { flex: 1; height: 5px; border-radius: 3px; border: 0; padding: 0; background: var(--line); cursor: pointer; transition: background 0.3s; }
  .track button.done { background: var(--green-2); }
  .track button.on { background: var(--brass-2); }
  .step { min-height: 120px; animation: in 0.4s ease; }
  .step h5 { font: 600 1.3rem var(--font-display); margin: 4px 0 8px; }
  .cue { font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
  .steps-nav { display: flex; gap: 8px; justify-content: flex-end; }
  @keyframes in { from { opacity: 0; transform: translateX(10px); } }
</style>
