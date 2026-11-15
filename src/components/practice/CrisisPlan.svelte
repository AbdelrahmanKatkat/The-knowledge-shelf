<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  let { id = 'crisis-plan', title = 'My crisis plan' }: { id?: string; title?: string } = $props();

  const SECTIONS = [
    { key: 'signs', label: 'My warning signs', help: 'Thoughts, feelings, body signals or behaviours that tell me I am heading into crisis.', ph: 'e.g. I stop replying to messages' },
    { key: 'self', label: 'Things I can do on my own', help: 'Grounding, soothing, distraction: what has helped before.', ph: 'e.g. cold water on my face, box breathing' },
    { key: 'places', label: 'People and places that help me feel safer', help: 'Somewhere to go, someone to be around, even without talking.', ph: 'e.g. walk to the park, sit with my sister' },
    { key: 'people', label: 'People I can ask for help', help: 'Name and how to reach them.', ph: 'e.g. Sam · 07…' },
    { key: 'pros', label: 'Professionals and crisis lines', help: 'Therapist, GP, local crisis line, emergency number.', ph: 'e.g. local crisis line number' },
    { key: 'safe', label: 'Making my space safer', help: 'Things I can put away or ask someone to hold for now.', ph: '' },
    { key: 'reasons', label: 'Reasons to stay / what matters to me', help: 'People, pets, plans, small things.', ph: 'e.g. my dog, seeing the sea again' },
  ];
  const st = new Persisted<Record<string, string[]>>(`practice:${id}`, {});
  let drafts = $state<Record<string, string>>({});

  function add(k: string) {
    const t = (drafts[k] ?? '').trim();
    if (!t) return;
    st.value = { ...st.value, [k]: [...(st.value[k] ?? []), t] };
    drafts[k] = '';
  }
  function del(k: string, i: number) { st.value = { ...st.value, [k]: (st.value[k] ?? []).filter((_, j) => j !== i) }; }
  function exportMd() {
    const md = [`# ${title}`, '', ...SECTIONS.flatMap((s) => [`## ${s.label}`, '', ...(st.value[s.key] ?? ['_(empty)_']).map((x) => `- ${x}`), ''])].join('\n');
    downloadText(`${id}.md`, md);
  }
</script>

<Shell kind="practice" anchor={id} {title} hint="Fill this in on a calmer day, so a harder day doesn't have to think. Keep it somewhere you can find it: print it or save the file to your phone." private>
  {#snippet tools()}
    <button class="btn small" onclick={exportMd}>{@html icon('download', 14)} Save file</button>
    <button class="btn small" onclick={() => print()}>{@html icon('printer', 14)} Print</button>
  {/snippet}
  <ol class="steps">
    {#each SECTIONS as s, i}
      <li>
        <span class="n">{i + 1}</span>
        <div class="body">
          <h5>{s.label}</h5>
          <p class="muted small">{s.help}</p>
          {#if st.value[s.key]?.length}
            <ul>{#each st.value[s.key] as x, j}<li><span>{x}</span><button class="no-print" aria-label="Remove" onclick={() => del(s.key, j)}>{@html icon('x', 13)}</button></li>{/each}</ul>
          {/if}
          <form class="add no-print" onsubmit={(e) => { e.preventDefault(); add(s.key); }}>
            <input bind:value={drafts[s.key]} placeholder={s.ph || 'Add…'} aria-label="Add to {s.label}" />
            <button class="btn small" type="submit">{@html icon('plus', 14)}</button>
          </form>
        </div>
      </li>
    {/each}
  </ol>
  <p class="sos">If you are in immediate danger, call your local emergency number now.</p>
</Shell>

<style>
  .steps { list-style: none; padding: 0; margin: 0; display: grid; gap: 14px; counter-reset: s; }
  .steps > li { display: grid; grid-template-columns: 34px 1fr; gap: 12px; }
  .n { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; border: 1.5px solid var(--green); color: var(--green); font-weight: 700; }
  h5 { margin: 3px 0 2px; font: 600 1.05rem var(--font-display); }
  .small { font-size: 0.84rem; margin: 0 0 8px; }
  ul { list-style: none; padding: 0; margin: 0 0 8px; display: grid; gap: 4px; }
  ul li { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 6px 10px; background: rgba(0, 0, 0, 0.18); border-radius: 8px; }
  ul button { background: none; border: 0; color: var(--muted); cursor: pointer; display: flex; }
  .add { display: flex; gap: 6px; }
  .sos { margin: 16px 0 0; padding: 10px 12px; border-radius: 10px; background: rgba(232, 131, 95, 0.12); border: 1px solid rgba(232, 131, 95, 0.4); font-size: 0.9rem; }
</style>
