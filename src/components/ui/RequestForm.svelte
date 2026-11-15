<script lang="ts">
  import { Persisted } from '../../lib/persisted.svelte';
  import { FORM_ENDPOINT, sendForm } from '../../data/site';
  import { icon } from '../../data/icons';

  type Req = { at: number; title: string; author: string; why: string; sent: boolean };
  const list = new Persisted<Req[]>('requests', []);
  let f = $state({ title: '', author: '', why: '', name: '', email: '' });
  let status = $state<'' | 'sending' | 'saved' | 'sent' | 'error'>('');
  const canSend = !!FORM_ENDPOINT;

  async function submit(e: Event) {
    e.preventDefault();
    if (!f.title.trim()) return;
    let sent = false;
    if (canSend) {
      status = 'sending';
      try {
        await sendForm(`Book request: ${f.title}`, { book: f.title, author: f.author, why: f.why, name: f.name, email: f.email });
        sent = true;
      } catch { status = 'error'; }
    }
    list.value = [{ at: Date.now(), title: f.title.trim(), author: f.author.trim(), why: f.why.trim(), sent }, ...list.value];
    status = sent ? 'sent' : status === 'error' ? 'error' : 'saved';
    f = { title: '', author: '', why: '', name: f.name, email: f.email };
  }
</script>

<form class="panel form" onsubmit={submit}>
  <label><span>Book title *</span><input required bind:value={f.title} placeholder="e.g. The Body Keeps the Score" /></label>
  <label><span>Author</span><input bind:value={f.author} /></label>
  <label><span>What would you like to understand or practise from it?</span><textarea rows="3" bind:value={f.why}></textarea></label>
  {#if canSend}
    <div class="two">
      <label><span>Your name (optional)</span><input bind:value={f.name} /></label>
      <label><span>Email for a reply (optional)</span><input type="email" bind:value={f.email} /></label>
    </div>
  {/if}
  <div class="row">
    <button class="btn primary" type="submit" disabled={status === 'sending'}>{@html icon('heart', 16)} {canSend ? 'Send request' : 'Save request'}</button>
    <span class="st" aria-live="polite">
      {#if status === 'sent'}Sent, thank you.{:else if status === 'saved'}Saved in this browser. Sending by email is coming soon.{:else if status === 'error'}Couldn't send right now; saved here instead.{:else if status === 'sending'}Sending…{/if}
    </span>
  </div>
</form>

{#if list.value.length}
  <h2 class="h">Your requests</h2>
  <ul class="reqs">
    {#each list.value as r}
      <li class="panel"><b>{r.title}</b>{#if r.author}<span class="muted"> · {r.author}</span>{/if}
        <small>{new Date(r.at).toLocaleDateString()} · {r.sent ? 'sent' : 'saved locally'}</small>
        {#if r.why}<p>{r.why}</p>{/if}</li>
    {/each}
  </ul>
{/if}

<style>
  .form { padding: 20px; display: grid; gap: 14px; max-width: 720px; }
  label { display: grid; gap: 6px; font-size: 0.92rem; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .row { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
  .st { color: var(--muted); font-size: 0.9rem; }
  .h { margin-top: 32px; font-size: 1.3rem; }
  .reqs { list-style: none; padding: 0; display: grid; gap: 8px; max-width: 720px; }
  .reqs li { padding: 12px 14px; display: grid; gap: 2px; }
  .reqs small { color: var(--faint); }
  .reqs p { margin: 4px 0 0; font-size: 0.9rem; color: var(--muted); }
  @media (max-width: 600px) { .two { grid-template-columns: 1fr; } }
</style>
