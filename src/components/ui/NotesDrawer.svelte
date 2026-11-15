<script lang="ts">
  import { onMount } from 'svelte';
  import { activeSink, notesToMarkdown, type Note } from '../../lib/notes';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  let { book, bookTitle, chapter, chapterTitle }: { book: string; bookTitle: string; chapter: string; chapterTitle: string } = $props();

  let open = $state(false);
  let notes = $state<Note[]>([]);
  let text = $state('');
  let quote = $state('');
  let sel = $state('');
  let ta: HTMLTextAreaElement | undefined = $state();

  const refresh = () => (notes = activeSink.list(book).sort((a, b) => b.at - a.at));
  onMount(() => {
    refresh();
    if (location.hash === '#notes') open = true;
    const onSel = () => {
      const s = getSelection()?.toString().trim() ?? '';
      const inProse = getSelection()?.anchorNode?.parentElement?.closest('.prose');
      sel = inProse && s.length > 3 ? s.slice(0, 600) : '';
    };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  });

  function quoteSelection() {
    quote = sel; open = true;
    setTimeout(() => ta?.focus(), 50);
  }
  function add(e: Event) {
    e.preventDefault();
    if (!text.trim() && !quote) return;
    activeSink.add({ book, chapter, chapterTitle, quote: quote || undefined, text: text.trim() });
    text = ''; quote = '';
    refresh();
  }
  function remove(id: string) { activeSink.remove(id); refresh(); }
  let sending = $state(false);
  let sent = $state(false);
  async function sendAll() {
    if (!activeSink.send || !confirm('Send these notes to the site owner by email?')) return;
    sending = true;
    try { await activeSink.send(notes); sent = true; } catch { alert('Could not send right now. Your notes are still saved here.'); }
    sending = false;
  }
  const here = $derived(notes.filter((n) => n.chapter === chapter));
  const elsewhere = $derived(notes.filter((n) => n.chapter !== chapter));
</script>

{#if sel && !open}
  <button class="quote-btn no-print" onclick={quoteSelection}>{@html icon('note', 16)} Note this</button>
{/if}
<button class="notes-fab no-print" onclick={() => (open = !open)} aria-expanded={open}>
  {@html icon('note', 18)} Notes {#if notes.length}<span class="n">{notes.length}</span>{/if}
</button>

{#if open}
  <aside class="drawer no-print" aria-label="Your notes">
    <div class="dh">
      <h3>{@html icon('note', 20)} My notes</h3>
      <button class="icon-btn" onclick={() => (open = false)} aria-label="Close notes">{@html icon('x', 16)}</button>
    </div>
    <form onsubmit={add}>
      {#if quote}<blockquote>{quote}<button type="button" onclick={() => (quote = '')} aria-label="Remove quote">{@html icon('x', 12)}</button></blockquote>{/if}
      <textarea bind:this={ta} bind:value={text} rows="4" placeholder="What clicked? What do you want to remember? (Select text in the chapter to quote it.)"></textarea>
      <button class="btn small primary" type="submit">Save note</button>
    </form>

    <div class="list">
      {#if here.length}<h4>This chapter</h4>{/if}
      {#each here as n (n.id)}
        <article>
          {#if n.quote}<q>{n.quote}</q>{/if}
          {#if n.text}<p>{n.text}</p>{/if}
          <footer><span>{new Date(n.at).toLocaleDateString()}</span><button onclick={() => remove(n.id)} aria-label="Delete note">{@html icon('x', 12)}</button></footer>
        </article>
      {/each}
      {#if elsewhere.length}<h4>Other chapters</h4>{/if}
      {#each elsewhere as n (n.id)}
        <article class="dim">
          <small>{n.chapterTitle}</small>
          {#if n.quote}<q>{n.quote}</q>{/if}
          {#if n.text}<p>{n.text}</p>{/if}
        </article>
      {/each}
      {#if !notes.length}<p class="muted">No notes yet.</p>{/if}
    </div>

    <div class="df">
      <button class="btn small" disabled={!notes.length} onclick={() => downloadText(`${book}-notes.md`, notesToMarkdown(notes, bookTitle))}>{@html icon('download', 14)} Export</button>
      {#if activeSink.canSend}
        <button class="btn small" disabled={!notes.length || sending} onclick={sendAll}>{sent ? 'Sent ✓' : sending ? 'Sending…' : 'Send to the shelf'}</button>
      {:else}
        <button class="btn small" disabled title="Sending notes by email is coming soon">Send (soon)</button>
      {/if}
    </div>
    <p class="private">{@html icon('shield', 13)} Notes stay in this browser.</p>
  </aside>
{/if}

<style>
  .notes-fab { position: fixed; right: 20px; bottom: 20px; z-index: 40; display: flex; align-items: center; gap: 8px; padding: 11px 16px; border-radius: 999px; border: 1px solid var(--line-strong); background: var(--panel-3); color: var(--text); font-weight: 600; cursor: pointer; box-shadow: var(--shadow); }
  .notes-fab:hover { border-color: var(--brass); }
  .n { background: var(--brass); color: var(--ink); border-radius: 99px; padding: 0 7px; font-size: 0.78rem; }
  .quote-btn { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); z-index: 41; display: flex; align-items: center; gap: 6px; padding: 9px 14px; border-radius: 999px; border: 0; background: var(--cream); color: var(--ink); font-weight: 600; cursor: pointer; box-shadow: var(--shadow); animation: up 0.25s ease; }
  .drawer { position: fixed; right: 16px; bottom: 76px; top: 86px; width: min(380px, calc(100vw - 32px)); z-index: 45; background: var(--panel); border: 1px solid var(--line-strong); border-radius: var(--radius); box-shadow: var(--shadow); display: flex; flex-direction: column; padding: 14px; gap: 10px; animation: up 0.25s ease; }
  .dh { display: flex; justify-content: space-between; align-items: center; }
  .dh h3 { display: flex; gap: 8px; align-items: center; margin: 0; }
  form { display: grid; gap: 8px; }
  blockquote { position: relative; margin: 0; padding: 6px 26px 6px 10px; border-left: 3px solid var(--brass); font-style: italic; font-size: 0.88rem; color: var(--muted); max-height: 90px; overflow: auto; }
  blockquote button { position: absolute; right: 4px; top: 4px; background: none; border: 0; color: var(--muted); cursor: pointer; }
  .list { flex: 1; overflow: auto; display: grid; gap: 8px; align-content: start; }
  h4 { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--faint); margin: 6px 0 0; font-family: var(--font-body); }
  article { padding: 10px; border-radius: 10px; background: rgba(0, 0, 0, 0.18); font-size: 0.9rem; }
  article.dim { opacity: 0.75; }
  article small { color: var(--brass); }
  q { display: block; font-style: italic; color: var(--muted); margin-bottom: 4px; }
  article p { margin: 0; white-space: pre-wrap; }
  article footer { display: flex; justify-content: space-between; color: var(--faint); font-size: 0.75rem; margin-top: 6px; }
  article footer button { background: none; border: 0; color: var(--faint); cursor: pointer; }
  .df { display: flex; gap: 8px; }
  .private { font-size: 0.75rem; color: var(--faint); margin: 0; display: flex; gap: 6px; align-items: center; }
  @keyframes up { from { opacity: 0; transform: translateY(10px); } }
  .quote-btn { animation-name: none; }
</style>
