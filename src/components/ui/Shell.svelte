<script lang="ts">
  import type { Snippet } from 'svelte';
  import { icon } from '../../data/icons';
  let {
    kind = 'visual',
    title,
    hint = '',
    tools,
    children,
    private: isPrivate = false,
    anchor,
  }: { anchor?: string; kind?: 'visual' | 'practice'; title: string; hint?: string; tools?: Snippet; children: Snippet; private?: boolean } = $props();
</script>

<figure id={anchor} class="block shell" class:is-practice={kind === 'practice'}>
  <div class="block-head">
    <span class="block-kind" class:practice={kind === 'practice'}>{kind === 'practice' ? 'Practice' : 'See it'}</span>
    <h4>{title}</h4>
    {#if tools}<div class="block-tools no-print">{@render tools()}</div>{/if}
  </div>
  {#if hint}<p class="hint">{hint}</p>{/if}
  {@render children()}
  {#if isPrivate}
    <p class="private-note">{@html icon('shield', 14)} Saved only in this browser. Nothing you write here leaves your device.</p>
  {/if}
</figure>

<style>
  .shell { margin: 1.6em 0; scroll-margin-top: 90px; }
  .is-practice { border-color: rgba(134, 211, 148, 0.3); }
  .hint { font-size: 0.9rem; color: var(--muted); margin: -4px 0 12px; }
</style>
