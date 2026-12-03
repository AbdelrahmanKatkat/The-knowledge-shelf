<script lang="ts">
  import { onMount } from 'svelte';
  import Shell from '../ui/Shell.svelte';
  import { loop, reducedMotion, ease, clamp } from '../../lib/anim';

  /** Six ways to wire agents together. A task travels along the edges wave by wave; stats are computed from what actually got delivered. */
  let {
    title = 'How agents are wired together',
    hint = 'Pick a layout and send a task. Then kill a node and see which layouts survive it.',
  }: { title?: string; hint?: string } = $props();

  type N = { id: string; label: string; x: number; y: number; w?: number; io?: boolean; board?: boolean };
  type Pair = [string, string];
  type Layout = {
    id: string; name: string; nodes: N[]; waves: (dead: string | null) => Pair[][]; lines?: Pair[];
    when: string; watch: string;
  };

  const IN = (y = 125): N => ({ id: 'in', label: 'Task', x: 38, y, w: 56, io: true });
  const OUT = (y = 125): N => ({ id: 'out', label: 'Answer', x: 422, y, w: 62, io: true });

  const LAYOUTS: Layout[] = [
    {
      id: 'single', name: 'Single agent',
      nodes: [IN(), { id: 'A', label: 'Agent', x: 230, y: 125 }, OUT()],
      waves: () => [[['in', 'A']], [['A', 'out']]],
      when: 'Start here. One agent with good tools handles most tasks and is the easiest to debug.',
      watch: 'One context window holds everything, so very long or very mixed tasks get crowded and confused.',
    },
    {
      id: 'pipeline', name: 'Pipeline',
      nodes: [IN(), { id: 'R', label: 'Research', x: 120, y: 125 }, { id: 'W', label: 'Write', x: 230, y: 125 }, { id: 'C', label: 'Check', x: 340, y: 125 }, OUT()],
      waves: () => [[['in', 'R']], [['R', 'W']], [['W', 'C']], [['C', 'out']]],
      when: 'The work has fixed stages, each needing a different prompt or toolset: research, then write, then check.',
      watch: 'Strictly sequential, so latency adds up, and one broken stage stops everything behind it. Errors flow downstream.',
    },
    {
      id: 'supervisor', name: 'Supervisor',
      nodes: [IN(), { id: 'S', label: 'Supervisor', x: 230, y: 125, w: 80 }, { id: 'W1', label: 'Worker 1', x: 150, y: 38 }, { id: 'W2', label: 'Worker 2', x: 310, y: 38 }, { id: 'W3', label: 'Worker 3', x: 230, y: 214 }, OUT()],
      waves: () => [[['in', 'S']], [['S', 'W1'], ['S', 'W2'], ['S', 'W3']], [['W1', 'S'], ['W2', 'S'], ['W3', 'S']], [['S', 'out']]],
      when: 'A task splits into independent sub-tasks that can run in parallel, and one agent can judge the combined result.',
      watch: 'The supervisor sees every message, so it becomes the bottleneck, the biggest context, and the one thing that must not fail.',
    },
    {
      id: 'hier', name: 'Hierarchy',
      nodes: [IN(36), { id: 'B', label: 'Lead', x: 230, y: 36 }, { id: 'M1', label: 'Manager 1', x: 140, y: 112, w: 76 }, { id: 'M2', label: 'Manager 2', x: 320, y: 112, w: 76 },
        { id: 'W1', label: 'W1', x: 80, y: 205, w: 52 }, { id: 'W2', label: 'W2', x: 190, y: 205, w: 52 }, { id: 'W3', label: 'W3', x: 270, y: 205, w: 52 }, { id: 'W4', label: 'W4', x: 380, y: 205, w: 52 }, OUT(36)],
      waves: () => [[['in', 'B']], [['B', 'M1'], ['B', 'M2']], [['M1', 'W1'], ['M1', 'W2'], ['M2', 'W3'], ['M2', 'W4']],
        [['W1', 'M1'], ['W2', 'M1'], ['W3', 'M2'], ['W4', 'M2']], [['M1', 'B'], ['M2', 'B']], [['B', 'out']]],
      when: 'A big problem splits into areas, each with its own sub-team, so no single agent has to hold the whole picture.',
      watch: 'Every level adds hops, tokens and a place for instructions to get distorted. Add a level only if one supervisor truly cannot cope.',
    },
    {
      id: 'mesh', name: 'Peer network',
      nodes: [IN(), { id: 'A', label: 'Peer A', x: 150, y: 48 }, { id: 'B', label: 'Peer B', x: 310, y: 48 }, { id: 'C', label: 'Peer C', x: 310, y: 202 }, { id: 'D', label: 'Peer D', x: 150, y: 202 }, OUT()],
      lines: [['in', 'A'], ['in', 'D'], ['B', 'out'], ['C', 'out'], ['A', 'B'], ['A', 'C'], ['A', 'D'], ['B', 'C'], ['B', 'D'], ['C', 'D']],
      waves: (dead) => {
        const alive = ['A', 'B', 'C', 'D'].filter((x) => x !== dead);
        const E = ['A', 'D'].find((x) => x !== dead)!;
        const F = ['B', 'C'].find((x) => x !== dead)!;
        const others = alive.filter((x) => x !== E);
        const ex: Pair[] = [];
        for (const a of others) for (const b of others) if (a !== b) ex.push([a, b]);
        return [[['in', E]], others.map((o) => [E, o] as Pair), ex, alive.filter((x) => x !== F).map((x) => [x, F] as Pair), [[F, 'out']]];
      },
      when: 'Agents with different views need to debate, critique or negotiate, and no single boss should decide.',
      watch: 'Messages grow with the square of the peer count, and the group can talk in circles. Give it a round limit and a tie-breaker.',
    },
    {
      id: 'board', name: 'Shared blackboard',
      nodes: [IN(), { id: 'K', label: 'Blackboard', x: 230, y: 125, w: 86, board: true }, { id: 'P', label: 'Planner', x: 150, y: 40 }, { id: 'Q', label: 'Searcher', x: 310, y: 40 }, { id: 'R', label: 'Writer', x: 230, y: 214 }, OUT()],
      waves: () => [[['in', 'K']], [['K', 'P'], ['K', 'Q']], [['P', 'K'], ['Q', 'K']], [['K', 'R']], [['R', 'K']], [['K', 'out']]],
      when: 'Many specialists contribute to one growing artifact (a plan, a report). They never need to know each other, only the board.',
      watch: 'The board is shared state: stale reads, conflicting edits and one very large context. Decide who may write what.',
    },
  ];

  const WAVE_S = 0.95;
  let li = $state(0);
  let dead = $state<string | null>(null);
  let t = $state(-1); // seconds since send; -1 = not sent
  let running = $state(false);

  const L = $derived(LAYOUTS[li]);
  const byId = $derived(Object.fromEntries(L.nodes.map((n) => [n.id, n])));
  const agents = $derived(L.nodes.filter((n) => !n.io));

  type E = { a: string; b: string; ok: boolean };
  function sim(layout: Layout, d: string | null) {
    const has = new Set(['in']);
    const waves: E[][] = [];
    for (const raw of layout.waves(d)) {
      const edges: E[] = [];
      const got: string[] = [];
      for (const [a, b] of raw) {
        if (!has.has(a) || a === d) continue;
        const ok = b !== d;
        edges.push({ a, b, ok });
        if (ok) got.push(b);
      }
      got.forEach((g) => has.add(g));
      if (edges.length) waves.push(edges);
    }
    return { waves, done: has.has('out') };
  }
  const run = $derived(sim(L, dead));
  const waves = $derived(run.waves);
  const lost = $derived(waves.flat().filter((e) => !e.ok).length);
  const outcome = $derived<'ok' | 'partial' | 'fail'>(!run.done ? 'fail' : lost ? 'partial' : 'ok');
  const spof = $derived(agents.filter((n) => !sim(L, n.id).done).map((n) => n.id));
  const parallel = $derived(Math.max(1, ...waves.map((w) => w.filter((e) => e.ok).length)));
  const lines = $derived.by(() => {
    if (L.lines) return L.lines;
    const seen = new Set<string>(); const out: Pair[] = [];
    for (const w of sim(L, null).waves) for (const e of w) { const k = [e.a, e.b].sort().join('|'); if (!seen.has(k)) { seen.add(k); out.push([e.a, e.b]); } }
    return out;
  });

  const total = $derived(waves.length * WAVE_S);
  const sent = $derived(t >= 0);
  const finished = $derived(sent && t >= total);
  const cur = $derived(!sent ? -1 : Math.min(waves.length - 1, Math.floor(t / WAVE_S)));
  const prog = $derived(!sent || finished ? 1 : (t - cur * WAVE_S) / WAVE_S);
  const msgs = $derived(waves.slice(0, cur + 1).flat().filter((e) => e.ok).length);
  const hops = $derived(waves.slice(0, cur + 1).length);
  const fullMsgs = $derived(waves.flat().filter((e) => e.ok).length);

  const used = $derived.by(() => {
    const s = new Set<string>();
    for (const w of waves.slice(0, finished ? waves.length : Math.max(0, cur))) for (const e of w) if (e.ok) s.add([e.a, e.b].sort().join('|'));
    return s;
  });
  const dots = $derived.by(() => {
    if (!sent || finished || reducedMotion()) return [];
    const p = ease(clamp(prog, 0, 1));
    return waves[cur].map((e) => {
      const A = byId[e.a], B = byId[e.b];
      const k = e.ok ? p : p * 0.8;
      return { x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k, ok: e.ok, o: e.ok ? 1 : 1 - Math.max(0, (p - 0.6) / 0.4) };
    });
  });
  const hit = $derived(sent && !!dead && waves.slice(0, cur + 1).some((w) => w.some((e) => !e.ok && e.b === dead)));

  const result = $derived(
    !sent ? 'Press Send a task to push one task through this layout.' :
    !finished ? 'Messages in flight...' :
    outcome === 'ok' ? `Delivered. ${fullMsgs} messages, ${waves.length} hops end to end.` :
    outcome === 'partial' ? `The answer arrived, but part of the work was lost: ${dead ? agents.find((n) => n.id === dead)?.label : 'a node'} never replied, so the result is incomplete.` :
    `No answer. The task died at ${agents.find((n) => n.id === dead)?.label ?? 'a node'}, and nothing else could take over.`,
  );
  const spofText = $derived(spof.length ? `Single point of failure: ${spof.map((id) => agents.find((n) => n.id === id)?.label).join(', ')}` : 'No single point of failure: any one agent can drop out');

  function send() {
    if (reducedMotion()) { t = total; running = false; return; }
    t = 0; running = true;
  }
  function reset() { t = -1; running = false; }
  function pickLayout(i: number) { li = i; dead = null; reset(); }
  function pickDead(id: string | null) { dead = id; reset(); }

  let el: HTMLElement;
  onMount(() => loop((dt) => {
    if (!running) return;
    t += dt;
    if (t >= total) { t = total; running = false; }
  }, el));
</script>

<Shell {title} {hint}>
  <div bind:this={el} class="tg">
    <div class="tg-chips" role="tablist" aria-label="Layout">
      {#each LAYOUTS as l, i (l.id)}
        <button role="tab" aria-selected={li === i} class="tg-chip" class:on={li === i} onclick={() => pickLayout(i)}>{l.name}</button>
      {/each}
    </div>

    <div class="tg-main">
      <div class="tg-fig">
        <svg class="tg-svg" viewBox="0 0 460 250" role="img" aria-label="{L.name} layout with {agents.length} agent{agents.length === 1 ? '' : 's'}">
          {#each lines as [a, b]}
            <line x1={byId[a].x} y1={byId[a].y} x2={byId[b].x} y2={byId[b].y} class="tg-edge" class:used={used.has([a, b].sort().join('|'))} />
          {/each}
          {#each L.nodes as n (n.id)}
            {@const w = n.w ?? 68}
            {@const isDead = dead === n.id}
            <g class="tg-node" class:io={n.io} class:board={n.board} class:dead={isDead} class:hit={hit && isDead}>
              <rect x={n.x - w / 2} y={n.y - 15} width={w} height="30" rx={n.board ? 4 : 15} />
              <text x={n.x} y={n.y + 4.5} text-anchor="middle">{n.label}</text>
              {#if isDead}<text x={n.x + w / 2 - 2} y={n.y - 14} class="tg-x" text-anchor="middle">✕</text>{/if}
              {#if spof.includes(n.id) && !isDead}<text x={n.x + w / 2 - 2} y={n.y - 14} class="tg-warn" text-anchor="middle">!</text>{/if}
            </g>
          {/each}
          {#each dots as d}
            <circle cx={d.x} cy={d.y} r="5.5" class="tg-dot" class:bad={!d.ok} opacity={d.o} />
          {/each}
        </svg>
        <p class="tg-key"><span class="tg-warn">!</span> single point of failure <span class="tg-x">✕</span> killed node</p>
      </div>

      <div class="tg-side">
        <dl class="tg-stats">
          <dt>Messages</dt><dd>{sent ? msgs : 0}<small> / {fullMsgs}</small></dd>
          <dt>Longest chain (hops)</dt><dd>{sent ? hops : 0}<small> / {waves.length}</small></dd>
          <dt>Parallel branches</dt><dd>{parallel}</dd>
        </dl>
        <p class="tg-spof" class:none={!spof.length}>{spofText}</p>
        <div class="tg-kill">
          <span>Kill a node:</span>
          <button class="tg-k" class:on={dead === null} onclick={() => pickDead(null)}>none</button>
          {#each agents as n (n.id)}
            <button class="tg-k" class:on={dead === n.id} onclick={() => pickDead(dead === n.id ? null : n.id)}>{n.label}</button>
          {/each}
        </div>
        <div class="tg-ctl">
          <button class="btn" onclick={send}>Send a task</button>
          <button class="btn" onclick={reset} disabled={!sent}>Reset</button>
        </div>
        <p class="tg-res" class:bad={finished && outcome !== 'ok'} aria-live="polite">{result}</p>
      </div>
    </div>

    <div class="tg-notes">
      <p><b>Use it when:</b> {L.when}</p>
      <p><b>Watch out:</b> {L.watch}</p>
    </div>
  </div>
</Shell>

<style>
  .tg { min-width: 0; }
  .tg-chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .tg-chip { font: inherit; font-weight: 600; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel-2); color: var(--muted); cursor: pointer; }
  .tg-chip.on { color: var(--brass-2); border-color: var(--brass-2); }
  .tg-main { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 16px; margin-top: 12px; align-items: start; }
  .tg-fig, .tg-side { min-width: 0; }
  svg { width: 100%; height: auto; display: block; }
  .tg-edge { stroke: var(--line-strong); stroke-width: 1.5; }
  .tg-edge.used { stroke: var(--green); stroke-width: 2.5; }
  .tg-node rect { fill: var(--panel-2); stroke: var(--brass-2); stroke-width: 1.5; }
  .tg-node text { fill: var(--text); font: 600 12px var(--font-body); }
  .tg-node.io rect { stroke: var(--calm); stroke-dasharray: 3 2; }
  .tg-node.board rect { stroke: var(--warm); stroke-width: 2.5; }
  .tg-node.dead rect { stroke: var(--hyper); stroke-dasharray: 4 3; opacity: 0.55; }
  .tg-node.dead text:first-of-type { opacity: 0.5; }
  .tg-node.hit rect { fill: rgba(255, 90, 90, 0.18); }
  svg .tg-x, .tg-key .tg-x { fill: var(--hyper); color: var(--hyper); font: 700 13px var(--font-body); }
  svg .tg-warn, .tg-key .tg-warn { fill: var(--warm); color: var(--warm); font: 700 14px var(--font-body); }
  .tg-dot { fill: var(--warm); }
  .tg-dot.bad { fill: var(--hyper); }
  .tg-key { margin: 4px 0 0; font-size: 0.8rem; color: var(--muted); }
  .tg-stats { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; margin: 0 0 8px; font-size: 0.9rem; }
  .tg-stats dt { color: var(--muted); }
  .tg-stats dd { margin: 0; font-weight: 700; color: var(--brass-2); text-align: right; }
  .tg-stats small { color: var(--faint); font-weight: 400; }
  .tg-spof { margin: 0 0 10px; padding: 6px 10px; border-radius: 8px; border: 1px solid var(--warm); color: var(--warm); font-size: 0.88rem; }
  .tg-spof.none { border-color: var(--green); color: var(--green); }
  .tg-kill { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 0.88rem; color: var(--muted); }
  .tg-k { font: inherit; font-size: 0.8rem; padding: 3px 9px; border-radius: 999px; border: 1px solid var(--line); background: var(--panel-2); color: var(--muted); cursor: pointer; }
  .tg-k.on { color: var(--hyper); border-color: var(--hyper); }
  .tg-ctl { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
  .tg-res { margin: 8px 0 0; min-height: 3em; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
  .tg-res.bad { color: var(--hyper); }
  .tg-notes { margin-top: 10px; display: grid; gap: 4px; font-size: 0.9rem; color: var(--muted); }
  .tg-notes p { margin: 0; }
  .tg-notes b { color: var(--brass-2); }
  @media (max-width: 700px) { .tg-main { grid-template-columns: 1fr; } .tg-node text { font-size: 15px; } }
</style>
