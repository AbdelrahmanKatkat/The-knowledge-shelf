<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  let {
    id,
    title,
    hint = 'Write as much or as little as you like. It saves as you type.',
    prompts,
    rows = 4,
  }: { id: string; title: string; hint?: string; prompts: string[]; rows?: number } = $props();

  const st = new Persisted<string[]>(`practice:${id}`, []);
  const words = $derived(st.value.join(' ').trim().split(/\s+/).filter(Boolean).length);

  function exportMd() {
    const md = [`# ${title}`, '', ...prompts.flatMap((p, i) => [`## ${p}`, '', st.value[i] || '_(blank)_', ''])].join('\n');
    downloadText(`${id}.md`, md);
  }
  function clear() {
    if (confirm('Clear everything you wrote here? This cannot be undone.')) st.value = [];
  }
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  {#snippet tools()}
    <button class="btn small" onclick={exportMd} disabled={!words} title="Download as Markdown">{@html icon('download', 14)} Save file</button>
    <button class="btn small" onclick={() => print()} title="Print">{@html icon('printer', 14)}</button>
    <button class="btn small ghost" onclick={clear} disabled={!words}>Clear</button>
  {/snippet}
  <div class="prompts">
    {#each prompts as p, i}
      <label>
        <span class="p">{p}</span>
        <textarea {rows} bind:value={st.value[i]} placeholder="…"></textarea>
      </label>
    {/each}
  </div>
  <p class="count">{words} {words === 1 ? 'word' : 'words'}</p>
</Shell>

<style>
  .prompts { display: grid; gap: 14px; }
  label { display: grid; gap: 6px; }
  .p { font-family: var(--font-display); font-size: 1.05rem; color: var(--brass-2); }
  textarea { background: rgba(0, 0, 0, 0.18) repeating-linear-gradient(transparent 0 27px, rgba(201, 164, 92, 0.1) 27px 28px); line-height: 28px; padding-top: 4px; }
  .count { font-size: 0.8rem; color: var(--faint); margin: 8px 0 0; text-align: right; }
</style>
