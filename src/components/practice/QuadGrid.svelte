<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  /** A 2x2 grid (SWOT, power/interest, urgent/important). Add short notes to each quadrant. Saved on this device only. */
  let {
    id,
    title = 'Fill the grid',
    hint = 'Add short notes to each quadrant. One line each is plenty.',
    quads,
    xLabel,
    yLabel,
  }: { id: string; title?: string; hint?: string; quads: { label: string; color?: string; prompt: string }[]; xLabel?: string; yLabel?: string } = $props();

  const FALL = ['var(--green)', 'var(--warm)', 'var(--hypo)', 'var(--fawn)'];
  const st = new Persisted<{ items: string[][]; }>(`practice:${id}`, { items: [[], [], [], []] });
  let drafts = $state<string[]>(['', '', '', '']);
  const list = (q: number) => st.value.items[q] ?? [];
  function add(q: number) {
    const t = drafts[q].trim();
    if (!t) return;
    const next = [0, 1, 2, 3].map((k) => [...list(k)]);
    next[q].push(t.slice(0, 120));
    st.value.items = next;
    drafts[q] = '';
  }
  function remove(q: number, i: number) {
    const next = [0, 1, 2, 3].map((k) => [...list(k)]);
    next[q].splice(i, 1);
    st.value.items = next;
  }
  const md = $derived(`# ${title}\n\n` + quads.slice(0, 4).map((q, k) => `## ${q.label}\n` + (list(k).map((t) => `- ${t}`).join('\n') || '- (nothing yet)')).join('\n\n') + (xLabel || yLabel ? `\n\nAxes: ${yLabel ?? ''} (vertical) / ${xLabel ?? ''} (horizontal)\n` : '\n'));
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  {#snippet tools()}
    <button class="btn small" onclick={() => downloadText('grid.md', md)}>{@html icon('download', 14)} Save file</button>
  {/snippet}
  <div class="qg" class:hasy={!!yLabel}>
    {#if yLabel}<div class="qg-y"><span>{yLabel}</span></div>{/if}
    <div class="qg-grid">
      {#each quads.slice(0, 4) as q, k}
        <section style="--qc:{q.color ?? FALL[k]}">
          <h4>{q.label}</h4>
          <p class="qg-prompt">{q.prompt}</p>
          <ul>
            {#each list(k) as t, i}
              <li><span>{t}</span><button class="qg-x" onclick={() => remove(k, i)} aria-label="Remove {t}">×</button></li>
            {/each}
          </ul>
          <form onsubmit={(e) => { e.preventDefault(); add(k); }}>
            <input type="text" maxlength="120" bind:value={drafts[k]} placeholder="Add a note" aria-label="Add a note to {q.label}" />
            <button class="btn small" type="submit">Add</button>
          </form>
        </section>
      {/each}
    </div>
    {#if xLabel}<div class="qg-x-lab">{xLabel}</div>{/if}
  </div>
</Shell>

<style>
  .qg { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .qg.hasy { grid-template-columns: 22px minmax(0, 1fr); }
  .qg-y { display: flex; align-items: center; justify-content: center; }
  .qg-y span { writing-mode: vertical-rl; transform: rotate(180deg); color: var(--muted); font-size: 0.85rem; letter-spacing: 0.04em; }
  .qg-x-lab { text-align: center; color: var(--muted); font-size: 0.85rem; letter-spacing: 0.04em; grid-column: -2; }
  .qg-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  section { border: 1px solid var(--line); border-top: 3px solid var(--qc); border-radius: 10px; background: rgba(0, 0, 0, 0.2); padding: 10px 12px; display: grid; gap: 6px; align-content: start; min-height: 150px; }
  h4 { margin: 0; font-family: var(--font-display); color: var(--qc); }
  .qg-prompt { margin: 0; font-size: 0.84rem; color: var(--muted); }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
  li { display: flex; justify-content: space-between; gap: 8px; align-items: start; padding: 4px 8px; border-radius: 8px; background: rgba(255, 255, 255, 0.04); font-size: 0.9rem; }
  .qg-x { border: 0; background: none; color: var(--muted); cursor: pointer; font-size: 1.1rem; line-height: 1; padding: 0 2px; }
  .qg-x:hover { color: var(--warm); }
  form { display: flex; gap: 6px; }
  input { flex: 1; min-width: 0; }
  @media (max-width: 760px) { .qg-grid { grid-template-columns: 1fr; } }
</style>
