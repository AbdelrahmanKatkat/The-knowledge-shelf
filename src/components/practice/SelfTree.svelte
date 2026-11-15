<script lang="ts">
  import Shell from '../ui/Shell.svelte';
  import { Persisted } from '../../lib/persisted.svelte';
  import { downloadText } from '../../lib/store';
  import { icon } from '../../data/icons';

  let { id = 'self-tree', title = 'Grow your self-tree' }: { id?: string; title?: string } = $props();

  const PARTS = [
    { key: 'roots', label: 'Roots', ask: 'What grounds you? Values, people, places, beliefs you chose.', color: 'var(--wood-3)' },
    { key: 'trunk', label: 'Trunk', ask: 'What is true about you on a good day and a bad day?', color: 'var(--brass)' },
    { key: 'branches', label: 'Branches', ask: 'Where do you reach? Roles, interests, things you are growing into.', color: 'var(--green-2)' },
    { key: 'leaves', label: 'Leaves', ask: 'What are you proud of, even quietly? Strengths, kindnesses, small wins.', color: 'var(--green)' },
  ];
  const st = new Persisted<Record<string, string[]>>(`practice:${id}`, {});
  let part = $state('roots');
  let draft = $state('');
  const cur = $derived(PARTS.find((p) => p.key === part)!);
  const get = (k: string) => st.value[k] ?? [];

  function add(e: Event) {
    e.preventDefault();
    const t = draft.trim();
    if (!t) return;
    st.value = { ...st.value, [part]: [...get(part), t] };
    draft = '';
  }
  function del(k: string, i: number) { st.value = { ...st.value, [k]: get(k).filter((_, j) => j !== i) }; }

  // fixed positions for labels on the drawing
  const leafPos = (i: number) => { const a = -Math.PI / 2 + (i - (get('leaves').length - 1) / 2) * 0.42; return { x: 200 + Math.cos(a) * 125, y: 150 + Math.sin(a) * 95 }; };
  const branchPos = (i: number) => { const n = get('branches').length; const x = 200 + (i - (n - 1) / 2) * (300 / Math.max(n, 2)); return { x, y: 180 - (i % 2) * 22 }; };
  const rootPos = (i: number) => { const n = get('roots').length; return { x: 200 + (i - (n - 1) / 2) * (320 / Math.max(n, 2)), y: 372 + (i % 2) * 16 }; };
  function exportMd() {
    downloadText(`${id}.md`, [`# ${title}`, '', ...PARTS.flatMap((p) => [`## ${p.label}`, '', ...(get(p.key).length ? get(p.key).map((x) => `- ${x}`) : ['_(empty)_']), ''])].join('\n'));
  }
</script>

<Shell kind="practice" anchor={id} {title} hint="Centre is you. Pick a part of the tree, then add words to it. Watch it fill in." private>
  {#snippet tools()}
    <button class="btn small" onclick={exportMd}>{@html icon('download', 14)} Save file</button>
  {/snippet}
  <div class="wrap">
    <svg viewBox="0 0 400 400" role="img" aria-label="Your self-tree">
      <ellipse cx="200" cy="140" rx="165" ry="115" class="canopy" class:hot={part === 'leaves' || part === 'branches'} />
      <path d="M200 330 C196 280 196 240 200 180 M200 240 C170 215 140 205 110 180 M200 225 C230 205 262 195 292 172 M200 200 C186 170 170 150 150 130 M200 200 C214 170 232 150 254 126" class="wood" class:hot={part === 'branches'} />
      <path d="M182 330 Q200 300 218 330 Z M200 330 V350 M200 345 C170 360 140 365 100 372 M200 345 C230 360 262 365 300 372 M200 350 C190 368 180 380 170 392 M200 350 C210 368 222 380 232 392" class="root" class:hot={part === 'roots'} />
      <rect x="168" y="250" width="64" height="60" rx="10" class="trunk" class:hot={part === 'trunk'} />
      <text x="200" y="276" text-anchor="middle" class="me">me</text>
      <text x="200" y="294" text-anchor="middle" class="tiny">{get('trunk').length ? get('trunk')[0].slice(0, 12) : ''}</text>
      {#each get('leaves').slice(0, 9) as l, i}{@const p = leafPos(i)}<g class="leaf"><ellipse cx={p.x} cy={p.y} rx="40" ry="14" /><text x={p.x} y={p.y + 4} text-anchor="middle">{l.slice(0, 14)}</text></g>{/each}
      {#each get('branches').slice(0, 6) as b, i}{@const p = branchPos(i)}<text x={p.x} y={p.y} text-anchor="middle" class="br">{b.slice(0, 16)}</text>{/each}
      {#each get('roots').slice(0, 6) as r, i}{@const p = rootPos(i)}<text x={p.x} y={p.y} text-anchor="middle" class="rt">{r.slice(0, 16)}</text>{/each}
    </svg>
    <div class="side">
      <div class="parts" role="tablist">
        {#each PARTS as p}<button role="tab" aria-selected={part === p.key} class:on={part === p.key} style="--c:{p.color}" onclick={() => (part = p.key)}>{p.label} <small>{get(p.key).length}</small></button>{/each}
      </div>
      <p class="ask">{cur.ask}</p>
      <form onsubmit={add} class="add"><input bind:value={draft} placeholder="Add a word or phrase…" aria-label="Add to {cur.label}" /><button class="btn small" type="submit">{@html icon('plus', 14)}</button></form>
      <ul>{#each get(part) as x, i}<li><span>{x}</span><button aria-label="Remove" onclick={() => del(part, i)}>{@html icon('x', 13)}</button></li>{/each}</ul>
    </div>
  </div>
</Shell>

<style>
  .wrap { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 18px; align-items: start; }
  svg { width: 100%; height: auto; }
  .canopy { fill: color-mix(in srgb, var(--green) 8%, transparent); stroke: var(--green-2); stroke-dasharray: 4 6; transition: all 0.4s; }
  .wood, .root { fill: none; stroke: var(--wood-3); stroke-width: 6; stroke-linecap: round; transition: stroke 0.3s; }
  .root { stroke-width: 4; }
  .hot { stroke: var(--brass-2) !important; }
  .canopy.hot { fill: color-mix(in srgb, var(--green) 16%, transparent); }
  .trunk { fill: var(--wood-2); stroke: var(--wood-3); stroke-width: 2; }
  .trunk.hot { stroke: var(--brass-2); stroke-width: 3; }
  .me { font: italic 600 18px var(--font-display); fill: var(--cream); }
  .tiny { font-size: 9px; fill: var(--cream); opacity: 0.8; }
  .leaf ellipse { fill: color-mix(in srgb, var(--green) 30%, var(--panel)); stroke: var(--green); animation: grow 0.5s ease; transform-box: fill-box; transform-origin: center; }
  .leaf text, .br, .rt { font: 600 10.5px var(--font-body); fill: var(--text); }
  .rt { fill: var(--brass-2); }
  .parts { display: flex; flex-wrap: wrap; gap: 6px; }
  .parts button { border: 1px solid var(--line); background: none; border-radius: 999px; padding: 6px 12px; cursor: pointer; font-weight: 600; font-size: 0.88rem; }
  .parts button.on { border-color: var(--c); background: color-mix(in srgb, var(--c) 18%, transparent); }
  .parts small { opacity: 0.7; font-weight: 500; }
  .ask { font-family: var(--font-display); color: var(--brass-2); margin: 12px 0 8px; }
  .add { display: flex; gap: 6px; }
  ul { list-style: none; padding: 0; margin: 10px 0 0; display: grid; gap: 4px; }
  li { display: flex; justify-content: space-between; padding: 6px 10px; border-radius: 8px; background: rgba(0, 0, 0, 0.15); }
  li button { background: none; border: 0; color: var(--muted); cursor: pointer; display: flex; }
  @keyframes grow { from { transform: scale(0); } }
  @media (max-width: 700px) { .wrap { grid-template-columns: 1fr; } }
</style>
