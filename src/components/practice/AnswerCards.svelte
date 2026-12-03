<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  /** Interview trainer: write your own answer first, then reveal a model answer and rate yourself. Stays on this device. */
  let {
    id,
    title = 'Interview answer cards',
    hint = 'Write your answer before you peek. Then compare it with the model answer and rate yourself honestly.',
    cards,
  }: { id: string; title?: string; hint?: string; cards: { q: string; model: string; hint?: string }[] } = $props();

  type Rate = 'got' | 'again';
  const st = new Persisted<{ mine: string[]; rate: (Rate | null)[]; revealed: boolean[] }>(`practice:${id}`, { mine: [], rate: [], revealed: [] });
  let pos = $state(0);
  let onlyAgain = $state(false);

  const list = $derived(cards.map((_, i) => i).filter((i) => !onlyAgain || st.value.rate?.[i] === 'again'));
  const at = $derived(Math.min(pos, Math.max(list.length - 1, 0)));
  const i = $derived(list[at] ?? -1);
  const card = $derived(i >= 0 ? cards[i] : null);
  const got = $derived(cards.filter((_, k) => st.value.rate?.[k] === 'got').length);
  const again = $derived(cards.filter((_, k) => st.value.rate?.[k] === 'again').length);

  function setMine(v: string) { const m = [...(st.value.mine ?? [])]; m[i] = v; st.value.mine = m; }
  function reveal() { const r = [...(st.value.revealed ?? [])]; r[i] = true; st.value.revealed = r; }
  function rate(v: Rate) { const r = [...(st.value.rate ?? [])]; r[i] = v; st.value.rate = r; if (at < list.length - 1 && !onlyAgain) pos = at + 1; }
  function go(d: number) { pos = Math.min(Math.max(at + d, 0), list.length - 1); }
  const md = $derived(`# My interview answers\n\n` + cards.map((c, k) => `## ${c.q}\n\nMy answer: ${st.value.mine?.[k]?.trim() || '(not written yet)'}\n\nSelf-rating: ${st.value.rate?.[k] === 'got' ? 'got it' : st.value.rate?.[k] === 'again' ? 'practise again' : 'not rated'}\n`).join('\n'));
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  {#snippet tools()}
    <button class="btn small" onclick={() => downloadText('interview-answers.md', md)}>{@html icon('download', 14)} Save file</button>
  {/snippet}
  <div class="ac-meter"><div class="bar"><i style="width:{((got + again) / cards.length) * 100}%"></i></div><span>{got} got it · {again} to practise · {cards.length} cards</span></div>
  <label class="ac-filter"><input type="checkbox" bind:checked={onlyAgain} onchange={() => (pos = 0)} /> Only show “Practise again”</label>

  {#if card}
    <p class="ac-count">Card {at + 1} of {list.length}</p>
    <p class="ac-q">{card.q}</p>
    {#if card.hint}<p class="muted ac-hint">Hint: {card.hint}</p>{/if}
    <div class="ac-cols" class:two={st.value.revealed?.[i]}>
      <label class="ac-mine"><span>Your answer</span>
        <textarea rows="6" value={st.value.mine?.[i] ?? ''} oninput={(e) => setMine(e.currentTarget.value)} placeholder="Say it in your own words first"></textarea>
      </label>
      {#if st.value.revealed?.[i]}
        <div class="ac-model" aria-live="polite"><span>Model answer</span><p>{card.model}</p></div>
      {/if}
    </div>
    {#if !st.value.revealed?.[i]}
      <button class="btn small" onclick={reveal}>Reveal the model answer</button>
    {:else}
      <div class="ac-rate">
        <button class="btn small" class:sel={st.value.rate?.[i] === 'got'} onclick={() => rate('got')}>Got it</button>
        <button class="btn small" class:sel={st.value.rate?.[i] === 'again'} onclick={() => rate('again')}>Practise again</button>
      </div>
    {/if}
    <div class="ac-nav">
      <button class="btn small" onclick={() => go(-1)} disabled={at === 0}>Previous</button>
      <button class="btn small" onclick={() => go(1)} disabled={at >= list.length - 1}>Next</button>
    </div>
  {:else}
    <p class="muted" aria-live="polite">Nothing marked “Practise again” yet.</p>
  {/if}
</Shell>

<style>
  .ac-meter { display: flex; align-items: center; gap: 10px; font-size: 0.85rem; color: var(--muted); margin-bottom: 8px; }
  .ac-meter .bar { flex: 1; }
  .ac-filter input { width: auto; flex: none; margin: 0; }
  .ac-filter { justify-content: flex-start; width: auto; padding: 0; border: 0; display: flex; gap: 8px; align-items: center; font-size: 0.88rem; color: var(--muted); margin-bottom: 10px; accent-color: var(--green); }
  .ac-count { margin: 0; font-size: 0.8rem; color: var(--faint); }
  .ac-q { font-family: var(--font-display); font-size: 1.25rem; margin: 4px 0 8px; }
  .ac-hint { margin: 0 0 8px; font-size: 0.88rem; }
  .ac-cols { display: grid; grid-template-columns: 1fr; gap: 12px; margin-bottom: 10px; }
  .ac-cols.two { grid-template-columns: 1fr 1fr; }
  .ac-mine, .ac-model { display: grid; gap: 6px; align-content: start; font-size: 0.92rem; }
  .ac-mine > span, .ac-model > span { color: var(--brass-2); font-weight: 600; }
  .ac-model { padding: 10px 12px; border: 1px solid var(--line-strong); border-radius: 10px; background: rgba(0, 0, 0, 0.2); }
  .ac-model p { margin: 0; }
  .ac-rate, .ac-nav { display: flex; gap: 8px; flex-wrap: wrap; }
  .ac-nav { margin-top: 12px; }
  .sel { border-color: var(--green); background: rgba(134, 211, 148, 0.12); }
  @media (max-width: 760px) { .ac-cols.two { grid-template-columns: 1fr; } }
</style>
