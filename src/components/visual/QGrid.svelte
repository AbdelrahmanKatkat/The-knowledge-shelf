<script lang="ts">
  import { onMount } from 'svelte';
  import Shell from '../ui/Shell.svelte';
  import { loop, reducedMotion } from '../../lib/anim';

  /**
   * Real tabular Q-learning on a 5x5 grid: reach the goal (+1), avoid the pits (-1), a wall blocks the way.
   * Each move costs a tiny -0.02 so shorter routes win. Episodes use a seeded random generator, so Reset replays identically.
   */
  let {
    title = 'Learning by trial and error: Q-learning',
    hint = 'Press Step to play one episode, or Run to play many. Change epsilon, alpha and gamma and see how the agent learns.',
  }: { title?: string; hint?: string } = $props();

  const R = 5, C = 5, CS = 64, MAXSTEP = 30, STEPCOST = -0.02;
  const START = 20, GOAL = 4, PITS = [7, 18], WALL = 11; // cell = row * 5 + col
  const MOVES = [[-1, 0], [0, 1], [1, 0], [0, -1]]; // up right down left
  const ANG = [-90, 0, 90, 180];

  function rng(seed: number) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  let rand = rng(7);

  let eps = $state(0.3), alpha = $state(0.5), gamma = $state(0.9);
  let q = $state<number[]>(Array(R * C * 4).fill(0));
  let episodes = $state(0);
  let path = $state<number[]>([START]);
  let results = $state<boolean[]>([]);
  let running = $state(false);

  const maxQ = (s: number) => Math.max(q[s * 4], q[s * 4 + 1], q[s * 4 + 2], q[s * 4 + 3]);
  function move(s: number, a: number): number {
    const r = Math.floor(s / C) + MOVES[a][0], c = (s % C) + MOVES[a][1];
    if (r < 0 || r >= R || c < 0 || c >= C || r * C + c === WALL) return s; // bump: stay put
    return r * C + c;
  }
  function episode() {
    const nq = q.slice(); let s = START; const p = [s]; let won = false;
    for (let i = 0; i < MAXSTEP; i++) {
      const a = rand() < eps ? Math.floor(rand() * 4) : (() => { const m = Math.max(...[0, 1, 2, 3].map((k) => nq[s * 4 + k])); const t = [0, 1, 2, 3].filter((k) => nq[s * 4 + k] === m); return t[Math.floor(rand() * t.length)]; })();
      const s2 = move(s, a);
      const end = s2 === GOAL || PITS.includes(s2);
      const rew = s2 === GOAL ? 1 : PITS.includes(s2) ? -1 : STEPCOST;
      const target = rew + (end ? 0 : gamma * Math.max(nq[s2 * 4], nq[s2 * 4 + 1], nq[s2 * 4 + 2], nq[s2 * 4 + 3]));
      nq[s * 4 + a] += alpha * (target - nq[s * 4 + a]);
      s = s2; p.push(s);
      if (end) { won = s2 === GOAL; break; }
    }
    q = nq; path = p; episodes += 1; results = [...results.slice(-49), won];
  }
  function reset() { running = false; rand = rng(7); q = Array(R * C * 4).fill(0); episodes = 0; path = [START]; results = []; }

  const rate = $derived(results.length ? Math.round((results.filter(Boolean).length / results.length) * 100) : 0);
  const cells = $derived(Array.from({ length: R * C }, (_, s) => ({ s, v: maxQ(s), a: best0(s) })));
  function best0(s: number) { const m = maxQ(s); return m === 0 ? -1 : [0, 1, 2, 3].find((a) => q[s * 4 + a] === m)!; }
  const heat = (v: number) => (v >= 0 ? `color-mix(in srgb, var(--green) ${Math.min(75, v * 80)}%, transparent)` : `color-mix(in srgb, var(--hyper) ${Math.min(75, -v * 80)}%, transparent)`);
  const ctr = (s: number) => [(s % C) * CS + CS / 2, Math.floor(s / C) * CS + CS / 2];
  const verdict = $derived(
    episodes === 0 ? 'The agent knows nothing yet. Every move is a guess until it stumbles onto a reward.' :
    eps < 0.05 ? `Epsilon is ${eps.toFixed(2)}: almost pure exploitation. The agent repeats whatever looks best so far, so an early lucky or unlucky route can lock in and it may never find the goal.` :
    eps > 0.6 ? `Epsilon is ${eps.toFixed(2)}: mostly random moves. It sees everywhere, but wanders so much that it rarely finishes even once the arrows are right.` :
    rate >= 70 ? 'A balance: mostly follow the best-known arrow, sometimes try something else. The arrows now trace a route to the goal.' :
    'A balance of exploring and exploiting. Keep running: reward information spreads back one cell per visit.'
  );

  let el: HTMLElement;
  onMount(() => {
    let acc = 0;
    return loop((dt) => {
      if (!running) return;
      acc += dt;
      const every = reducedMotion() ? 0.6 : 0.12;
      while (acc > every) { acc -= every; episode(); if (episodes >= 1000) running = false; }
    }, el);
  });
</script>

<Shell {title} {hint}>
  <div bind:this={el} class="qg">
    <svg viewBox="0 0 {C * CS} {R * CS}" role="img" aria-label="5 by 5 grid with arrows showing the best learned move in each cell">
      {#each cells as c}
        {@const [x, y] = [(c.s % C) * CS, Math.floor(c.s / C) * CS]}
        <rect {x} {y} width={CS} height={CS} class="cell" style="fill:{c.s === WALL ? 'var(--panel-2)' : heat(c.v)}" />
        {#if c.s === WALL}<text x={x + CS / 2} y={y + CS / 2 + 5} class="lbl" text-anchor="middle">wall</text>
        {:else if c.s === GOAL}<text x={x + CS / 2} y={y + CS / 2 + 6} class="lbl big" text-anchor="middle" style="fill:var(--green)">+1</text>
        {:else if PITS.includes(c.s)}<text x={x + CS / 2} y={y + CS / 2 + 6} class="lbl big" text-anchor="middle" style="fill:var(--hyper)">pit</text>
        {:else if c.a >= 0}<path d="M-11 0 L8 0 M8 0 L2 -5 M8 0 L2 5" transform="translate({x + CS / 2} {y + CS / 2}) rotate({ANG[c.a]})" class="arrow" />{/if}
        {#if c.s === START}<text x={x + 4} y={y + 13} class="lbl">start</text>{/if}
      {/each}
      <polyline points={path.map((s) => ctr(s).join(',')).join(' ')} class="trail" />
      <circle cx={ctr(path[path.length - 1])[0]} cy={ctr(path[path.length - 1])[1]} r="8" class="agent" />
    </svg>
    <div class="side">
      <label><span>Exploration epsilon <b>{eps.toFixed(2)}</b></span><input type="range" min="0" max="1" step="0.05" bind:value={eps} /></label>
      <label><span>Learning rate alpha <b>{alpha.toFixed(2)}</b></span><input type="range" min="0.05" max="1" step="0.05" bind:value={alpha} /></label>
      <label><span>Discount gamma <b>{gamma.toFixed(2)}</b></span><input type="range" min="0" max="0.99" step="0.01" bind:value={gamma} /></label>
      <div class="btns">
        <button class="btn" onclick={episode}>Step one episode</button>
        <button class="btn" onclick={() => (running = !running)}>{running ? 'Pause' : 'Run'}</button>
        <button class="btn" onclick={reset}>Reset</button>
      </div>
      <p class="stat">Episodes <b>{episodes}</b> · reached goal in last {results.length}: <b>{rate}%</b></p>
    </div>
    <p class="verdict" aria-live="polite">{verdict}</p>
  </div>
</Shell>

<style>
  .qg { display: grid; grid-template-columns: minmax(0, 340px) 1fr; gap: 14px 22px; align-items: start; }
  svg { width: 100%; height: auto; display: block; border: 1px solid var(--line-strong); border-radius: 8px; }
  .cell { stroke: var(--line); stroke-width: 1; }
  .lbl { fill: var(--muted); font: 600 10px var(--font-body); }
  .lbl.big { font-size: 15px; }
  .arrow { fill: none; stroke: var(--cream); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
  .trail { fill: none; stroke: var(--warm); stroke-width: 2.5; stroke-linejoin: round; opacity: 0.85; }
  .agent { fill: var(--warm); stroke: var(--cream); stroke-width: 2; }
  .side { display: grid; gap: 10px; }
  label { display: grid; gap: 2px; font-weight: 600; }
  input[type='range'] { padding: 0; border: 0; background: none; accent-color: var(--brass-2); }
  .btns { display: flex; flex-wrap: wrap; gap: 8px; }
  .stat { margin: 0; color: var(--muted); font-size: 0.92rem; }
  .verdict { grid-column: 1 / -1; margin: 0; min-height: 3em; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
  @media (max-width: 760px) { .qg { grid-template-columns: 1fr; } }
</style>
