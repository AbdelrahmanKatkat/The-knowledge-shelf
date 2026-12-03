<script lang="ts">
  import Shell from '../ui/Shell.svelte';

  /** Memory retrieval for an agent: score each note on relevance, recency and importance, then fit the best into a token budget. */
  let {
    title = 'What does the agent remember right now?',
    hint = 'The prompt has limited room. Change the weights and watch which memories make it in, and which get dropped.',
  }: { title?: string; hint?: string } = $props();

  type Note = { text: string; age: number; imp: number };
  const NOTES: Note[] = [
    { text: 'Sam is allergic to peanuts and must avoid them in any recipe or restaurant pick.', age: 120, imp: 5 },
    { text: 'Sam\'s flight to Berlin is booked for 14 March, window seat, with a hotel near the main station.', age: 12, imp: 4 },
    { text: 'Sam wants the weekly report sent on Fridays in short bullet points.', age: 45, imp: 3 },
    { text: 'Yesterday Sam mentioned that the office coffee machine is broken again.', age: 1, imp: 1 },
    { text: 'Sam prefers vegetarian restaurants and dislikes very loud places.', age: 60, imp: 3 },
    { text: 'Sam\'s manager is Priya. Budget questions go to her before anything goes to finance.', age: 30, imp: 4 },
    { text: 'This morning Sam complained about the rain and asked about the weather.', age: 0, imp: 1 },
    { text: 'Sam\'s passport expires in August, so renew it before booking any trip outside the EU.', age: 90, imp: 5 },
    { text: 'Last week Sam tried the new pasta place near the office and liked the lunch menu.', age: 7, imp: 2 },
    { text: 'Sam\'s travel budget this quarter is 1500, and hotels must stay under 150 a night.', age: 20, imp: 4 },
  ];
  const PRESETS = [
    'Book a restaurant for dinner on Friday',
    'Plan my trip to Berlin and pick a hotel',
    'Who should I ask about the budget?',
    'Will it rain today, do I need an umbrella?',
  ];

  const STOP = new Set('the and for with that this you your are was were what when who how should need can does did have has about from into onto not but all any one out our his her its they them will would could than then there here pick'.split(' '));
  const words = (s: string) =>
    s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w));
  const noteWords = NOTES.map((n) => new Set(words(n.text)));
  /** Rarer words count more: a match on "restaurant" says more than a match on "sam". */
  const idf = (w: string) => Math.log(1 + NOTES.length / (1 + noteWords.filter((s) => s.has(w)).length));
  const tokens = (n: Note) => Math.ceil(n.text.length / 4) + 4;
  const HALF_LIFE = 21; // days: a note this old counts half as recent

  let q = $state(PRESETS[0]);
  let w1 = $state(0.6); // relevance
  let w2 = $state(0.2); // recency
  let w3 = $state(0.2); // importance
  let k = $state(4);
  let budget = $state(110);

  const qWords = $derived([...new Set(words(q))]);
  const wsum = $derived(w1 + w2 + w3);

  const rows = $derived.by(() => {
    const qTotal = qWords.reduce((a, w) => a + idf(w), 0);
    const list = NOTES.map((n, i) => {
      const hit = qTotal > 0 ? qWords.filter((w) => noteWords[i].has(w)).reduce((a, w) => a + idf(w), 0) / qTotal : 0;
      const rel = Math.min(1, hit);
      const rec = Math.pow(0.5, n.age / HALF_LIFE);
      const imp = n.imp / 5;
      const score = w1 * rel + w2 * rec + w3 * imp;
      return { i, n, rel, rec, imp, score, tok: tokens(n), status: 'below' as 'in' | 'budget' | 'below' };
    }).sort((a, b) => b.score - a.score || a.i - b.i);
    let used = 0;
    list.forEach((r, rank) => {
      if (rank >= k) return;
      if (used + r.tok <= budget) { r.status = 'in'; used += r.tok; } else r.status = 'budget';
    });
    return list;
  });
  const used = $derived(rows.filter((r) => r.status === 'in').reduce((a, r) => a + r.tok, 0));
  const inCount = $derived(rows.filter((r) => r.status === 'in').length);

  const reading = $derived.by(() => {
    if (wsum === 0) return 'All weights are zero, so every note scores the same. Give at least one signal some weight.';
    if (qWords.length === 0) return 'Type a query: with no words to match, relevance is zero for every note.';
    const top = rows[0];
    const c = { rel: w1 * top.rel, rec: w2 * top.rec, imp: w3 * top.imp };
    const big = (Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]) as 'rel' | 'rec' | 'imp';
    let s: string;
    if (big === 'rel') s = 'The top note wins on relevance: it matches the words of the query. Check that recent and important notes still get a say.';
    else if (big === 'rec' && top.rel < 0.3) s = 'A recent but barely relevant note wins because recency is weighted too high. Fresh is not the same as useful.';
    else if (big === 'imp' && top.rel < 0.3) s = 'An important but off-topic note wins. Importance should lift a matching note, not replace matching.';
    else s = 'The top note is carried by recency and importance more than by matching the query.';
    const bestRel = [...rows].sort((a, b) => b.rel - a.rel)[0];
    if (bestRel.rel > 0 && bestRel.status !== 'in') s += bestRel.status === 'budget' ? ' The best keyword match was dropped by the token budget.' : ' The best keyword match is not in the prompt: raise k or its weight.';
    if (inCount === 0) s = 'Nothing fits: the budget is smaller than every note you asked for. The agent would answer with no memory at all.';
    return s;
  });
  const pct = (v: number) => (wsum > 0 ? (v / wsum) * 100 : 0);
  const STATUS = { in: 'In prompt', budget: 'Dropped: budget', below: 'Below top-k' };
</script>

<Shell {title} {hint}>
  <div class="rl">
    <div class="rl-q">
      <label class="rl-qlab" for="rl-query">Query (what the agent is working on now)</label>
      <input id="rl-query" class="rl-input" type="text" bind:value={q} maxlength="120" />
      <div class="rl-pre">
        {#each PRESETS as p}
          <button class="rl-p" class:on={q === p} onclick={() => (q = p)}>{p}</button>
        {/each}
      </div>
    </div>

    <div class="rl-ctl">
      <label class="rl-sl"><span><i class="rl-d r"></i>Relevance weight <b>{w1.toFixed(2)}</b></span><input type="range" min="0" max="1" step="0.05" bind:value={w1} /></label>
      <label class="rl-sl"><span><i class="rl-d c"></i>Recency weight <b>{w2.toFixed(2)}</b></span><input type="range" min="0" max="1" step="0.05" bind:value={w2} /></label>
      <label class="rl-sl"><span><i class="rl-d i"></i>Importance weight <b>{w3.toFixed(2)}</b></span><input type="range" min="0" max="1" step="0.05" bind:value={w3} /></label>
      <label class="rl-sl"><span>Top-k <b>{k}</b></span><input type="range" min="1" max="5" step="1" bind:value={k} /></label>
      <label class="rl-sl"><span>Token budget <b>{budget}</b></span><input type="range" min="20" max="250" step="10" bind:value={budget} /></label>
    </div>

    <ol class="rl-list">
      {#each rows as r, rank (r.i)}
        <li class="rl-row {r.status}">
          <div class="rl-top">
            <span class="rl-rank">{rank + 1}</span>
            <span class="rl-tx">{r.n.text}</span>
          </div>
          <div class="rl-meta">{r.n.age === 0 ? 'today' : r.n.age + ' d old'} · importance {r.n.imp}/5 · ~{r.tok} tokens · relevance {r.rel.toFixed(2)}</div>
          <div class="rl-line">
            <div class="rl-bar" role="img" aria-label="Score {r.score.toFixed(2)}: relevance {(w1 * r.rel).toFixed(2)}, recency {(w2 * r.rec).toFixed(2)}, importance {(w3 * r.imp).toFixed(2)}">
              <i class="r" style="width:{pct(w1 * r.rel)}%"></i><i class="c" style="width:{pct(w2 * r.rec)}%"></i><i class="i" style="width:{pct(w3 * r.imp)}%"></i>
            </div>
            <b class="rl-score">{r.score.toFixed(2)}</b>
            <span class="rl-badge {r.status}">{STATUS[r.status]}</span>
          </div>
        </li>
      {/each}
    </ol>

    <div class="rl-foot">
      <div class="rl-meter" role="img" aria-label="{used} of {budget} tokens used"><i style="width:{Math.min(100, (used / budget) * 100)}%"></i></div>
      <span class="rl-used">Memory block in the prompt: <b>{inCount}</b> notes, <b>{used}</b> / {budget} tokens</span>
    </div>
    <p class="rl-read" aria-live="polite">{reading}</p>
    <p class="rl-note">Relevance here is plain keyword overlap (rarer words count more). It misses synonyms, which is why real agents usually use embeddings.</p>
  </div>
</Shell>

<style>
  .rl { min-width: 0; }
  .rl-qlab { display: block; font-weight: 600; font-size: 0.88rem; margin-bottom: 4px; }
  .rl-input { width: 100%; box-sizing: border-box; }
  .rl-pre { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .rl-p { font: inherit; font-size: 0.8rem; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--line); background: var(--panel-2); color: var(--muted); cursor: pointer; text-align: left; }
  .rl-p.on { color: var(--brass-2); border-color: var(--brass-2); }
  .rl-ctl { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 8px 16px; margin: 12px 0; }
  .rl-sl { display: grid; gap: 3px; font-size: 0.85rem; font-weight: 600; min-width: 0; }
  .rl-sl span { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .rl-sl b { color: var(--brass-2); }
  .rl-sl input { width: 100%; margin: 0; padding: 0; border: 0; background: none; accent-color: var(--warm); }
  .rl-d { display: inline-block; width: 10px; height: 10px; border-radius: 3px; flex: none; }
  .rl-d.r, .rl-bar .r { background: var(--calm); }
  .rl-d.c, .rl-bar .c { background: var(--warm); }
  .rl-d.i, .rl-bar .i { background: var(--green); }
  .rl-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  .rl-row { padding: 7px 10px; border-radius: 8px; border: 1px solid var(--line); border-left-width: 4px; min-width: 0; }
  .rl-row.in { border-left-color: var(--green); background: rgba(134, 211, 148, 0.06); }
  .rl-row.budget { border-left-color: var(--hyper); }
  .rl-row.below { opacity: 0.6; }
  .rl-top { display: flex; gap: 8px; align-items: baseline; }
  .rl-rank { flex: none; font-weight: 700; color: var(--brass-2); min-width: 1.2em; }
  .rl-tx { font-size: 0.92rem; overflow-wrap: anywhere; min-width: 0; }
  .rl-meta { font-size: 0.75rem; color: var(--faint); margin: 2px 0 5px 1.7em; }
  .rl-line { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin-left: 1.7em; }
  .rl-bar { flex: 1 1 140px; min-width: 100px; height: 10px; border-radius: 5px; background: var(--panel-2); border: 1px solid var(--line); display: flex; overflow: hidden; }
  .rl-bar i { display: block; height: 100%; transition: width 0.25s; }
  .rl-score { font-size: 0.85rem; color: var(--brass-2); min-width: 2.6em; }
  .rl-badge { font-size: 0.7rem; font-weight: 700; padding: 1px 8px; border-radius: 999px; border: 1px solid var(--line); color: var(--muted); white-space: nowrap; }
  .rl-badge.in { color: var(--green); border-color: var(--green); }
  .rl-badge.budget { color: var(--hyper); border-color: var(--hyper); }
  .rl-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; margin-top: 12px; }
  .rl-meter { flex: 1 1 120px; height: 10px; border-radius: 5px; background: var(--panel-2); border: 1px solid var(--line); overflow: hidden; }
  .rl-meter i { display: block; height: 100%; background: var(--brass-2); transition: width 0.25s; }
  .rl-used { font-size: 0.85rem; color: var(--muted); }
  .rl-used b { color: var(--brass-2); }
  .rl-read { margin: 8px 0 0; min-height: 3em; font-family: var(--font-display); font-style: italic; color: var(--brass-2); }
  .rl-note { margin: 4px 0 0; font-size: 0.8rem; color: var(--faint); }
</style>
