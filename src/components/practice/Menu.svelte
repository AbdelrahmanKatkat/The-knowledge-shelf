<script lang="ts">
  /** lower-case the first word unless it is the pronoun "I" ("I will try" stays "I will try"). */
  const lc = (t: string) => (/^I(\s|')/.test(t) ? t : t.toLowerCase());
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  interface State { id: string; label: string; color: string; ideas: string[] }
  let {
    id,
    title = 'My self-soothing menu',
    hint = 'For each state, keep the few things that actually help you. Tap a suggestion to add it, or write your own.',
    states,
    when = 'When I feel',
    then = 'I can try',
  }: { id: string; title?: string; hint?: string; states: State[]; when?: string; then?: string } = $props();

  const st = new Persisted<Record<string, string[]>>(`practice:${id}`, {});
  let tab = $state(0);
  let draft = $state('');
  const cur = $derived(states[tab]);
  const mine = $derived(st.value[cur.id] ?? []);

  function add(text: string) {
    const t = text.trim();
    if (!t || mine.includes(t)) return;
    st.value = { ...st.value, [cur.id]: [...mine, t] };
    draft = '';
  }
  function del(t: string) { st.value = { ...st.value, [cur.id]: mine.filter((x) => x !== t) }; }
  function exportMd() {
    const md = [`# ${title}`, '', ...states.flatMap((s) => [`## ${when} ${s.label.toLowerCase()}, ${lc(then)}…`, '', ...(st.value[s.id] ?? ['_(nothing yet)_']).map((x) => `- ${x}`), ''])].join('\n');
    downloadText(`${id}.md`, md);
  }
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  {#snippet tools()}
    <button class="btn small" onclick={exportMd}>{@html icon('download', 14)} Save file</button>
    <button class="btn small" onclick={() => print()}>{@html icon('printer', 14)}</button>
  {/snippet}
  <div class="tabs" role="tablist">
    {#each states as s, i}
      <button role="tab" aria-selected={tab === i} class:on={tab === i} style="--c:{s.color}" onclick={() => (tab = i)}>
        {s.label} <small>{(st.value[s.id] ?? []).length}</small>
      </button>
    {/each}
  </div>
  <div class="panelx" style="--c:{cur.color}">
    <p class="when">{when} <b>{cur.label.toLowerCase()}</b>, {lc(then)}…</p>
    {#if mine.length}
      <ul class="mine">
        {#each mine as m (m)}<li><span>{m}</span><button aria-label="Remove {m}" onclick={() => del(m)}>{@html icon('x', 14)}</button></li>{/each}
      </ul>
    {:else}
      <p class="muted small">Nothing here yet. Start with one thing.</p>
    {/if}
    <form class="add" onsubmit={(e) => { e.preventDefault(); add(draft); }}>
      <input bind:value={draft} placeholder="Add your own…" aria-label="Add your own strategy" />
      <button class="btn small" type="submit">{@html icon('plus', 14)} Add</button>
    </form>
    <div class="ideas">
      {#each cur.ideas.filter((x) => !mine.includes(x)) as idea}
        <button class="idea" onclick={() => add(idea)}>+ {idea}</button>
      {/each}
    </div>
  </div>
</Shell>

<style>
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; }
  .tabs button { border: 1px solid var(--line); border-bottom: 0; background: none; padding: 8px 14px; border-radius: 10px 10px 0 0; cursor: pointer; font-weight: 600; color: var(--muted); }
  .tabs button small { font-weight: 500; opacity: 0.7; margin-left: 4px; }
  .tabs button.on { color: var(--c); border-color: var(--c); background: color-mix(in srgb, var(--c) 10%, transparent); }
  .panelx { border: 1px solid var(--c); border-radius: 0 10px 10px 10px; padding: 14px; background: color-mix(in srgb, var(--c) 5%, transparent); }
  .when { font-family: var(--font-display); font-size: 1.1rem; margin: 0 0 10px; }
  .when b { color: var(--c); }
  .mine { list-style: none; padding: 0; margin: 0 0 12px; display: grid; gap: 6px; }
  .mine li { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; border-radius: 8px; background: rgba(0, 0, 0, 0.18); border-left: 3px solid var(--c); animation: in 0.3s ease; }
  .mine button { background: none; border: 0; cursor: pointer; color: var(--muted); display: flex; }
  .add { display: flex; gap: 8px; }
  .ideas { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .idea { border: 1px dashed var(--line-strong); background: none; border-radius: 999px; padding: 4px 10px; font-size: 0.84rem; cursor: pointer; color: var(--muted); }
  .idea:hover { color: var(--text); border-color: var(--c); }
  .small { font-size: 0.85rem; }
  @keyframes in { from { opacity: 0; transform: translateX(-6px); } }
</style>
