<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  /** Build a user story with acceptance scenarios and check it against INVEST. Stays on this device. */
  let {
    id,
    title = 'Build a user story',
    hint = 'Fill in the three parts, add a scenario or two, then check the story against INVEST.',
  }: { id: string; title?: string; hint?: string } = $props();

  const INVEST = [
    { k: 'I', n: 'Independent', h: 'Can it be built and delivered without waiting for another story?' },
    { k: 'N', n: 'Negotiable', h: 'Is it a conversation about the need, not a fixed contract for the solution?' },
    { k: 'V', n: 'Valuable', h: 'Would the user or the business notice if it shipped?' },
    { k: 'E', n: 'Estimable', h: 'Does the team understand it well enough to size it?' },
    { k: 'S', n: 'Small', h: 'Does it fit inside one iteration?' },
    { k: 'T', n: 'Testable', h: 'Could someone tell clearly whether it is done?' },
  ];
  type Sc = { given: string; when: string; then: string };
  const blank = (): Sc => ({ given: '', when: '', then: '' });
  const st = new Persisted<{ who: string; want: string; why: string; sc: Sc[]; inv: boolean[] }>(`practice:${id}`, { who: '', want: '', why: '', sc: [blank()], inv: [] });
  const v = $derived(st.value);
  const ticked = $derived(INVEST.filter((_, i) => v.inv?.[i]).length);
  const scs = $derived((v.sc?.length ? v.sc : [blank()]).slice(0, 3));
  const verdict = $derived(!v.who || !v.want || !v.why ? 'Fill all three parts to read it as a story.' : ticked === 6 ? 'All six checks pass: this story is ready to refine with the team.' : `${6 - ticked} INVEST check${6 - ticked === 1 ? '' : 's'} still open. Fix the story, then tick.`);
  const md = $derived(`# User story\n\nAs a ${v.who || '...'}, I want ${v.want || '...'}, so that ${v.why || '...'}.\n\n## Acceptance scenarios\n\n` + scs.map((s, i) => `Scenario ${i + 1}\n- Given ${s.given || '...'}\n- When ${s.when || '...'}\n- Then ${s.then || '...'}\n`).join('\n') + `\n## INVEST check\n\n` + INVEST.map((x, i) => `- [${v.inv?.[i] ? 'x' : ' '}] ${x.n}`).join('\n') + '\n');

  function setSc(i: number, f: keyof Sc, val: string) { const a = scs.map((s) => ({ ...s })); a[i][f] = val; st.value.sc = a; }
  function addSc() { if (scs.length < 3) st.value.sc = [...scs, blank()]; }
  function tick(i: number, on: boolean) { const a = INVEST.map((_, k) => !!v.inv?.[k]); a[i] = on; st.value.inv = a; }
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  {#snippet tools()}
    <button class="btn small" onclick={() => downloadText('user-story.md', md)}>{@html icon('download', 14)} Save file</button>
  {/snippet}
  <div class="sb-grid">
    <div class="sb-form">
      <label><span>As a …</span><input type="text" bind:value={st.value.who} placeholder="type of user" /></label>
      <label><span>I want …</span><input type="text" bind:value={st.value.want} placeholder="what they need to do" /></label>
      <label><span>so that …</span><input type="text" bind:value={st.value.why} placeholder="the benefit they get" /></label>
      {#each scs as s, i}
        <fieldset><legend>Scenario {i + 1}</legend>
          <label><span>Given</span><input type="text" value={s.given} oninput={(e) => setSc(i, 'given', e.currentTarget.value)} /></label>
          <label><span>When</span><input type="text" value={s.when} oninput={(e) => setSc(i, 'when', e.currentTarget.value)} /></label>
          <label><span>Then</span><input type="text" value={s.then} oninput={(e) => setSc(i, 'then', e.currentTarget.value)} /></label>
        </fieldset>
      {/each}
      {#if scs.length < 3}<button class="btn small" onclick={addSc}>Add a scenario</button>{/if}
    </div>

    <div>
      <div class="sb-card" aria-label="Story preview">
        <p class="sb-story">As a <b>{v.who || '…'}</b>, I want <b>{v.want || '…'}</b>, so that <b>{v.why || '…'}</b>.</p>
        {#each scs as s, i}
          {#if s.given || s.when || s.then}
            <p class="sb-sc"><em>Scenario {i + 1}</em> Given {s.given || '…'}, when {s.when || '…'}, then {s.then || '…'}.</p>
          {/if}
        {/each}
      </div>
      <h4 class="sb-h">INVEST check · {ticked} of 6</h4>
      <ul class="sb-inv">
        {#each INVEST as x, i}
          <li><label><input type="checkbox" checked={!!v.inv?.[i]} onchange={(e) => tick(i, e.currentTarget.checked)} /><span><b>{x.k}</b> {x.n}<small>{x.h}</small></span></label></li>
        {/each}
      </ul>
      <p class="sb-verdict" aria-live="polite">{verdict}</p>
    </div>
  </div>
</Shell>

<style>
  .sb-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  .sb-form { display: grid; gap: 8px; align-content: start; }
  label { display: grid; gap: 4px; font-size: 0.9rem; }
  label > span { color: var(--muted); }
  fieldset { border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px 10px; margin: 0; display: grid; gap: 6px; }
  legend { color: var(--brass-2); font-weight: 600; padding: 0 6px; }
  .sb-card { padding: 14px 16px; border: 1px solid var(--line-strong); border-radius: 12px; background: rgba(0, 0, 0, 0.2); }
  .sb-story { font-family: var(--font-display); font-size: 1.15rem; margin: 0; }
  .sb-story b { color: var(--brass-2); font-weight: 600; }
  .sb-sc { margin: 10px 0 0; font-size: 0.9rem; color: var(--muted); }
  .sb-sc em { color: var(--green); font-style: normal; margin-right: 6px; }
  .sb-h { margin: 14px 0 6px; color: var(--brass-2); }
  .sb-inv { list-style: none; padding: 0; margin: 0; display: grid; gap: 4px; }
  .sb-inv label { display: flex; gap: 10px; align-items: flex-start; padding: 6px 10px; border: 1px solid var(--line); border-radius: 8px; cursor: pointer; }
  .sb-inv label:has(input:checked) { border-color: var(--green); background: rgba(134, 211, 148, 0.08); }
  .sb-inv label:has(input:focus-visible) { outline: 2px solid var(--brass-2); }
  .sb-inv input { accent-color: var(--green); margin-top: 4px; }
  .sb-inv small { display: block; color: var(--muted); font-size: 0.8rem; }
  .sb-inv b { color: var(--brass-2); margin-right: 4px; }
  .sb-verdict { margin: 10px 0 0; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
  @media (max-width: 760px) { .sb-grid { grid-template-columns: 1fr; } }
</style>
