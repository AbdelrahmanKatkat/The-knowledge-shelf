<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Order handling in three swimlanes, as-is versus to-be. */
  let {
    title = 'Order handling across swimlanes: as-is and to-be',
    hint = 'Switch between today and the redesigned process. Click any step to see what happens there and why it matters.',
  }: { title?: string; hint?: string } = $props();

  type Step = { id: string; lane: number; slot: number; label: string[]; days: number; wait?: boolean; what: string; why: string };
  const lanes = ['Customer', 'Sales', 'Warehouse'];
  const LH = 84, LW = 70, SW = 96, BW = 84, BH = 44;
  const asIs: Step[] = [
    { id: 'a1', lane: 0, slot: 0, label: ['Email', 'the order'], days: 0, what: 'The customer writes the order in a free-text email.', why: 'Free text means missing or ambiguous details.' },
    { id: 'a2', lane: 1, slot: 1, label: ['Retype into', 'system'], days: 0.5, what: 'A sales clerk copies the email into the order system by hand.', why: 'Manual re-entry is slow and creates typing errors.' },
    { id: 'a3', lane: 1, slot: 2, label: ['Wait for', 'approval'], days: 2, wait: true, what: 'Every order sits in a queue until a manager signs it off.', why: 'Pure waiting: no value is added, yet this is the longest delay.' },
    { id: 'a4', lane: 2, slot: 3, label: ['Check', 'stock'], days: 0.5, what: 'The warehouse checks stock and finds missing details, sending some orders back.', why: 'The rework loop sends the order back to retyping and costs a day.' },
    { id: 'a5', lane: 1, slot: 4, label: ['Confirm to', 'customer'], days: 0.5, what: 'Sales goes back to the customer to confirm.', why: 'An extra handoff back across lanes only to relay a message.' },
    { id: 'a6', lane: 2, slot: 5, label: ['Pack and', 'ship'], days: 1, what: 'The warehouse packs and ships the goods.', why: 'The real work of the process, finally starting.' },
    { id: 'a7', lane: 0, slot: 6, label: ['Receive', 'goods'], days: 2, what: 'The customer receives the parcel.', why: 'The outcome the customer cares about.' },
  ];
  const toBe: Step[] = [
    { id: 'b1', lane: 0, slot: 0, label: ['Order via', 'web form'], days: 0, what: 'A form with required fields captures a complete order.', why: 'Prevents the missing details that caused rework.' },
    { id: 'b2', lane: 1, slot: 1, label: ['Auto-check,', 'auto-approve'], days: 0, what: 'The system validates the order and approves it automatically under a set limit.', why: 'Removes retyping and the approval queue.' },
    { id: 'b3', lane: 2, slot: 2, label: ['Pick and', 'ship'], days: 1, what: 'The warehouse sees the approved order at once and ships.', why: 'No stock back-and-forth, one clean handoff.' },
    { id: 'b4', lane: 0, slot: 3, label: ['Track and', 'receive'], days: 2, what: 'The customer tracks the parcel and receives it.', why: 'Same outcome, far fewer days and handoffs.' },
  ];

  let mode = $state<'asis' | 'tobe'>('asis');
  let sel = $state<string | null>(null);

  const steps = $derived(mode === 'asis' ? asIs : toBe);
  const cx = (s: Step) => LW + s.slot * SW + SW / 2;
  const cy = (s: Step) => s.lane * LH + LH / 2;
  const edges = $derived(steps.slice(1).map((s, i) => ({ a: steps[i], b: s, hand: steps[i].lane !== s.lane })));
  const handoffs = $derived(edges.filter((e) => e.hand).length);
  const rework = $derived(mode === 'asis');
  const days = $derived(steps.reduce((n, s) => n + s.days, 0) + (rework ? 1 : 0));
  const stepsN = $derived(steps.length);
  const cur = $derived(steps.find((s) => s.id === sel));
  const width = $derived(LW + steps.length * SW + 8);

  function path(a: Step, b: Step) {
    const x1 = cx(a) + BW / 2, x2 = cx(b) - BW / 2, xm = (x1 + x2) / 2;
    return `M${x1} ${cy(a)} H${xm} V${cy(b)} H${x2}`;
  }
  const rw = $derived(rework ? `M${cx(asIs[3])} ${cy(asIs[3]) - BH / 2} V${2 * LH} H${cx(asIs[1])} V${cy(asIs[1]) + BH / 2}` : '');
  const verdict = $derived(
    cur ? `${cur.what} ${cur.why}` :
    mode === 'asis'
      ? `Today: ${stepsN} steps, ${handoffs} handoffs and about ${days} days. Orange lines are handoffs, red is waiting, the dashed loop is rework.`
      : `Redesigned: ${stepsN} steps, ${handoffs} handoffs and about ${days} days. Fewer boundaries crossed means fewer places for the order to stall.`
  );
</script>

<Shell {title} {hint}>
  <div class="sl">
    <div class="sl-top">
      <div class="sl-tog" role="group" aria-label="Process version">
        <button class="chip" class:on={mode === 'asis'} aria-pressed={mode === 'asis'} onclick={() => { mode = 'asis'; sel = null; }}>As-is</button>
        <button class="chip" class:on={mode === 'tobe'} aria-pressed={mode === 'tobe'} onclick={() => { mode = 'tobe'; sel = null; }}>To-be</button>
      </div>
      <p class="sl-met"><span>Steps <b>{stepsN}</b></span><span>Handoffs <b>{handoffs}</b></span><span>Elapsed <b>{days}</b> days</span></p>
    </div>
    <div class="sl-scroll">
      <svg viewBox="0 0 {width} {LH * 3}" style="min-width:{width}px" role="group" aria-label="Order handling process in three swimlanes">
        <defs><marker id="sl-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L8 4 L0 8 z" style="fill:var(--muted)" /></marker></defs>
        {#each lanes as l, i}
          <rect x="0" y={i * LH} width={width} height={LH} class="sl-lane" class:alt={i % 2} />
          <text x="8" y={i * LH + LH / 2 + 4} class="sl-ln">{l}</text>
        {/each}
        {#each edges as e}
          <path d={path(e.a, e.b)} class="sl-edge" class:hand={e.hand && mode === 'asis'} marker-end="url(#sl-arr)" />
        {/each}
        {#if rework}<path d={rw} class="sl-edge loop" marker-end="url(#sl-arr)" /><text x={(cx(asIs[3]) + cx(asIs[1])) / 2} y={2 * LH - 5} class="sl-ln" text-anchor="middle">rework</text>{/if}
        {#each steps as s}
          <g role="button" tabindex="0" aria-label="{s.label.join(' ')}, {lanes[s.lane]}, {s.days} days" class="sl-step" class:wait={s.wait && mode === 'asis'} class:sel={sel === s.id}
            onclick={() => (sel = sel === s.id ? null : s.id)} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel = sel === s.id ? null : s.id; } }}>
            <rect x={cx(s) - BW / 2} y={cy(s) - BH / 2} width={BW} height={BH} rx="8" />
            <text x={cx(s)} y={cy(s) - 2} text-anchor="middle">{s.label[0]}</text>
            <text x={cx(s)} y={cy(s) + 12} text-anchor="middle">{s.label[1]}</text>
          </g>
        {/each}
      </svg>
    </div>
    <p class="sl-verdict" aria-live="polite">{verdict}</p>
  </div>
</Shell>

<style>
  .sl { display: grid; gap: 10px; }
  .sl-top { display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; }
  .sl-tog { display: flex; gap: 6px; }
  .chip { cursor: pointer; padding: 5px 16px; font: 600 0.9rem var(--font-body); }
  .chip.on { background: color-mix(in srgb, var(--brass-2) 30%, transparent); border-color: var(--brass-2); color: var(--cream); }
  .sl-met { margin: 0; display: flex; gap: 16px; flex-wrap: wrap; color: var(--muted); }
  .sl-met b { color: var(--cream); font-family: var(--font-display); font-size: 1.15rem; }
  .sl-scroll { overflow-x: auto; border: 1px solid var(--line-strong); border-radius: 8px; }
  svg { display: block; width: 100%; height: auto; }
  .sl-lane { fill: transparent; stroke: var(--line); }
  .sl-lane.alt { fill: color-mix(in srgb, var(--panel-2) 60%, transparent); }
  .sl-ln { fill: var(--brass-2); font: 700 11px var(--font-body); }
  .sl-edge { fill: none; stroke: var(--muted); stroke-width: 1.8; }
  .sl-edge.hand { stroke: var(--warm); stroke-width: 3; }
  .sl-edge.loop { stroke: var(--hyper); stroke-dasharray: 5 4; stroke-width: 2.4; }
  .sl-step { cursor: pointer; outline: none; }
  .sl-step rect { fill: var(--panel-2); stroke: var(--line-strong); stroke-width: 1.5; }
  .sl-step text { fill: var(--text); font: 600 11px var(--font-body); pointer-events: none; }
  .sl-step.wait rect { fill: color-mix(in srgb, var(--hyper) 30%, var(--panel-2)); stroke: var(--hyper); }
  .sl-step:hover rect, .sl-step:focus-visible rect, .sl-step.sel rect { stroke: var(--cream); stroke-width: 2.5; }
  .sl-verdict { margin: 0; min-height: 3em; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
</style>
