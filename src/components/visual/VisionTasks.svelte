<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** One scene, five vision tasks: see what each kind of model outputs. */
  let {
    title = 'One picture, five vision tasks',
    hint = 'Switch tabs to see what the model produces for the same scene. Click an object to follow it across tabs.',
  }: { title?: string; hint?: string } = $props();

  const TABS = ['Classification', 'Detection', 'Semantic segmentation', 'Instance segmentation', 'Keypoints'];
  const CAPTIONS = [
    'Output: one label (or a few scores) for the whole image. No idea where anything is.',
    'Output: a box and a class label for every object. Background is ignored.',
    'Output: a class for every pixel. Both cars share one colour: the model does not tell them apart.',
    'Output: a separate mask for every object. Each car gets its own colour, so you can count them.',
    'Output: named points on an object, here the joints of the person, so pose can be read off.',
  ];
  type O = { id: string; label: string; cls: string; box: [number, number, number, number] };
  const objs: O[] = [
    { id: 'car1', label: 'car', cls: 'car', box: [30, 150, 120, 56] },
    { id: 'car2', label: 'car', cls: 'car', box: [215, 168, 86, 40] },
    { id: 'person', label: 'person', cls: 'person', box: [322, 118, 36, 92] },
    { id: 'tree', label: 'tree', cls: 'tree', box: [150, 40, 70, 112] },
  ];
  const CLS: Record<string, string> = { car: 'var(--hyper)', person: 'var(--warm)', tree: 'var(--green)', road: 'var(--muted)', sky: 'var(--hypo)' };
  const INST: Record<string, string> = { car1: 'var(--hyper)', car2: 'var(--fawn)', person: 'var(--warm)', tree: 'var(--green)' };
  let tab = $state(0);
  let sel = $state<string | null>(null);

  const natural: Record<string, string> = { car1: '#b5534a', car2: '#4a7ab5', person: '#d9a066', tree: '#4f8a4f' };
  const fill = (o: O) => (tab === 2 ? CLS[o.cls] : tab === 3 ? INST[o.id] : natural[o.id]);
  const bg = (k: 'sky' | 'road') => (tab === 2 ? CLS[k] : tab === 3 ? 'var(--panel-2)' : k === 'sky' ? '#2c3f5c' : '#3a3a40');
  const info = $derived(sel ? objs.find((o) => o.id === sel)! : null);
  const verdict = $derived(
    !info ? CAPTIONS[tab]
      : `${CAPTIONS[tab]} Selected: the ${info.label}${tab === 0 ? ' (classification would not mention it, only the whole-image label)' : ''}.`,
  );
  const pick = (id: string) => (sel = sel === id ? null : id);
  const kp = [[340, 126], [340, 140], [330, 145], [350, 145], [327, 164], [353, 164], [335, 175], [345, 175], [334, 206], [346, 206]];
</script>

<Shell {title} {hint}>
  <div class="vt-tabs" role="tablist">
    {#each TABS as t, i}<button class="vt-tab" role="tab" aria-selected={tab === i} class:on={tab === i} onclick={() => (tab = i)}>{t}</button>{/each}
  </div>
  <svg viewBox="0 0 400 240" role="group" aria-label="A street scene with sky, road, two cars, a person and a tree">
    <rect width="400" height="150" fill={bg('sky')} />
    <rect y="150" width="400" height="90" fill={bg('road')} />
    {#if tab === 2}<text x="12" y="20" fill="var(--ink)" font-size="11">sky</text><text x="12" y="232" fill="var(--ink)" font-size="11">road</text>{/if}
    <!-- tree -->
    <g role="button" tabindex="0" aria-label="tree" class="obj" onclick={() => pick('tree')} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && pick('tree')}>
      <rect x="180" y="110" width="10" height="42" fill={tab > 1 && tab < 4 ? fill(objs[3]) : '#6b4a2e'} />
      <circle cx="185" cy="80" r="38" fill={fill(objs[3])} /><circle cx="170" cy="95" r="22" fill={fill(objs[3])} /><circle cx="204" cy="95" r="22" fill={fill(objs[3])} />
    </g>
    <!-- cars -->
    {#each [{ o: objs[0], wy: 206, ww: [58, 122] }, { o: objs[1], wy: 207, ww: [236, 282] }] as c}
      <g role="button" tabindex="0" aria-label={c.o.id === 'car1' ? 'left car' : 'right car'} class="obj" onclick={() => pick(c.o.id)} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && pick(c.o.id)}>
        <rect x={c.o.box[0]} y={c.o.box[1] + c.o.box[3] * 0.35} width={c.o.box[2]} height={c.o.box[3] * 0.5} rx="6" fill={fill(c.o)} />
        <rect x={c.o.box[0] + c.o.box[2] * 0.22} y={c.o.box[1]} width={c.o.box[2] * 0.52} height={c.o.box[3] * 0.4} rx="6" fill={fill(c.o)} />
        {#each c.ww as wx}<circle cx={wx} cy={c.wy} r={c.o.box[3] * 0.18} fill={tab === 2 || tab === 3 ? fill(c.o) : '#18181c'} stroke="var(--ink)" stroke-width={tab === 2 || tab === 3 ? 0 : 1} />{/each}
      </g>
    {/each}
    <!-- person -->
    <g role="button" tabindex="0" aria-label="person" class="obj" onclick={() => pick('person')} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && pick('person')}>
      <circle cx="340" cy="128" r="9" fill={fill(objs[2])} />
      <rect x="329" y="140" width="22" height="34" rx="5" fill={fill(objs[2])} />
      <rect x="332" y="172" width="7" height="38" fill={fill(objs[2])} /><rect x="341" y="172" width="7" height="38" fill={fill(objs[2])} />
    </g>
    <!-- overlays -->
    {#if tab === 1}
      {#each objs as o}
        <rect x={o.box[0]} y={o.box[1]} width={o.box[2]} height={o.box[3]} fill="none" stroke={CLS[o.cls]} stroke-width="2.5" class="pe" />
        <rect x={o.box[0]} y={o.box[1] - 15} width={o.label.length * 7 + 10} height="15" fill={CLS[o.cls]} class="pe" />
        <text x={o.box[0] + 5} y={o.box[1] - 4} fill="#111" font-size="11" class="pe">{o.label}</text>
      {/each}
    {:else if tab === 4}
      {#each kp as [x, y], i}<circle cx={x} cy={y} r="3.6" fill="var(--cream)" stroke="#111" stroke-width="1" class="pe" />{/each}
      {#each [[0, 1], [1, 2], [1, 3], [2, 4], [3, 5], [1, 6], [1, 7], [6, 8], [7, 9]] as [a, b]}<line x1={kp[a][0]} y1={kp[a][1]} x2={kp[b][0]} y2={kp[b][1]} stroke="var(--cream)" stroke-width="1.5" class="pe" />{/each}
    {/if}
    {#if tab === 0}<g class="pe"><rect x="10" y="10" width="170" height="26" rx="4" fill="rgba(0,0,0,0.65)" /><text x="20" y="28" fill="var(--cream)" font-size="13">street scene  (0.93)</text></g>{/if}
    {#if info}<rect x={info.box[0] - 3} y={info.box[1] - 3} width={info.box[2] + 6} height={info.box[3] + 6} fill="none" stroke="var(--cream)" stroke-width="2" stroke-dasharray="5 3" class="pe" />{/if}
  </svg>
  <div class="vt-chips">{#each objs as o}<button class="chip" class:sel={sel === o.id} aria-pressed={sel === o.id} onclick={() => pick(o.id)}>{o.id === 'car1' ? 'left car' : o.id === 'car2' ? 'right car' : o.label}</button>{/each}</div>
  <p class="verdict" aria-live="polite">{verdict}</p>
</Shell>

<style>
  .vt-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  .vt-tab { border: 1px solid var(--line); background: transparent; color: var(--muted); border-radius: 999px; padding: 4px 12px; cursor: pointer; font: inherit; font-size: 0.85rem; }
  .vt-tab.on { color: var(--ink); background: var(--brass-2); border-color: var(--brass-2); }
  svg { width: 100%; height: auto; display: block; border: 1px solid var(--line); border-radius: 6px; max-width: 640px; }
  .obj { cursor: pointer; }
  .obj:focus-visible { outline: 2px solid var(--warm); }
  .pe { pointer-events: none; }
  .vt-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .chip { border: 1px solid var(--line); background: transparent; color: var(--text); border-radius: 999px; padding: 2px 10px; cursor: pointer; font: inherit; font-size: 0.82rem; }
  .chip.sel { border-color: var(--cream); background: rgba(255, 255, 255, 0.1); }
  .verdict { margin: 12px 0 0; font: italic 1.05rem var(--font-display); color: var(--cream); }
</style>
