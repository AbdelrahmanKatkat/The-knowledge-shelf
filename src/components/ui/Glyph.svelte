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
  {:else if kind === 'GradientDescent'}
    <path d="M6 14 C40 70 70 70 100 34 S160 -4 194 40" class="ln" /><circle cx="52" cy="48" r="6" class="dot" /><path d="M30 28l12 14M68 56l8 2" class="dash" />
  {:else if kind === 'Neuron'}
    {#each [14, 35, 56] as y}<path d="M30 {y}L128 35" class="thin" /><circle cx="22" cy={y} r="8" class="node" />{/each}
    <circle cx="142" cy="35" r="16" class="on-r" /><path d="M162 35h28" class="ln" />
  {:else if kind === 'TensorShapes'}
    {#each [0, 1, 2] as i}<rect x={60 + i * 14} y={34 - i * 12} width="56" height="34" rx="3" class={i === 2 ? 'on-r' : 'node'} />{/each}
    <path d="M70 52h36M70 60h24" class="thin" />
  {:else if kind === 'FitCurve'}
    {#each [[20, 50], [44, 28], [70, 40], [96, 18], [124, 36], [152, 14], [178, 26]] as [x, y]}<circle cx={x} cy={y} r="4" class="dot" />{/each}
    <path d="M10 56 C50 8 90 70 130 24 S170 20 192 14" class="ln" />
  {:else if kind === 'TrainCurves'}
    <path d="M10 10V60H192" class="dash" /><path d="M12 14C40 52 70 56 192 58" class="ln" /><path d="M12 22C40 46 70 44 110 40S160 30 192 18" class="thin" />
  {:else if kind === 'ConvLab'}
    {#each [0, 1, 2, 3] as r}{#each [0, 1, 2, 3] as c}<rect x={14 + c * 16} y={6 + r * 14} width="14" height="12" rx="2" class={(r + c) % 3 === 0 ? 'on-r' : 'node'} />{/each}{/each}
    <path d="M90 35h28" class="dash" /><rect x="128" y="18" width="34" height="34" rx="3" class="ring" /><rect x="136" y="26" width="18" height="18" rx="2" class="on-r" />
  {:else if kind === 'Temperature'}
    {#each [48, 36, 24, 14, 8, 4] as hh, i}<rect x={20 + i * 29} y={62 - hh} width="20" height={hh} rx="3" class={i === 0 ? 'on-r' : 'node'} />{/each}
  {:else if kind === 'ProblemPicker'}
    <circle cx="30" cy="35" r="10" class="node" /><path d="M40 35h30M70 35l40-20M70 35h40M70 35l40 20" class="thin" />
    {#each [15, 35, 55] as y}<rect x="112" y={y - 7} width="70" height="14" rx="7" class={y === 35 ? 'on-r' : 'node'} />{/each}
  {:else if kind === 'PixelGrid'}
    {#each [0, 1, 2, 3, 4] as r}{#each [0, 1, 2, 3, 4, 5, 6, 7] as c}<rect x={30 + c * 18} y={4 + r * 13} width="15" height="11" rx="2" class={(r === 2 || c === 3 || c === 4) && (r + c) % 2 === 0 ? 'on-r' : 'node'} />{/each}{/each}
  {:else if kind === 'StridePad'}
    {#each [0, 1, 2, 3, 4] as i}<rect x={14 + i * 18} y="12" width="16" height="46" rx="2" class="node" />{/each}
    <rect x="32" y="8" width="54" height="54" rx="3" class="ring" /><path d="M100 35h24" class="dash" /><rect x="132" y="22" width="22" height="26" rx="3" class="on-r" />
  {:else if kind === 'Augmenter'}
    <rect x="12" y="12" width="52" height="46" rx="4" class="node" /><rect x="84" y="8" width="52" height="46" rx="4" class="node" transform="rotate(8 110 31)" /><rect x="140" y="16" width="48" height="46" rx="4" class="on-r" />
  {:else if kind === 'IoUBoxes'}
    <rect x="40" y="10" width="80" height="44" rx="2" class="ring" /><rect x="76" y="26" width="84" height="38" rx="2" class="ring" /><rect x="76" y="26" width="44" height="28" class="on-r" />
  {:else if kind === 'NmsLab'}
    <rect x="30" y="12" width="70" height="48" class="node" /><rect x="40" y="18" width="70" height="46" class="node" /><rect x="34" y="14" width="68" height="46" class="on-r" /><rect x="128" y="20" width="50" height="38" class="ring" />
  {:else if kind === 'AnchorGrid'}
    {#each [0, 1, 2, 3] as i}<path d="M{20 + i * 50} 4V66M10 {10 + i * 18}H190" class="thin" />{/each}
    <rect x="76" y="20" width="40" height="40" class="ring" /><rect x="66" y="28" width="62" height="24" class="on-r" /><rect x="84" y="12" width="26" height="46" class="ring" />
  {:else if kind === 'VisionTasks'}
    <rect x="8" y="14" width="56" height="44" rx="3" class="ring" /><rect x="72" y="14" width="56" height="44" rx="3" class="node" /><rect x="136" y="14" width="56" height="44" rx="3" class="on-r" />
    <circle cx="36" cy="36" r="9" class="dot" /><circle cx="164" cy="36" r="12" class="node" />
  {:else if kind === 'BottleneckLab'}
    <path d="M14 8L66 24V46L14 62Z" class="node" /><path d="M66 24L100 30V40L66 46" class="on-r" /><path d="M186 8L134 24V46L186 62Z" class="node" /><path d="M134 24L100 30" class="thin" />
  {:else if kind === 'GanTug'}
    <path d="M10 60C30 60 40 12 60 12S90 60 110 60" class="ln" /><path d="M90 60C110 60 120 22 140 22S170 60 192 60" class="thin" /><circle cx="140" cy="22" r="4" class="dot" />
  {:else if kind === 'QGrid'}
    {#each [0, 1, 2, 3] as r}{#each [0, 1, 2, 3, 4, 5] as c}<rect x={26 + c * 25} y={6 + r * 16} width="22" height="13" rx="2" class={r === 0 && c === 5 ? 'on-r' : 'node'} />{/each}{/each}
    <path d="M32 54h40l8-14h32" class="ln" />
  {:else if kind === 'VisionPicker'}
    <circle cx="30" cy="35" r="10" class="node" /><path d="M40 35h30M70 35l40-20M70 35h40M70 35l40 20" class="thin" />
    {#each [15, 35, 55] as y}<rect x="112" y={y - 7} width="70" height="14" rx="7" class={y === 15 ? 'on-r' : 'node'} />{/each}
  {:else if kind === 'TraceGraph'}
    {#each [14, 35, 56] as y}<circle cx="24" cy={y} r="7" class="node" />{/each}{#each [8, 24, 40, 56] as y}<rect x="86" y={y - 5} width="28" height="10" rx="3" class="node" />{/each}{#each [14, 35, 56] as y}<circle cx="176" cy={y} r="7" class={y === 35 ? 'on-r' : 'node'} />{/each}
    <path d="M31 14L86 8M31 35L86 24M31 35L86 40M31 56L86 56M114 8L169 14M114 24L169 35M114 40L169 35M114 56L169 56" class="thin" />
  {:else if kind === 'SwimLane'}
    {#each [0, 1, 2] as r}<rect x="6" y={6 + r * 21} width="188" height="19" rx="3" class="node" />{/each}
    <rect x="22" y="9" width="30" height="13" rx="3" class="on-r" /><rect x="70" y="30" width="30" height="13" rx="3" class="node" /><rect x="118" y="51" width="30" height="13" rx="3" class="node" /><path d="M52 16h18l0 20M100 36h18l0 20" class="ln" />
  {:else if kind === 'StateDiagram'}
    <circle cx="30" cy="35" r="14" class="node" /><circle cx="100" cy="35" r="14" class="on-r" /><circle cx="170" cy="35" r="14" class="node" /><path d="M44 35h42M114 35h42" class="ln" />
  {:else if kind === 'DecisionTable'}
    {#each [0, 1, 2, 3] as r}{#each [0, 1, 2, 3] as c}<rect x={20 + c * 44} y={6 + r * 15} width="40" height="12" rx="2" class={r === 2 ? 'on-r' : 'node'} />{/each}{/each}
  {:else if kind === 'ThreePoint'}
    <path d="M10 60C40 58 60 8 100 8S160 58 192 60" class="ln" /><path d="M100 8V62M60 36V62M140 36V62" class="dash" />
  {:else if kind === 'ValueCalc'}
    {#each [-18, -8, 6, 18, 30, 42, 52] as hh, i}<rect x={20 + i * 24} y={hh < 0 ? 38 : 38 - hh} width="16" height={Math.abs(hh)} rx="2" class={hh < 0 ? 'node' : 'on-r'} />{/each}
    <path d="M10 38h184" class="dash" />
  {:else if kind === 'AgentLoop'}
    <circle cx="100" cy="35" r="24" class="ring" /><path d="M100 11l6 4-6 4M124 35l-4 6-4-6M100 59l-6-4 6-4M76 35l4-6 4 6" class="ln" /><circle cx="100" cy="35" r="7" class="on-r" />
  {:else if kind === 'Topology'}
    <circle cx="100" cy="14" r="8" class="on-r" />{#each [30, 100, 170] as x}<circle cx={x} cy="54" r="8" class="node" /><path d="M100 22L{x} 46" class="thin" />{/each}<path d="M38 54h54M108 54h54" class="dash" />
  {:else if kind === 'RetrievalLab'}
    {#each [0, 1, 2, 3, 4] as i}<rect x="14" y={8 + i * 12} width={150 - i * 28} height="8" rx="4" class={i < 2 ? 'on-r' : 'node'} />{/each}<circle cx="180" cy="22" r="9" class="ring" /><path d="M187 29l7 7" class="ln" />
  {:else if kind === 'TradeoffLab'}
    <path d="M100 6L184 60H16Z" class="ring" /><circle cx="100" cy="6" r="5" class="node" /><circle cx="184" cy="60" r="5" class="node" /><circle cx="16" cy="60" r="5" class="node" /><circle cx="108" cy="44" r="7" class="on-r" />
  {:else if kind === 'GuardLayers'}
    {#each [0, 1, 2, 3] as i}<rect x={44 + i * 28} y="8" width="8" height="54" rx="3" class={i === 2 ? 'on-r' : 'node'} />{/each}<path d="M8 35h34M52 35h20" class="ln" /><path d="M88 28l10 14M98 28L88 42" class="dash" />
  {:else if kind === 'BanditSim'}
    <path d="M8 60C50 56 80 40 110 28S170 10 192 8" class="ln" /><path d="M8 60C50 58 90 52 120 46S170 34 192 30" class="dash" />{#each [30, 80, 130, 175] as x, i}<circle cx={x} cy={58 - i * 12} r="3" class="dot" />{/each}
  {:else if kind === 'AgentCanvas'}
    {#each [0, 1, 2] as c}{#each [0, 1] as r}<rect x={10 + c * 63} y={6 + r * 32} width="58" height="28" rx="4" class={c === 0 && r === 0 ? 'on-r' : 'node'} />{/each}{/each}
  {:else if kind === 'EvalBoard'}
    {#each [0, 1, 2, 3] as i}<rect x="14" y={8 + i * 15} width="120" height="10" rx="3" class="node" /><circle cx={158} cy={13 + i * 15} r="5" class={i === 2 ? 'ring' : 'on-r'} />{/each}
  {:else if kind === 'ReqSorter'}
    {#each [0, 1, 2, 3, 4] as i}<rect x={10 + i * 38} y="40" width="32" height="22" rx="3" class={i === 2 ? 'on-r' : 'node'} />{/each}<rect x="62" y="8" width="76" height="20" rx="4" class="ring" /><path d="M100 28v10" class="dash" />
  {:else if kind === 'QuizDeck'}
    <rect x="40" y="6" width="120" height="18" rx="4" class="ring" />{#each [0, 1, 2] as i}<rect x="40" y={30 + i * 14} width="120" height="11" rx="5" class={i === 1 ? 'on-r' : 'node'} />{/each}
  {:else if kind === 'AnswerCards'}
    <rect x="22" y="12" width="70" height="46" rx="5" class="node" /><rect x="108" y="12" width="70" height="46" rx="5" class="on-r" /><path d="M32 28h50M32 38h34M118 28h50M118 38h40" class="thin" />
  {:else if kind === 'StoryBuilder'}
    <rect x="34" y="8" width="132" height="54" rx="5" class="ring" /><path d="M46 22h60M46 34h100M46 46h76" class="thin" /><circle cx="150" cy="22" r="5" class="on-r" />
  {:else if kind === 'QuadGrid'}
    {#each [0, 1] as r}{#each [0, 1] as c}<rect x={34 + c * 70} y={6 + r * 32} width="64" height="28" rx="4" class={r === 0 && c === 1 ? 'on-r' : 'node'} />{/each}{/each}
  {:else if kind === 'PriorityBoard'}
    {#each [0, 1, 2, 3] as c}<rect x={10 + c * 47} y="8" width="42" height="54" rx="4" class="node" />{#each [0, 1] as k}<rect x={14 + c * 47} y={14 + k * 18 + c * 2} width="34" height="12" rx="3" class={c === 0 ? 'on-r' : 'thin'} />{/each}{/each}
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
