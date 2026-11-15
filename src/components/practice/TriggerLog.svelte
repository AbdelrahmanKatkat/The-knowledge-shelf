<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  let {
    id = 'trigger-log',
    title = 'Trigger tracker',
    fields = [
      { key: 'before', label: 'What happened just before?', ph: 'e.g. a text from my boss' },
      { key: 'body', label: 'What did my body do?', ph: 'e.g. tight chest, hot face' },
      { key: 'story', label: 'What did my mind say?', ph: 'e.g. "I am in trouble"' },
      { key: 'did', label: 'What did I do next?', ph: 'e.g. froze, scrolled for an hour' },
      { key: 'helped', label: 'What helped, even a little?', ph: 'e.g. walked outside' },
    ],
  }: { id?: string; title?: string; fields?: { key: string; label: string; ph?: string }[] } = $props();

  type Entry = { at: number; intensity: number } & Record<string, string | number>;
  const st = new Persisted<Entry[]>(`practice:${id}`, []);
  let form = $state<Record<string, string>>({});
  let intensity = $state(5);
  let open = $state(false);

  function save(e: Event) {
    e.preventDefault();
    if (!fields.some((f) => (form[f.key] ?? '').trim())) return;
    st.value = [{ at: Date.now(), intensity, ...form }, ...st.value];
    form = {}; intensity = 5; open = false;
  }
  function del(i: number) { if (confirm('Delete this entry?')) st.value = st.value.filter((_, j) => j !== i); }
  function exportMd() {
    const md = [`# ${title}`, '', ...st.value.flatMap((en) => [`## ${new Date(en.at).toLocaleString()} · intensity ${en.intensity}/10`, '', ...fields.map((f) => `- **${f.label}** ${en[f.key] || '—'}`), ''])].join('\n');
    downloadText(`${id}.md`, md);
  }
  // simple pattern view: most common words in "before"
  const patterns = $derived.by(() => {
    const counts: Record<string, number> = {};
    for (const en of st.value) for (const w of String(en.before ?? '').toLowerCase().match(/[a-z']{4,}/g) ?? []) counts[w] = (counts[w] ?? 0) + 1;
    return Object.entries(counts).filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]).slice(0, 6);
  });
  const hue = (n: number) => (n >= 7 ? 'var(--hyper)' : n >= 4 ? 'var(--warm)' : 'var(--green)');
</script>

<Shell kind="practice" anchor={id} {title} hint="Log it after the wave has passed, not during. Over a few entries, patterns start to show up." private>
  {#snippet tools()}
    <button class="btn small" onclick={exportMd} disabled={!st.value.length}>{@html icon('download', 14)} Save file</button>
  {/snippet}
  {#if !open}
    <button class="btn primary small" onclick={() => (open = true)}>{@html icon('plus', 14)} New entry</button>
  {:else}
    <form class="form" onsubmit={save}>
      {#each fields as f}
        <label><span>{f.label}</span><input bind:value={form[f.key]} placeholder={f.ph} /></label>
      {/each}
      <label><span>How strong was it? <b style="color:{hue(intensity)}">{intensity}/10</b></span>
        <input type="range" min="0" max="10" bind:value={intensity} class="range" /></label>
      <div class="row"><button type="button" class="btn small ghost" onclick={() => (open = false)}>Cancel</button><button class="btn small primary" type="submit">Save entry</button></div>
    </form>
  {/if}

  {#if st.value.length}
    <div class="timeline" aria-label="Intensity of recent entries">
      {#each [...st.value].reverse().slice(-24) as en}
        <i style="height:{10 + en.intensity * 6}px;background:{hue(en.intensity)}" title="{new Date(en.at).toLocaleDateString()}: {en.intensity}/10"></i>
      {/each}
    </div>
    {#if patterns.length}
      <p class="small">Showing up more than once: {#each patterns as [w, c]}<span class="chip">{w} ×{c}</span> {/each}</p>
    {/if}
    <ul class="entries">
      {#each st.value as en, i}
        <li style="--c:{hue(en.intensity)}">
          <div class="eh"><b>{new Date(en.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</b><span>{en.intensity}/10</span><button aria-label="Delete entry" onclick={() => del(i)}>{@html icon('x', 13)}</button></div>
          <dl>{#each fields as f}{#if en[f.key]}<dt>{f.label}</dt><dd>{en[f.key]}</dd>{/if}{/each}</dl>
        </li>
      {/each}
    </ul>
  {/if}
</Shell>

<style>
  .form { display: grid; gap: 10px; }
  .form label { display: grid; gap: 4px; font-size: 0.9rem; }
  .range { padding: 0; accent-color: var(--brass); border: 0; background: none; }
  .row { display: flex; justify-content: flex-end; gap: 8px; }
  .timeline { display: flex; align-items: flex-end; gap: 4px; height: 80px; margin: 14px 0 8px; padding: 6px; border-bottom: 1px solid var(--line); }
  .timeline i { flex: 1; max-width: 18px; border-radius: 4px 4px 0 0; opacity: 0.85; }
  .small { font-size: 0.85rem; color: var(--muted); }
  .entries { list-style: none; padding: 0; margin: 10px 0 0; display: grid; gap: 8px; max-height: 420px; overflow: auto; }
  .entries li { border-left: 3px solid var(--c); background: rgba(0, 0, 0, 0.15); border-radius: 0 10px 10px 0; padding: 10px 12px; }
  .eh { display: flex; gap: 10px; align-items: center; font-size: 0.88rem; }
  .eh span { color: var(--c); font-weight: 700; }
  .eh button { margin-left: auto; background: none; border: 0; color: var(--muted); cursor: pointer; display: flex; }
  dl { margin: 6px 0 0; display: grid; grid-template-columns: auto 1fr; gap: 2px 10px; font-size: 0.86rem; }
  dt { color: var(--faint); }
  dd { margin: 0; }
  @media (max-width: 560px) { dl { grid-template-columns: 1fr; } dd { margin-bottom: 4px; } }
</style>
