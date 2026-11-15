<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';

  let {
    id,
    title,
    hint = 'Tick what feels true. This is a mirror, not a test.',
    items,
    reflect = '',
    result,
  }: {
    id: string; title: string; hint?: string; items: string[];
    /** optional prompt for a short reflection under the list */ reflect?: string;
    /** optional messages by how many are ticked: [{min, text}] (highest matching min wins) */
    result?: { min: number; text: string }[];
  } = $props();

  const st = new Persisted<{ checked: boolean[]; note: string }>(`practice:${id}`, { checked: [], note: '' });
  const n = $derived(st.value.checked.filter(Boolean).length);
  const msg = $derived(result ? [...result].sort((a, b) => b.min - a.min).find((r) => n >= r.min)?.text : '');
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  <ul class="list">
    {#each items as it, i}
      <li>
        <label class:on={st.value.checked[i]}>
          <input type="checkbox" bind:checked={st.value.checked[i]} />
          <span class="box" aria-hidden="true"></span>
          <span>{it}</span>
        </label>
      </li>
    {/each}
  </ul>
  <div class="meter"><div class="bar"><i style="width:{(n / items.length) * 100}%"></i></div><span>{n} of {items.length}</span></div>
  {#if msg}<p class="msg">{msg}</p>{/if}
  {#if reflect}
    <label class="ref"><span>{reflect}</span><textarea bind:value={st.value.note} rows="3"></textarea></label>
  {/if}
</Shell>

<style>
  .list { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
  label { display: flex; align-items: flex-start; gap: 10px; padding: 9px 12px; border: 1px solid var(--line); border-radius: 10px; cursor: pointer; transition: all 0.2s; }
  label.on { border-color: var(--green); background: rgba(134, 211, 148, 0.08); }
  input[type='checkbox'] { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .box { flex: none; width: 20px; height: 20px; border-radius: 6px; border: 1.5px solid var(--line-strong); margin-top: 2px; display: grid; place-items: center; transition: all 0.2s; }
  .on .box { background: var(--green); border-color: var(--green); }
  .on .box::after { content: ''; width: 5px; height: 10px; border: solid var(--ink); border-width: 0 2px 2px 0; transform: rotate(45deg) translate(-1px, -1px); }
  label:has(input:focus-visible) { outline: 2px solid var(--brass-2); }
  .meter { display: flex; align-items: center; gap: 10px; margin-top: 12px; font-size: 0.85rem; color: var(--muted); }
  .meter .bar { flex: 1; }
  .msg { margin: 10px 0 0; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
  .ref { display: grid; gap: 6px; margin-top: 12px; cursor: auto; border: 0; padding: 0; font-size: 0.92rem; }
</style>
