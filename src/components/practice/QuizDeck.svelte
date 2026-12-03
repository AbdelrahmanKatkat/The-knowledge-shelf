<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';

  /** A short quiz, one question at a time. Answers and your best score stay on this device. */
  let {
    id,
    title = 'Quick quiz',
    hint = 'Pick the best answer. You see why straight away.',
    questions,
  }: { id: string; title?: string; hint?: string; questions: { q: string; options: string[]; answer: number; why: string }[] } = $props();

  const st = new Persisted<{ answers: (number | null)[]; best: number }>(`practice:${id}`, { answers: [], best: 0 });
  const ans = $derived(questions.map((_, i) => st.value.answers?.[i] ?? null));
  const idx = $derived(ans.findIndex((a) => a === null));
  let shown = $state<number | null>(null);
  const cur = $derived(shown !== null ? shown : idx);
  const score = $derived(ans.filter((a, i) => a === questions[i].answer).length);
  const answered = $derived(ans.filter((a) => a !== null).length);
  const finished = $derived(idx === -1 && shown === null);

  function choose(o: number) {
    if (idx === -1 || shown !== null) return;
    const a = [...ans];
    a[idx] = o;
    st.value.answers = a;
    shown = idx;
    if (a.every((x) => x !== null)) {
      const s = a.filter((x, i) => x === questions[i].answer).length;
      if (s > (st.value.best ?? 0)) st.value.best = s;
    }
  }
  function restart() { st.value.answers = []; shown = null; }
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  {#snippet tools()}
    <button class="btn small" onclick={restart}>Restart</button>
  {/snippet}
  <div class="qd-meter"><div class="bar"><i style="width:{(answered / questions.length) * 100}%"></i></div><span>{answered} of {questions.length}{st.value.best ? ` · best ${st.value.best}/${questions.length}` : ''}</span></div>

  {#if !finished}
    {@const q = questions[cur]}
    <p class="qd-q" id="{id}-q">{q.q}</p>
    <div class="qd-opts" role="group" aria-labelledby="{id}-q">
      {#each q.options as o, i}
        <button class="qd-o" class:right={shown !== null && i === q.answer} class:wrong={shown !== null && ans[cur] === i && i !== q.answer} disabled={shown !== null} onclick={() => choose(i)}>
          <span class="qd-l" aria-hidden="true">{String.fromCharCode(65 + i)}</span>{o}
        </button>
      {/each}
    </div>
    <div aria-live="polite" class="qd-fb">
      {#if shown !== null}
        <p class:ok={ans[cur] === q.answer} class:no={ans[cur] !== q.answer}>{ans[cur] === q.answer ? 'Correct.' : 'Not this time.'} {q.why}</p>
        <button class="btn small" onclick={() => (shown = null)}>{idx === -1 ? 'See my score' : 'Next question'}</button>
      {/if}
    </div>
  {:else}
    <div aria-live="polite">
      <p class="qd-score">You scored {score} of {questions.length}.</p>
      <p class="muted">Best so far: {st.value.best} of {questions.length}.</p>
      <button class="btn small" onclick={restart}>Try again</button>
    </div>
  {/if}
</Shell>

<style>
  .qd-meter { display: flex; align-items: center; gap: 10px; font-size: 0.85rem; color: var(--muted); margin-bottom: 12px; }
  .qd-meter .bar { flex: 1; }
  .qd-q { font-family: var(--font-display); font-size: 1.2rem; margin: 0 0 12px; }
  .qd-opts { display: grid; gap: 8px; }
  .qd-o { display: flex; gap: 10px; align-items: flex-start; text-align: left; padding: 10px 12px; border: 1px solid var(--line); border-radius: 10px; background: rgba(0, 0, 0, 0.18); color: var(--text); font: inherit; cursor: pointer; }
  .qd-o:hover:not(:disabled) { border-color: var(--line-strong); background: rgba(255, 255, 255, 0.06); }
  .qd-o:focus-visible { outline: 2px solid var(--brass-2); }
  .qd-o:disabled { cursor: default; }
  .qd-l { flex: none; width: 22px; height: 22px; border-radius: 50%; border: 1px solid var(--line-strong); display: grid; place-items: center; font-size: 0.78rem; color: var(--muted); }
  .qd-o.right { border-color: var(--green); background: rgba(134, 211, 148, 0.1); }
  .qd-o.wrong { border-color: var(--warm); background: rgba(255, 150, 90, 0.08); }
  .qd-fb { min-height: 24px; margin-top: 12px; display: grid; gap: 8px; justify-items: start; }
  .qd-fb p { margin: 0; font-family: var(--font-display); font-style: italic; }
  .ok { color: var(--green); } .no { color: var(--warm); }
  .qd-score { font-family: var(--font-display); font-size: 1.3rem; color: var(--brass-2); margin: 0 0 6px; }
</style>
