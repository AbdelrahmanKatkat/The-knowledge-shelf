<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  /** One-page design canvas for an LLM agent, with a readiness score and a list of gaps. Saved on this device only. */
  let {
    id,
    title = 'Agent design canvas',
    hint = 'Fill in one page that says what your agent does, what it may touch, and when a person steps in. The ring shows how complete and sane the design is.',
  }: { id: string; title?: string; hint?: string } = $props();

  type Canvas = {
    name: string; job: string; users: string;
    tools: string[]; mem: { short: boolean; long: boolean; none: boolean };
    autonomy: number; guards: boolean[]; metrics: string[]; handover: string;
  };
  const blank = (): Canvas => ({ name: '', job: '', users: '', tools: [], mem: { short: false, long: false, none: false }, autonomy: 1, guards: [false, false, false, false, false, false], metrics: [], handover: '' });

  const LEVELS = [
    { n: 'Suggest only', d: 'The agent drafts or recommends. A person does every action.' },
    { n: 'Act after approval', d: 'The agent prepares actions and waits for a yes on each one.' },
    { n: 'Act, then report', d: 'The agent acts on low-risk steps and sends a summary; risky steps need approval.' },
    { n: 'Act with spot checks', d: 'The agent acts on its own; people review a sample and any flagged case.' },
    { n: 'Acts alone', d: 'The agent acts with no routine review. Only for reversible, low-stakes work.' },
  ];
  const GUARDS = [
    'Tools limited to the minimum needed (least privilege)',
    'Spending or action limits per task',
    'Human approval for risky or irreversible actions',
    'Input and output filtering (injection, private data)',
    'Every tool call logged and reviewable',
    'Step limit and timeout so a loop cannot run forever',
  ];
  const EXAMPLE: Canvas = {
    name: 'Refund helper', job: 'Resolve simple refund requests by checking the order and the policy, then issuing the refund or explaining why not.',
    users: 'Customer support team and shoppers on chat',
    tools: ['Look up order', 'Read refund policy', 'Issue refund (up to $50)', 'Send reply to customer'],
    mem: { short: true, long: false, none: false }, autonomy: 2, guards: [true, true, true, true, true, true],
    metrics: ['Correct refund decision rate', 'Time to resolution', 'Share of cases handed to a person'],
    handover: 'Amount above $50, angry or confused customer, missing order record, or two failed tool calls in a row.',
  };

  const st = new Persisted<Canvas>(`practice:${id}`, blank());
  let toolIn = $state('');
  let metricIn = $state('');
  const c = $derived(st.value);

  const addTo = (k: 'tools' | 'metrics', v: string) => { const t = v.trim(); if (t) st.value[k] = [...st.value[k], t]; };
  const addTool = () => { addTo('tools', toolIn); toolIn = ''; };
  const addMetric = () => { addTo('metrics', metricIn); metricIn = ''; };
  const rem = (k: 'tools' | 'metrics', i: number) => (st.value[k] = st.value[k].filter((_, j) => j !== i));
  const memSet = (k: 'short' | 'long' | 'none', on: boolean) => {
    const m = { ...st.value.mem, [k]: on };
    if (on && k === 'none') { m.short = false; m.long = false; }
    if (on && k !== 'none') m.none = false;
    st.value.mem = m;
  };
  const toggleGuard = (i: number, on: boolean) => { const g = [...st.value.guards]; g[i] = on; st.value.guards = g; };
  const clear = () => { if (confirm('Clear the whole canvas?')) st.value = blank(); };

  const memChosen = $derived(c.mem.short || c.mem.long || c.mem.none);
  const guardCount = $derived(c.guards.filter(Boolean).length);
  const checks = $derived([
    c.name.trim().length > 0, c.job.trim().length > 8, c.users.trim().length > 0, c.tools.length > 0,
    memChosen, guardCount >= 3, c.metrics.length > 0, c.handover.trim().length > 8,
  ]);
  const gaps = $derived.by(() => {
    const g: string[] = [];
    if (!c.name.trim()) g.push('Give the agent a name.');
    if (c.job.trim().length <= 8) g.push('Write the job in one clear sentence.');
    if (!c.users.trim()) g.push('Say who uses it.');
    if (!c.tools.length) g.push('List at least one tool, or note that it only answers.');
    if (!memChosen) g.push('Decide what memory it needs, even if the answer is none.');
    if (!c.metrics.length) g.push('Add a success metric so you can tell if it works.');
    if (c.autonomy >= 3 && guardCount < 3) g.push('High autonomy with few guardrails: tick at least three before letting it act alone.');
    if (c.autonomy >= 3 && c.handover.trim().length <= 8) g.push('High autonomy needs a clear rule for handing over to a person.');
    if (c.autonomy >= 2 && !c.guards[2]) g.push('It acts on its own but has no human approval for risky actions.');
    if (c.tools.length > 6) g.push('More than six tools: models pick worse among many. Consider splitting the job.');
    if (c.autonomy >= 1 && c.tools.length && !c.guards[0]) g.push('Tools are listed but not limited to least privilege.');
    if (c.autonomy >= 1 && !c.guards[5] && c.tools.length) g.push('No step limit: a confused agent can loop and burn budget.');
    if (c.mem.long && !c.guards[3]) g.push('Long-term memory can store private or poisoned data: add filtering.');
    return g;
  });
  const base = $derived(checks.filter(Boolean).length / checks.length);
  // completeness (70%) plus sanity (30%): each flagged risk gap costs 0.1 of the sanity part
  const riskGaps = $derived(gaps.filter((g) => /autonomy|approval|loop|Long-term|least|tools:/i.test(g)).length);
  const score = $derived(Math.round((base * 0.7 + Math.max(0, 1 - riskGaps * 0.34) * 0.3 * Math.min(1, base * 2)) * 100));
  const R = 42, CIRC = 2 * Math.PI * R;
  const ringColor = $derived(score >= 80 ? 'var(--green)' : score >= 50 ? 'var(--brass-2)' : 'var(--warm)');

  const md = $derived(
    `# Agent canvas: ${c.name || 'Untitled'}\n\n**Job:** ${c.job || '-'}\n\n**Users:** ${c.users || '-'}\n\n## Tools\n${c.tools.map((t) => `- ${t}`).join('\n') || '- (none)'}\n\n## Memory\n` +
    ([c.mem.short && 'Short-term (this conversation)', c.mem.long && 'Long-term (across sessions)', c.mem.none && 'None'].filter(Boolean).join(', ') || '-') +
    `\n\n## Autonomy\n${LEVELS[c.autonomy].n}: ${LEVELS[c.autonomy].d}\n\n## Guardrails\n${GUARDS.map((g, i) => `- [${c.guards[i] ? 'x' : ' '}] ${g}`).join('\n')}\n\n## Success metrics\n${c.metrics.map((t) => `- ${t}`).join('\n') || '- (none)'}\n\n## Hands over to a human when\n${c.handover || '-'}\n\n## Readiness\n${score}%` +
    (gaps.length ? `\n\nGaps:\n${gaps.map((g) => `- ${g}`).join('\n')}` : '') + '\n',
  );
</script>

<Shell kind="practice" anchor={id} {title} {hint} private>
  {#snippet tools()}
    <button class="btn small" onclick={() => (st.value = structuredClone(EXAMPLE))}>Load example</button>
    <button class="btn small" onclick={clear}>Clear</button>
    <button class="btn small" onclick={() => downloadText('agent-canvas.md', md)}>{@html icon('download', 14)} Export Markdown</button>
  {/snippet}

  <div class="ac-top">
    <div class="ac-ring">
      <svg viewBox="0 0 100 100" role="img" aria-label="Readiness {score} percent">
        <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,.1)" stroke-width="9" />
        <circle cx="50" cy="50" r={R} fill="none" stroke={ringColor} stroke-width="9" stroke-linecap="round" stroke-dasharray={CIRC} stroke-dashoffset={CIRC * (1 - score / 100)} transform="rotate(-90 50 50)" />
        <text x="50" y="56" text-anchor="middle" class="ac-score">{score}%</text>
      </svg>
      <small>Readiness</small>
    </div>
    <div class="ac-gaps" aria-live="polite">
      <h4>Gaps to fix</h4>
      {#if gaps.length}
        <ul>{#each gaps as g (g)}<li>{g}</li>{/each}</ul>
      {:else}
        <p class="ac-ok">No gaps found. Test it on real cases before trusting it.</p>
      {/if}
    </div>
  </div>

  <div class="ac-grid">
    <div class="ac-f">
      <label for="{id}-name">Agent name</label>
      <input id="{id}-name" type="text" bind:value={st.value.name} placeholder="e.g. Refund helper" />
    </div>
    <div class="ac-f">
      <label for="{id}-users">Who uses it</label>
      <input id="{id}-users" type="text" bind:value={st.value.users} placeholder="e.g. support team" />
    </div>
    <div class="ac-f ac-wide">
      <label for="{id}-job">Job to be done (one sentence)</label>
      <textarea id="{id}-job" rows="2" bind:value={st.value.job} placeholder="What outcome does it deliver?"></textarea>
    </div>

    <div class="ac-f ac-wide">
      <label for="{id}-tool">Tools it may call</label>
      <div class="ac-add">
        <input id="{id}-tool" type="text" bind:value={toolIn} placeholder="e.g. Look up order" onkeydown={(e) => e.key === 'Enter' && addTool()} />
        <button class="btn small" onclick={addTool}>Add</button>
      </div>
      <ul class="ac-tags">{#each c.tools as t, i (t + i)}<li>{t} <button aria-label="Remove tool {t}" onclick={() => rem('tools', i)}>×</button></li>{/each}</ul>
    </div>

    <fieldset class="ac-f ac-wide ac-fs">
      <legend>Memory it needs</legend>
      <label class="ac-ck"><input type="checkbox" checked={c.mem.short} onchange={(e) => memSet('short', e.currentTarget.checked)} /> Short-term (this task)</label>
      <label class="ac-ck"><input type="checkbox" checked={c.mem.long} onchange={(e) => memSet('long', e.currentTarget.checked)} /> Long-term (across sessions)</label>
      <label class="ac-ck"><input type="checkbox" checked={c.mem.none} onchange={(e) => memSet('none', e.currentTarget.checked)} /> None</label>
    </fieldset>

    <div class="ac-f ac-wide">
      <label for="{id}-auto">Autonomy: <strong>{LEVELS[c.autonomy].n}</strong></label>
      <input id="{id}-auto" class="ac-range" type="range" min="0" max="4" step="1" bind:value={st.value.autonomy} aria-valuetext={LEVELS[c.autonomy].n} />
      <div class="ac-ends"><span>Suggest only</span><span>Acts alone</span></div>
      <p class="ac-desc" aria-live="polite">{LEVELS[c.autonomy].d}</p>
    </div>

    <fieldset class="ac-f ac-wide ac-fs ac-col">
      <legend>Guardrails</legend>
      {#each GUARDS as g, i}
        <label class="ac-ck"><input type="checkbox" checked={c.guards[i]} onchange={(e) => toggleGuard(i, e.currentTarget.checked)} /> {g}</label>
      {/each}
    </fieldset>

    <div class="ac-f ac-wide">
      <label for="{id}-metric">Success metrics</label>
      <div class="ac-add">
        <input id="{id}-metric" type="text" bind:value={metricIn} placeholder="e.g. Correct decision rate" onkeydown={(e) => e.key === 'Enter' && addMetric()} />
        <button class="btn small" onclick={addMetric}>Add</button>
      </div>
      <ul class="ac-tags">{#each c.metrics as t, i (t + i)}<li>{t} <button aria-label="Remove metric {t}" onclick={() => rem('metrics', i)}>×</button></li>{/each}</ul>
    </div>

    <div class="ac-f ac-wide">
      <label for="{id}-hand">Hands over to a human when</label>
      <textarea id="{id}-hand" rows="2" bind:value={st.value.handover} placeholder="Name the exact triggers: amount, doubt, repeated failure..."></textarea>
    </div>
  </div>
</Shell>

<style>
  .ac-top { display: flex; gap: 16px; flex-wrap: wrap; align-items: center; margin-bottom: 14px; }
  .ac-ring { width: 120px; text-align: center; flex: none; }
  .ac-ring svg { width: 100%; height: auto; display: block; }
  .ac-score { fill: var(--text); font-family: var(--font-display); font-size: 22px; font-weight: 700; }
  .ac-ring small { color: var(--muted); }
  .ac-gaps { flex: 1 1 220px; min-width: 0; }
  .ac-gaps h4 { margin: 0 0 4px; font-family: var(--font-display); color: var(--brass-2); }
  .ac-gaps ul { margin: 0; padding-left: 18px; display: grid; gap: 3px; font-size: 0.9rem; color: var(--warm); }
  .ac-ok { margin: 0; color: var(--green); font-style: italic; }
  .ac-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .ac-f { display: grid; gap: 5px; align-content: start; min-width: 0; margin: 0; padding: 0; border: 0; }
  .ac-wide { grid-column: 1 / -1; }
  .ac-f > label, .ac-f legend { font-size: 0.85rem; color: var(--brass-2); font-weight: 600; padding: 0; }
  .ac-f input[type='text'], .ac-f textarea { width: 100%; min-width: 0; box-sizing: border-box; font: inherit; color: var(--text); background: rgba(0, 0, 0, 0.3); border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; }
  .ac-f textarea { resize: vertical; }
  .ac-f input:focus, .ac-f textarea:focus { outline: 2px solid var(--brass-2); outline-offset: 1px; }
  .ac-add { display: flex; gap: 8px; min-width: 0; }
  .ac-add input { flex: 1 1 auto; }
  .ac-tags { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
  .ac-tags li { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line-strong, var(--line)); border-radius: 999px; padding: 2px 4px 2px 10px; font-size: 0.86rem; max-width: 100%; overflow-wrap: anywhere; }
  .ac-tags button { border: 0; background: transparent; color: var(--muted); cursor: pointer; font-size: 1rem; line-height: 1; padding: 2px 6px; }
  .ac-tags button:hover { color: var(--warm); }
  .ac-fs { display: flex; flex-wrap: wrap; gap: 6px 16px; }
  .ac-fs legend { float: left; width: 100%; margin-bottom: 2px; }
  .ac-col { flex-direction: column; flex-wrap: nowrap; }
  .ac-ck { display: flex; align-items: flex-start; gap: 8px; font-size: 0.9rem; color: var(--text); cursor: pointer; font-weight: 400; }
  .ac-ck input { width: auto; flex: none; margin: 3px 0 0; accent-color: var(--brass-2); }
  .ac-range { width: 100%; flex: none; margin: 4px 0; accent-color: var(--brass-2); }
  .ac-ends { display: flex; justify-content: space-between; gap: 8px; font-size: 0.75rem; color: var(--muted); }
  .ac-desc { margin: 0; font-family: var(--font-display); font-style: italic; }
  @media (max-width: 520px) { .ac-grid { grid-template-columns: 1fr; } }
</style>
