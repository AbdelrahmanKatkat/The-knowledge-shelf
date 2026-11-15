<script lang="ts">
  /** Line-art thumbnail of a chapter's main visual (brass on dark), like the mini diagrams in the mockup. */
  let { kind = 'Reveal', w = 200, h = 70 }: { kind?: string; w?: number; h?: number } = $props();
</script>

<svg viewBox="0 0 200 70" width={w} height={h} class="glyph" aria-hidden="true">
  {#if kind === 'StateMap'}
    <rect x="4" y="4" width="192" height="20" rx="3" class="f1" /><rect x="4" y="24" width="192" height="22" rx="0" class="f2" /><rect x="4" y="46" width="192" height="20" rx="3" class="f3" />
    <path d="M6 36 C30 34 40 12 60 14 S90 40 110 36 S140 8 160 12 S185 58 196 56" class="ln" />
    <circle cx="196" cy="56" r="4" class="dot" />
  {:else if kind === 'Venn'}
    <circle cx="82" cy="35" r="28" class="ring" /><circle cx="118" cy="35" r="28" class="ring" /><ellipse cx="100" cy="35" rx="10" ry="22" class="on-r" />
  {:else if kind === 'WeekTracker'}
    {#each [0, 1, 2] as r}{#each [0, 1, 2, 3, 4, 5, 6] as d}<rect x={30 + d * 21} y={10 + r * 18} width="17" height="14" rx="3" class={(r * 3 + d) % 4 === 0 ? 'on-r' : 'node'} />{/each}{/each}
  {:else if kind === 'Spectrum'}
    <rect x="4" y="22" width="192" height="26" class="f2" /><path d="M4 22H196M4 48H196" class="dash" />
    <path d="M6 35 C26 10 40 10 56 34 S86 62 104 36 S136 14 152 34 S180 50 196 30" class="ln" />
  {:else if kind === 'Cycle'}
    <circle cx="100" cy="35" r="26" class="ring" />
    {#each [0, 1, 2, 3, 4] as i}<circle cx={100 + Math.cos(i * 1.2566 - 1.57) * 26} cy={35 + Math.sin(i * 1.2566 - 1.57) * 26} r="7" class={i === 1 ? 'on' : 'node'} />{/each}
    <path d="M140 35h40" class="dash" /><rect x="168" y="27" width="26" height="16" rx="8" class="node" />
  {:else if kind === 'Compare'}
    {#each [0, 1, 2, 3] as i}<rect x={8 + i * 48} y="8" width="40" height="54" rx="4" class={i === 1 ? 'on-r' : 'node'} /><path d="M{14 + i * 48} 22h28M{14 + i * 48} 32h20M{14 + i * 48} 42h24" class="thin" />{/each}
  {:else if kind === 'Layers'}
    {#each [30, 22, 14, 7] as r, i}<circle cx="100" cy="35" {r} class={i === 2 ? 'on-r' : 'ring'} />{/each}
  {:else if kind === 'FlipCards'}
    <rect x="34" y="10" width="54" height="50" rx="5" class="node" transform="rotate(-6 61 35)" /><rect x="74" y="8" width="54" height="52" rx="5" class="on-r" /><rect x="114" y="10" width="54" height="50" rx="5" class="node" transform="rotate(6 141 35)" />
    <path d="M86 26h30M86 36h22" class="thin" />
  {:else if kind === 'Wheel'}
    {#each [0, 1, 2, 3, 4] as i}<path d="M100 35 L{100 + Math.cos(i * 1.2566) * 30} {35 + Math.sin(i * 1.2566) * 30}" class="thin" />{/each}
    <circle cx="100" cy="35" r="30" class="ring" /><circle cx="100" cy="35" r="12" class="node" />
  {:else if kind === 'Breathing'}
    <rect x="70" y="5" width="60" height="60" rx="4" class="ring" /><circle cx="100" cy="35" r="18" class="on-r" /><circle cx="70" cy="5" r="4" class="dot" />
  {:else if kind === 'Grounding'}
    {#each [5, 4, 3, 2, 1] as n, i}<circle cx={28 + i * 36} cy="35" r={8 + n * 2.4} class={i === 0 ? 'on-r' : 'ring'} /><text x={28 + i * 36} y="40" text-anchor="middle">{n}</text>{/each}
  {:else if kind === 'SelfTree'}
    <path d="M100 66V30M100 44L80 30M100 40L120 26M100 66l-14 4M100 66l14 4" class="ln" /><ellipse cx="100" cy="24" rx="40" ry="20" class="ring" />
  {:else if kind === 'TriggerLog'}
    {#each [18, 30, 14, 40, 24, 34, 12, 26] as hh, i}<rect x={30 + i * 18} y={62 - hh} width="10" height={hh} rx="2" class={hh > 30 ? 'on-r' : 'node'} />{/each}
  {:else if kind === 'CrisisPlan'}
    {#each [0, 1, 2, 3] as i}<circle cx="40" cy={10 + i * 16} r="5" class="node" /><path d="M54 {10 + i * 16}h{100 - i * 14}" class="thin" />{/each}
  {:else}
    {#each [0, 1, 2, 3] as i}<rect x={20 + i * 42} y="30" width="34" height="8" rx="4" class={i === 1 ? 'on-r' : 'node'} />{/each}
    <path d="M20 52h150" class="dash" />
  {/if}
</svg>

<style>
  .glyph { display: block; max-width: 100%; height: auto; }
  .ln { fill: none; stroke: var(--brass-2); stroke-width: 2.2; stroke-linecap: round; }
  .thin { fill: none; stroke: var(--brass); stroke-width: 1.4; stroke-linecap: round; opacity: 0.8; }
  .dash { fill: none; stroke: var(--brass); stroke-width: 1.2; stroke-dasharray: 4 4; opacity: 0.8; }
  .ring { fill: none; stroke: var(--brass); stroke-width: 1.5; }
  .node { fill: rgba(201, 164, 92, 0.08); stroke: var(--brass); stroke-width: 1.4; }
  .on, .on-r { fill: rgba(143, 214, 148, 0.25); stroke: var(--green); stroke-width: 1.6; }
  .dot { fill: var(--cream); }
  .f1 { fill: rgba(232, 131, 95, 0.12); } .f2 { fill: rgba(143, 214, 148, 0.14); } .f3 { fill: rgba(130, 169, 219, 0.12); }
  text { font: 700 11px var(--font-body); fill: var(--brass-2); }
</style>
