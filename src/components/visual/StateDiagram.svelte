<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Order lifecycle as a state machine. Events are legal only from certain states. */
  let {
    title = 'An order lifecycle as a state diagram',
    hint = 'Fire events. Only legal ones move the order; try an illegal one to see why the model forbids it.',
  }: { title?: string; hint?: string } = $props();

  const W = 90, H = 38;
  const pos: Record<string, [number, number]> = {
    Draft: [60, 50], Submitted: [190, 50], Paid: [320, 50], Shipped: [450, 50], Delivered: [580, 50],
    Cancelled: [190, 170], Returned: [580, 170],
  };
  const events = ['Submit', 'Pay', 'Ship', 'Deliver', 'Cancel', 'Return'];
  const trans: { from: string; ev: string; to: string }[] = [
    { from: 'Draft', ev: 'Submit', to: 'Submitted' }, { from: 'Submitted', ev: 'Pay', to: 'Paid' },
    { from: 'Paid', ev: 'Ship', to: 'Shipped' }, { from: 'Shipped', ev: 'Deliver', to: 'Delivered' },
    { from: 'Delivered', ev: 'Return', to: 'Returned' },
    { from: 'Draft', ev: 'Cancel', to: 'Cancelled' }, { from: 'Submitted', ev: 'Cancel', to: 'Cancelled' },
    { from: 'Paid', ev: 'Cancel', to: 'Cancelled' },
  ];
  const reasons: Record<string, string> = {
    Submit: 'Only a draft can be submitted; the order has already left that stage.',
    Pay: 'Payment is taken only after submission, and only once.',
    Ship: 'Goods ship only after the order is paid, and only once.',
    Deliver: 'Only something that has shipped can be delivered.',
    Cancel: 'Cancelling is allowed up to payment. Once shipped, the goods are on the road: use Return after delivery instead.',
    Return: 'Only delivered goods can be returned.',
  };

  let state = $state('Draft');
  let log = $state<string[]>(['Start in Draft']);
  let lastEdge = $state(-1);
  let msg = $state('');

  const find = (s: string, e: string) => trans.findIndex((t) => t.from === s && t.ev === e);
  function fire(e: string) {
    const i = find(state, e);
    if (i < 0) {
      msg = state === 'Cancelled' || state === 'Returned'
        ? `${e} refused: ${state} is a final state, nothing can leave it.`
        : `${e} refused in ${state}. ${reasons[e]}`;
      log = [...log, `${e}: not allowed in ${state}`];
      return;
    }
    const t = trans[i];
    log = [...log, `${t.from} → ${t.to} (${e})`];
    state = t.to; lastEdge = i;
    msg = `${e} is legal in ${t.from}, so the order moves to ${t.to}.`;
  }
  function reset() { state = 'Draft'; log = ['Start in Draft']; lastEdge = -1; msg = ''; }

  function line(from: string, to: string) {
    const [x1, y1] = pos[from], [x2, y2] = pos[to];
    const dx = x2 - x1, dy = y2 - y1;
    const s = Math.min(dx ? (W / 2 + 3) / Math.abs(dx) : 9, dy ? (H / 2 + 3) / Math.abs(dy) : 9);
    return { x1: x1 + dx * s, y1: y1 + dy * s, x2: x2 - dx * s, y2: y2 - dy * s };
  }
  const final = $derived(state === 'Cancelled' || state === 'Returned');
  const verdict = $derived(
    msg || 'A state diagram lists the states an order can be in and the only moves allowed between them. Anything not drawn is forbidden.'
  );
</script>

<Shell {title} {hint}>
  <div class="sd">
    <svg viewBox="0 0 640 220" role="img" aria-label="Order lifecycle: Draft, Submitted, Paid, Shipped, Delivered, with Cancelled and Returned. Current state: {state}">
      <defs><marker id="sd-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 z" class="sd-head" /></marker></defs>
      {#each trans as t, i}
        {@const l = line(t.from, t.to)}
        <line {...l} class="sd-edge" class:used={i === lastEdge} class:cancel={t.ev === 'Cancel'} marker-end="url(#sd-arr)" />
        {#if t.ev !== 'Cancel'}<text x={(l.x1 + l.x2) / 2} y={(l.y1 + l.y2) / 2 - 6} class="sd-ev" text-anchor="middle">{t.ev}</text>{/if}
      {/each}
      <text x="140" y="125" class="sd-ev" text-anchor="middle">Cancel</text>
      {#each Object.entries(pos) as [name, [x, y]]}
        <g class="sd-node" class:cur={name === state}>
          <rect x={x - W / 2} y={y - H / 2} width={W} height={H} rx="10" />
          <text {x} y={y + 5} text-anchor="middle">{name}</text>
        </g>
      {/each}
    </svg>
    <div class="sd-side">
      <div class="sd-btns">
        {#each events as e}
          {@const ok = find(state, e) >= 0}
          <button class="btn small" class:sd-no={!ok} aria-disabled={!ok} onclick={() => fire(e)}>{e}</button>
        {/each}
        <button class="btn small ghost" onclick={reset}>Reset</button>
      </div>
      <p class="sd-state">Now: <b>{state}</b>{final ? ' (final)' : ''}</p>
      <ol class="sd-log" aria-label="Path taken">{#each log as l}<li>{l}</li>{/each}</ol>
    </div>
    <p class="sd-verdict" aria-live="polite">{verdict}</p>
  </div>
</Shell>

<style>
  .sd { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 14px 20px; align-items: start; }
  svg { width: 100%; height: auto; display: block; border: 1px solid var(--line-strong); border-radius: 8px; }
  .sd-edge { stroke: var(--muted); stroke-width: 1.6; opacity: 0.7; }
  .sd-edge.cancel { stroke: var(--hyper); stroke-dasharray: 4 3; }
  .sd-edge.used { stroke: var(--warm); stroke-width: 3; opacity: 1; }
  .sd-head { fill: var(--muted); }
  .sd-ev { fill: var(--muted); font: 600 10px var(--font-body); }
  .sd-node rect { fill: var(--panel-2); stroke: var(--line-strong); stroke-width: 1.5; }
  .sd-node text { fill: var(--text); font: 600 12px var(--font-body); }
  .sd-node.cur rect { fill: color-mix(in srgb, var(--green) 30%, var(--panel-2)); stroke: var(--green); stroke-width: 3; filter: drop-shadow(0 0 8px var(--green)); }
  .sd-node.cur text { fill: var(--cream); }
  .sd-btns { display: flex; flex-wrap: wrap; gap: 6px; }
  .sd-no { opacity: 0.45; }
  .sd-state { margin: 8px 0; color: var(--muted); }
  .sd-state b { color: var(--green); }
  .sd-log { margin: 0; padding-left: 20px; font-size: 0.85rem; color: var(--muted); max-height: 150px; overflow-y: auto; }
  .sd-verdict { grid-column: 1 / -1; margin: 0; min-height: 3em; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
  @media (max-width: 760px) { .sd { grid-template-columns: 1fr; } }
</style>
