<script lang="ts">
  import { onMount } from 'svelte';
  import Shell from '../ui/Shell.svelte';
  import { loop, reducedMotion } from '../../lib/anim';

  /** Step through an agent loop: the model thinks and picks a tool, the runtime runs it, the result goes back into the context. */
  let {
    title = 'Inside the agent loop',
    hint = 'Press Step to run one beat of the loop. Watch the context window grow: every model call re-reads all of it.',
  }: { title?: string; hint?: string } = $props();

  type Kind = 'thought' | 'action' | 'observation' | 'answer' | 'stop';
  type S = { kind: Kind; text: string; tool?: string; args?: string };

  const SCENARIOS: { id: string; name: string; goal: string; steps: S[] }[] = [
    {
      id: 'refund', name: 'Refund request', goal: 'Customer: "My blender arrived broken, I want my money back. Order 4471."',
      steps: [
        { kind: 'thought', text: 'I need the order first. I should not promise anything before I see it.' },
        { kind: 'action', text: 'Look up the order.', tool: 'get_order', args: '{ "id": 4471 }' },
        { kind: 'observation', text: 'Blender, 59.00, delivered 6 days ago, paid by card.' },
        { kind: 'thought', text: 'Delivered 6 days ago. I must check whether the policy allows a refund for damage.' },
        { kind: 'action', text: 'Check the refund policy.', tool: 'search_policy', args: '{ "q": "damaged item refund window" }' },
        { kind: 'observation', text: 'Damaged goods: full refund within 30 days. No return needed under 100.' },
        { kind: 'thought', text: 'Eligible. The amount is small enough to refund without a return.' },
        { kind: 'action', text: 'Issue the refund.', tool: 'issue_refund', args: '{ "order": 4471, "amount": 59.00 }' },
        { kind: 'observation', text: 'Refund queued. Confirmation RF-9082.' },
        { kind: 'answer', text: 'Sorry about the blender. I refunded 59.00 to your card (ref RF-9082); it should show in a few days.' },
      ],
    },
    {
      id: 'travel', name: 'Travel booking', goal: 'User: "Get me to Lisbon on Friday morning, cheapest option under 200."',
      steps: [
        { kind: 'thought', text: 'I need flight options for Friday morning, then compare prices against the limit.' },
        { kind: 'action', text: 'Search flights.', tool: 'search_flights', args: '{ "to": "LIS", "date": "Fri", "before": "12:00" }' },
        { kind: 'observation', text: 'Three flights: 07:10 for 231, 09:40 for 184, 11:15 for 169.' },
        { kind: 'thought', text: 'Two are under 200. The 09:40 is the cheapest one that is still clearly morning.' },
        { kind: 'action', text: 'Hold the seat for 15 minutes.', tool: 'hold_seat', args: '{ "flight": "09:40" }' },
        { kind: 'observation', text: 'Seat held until 08:42.' },
        { kind: 'thought', text: 'Booking spends money, so I confirm with the user first.' },
        { kind: 'answer', text: 'Best fit: the 09:40 for 184, held for 15 minutes. Want me to book it?' },
      ],
    },
    {
      id: 'bug', name: 'Bug triage', goal: 'Ticket: "Checkout page shows a blank screen on mobile since yesterday."',
      steps: [
        { kind: 'thought', text: 'Blank screen usually means a script error. I will read the error log for the checkout page.' },
        { kind: 'action', text: 'Search recent errors.', tool: 'search_logs', args: '{ "page": "checkout", "since": "24h" }' },
        { kind: 'observation', text: 'Spike of TypeError: cannot read "items" of undefined, only on mobile builds.' },
        { kind: 'thought', text: 'Started yesterday, so a recent change is likely. Which commit touched the mobile cart code?' },
        { kind: 'action', text: 'List recent commits.', tool: 'git_log', args: '{ "path": "cart/mobile", "days": 2 }' },
        { kind: 'observation', text: 'One commit: "lazy-load cart items", merged yesterday 16:20.' },
        { kind: 'thought', text: 'That matches the timing. I will file a ticket instead of editing code myself.' },
        { kind: 'action', text: 'Create a ticket for the owner.', tool: 'create_ticket', args: '{ "team": "mobile", "priority": "high" }' },
        { kind: 'observation', text: 'Ticket BUG-318 created.' },
        { kind: 'answer', text: 'Likely cause: yesterday\'s lazy-load change broke the cart on mobile. Filed BUG-318 for the mobile team.' },
      ],
    },
  ];

  /** The stuck variant of the travel scenario: the tool keeps failing and the agent keeps retrying the same call. */
  const STUCK: S[] = (() => {
    const out: S[] = [
      { kind: 'thought', text: 'I need flight options for Friday morning, then compare prices against the limit.' },
    ];
    for (let i = 0; i < 7; i++) {
      out.push({ kind: 'action', text: 'Search flights (again).', tool: 'search_flights', args: '{ "to": "LIS", "date": "Fri", "before": "12:00" }' });
      out.push({ kind: 'observation', text: 'Error: upstream timeout. Please try again.' });
      out.push({ kind: 'thought', text: i < 2 ? 'It failed. Trying the same search once more.' : 'Still an error. Same search again, it may work this time.' });
    }
    return out;
  })();

  const BASE_TOKENS = 180; // system prompt + tool descriptions, always present
  const tok = (s: S) => Math.max(8, Math.ceil(((s.text.length + (s.args?.length ?? 0) + (s.tool?.length ?? 0)) / 4) * 1.25));
  const isModel = (k: Kind) => k !== 'observation' && k !== 'stop';
  const LABEL: Record<Kind, string> = { thought: 'Thought', action: 'Tool call', observation: 'Observation', answer: 'Final answer', stop: 'Cut off' };

  let sc = $state(0);
  let stuck = $state(false);
  let capOn = $state(false);
  let cap = $state(3);
  let idx = $state(0); // how many steps are revealed
  let playing = $state(false);

  const stuckAvailable = $derived(SCENARIOS[sc].id === 'travel');
  const useStuck = $derived(stuckAvailable && stuck);

  /** Steps actually played: apply the max-steps cap (one step = one tool call) and add the end marker. */
  const steps = $derived.by<S[]>(() => {
    const base = useStuck ? STUCK : SCENARIOS[sc].steps;
    const out: S[] = [];
    let calls = 0;
    for (let i = 0; i < base.length; i++) {
      const s = base[i];
      if (capOn && s.kind === 'action' && calls >= cap) {
        out.push({ kind: 'stop', text: `Max steps (${cap}) reached. The runtime ends the loop here and returns an error or a partial result, instead of looping on.` });
        return out;
      }
      if (s.kind === 'action') calls++;
      out.push(s);
    }
    if (useStuck) out.push({ kind: 'stop', text: 'Demo ends here, but nothing in this loop would ever stop it. Every lap adds tokens and cost and gets no closer to an answer.' });
    return out;
  });

  const shown = $derived(steps.slice(0, idx));
  const modelCalls = $derived(shown.filter((s) => isModel(s.kind)).length);
  const toolRuns = $derived(shown.filter((s) => s.kind === 'observation').length);
  const ctxTokens = $derived(BASE_TOKENS + 30 + shown.reduce((a, s) => a + (s.kind === 'stop' ? 0 : tok(s)), 0));
  /** Every model call re-reads the whole context so far: input tokens billed add up fast. */
  const billed = $derived.by(() => {
    let ctx = BASE_TOKENS + 30, sum = 0;
    for (const s of shown) {
      if (s.kind === 'stop') continue;
      if (isModel(s.kind)) sum += ctx;
      ctx += tok(s);
    }
    return sum;
  });
  const done = $derived(idx >= steps.length);
  const last = $derived(shown[shown.length - 1]);
  const status = $derived(
    idx === 0 ? 'Ready. Nothing in the context yet except the system prompt and the user request.' :
    last.kind === 'stop' ? 'Stopped by the step limit (or the demo end). A real agent needs this safety net.' :
    last.kind === 'answer' ? 'The model answered instead of calling a tool, so the loop ends. That is the stop condition.' :
    last.kind === 'action' ? 'Model call finished: it chose a tool. Now the runtime (not the model) runs it.' :
    last.kind === 'observation' ? 'Tool run finished. The result is appended to the context, then the model is called again.' :
    'Model call: it reasoned about what to do next.',
  );

  function step() { if (idx < steps.length) idx++; if (idx >= steps.length) playing = false; }
  function reset() { playing = false; idx = 0; }
  function play() {
    if (done) idx = 0;
    if (reducedMotion()) { idx = steps.length; playing = false; return; }
    playing = !playing;
  }
  function pick(i: number) { sc = i; reset(); }

  let el: HTMLElement;
  let ctxEl: HTMLElement | undefined = $state();
  onMount(() => {
    let acc = 0;
    return loop((dt) => {
      if (!playing) return;
      acc += dt;
      while (acc > 0.9) { acc -= 0.9; step(); }
    }, el);
  });
  $effect(() => { idx; if (ctxEl) ctxEl.scrollTop = ctxEl.scrollHeight; });
</script>

<Shell {title} {hint}>
  <div bind:this={el} class="al">
    <div class="al-tabs" role="tablist" aria-label="Scenario">
      {#each SCENARIOS as s, i (s.id)}
        <button role="tab" aria-selected={sc === i} class="al-tab" class:on={sc === i} onclick={() => pick(i)}>{s.name}</button>
      {/each}
    </div>
    <p class="al-goal">{SCENARIOS[sc].goal}</p>

    <div class="al-opts">
      {#if stuckAvailable}
        <label class="al-tog"><input type="checkbox" bind:checked={stuck} onchange={reset} /> Stuck variant: the search tool keeps failing</label>
      {/if}
      <label class="al-tog"><input type="checkbox" bind:checked={capOn} onchange={reset} /> Max steps</label>
      {#if capOn}
        <label class="al-cap">N = <b>{cap}</b>
          <input type="range" min="1" max="8" bind:value={cap} onchange={reset} aria-label="Maximum tool calls" />
        </label>
      {/if}
    </div>

    <div class="al-grid">
      <div class="al-col">
        <h5 class="al-h">Timeline</h5>
        <ol class="al-tl">
          {#each steps as s, i (i)}
            <li class="al-st k-{s.kind}" class:seen={i < idx} class:cur={i === idx - 1}>
              <span class="al-who">{isModel(s.kind) ? 'MODEL' : s.kind === 'observation' ? 'TOOL' : 'LOOP'}</span>
              <span class="al-tx"><b>{LABEL[s.kind]}</b>{#if s.tool} <code>{s.tool}</code>{/if}</span>
            </li>
          {/each}
        </ol>
      </div>
      <div class="al-col">
        <h5 class="al-h">Context window <span class="al-tokens">~{ctxTokens} tokens</span></h5>
        <div class="al-ctx" bind:this={ctxEl} tabindex="0" role="log" aria-label="Context window contents">
          <div class="al-msg k-sys"><b>System</b> Role, rules and tool list <i>~{BASE_TOKENS}</i></div>
          <div class="al-msg k-user"><b>User</b> {SCENARIOS[sc].goal.replace(/^[^:]+: /, '')} <i>~30</i></div>
          {#each shown as s, i (i)}
            <div class="al-msg k-{s.kind}" class:cur={i === shown.length - 1}>
              <b>{LABEL[s.kind]}</b>
              {#if s.tool}<code>{s.tool}({s.args})</code>{:else}{s.text}{/if}
              {#if s.kind !== 'stop'}<i>~{tok(s)}</i>{/if}
            </div>
          {/each}
        </div>
      </div>
    </div>

    <div class="al-stats">
      <span>Tool runs <b>{toolRuns}</b></span>
      <span>Model calls <b>{modelCalls}</b></span>
      <span>Input tokens read across calls <b>~{billed}</b></span>
    </div>

    <div class="al-ctl">
      <button class="btn" onclick={step} disabled={done}>Step</button>
      <button class="btn" onclick={play}>{playing ? 'Pause' : done ? 'Replay' : 'Play'}</button>
      <button class="btn" onclick={reset}>Reset</button>
      <span class="al-step">step {idx} / {steps.length}</span>
    </div>
    <p class="al-status" aria-live="polite">{status}</p>
  </div>
</Shell>

<style>
  .al { min-width: 0; }
  .al-tabs { display: flex; flex-wrap: wrap; gap: 8px; }
  .al-tab { font: inherit; font-weight: 600; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel-2); color: var(--muted); cursor: pointer; }
  .al-tab.on { color: var(--brass-2); border-color: var(--brass-2); }
  .al-goal { margin: 10px 0 6px; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
  .al-opts { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; margin: 6px 0 10px; }
  .al-tog { display: flex; justify-content: flex-start; align-items: center; gap: 8px; width: auto; padding: 0; border: 0; font-size: 0.9rem; }
  .al-tog input { width: auto; flex: none; margin: 0; accent-color: var(--warm); }
  .al-cap { display: flex; align-items: center; gap: 8px; width: auto; padding: 0; border: 0; font-size: 0.9rem; }
  .al-cap input { width: 120px; flex: none; margin: 0; padding: 0; border: 0; background: none; accent-color: var(--warm); }
  .al-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr); gap: 14px; }
  .al-col { min-width: 0; }
  .al-h { margin: 0 0 6px; font-size: 0.85rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.06em; display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .al-tokens { color: var(--brass-2); text-transform: none; letter-spacing: 0; font-weight: 700; }
  .al-tl { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; max-height: 340px; overflow: auto; }
  .al-st { display: flex; align-items: center; gap: 8px; padding: 5px 8px; border-radius: 6px; border: 1px solid var(--line); opacity: 0.35; font-size: 0.85rem; min-width: 0; }
  .al-st.seen { opacity: 1; }
  .al-st.cur { border-color: var(--brass-2); background: var(--panel-2); }
  .al-who { flex: none; font-size: 0.65rem; font-weight: 700; letter-spacing: 0.06em; padding: 1px 6px; border-radius: 4px; background: var(--panel-2); color: var(--calm); }
  .al-st.k-observation .al-who { color: var(--green); }
  .al-st.k-stop .al-who { color: var(--hyper); }
  .al-tx { min-width: 0; overflow-wrap: anywhere; }
  .al-tx code { margin-left: 6px; }
  .al-tx code, .al-msg code { font-size: 0.8rem; color: var(--warm); overflow-wrap: anywhere; }
  .al-ctx { max-height: 340px; overflow: auto; display: grid; gap: 5px; align-content: start; padding: 6px; border: 1px solid var(--line); border-radius: 8px; background: var(--panel-2); }
  .al-msg { padding: 6px 8px; border-radius: 6px; border-left: 3px solid var(--line-strong); font-size: 0.85rem; overflow-wrap: anywhere; min-width: 0; }
  .al-msg b { display: block; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); }
  .al-msg i { float: right; font-style: normal; font-size: 0.72rem; color: var(--faint); margin-left: 8px; }
  .al-msg.cur { background: rgba(227, 197, 132, 0.1); }
  .k-thought { border-left-color: var(--calm); }
  .k-action { border-left-color: var(--warm); }
  .k-observation { border-left-color: var(--green); }
  .k-answer { border-left-color: var(--brass-2); }
  .k-stop { border-left-color: var(--hyper); }
  .k-sys, .k-user { border-left-color: var(--faint); }
  .al-stats { display: flex; flex-wrap: wrap; gap: 6px 18px; margin-top: 10px; font-size: 0.88rem; color: var(--muted); }
  .al-stats b { color: var(--brass-2); }
  .al-ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 10px; }
  .al-step { color: var(--muted); font-size: 0.9rem; }
  .al-status { margin: 8px 0 0; min-height: 3em; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
  @media (max-width: 700px) { .al-grid { grid-template-columns: 1fr; } .al-tl, .al-ctx { max-height: 240px; } }
</style>
