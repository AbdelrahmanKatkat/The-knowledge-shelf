<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  interface Card { front: string; back: string; tag?: string }
  let {
    title,
    hint = 'Tap a card to turn it over.',
    cards,
    frontLabel = 'The thought',
    backLabel = 'Another way to see it',
  }: { title: string; hint?: string; cards: Card[]; frontLabel?: string; backLabel?: string } = $props();

  let flipped = $state<boolean[]>([]);
  const all = $derived(cards.every((_, i) => flipped[i]));
</script>

<Shell {title} {hint}>
  {#snippet tools()}
    <button class="btn small" onclick={() => (flipped = cards.map(() => !all))}>{all ? 'Turn all back' : 'Turn all over'}</button>
  {/snippet}
  <div class="grid">
    {#each cards as c, i}
      <button class="fc" class:flip={flipped[i]} onclick={() => (flipped[i] = !flipped[i])} aria-pressed={!!flipped[i]}
        aria-label="{flipped[i] ? backLabel : frontLabel}: {flipped[i] ? c.back : c.front}">
        <span class="inner">
          <span class="face front">
            {#if c.tag}<span class="tag">{c.tag}</span>{/if}
            <span class="lbl">{frontLabel}</span>
            <q>{c.front}</q>
          </span>
          <span class="face back">
            <span class="lbl">{backLabel}</span>
            <span class="txt">{c.back}</span>
          </span>
        </span>
      </button>
    {/each}
  </div>
</Shell>

<style>
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 12px; }
  .fc { perspective: 900px; border: 0; padding: 0; background: none; cursor: pointer; min-height: 170px; text-align: left; }
  .inner { position: relative; display: block; width: 100%; height: 100%; min-height: 170px; transition: transform 0.6s cubic-bezier(0.3, 0.7, 0.3, 1); transform-style: preserve-3d; }
  .fc.flip .inner { transform: rotateY(180deg); }
  .face { position: absolute; inset: 0; backface-visibility: hidden; border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 6px; border: 1px solid var(--line); }
  .front { background: linear-gradient(160deg, color-mix(in srgb, var(--hyper) 14%, var(--panel-3)), var(--panel)); }
  .back { background: linear-gradient(160deg, color-mix(in srgb, var(--green) 16%, var(--panel-3)), var(--panel)); transform: rotateY(180deg); border-color: rgba(134, 211, 148, 0.35); }
  .lbl { font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.12em; color: var(--faint); }
  .tag { align-self: flex-start; font-size: 0.72rem; padding: 2px 8px; border-radius: 99px; background: rgba(232, 131, 95, 0.18); color: var(--hyper); font-weight: 600; }
  q { font: italic 500 1.08rem var(--font-display); color: var(--text); }
  .txt { font-size: 0.95rem; }
</style>
