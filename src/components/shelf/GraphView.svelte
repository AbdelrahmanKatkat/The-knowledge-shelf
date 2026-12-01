<script lang="ts">
  /**
   * Knowledge graph as a drill-down, so it never shows everything at once:
   *   Shelf → fields  ·  Field → its books (+ neighbouring fields)  ·  Book → chapters in reading order
   *   Chapter (selected) → its ideas fan inward, with links to the chapters they connect to.
   */
  import { onMount } from 'svelte';
  import { icon } from '../../data/icons';
  import { coverSvg } from '../../lib/cover';
  import type { Tree, TreeChapter } from '../../lib/library';

  let { tree }: { tree: Tree } = $props();

  const W = 1000, H = 660, CX = 500, CY = 330;
  let fieldId = $state<string | null>(null);
  let bookSlug = $state<string | null>(null);
  let chapterId = $state<string | null>(null);
  let hover = $state<string | null>(null);

  const field = $derived(tree.fields.find((f) => f.id === fieldId) ?? null);
  const book = $derived(field?.books.find((b) => b.slug === bookSlug) ?? null);
  const chapter = $derived(book?.chapters.find((c) => c.id === chapterId) ?? null);
  const level = $derived(book ? 'book' : field ? 'field' : 'shelf');
  const levelKey = $derived(`${fieldId}|${bookSlug}`);
  const fieldOf = (id: string) => tree.fields.find((f) => f.id === id)!;
  /** every chapter on the shelf, for links that cross into another book */
  const allChapters = new Map(tree.fields.flatMap((f) => f.books.flatMap((b) => b.chapters.map((c) => [c.id, { c, b, f }] as const))));
  const bookOfId = (chId: string) => chId.split('/')[0];
  const inner = (svg: string) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

  const polar = (i: number, n: number, r: number, start = -Math.PI / 2) => {
    const a = start + (i / Math.max(n, 1)) * Math.PI * 2;
    return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r * 0.86, a };
  };

  // ---------- shelf level ----------
  const shelfNodes = $derived(tree.fields.map((f, i) => ({ f, ...polar(i, tree.fields.length, 240) })));

  // ---------- field level ----------
  const bookNodes = $derived(field ? field.books.map((b, i) => ({ b, ...polar(i, field.books.length, 190, field.books.length > 1 ? Math.PI : -Math.PI / 2) })) : []);
  // books sit left/right of the field; neighbouring fields go top/bottom (and around, if there are more)
  const neighbourNodes = $derived(field ? field.related.map((id, i) => ({ f: fieldOf(id), ...polar(i, field.related.length, 300, -Math.PI / 2) })) : []);

  // ---------- book level ----------
  const chNodes = $derived(book ? book.chapters.map((c, i) => ({ c, i, ...polar(i, book.chapters.length, 235) })) : []);
  const chPos = (id: string) => chNodes.find((n) => n.c.id === id);
  /** Unique chapter↔chapter links with a weight (how many ideas connect them). */
  const arcs = $derived.by(() => {
    const m = new Map<string, { a: string; b: string; w: number }>();
    for (const n of chNodes) for (const k of n.c.ideas) for (const t of k.links) {
      if (book && bookOfId(t) !== book.slug) continue;
      const [a, b] = [n.c.id, t].sort();
      const key = a + '|' + b;
      m.set(key, { a, b, w: (m.get(key)?.w ?? 0) + 1 });
    }
    return [...m.values()];
  });
  /** Other books this book's ideas lead to, drawn as bridge nodes in the corners. */
  const bridges = $derived.by(() => {
    if (!book) return [];
    const m = new Map<string, Set<string>>();
    const add = (other: string, from: string) => { if (other !== book.slug) { if (!m.has(other)) m.set(other, new Set()); m.get(other)!.add(from); } };
    for (const n of chNodes) {
      for (const k of n.c.ideas) for (const t of k.links) add(bookOfId(t), n.c.id);
      for (const t of n.c.inbound) add(bookOfId(t), n.c.id);
    }
    const corners = [[905, 78], [95, 78], [905, 590], [95, 590]];
    return [...m.entries()].slice(0, 4).map(([slug, from], i) => {
      const hit = [...allChapters.values()].find((x) => x.b.slug === slug)!;
      return { slug, title: hit.b.title, author: hit.b.author, motif: hit.b.motif, field: hit.f.id, from: [...from], x: corners[i][0], y: corners[i][1], color: hit.b.color };
    });
  });
  const focusId = $derived(chapter?.id ?? hover);
  const linkedTo = $derived(new Set(chapter ? arcs.filter((x) => x.a === chapter.id || x.b === chapter.id).flatMap((x) => [x.a, x.b]) : []));
  const sel = $derived(chapter ? chNodes.find((n) => n.c.id === chapter.id) ?? null : null);
  /** Ideas of the selected chapter fan inward between the chapter and the centre. */
  const ideaNodes = $derived.by(() => {
    if (!sel || !chapter) return [];
    const n = chapter.ideas.length;
    return chapter.ideas.map((k, j) => ({ k, x: CX, y: CY + (j - (n - 1) / 2) * 42, w: Math.max(90, k.label.length * 8.2 + 34) }));
  });
  const curve = (x1: number, y1: number, x2: number, y2: number, pull = 0.45) => {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    return `M${x1} ${y1} Q${mx + (CX - mx) * pull} ${my + (CY - my) * pull} ${x2} ${y2}`;
  };
  const lines = (s: string, max = 18) => {
    const w = s.split(' '); const out: string[] = []; let cur = '';
    for (const x of w) { if ((cur + ' ' + x).trim().length > max && cur) { out.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); }
    if (cur) out.push(cur);
    return out.length > 2 ? [out[0], (out.slice(1).join(' ')).slice(0, max - 1) + '…'] : out;
  };
  const anchor = (x: number) => (Math.abs(x - CX) < 40 ? 'middle' : x > CX ? 'start' : 'end');

  // ---------- navigation ----------
  function go(f: string | null, b: string | null = null, c: string | null = null) {
    fieldId = f; bookSlug = b; chapterId = c; hover = null;
    const u = new URL(location.href);
    u.search = '';
    if (c) u.searchParams.set('focus', `chapter:${c}`); else if (b) u.searchParams.set('focus', `book:${b}`); else if (f) u.searchParams.set('field', f);
    history.replaceState(null, '', u);
  }
  function up() { if (chapterId) go(fieldId, bookSlug); else if (bookSlug) go(fieldId); else if (fieldId) go(null); }
  onMount(() => {
    const p = new URLSearchParams(location.search);
    const focus = p.get('focus') ?? '';
    const kind = focus.split(':')[0];
    const val = focus.slice(focus.indexOf(':') + 1);
    for (const f of tree.fields) for (const b of f.books) {
      if (kind === 'book' && b.slug === val) { fieldId = f.id; bookSlug = b.slug; }
      if (kind === 'chapter' && b.chapters.some((c) => c.id === val)) { fieldId = f.id; bookSlug = b.slug; chapterId = val; }
      if (kind === 'concept') {
        const [bs, cid] = val.split('/');
        const c = b.slug === bs ? b.chapters.find((x) => x.ideas.some((k) => k.id === cid)) : undefined;
        if (c) { fieldId = f.id; bookSlug = b.slug; chapterId = c.id; }
      }
    }
    if (!focus && p.get('field')) fieldId = tree.fields.find((f) => f.id === p.get('field'))?.id ?? null;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') up(); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });
  const chTitle = (id: string) => {
    const x = allChapters.get(id);
    if (!x) return '';
    return x.b.slug === book?.slug ? x.c.title : `${x.b.title} › ${x.c.title}`;
  };
  function goChapter(id: string) { const x = allChapters.get(id); if (x) go(x.f.id, x.b.slug, id); }
  const totalIdeas = (c: TreeChapter) => c.ideas.length;
</script>

<div class="gv">
  <div class="stage panel">
    <nav class="crumbs" aria-label="Where you are">
      <button class:cur={level === 'shelf'} onclick={() => go(null)}>{@html icon('book', 18)} The shelf</button>
      {#if field}<span>›</span><button class:cur={level === 'field'} onclick={() => go(field.id)}>{@html icon(field.icon, 18)} {field.label}</button>{/if}
      {#if book}<span>›</span><button class:cur={!chapter} onclick={() => go(fieldId, book.slug)}>{book.title}</button>{/if}
      {#if chapter}<span>›</span><span class="cur-t">Chapter {chapter.order}</span>{/if}
      {#if level !== 'shelf'}<button class="back btn small" onclick={up}>{@html icon('left', 14)} Back</button>{/if}
    </nav>

    <svg viewBox="0 0 {W} {H}" role="img" aria-label="Knowledge graph, {level} view">
      <defs>
        <radialGradient id="halo"><stop offset="0" stop-color="#8fd694" stop-opacity=".35" /><stop offset="1" stop-color="#8fd694" stop-opacity="0" /></radialGradient>
      </defs>
      <ellipse cx={CX} cy={CY} rx="300" ry="260" fill="url(#halo)" opacity=".35" />
      {#key levelKey}
        <g class="lvl">
          {#if level === 'shelf'}
            {#each shelfNodes as n, i (n.f.id)}
              <line x1={CX} y1={CY} x2={n.x} y2={n.y} class="ln" class:dim={!n.f.books.length} />
              <g class="pop node field" class:empty={!n.f.books.length} style="--x:{n.x}px;--y:{n.y}px;--i:{i}"
                role="button" tabindex={n.f.books.length ? 0 : -1} aria-label="{n.f.label}: {n.f.books.length} books"
                onclick={() => n.f.books.length && go(n.f.id)} onkeydown={(e) => e.key === 'Enter' && n.f.books.length && go(n.f.id)}>
                <circle r={n.f.books.length ? 56 : 34} />
                <g transform="translate(-14 {n.f.books.length ? -32 : -14})">{@html icon(n.f.icon, 28)}</g>
                {#if n.f.books.length}
                  <text y="14" class="lbl">{n.f.label.split(' &')[0]}</text>
                  <text y="34" class="sm">{n.f.books.length} {n.f.books.length === 1 ? 'book' : 'books'}</text>
                {:else}
                  <text y="54" class="sm">{n.f.label.split(' &')[0]}</text>
                {/if}
              </g>
            {/each}
            <g class="pop hub" style="--x:{CX}px;--y:{CY}px;--i:0">
              <circle r="62" /><g transform="translate(-24 -36)">{@html icon('book', 48)}</g><text y="34" class="lbl">The Shelf</text>
            </g>
          {:else if level === 'field' && field}
            {#each neighbourNodes as n, i (n.f.id)}
              <line x1={CX} y1={CY} x2={n.x} y2={n.y} class="ln dash" />
              <g class="pop node field small" class:empty={!n.f.books.length} style="--x:{n.x}px;--y:{n.y}px;--i:{i + 3}" role="button" tabindex="0" aria-label="Neighbouring field: {n.f.label}"
                onclick={() => n.f.books.length && go(n.f.id)} onkeydown={(e) => e.key === 'Enter' && n.f.books.length && go(n.f.id)}>
                <circle r="38" /><g transform="translate(-12 -24)">{@html icon(n.f.icon, 24)}</g>
                <text y="18" class="sm">{n.f.label.split(' &')[0]}</text>
              </g>
            {/each}
            {#each bookNodes as n, i (n.b.slug)}
              <line x1={CX} y1={CY} x2={n.x} y2={n.y} class="ln" />
              <g class="pop node bookn" class:soon={n.b.status === 'soon'} style="--x:{n.x}px;--y:{n.y}px;--i:{i}" role="button" tabindex="0" aria-label={n.b.title}
                onclick={() => go(field.id, n.b.slug)} onkeydown={(e) => e.key === 'Enter' && go(field.id, n.b.slug)}>
                <rect x="-48" y="-68" width="96" height="136" rx="4" class="cv-frame" />
                <svg x="-42" y="-62" width="84" height="122" viewBox="0 0 200 290">{@html inner(coverSvg(n.b, 'g-' + n.b.slug))}</svg>
                <text y="94" class="lbl">{n.b.title.length > 24 ? n.b.title.slice(0, 22) + '…' : n.b.title}</text>
                <text y="114" class="sm">{n.b.status === 'soon' ? 'coming soon' : `${n.b.chapters.length} chapters`}</text>
              </g>
            {/each}
            <g class="pop hub" style="--x:{CX}px;--y:{CY}px;--i:0">
              <circle r="62" /><g transform="translate(-22 -34)">{@html icon(field.icon, 44)}</g><text y="32" class="lbl">{field.label.split(' &')[0]}</text>
            </g>
          {:else if book}
            <ellipse cx={CX} cy={CY} rx="235" ry={235 * 0.86} class="ring" />
            {#each arcs as l (l.a + l.b)}
              {@const a = chPos(l.a)}
              {@const b = chPos(l.b)}
              {#if a && b}
                <path d={curve(a.x, a.y, b.x, b.y)} class="arc" class:hot={focusId && (l.a === focusId || l.b === focusId)} class:dim={focusId && !(l.a === focusId || l.b === focusId)} style="stroke-width:{0.8 + l.w * 0.7}" />
              {/if}
            {/each}
            {#each bridges as br, i (br.slug)}
              {#each br.from as fid (fid)}
                {@const fp = chPos(fid)}
                {#if fp && focusId === fid}<path d={curve(fp.x, fp.y, br.x, br.y, -0.15)} class="bridge-ln hot" />{/if}
              {/each}
              <g class="pop node bridge" style="--x:{br.x}px;--y:{br.y}px;--i:{i + 12}" role="button" tabindex="0" aria-label="Linked book: {br.title}"
                onclick={() => go(br.field, br.slug)} onkeydown={(e) => e.key === 'Enter' && go(br.field, br.slug)}>
                <rect x="-26" y="-36" width="52" height="72" rx="3" class="cv-frame" />
                <svg x="-22" y="-32" width="44" height="64" viewBox="0 0 200 290">{@html inner(coverSvg(br, 'gb-' + br.slug))}</svg>
                <text y="54" class="sm">{br.title.length > 22 ? br.title.slice(0, 20) + '…' : br.title}</text>
                <text y="70" class="sm bridge-n">{br.from.length} linked {br.from.length === 1 ? 'chapter' : 'chapters'}</text>
              </g>
            {/each}
            {#if sel}
              {#each ideaNodes as n (n.k.id)}
                <line x1={sel.x} y1={sel.y} x2={n.x} y2={n.y} class="idea-ln" />
                {#each n.k.links as t (t)}
                  {@const tp = chPos(t) ?? bridges.find((br) => br.slug === bookOfId(t))}
                  {#if tp}<path d={curve(n.x, n.y, tp.x, tp.y, 0.15)} class="arc hot thin" />{/if}
                {/each}
              {/each}
            {/if}
            {#each chNodes as n (n.c.id)}
              {@const isSel = chapter?.id === n.c.id}
              {@const fade = !!chapter && !isSel && !linkedTo.has(n.c.id)}
              {@const lab = lines(n.c.title)}
              {@const side = Math.abs(Math.cos(n.a)) > 0.05}
              {@const lx = n.x + (side ? Math.sign(Math.cos(n.a)) * 34 : 0)}
              {@const ly = n.y + (side ? Math.sin(n.a) * 22 : Math.sign(Math.sin(n.a)) * 44)}
              <g class="pop node chap" class:sel={isSel} class:linked={!!chapter && !isSel && linkedTo.has(n.c.id)} class:fade style="--x:{n.x}px;--y:{n.y}px;--i:{n.i}"
                role="button" tabindex="0" aria-label="Chapter {n.c.order}: {n.c.title}"
                onclick={() => go(fieldId, book.slug, isSel ? null : n.c.id)} onkeydown={(e) => e.key === 'Enter' && go(fieldId, book.slug, isSel ? null : n.c.id)}
                onpointerenter={() => (hover = n.c.id)} onpointerleave={() => (hover = null)}>
                <circle r={isSel ? 28 : 23} />
                <text y="6" class="numt">{n.c.order}</text>
              </g>
              <text x={lx} y={ly + 5 - (lab.length - 1) * 8} style="text-anchor:{anchor(lx)}" class="chl" class:fade class:on={isSel || hover === n.c.id}>
                {#each lab as line, k}<tspan x={lx} dy={k ? 17 : 0}>{line}</tspan>{/each}
              </text>
            {/each}
            {#if sel}
              {#each ideaNodes as n, j (n.k.id)}
                <g class="pop idea" style="--x:{n.x}px;--y:{n.y}px;--i:{j}">
                  <rect x={-n.w / 2} y="-15" width={n.w} height="30" rx="15" /><circle cx={-n.w / 2 + 15} r="4.5" /><text x="8" y="5" class="idea-t">{n.k.label}</text>
                </g>
              {/each}
            {:else}
              <g class="pop bookhub" style="--x:{CX}px;--y:{CY}px;--i:0">
                <svg x="-40" y="-58" width="80" height="116" viewBox="0 0 200 290">{@html inner(coverSvg(book, 'gh-' + book.slug))}</svg>
              </g>
            {/if}
          {/if}
        </g>
      {/key}
    </svg>
    <p class="hint">
      {#if level === 'shelf'}Click a field to see its books.{:else if level === 'field'}Click a book to see its chapters. Dashed circles are neighbouring fields.{:else if !chapter}Chapters run clockwise in reading order. Hover a chapter to see what it connects to (pink leads to another book). Click one to open its ideas.{:else}Its ideas fan inward; gold lines show which chapters each idea leads to. Esc goes back.{/if}
    </p>
  </div>

  <aside class="info panel" aria-live="polite">
    {#if level === 'shelf'}
      <p class="eyebrow">Knowledge graph</p>
      <h2>Start with a field</h2>
      <p class="muted">The map opens one layer at a time: field, then book, then chapter, then the ideas inside it.</p>
      <ul class="list">
        {#each tree.fields.filter((f) => f.books.length) as f (f.id)}
          <li><button onclick={() => go(f.id)}>{@html icon(f.icon, 20)} <span>{f.label}</span><small>{f.books.length}</small></button></li>
        {/each}
      </ul>
    {:else if level === 'field' && field}
      <p class="eyebrow">Field</p>
      <h2>{field.label}</h2>
      <ul class="list">
        {#each field.books as b (b.slug)}
          <li><button onclick={() => go(field.id, b.slug)}>{@html icon('book', 20)} <span>{b.title}</span><small>{b.status === 'soon' ? 'soon' : b.chapters.length}</small></button></li>
        {/each}
      </ul>
      {#if field.related.length}
        <p class="sub">Connects to</p>
        <div class="chips">{#each field.related as r (r)}<span class="chip">{@html icon(fieldOf(r).icon, 14)} {fieldOf(r).label}</span>{/each}</div>
      {/if}
    {:else if book && !chapter}
      <p class="eyebrow">Book</p>
      <h2>{book.title}</h2>
      {#if book.status === 'soon'}
        <p class="muted">Coming soon to the shelf.</p>
      {:else}
        <p class="muted">{book.chapters.length} chapters · {book.chapters.reduce((s, c) => s + totalIdeas(c), 0)} ideas · {arcs.length} links between chapters{bridges.length ? ` · bridges to ${bridges.map((b) => b.title).join(', ')}` : ''}</p>
        <a class="btn primary small" href={book.href}>{@html icon('play', 14)} Open book</a>
        <ol class="list chs">
          {#each book.chapters as c (c.id)}
            <li><button onclick={() => go(fieldId, book.slug, c.id)} onpointerenter={() => (hover = c.id)} onpointerleave={() => (hover = null)}><b>{c.order}</b> <span>{c.title}</span></button></li>
          {/each}
        </ol>
      {/if}
    {:else if chapter}
      <p class="eyebrow">Chapter {chapter.order}</p>
      <h2>{chapter.title}</h2>
      <p class="idea-q">“{chapter.bigIdea}”</p>
      <a class="btn primary small" href={chapter.href}>{@html icon('play', 14)} Open chapter</a>
      <p class="sub">Ideas here</p>
      <ul class="ideas">
        {#each chapter.ideas as k (k.id)}
          <li><b>{k.label}</b>{#if k.links.length}<span>leads to {#each k.links as t, j (t)}<button class:ext={bookOfId(t) !== book?.slug} onclick={() => goChapter(t)}>{chTitle(t)}</button>{j < k.links.length - 1 ? ', ' : ''}{/each}</span>{/if}</li>
        {/each}
      </ul>
      {#if chapter.inbound.length}
        <p class="sub">Also explored in</p>
        <ul class="ideas">{#each chapter.inbound as t (t)}<li class="in"><span><button class="ext" onclick={() => goChapter(t)}>{chTitle(t)}</button></span></li>{/each}</ul>
      {/if}
      {#if chapter.practices.length}
        <p class="sub">Practices</p>
        <ul class="list">{#each chapter.practices as p (p.id)}<li><a href={p.href}>{@html icon('hand', 18)} <span>{p.label}</span></a></li>{/each}</ul>
      {/if}
    {/if}
  </aside>
</div>

<style>
  .gv { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 20px; align-items: start; }
  .stage { padding: 16px 18px 12px; }
  .crumbs { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .crumbs > button:not(.back) { display: inline-flex; align-items: center; gap: 6px; background: none; border: 0; cursor: pointer; color: var(--muted); font-family: var(--font-display); font-size: 1.2rem; padding: 2px 4px; }
  .crumbs > button.cur, .cur-t { color: var(--cream); font-family: var(--font-display); font-size: 1.2rem; }
  .crumbs > span { color: var(--faint); }
  .crumbs :global(.ico) { color: var(--brass-2); }
  .back { margin-left: auto; }
  svg { width: 100%; height: auto; display: block; user-select: none; }
  .hint { margin: 0; text-align: center; color: var(--muted); font-size: 0.95rem; }

  /* entering nodes grow out of the centre */
  .pop { transform: translate(var(--x), var(--y)); animation: pop 0.65s cubic-bezier(0.2, 0.8, 0.2, 1) both; animation-delay: calc(var(--i) * 35ms); }
  @keyframes pop { from { transform: translate(500px, 330px) scale(0.2); opacity: 0; } }
  .lvl > line, .lvl > path, .lvl > .ring, .lvl > .chl { animation: fade 0.8s ease both 0.25s; }
  @keyframes fade { from { opacity: 0; } }

  .ln { stroke: #d8b36a; stroke-width: 1.4; opacity: 0.55; }
  .ln.dim { opacity: 0.15; }
  .ln.dash { stroke-dasharray: 5 5; opacity: 0.4; }
  .ring { fill: none; stroke: rgba(216, 179, 106, 0.35); stroke-width: 1.2; stroke-dasharray: 2 6; }
  .node { cursor: pointer; outline: none; }
  .node circle { fill: rgba(12, 35, 24, 0.96); stroke: #d8b36a; stroke-width: 2; transition: fill 0.25s, stroke 0.25s; }
  .node:hover circle, .node:focus-visible circle { fill: rgba(30, 66, 45, 1); filter: drop-shadow(0 0 10px rgba(216, 179, 106, 0.55)); }
  .node :global(svg.ico) { color: var(--brass-2); }
  .node.empty { cursor: default; opacity: 0.45; }
  .node.empty circle { stroke-dasharray: 4 4; }
  .node.empty:hover circle { filter: none; fill: rgba(12, 35, 24, 0.96); }
  .node.small circle { stroke-dasharray: 5 4; }
  text { fill: var(--cream); font-family: var(--font-body); pointer-events: none; }
  .lbl, .sm, .numt, .idea-t { text-anchor: middle; }
  .lbl { font: 600 18px var(--font-display); }
  .sm { font-size: 13px; fill: var(--muted); }
  .hub circle { fill: rgba(18, 52, 34, 1); stroke: var(--green); stroke-width: 3; filter: drop-shadow(0 0 16px rgba(143, 214, 148, 0.6)); }
  .hub :global(svg.ico) { color: var(--cream); }
  .bookhub { filter: drop-shadow(0 0 18px rgba(143, 214, 148, 0.45)) drop-shadow(0 8px 10px rgba(0, 0, 0, 0.6)); }
  .cv-frame { fill: rgba(0, 0, 0, 0.35); stroke: #d8b36a; stroke-width: 1.4; }
  .bookn:hover .cv-frame { stroke: var(--cream); filter: drop-shadow(0 0 10px rgba(216, 179, 106, 0.6)); }
  .bookn.soon { opacity: 0.75; }

  .chap.sel circle { fill: var(--green-deep); stroke: var(--green); stroke-width: 3; filter: drop-shadow(0 0 12px rgba(143, 214, 148, 0.7)); }
  .chap.linked circle { stroke: var(--cream); stroke-width: 2.6; }
  .fade { opacity: 0.3; }
  .numt { font: 700 16px var(--font-body); }
  .chl { font: 500 14.5px var(--font-body); fill: var(--muted); transition: fill 0.2s, opacity 0.2s; }
  .chl.on { fill: var(--cream); font-weight: 700; }
  .arc { fill: none; stroke: #82a9db; opacity: 0.16; transition: opacity 0.25s; }
  .arc.hot { stroke: #e3c584; opacity: 0.9; }
  .arc.dim { opacity: 0.07; }
  .arc.thin { stroke-width: 1.4; stroke-dasharray: 4 4; }
  .bridge-ln { fill: none; stroke: var(--fawn); stroke-width: 1.3; stroke-dasharray: 3 5; opacity: 0.45; }
  .bridge-ln.hot { opacity: 0.95; stroke-width: 2; }
  .bridge-ln.dim { opacity: 0.08; }
  .bridge .cv-frame { stroke: var(--fawn); }
  .bridge-n { fill: var(--fawn); }
  .ideas span button.ext { color: var(--fawn); }
  .ideas li.in { border-left-color: var(--fawn); }
  .idea rect { fill: rgba(14, 38, 28, 0.97); stroke: #82a9db; stroke-width: 1.4; }
  .idea circle { fill: #82a9db; }
  .idea-ln { stroke: #82a9db; stroke-width: 1.2; opacity: 0.6; }
  .idea-t { fill: var(--cream); font-size: 14px; font-weight: 600; }

  .info { padding: 22px; position: sticky; top: 96px; max-height: calc(100vh - 116px); overflow: auto; }
  .info h2 { font-size: 1.8rem; margin: 2px 0 8px; }
  .list { list-style: none; padding: 0; margin: 12px 0 0; display: grid; gap: 4px; }
  .list button, .list a { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; background: none; border: 1px solid transparent; border-radius: 8px; padding: 8px 10px; cursor: pointer; color: var(--text); text-decoration: none; }
  .list button:hover, .list a:hover { border-color: var(--line-strong); background: rgba(201, 164, 92, 0.08); }
  .list :global(.ico) { color: var(--brass-2); }
  .list span { flex: 1; }
  .list small { color: var(--muted); }
  .chs b { color: var(--brass-2); width: 22px; }
  .sub { font-size: 0.78rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); font-weight: 700; margin: 18px 0 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .idea-q { font-family: var(--font-display); font-style: italic; color: var(--brass-2); font-size: 1.15rem; }
  .ideas { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .ideas li { display: grid; gap: 2px; padding-left: 12px; border-left: 2px solid #82a9db; }
  .ideas span { font-size: 0.9rem; color: var(--muted); }
  .ideas span button { background: none; border: 0; padding: 0; color: var(--brass-2); cursor: pointer; text-decoration: underline; text-underline-offset: 2px; font-size: 0.9rem; }

  @media (max-width: 980px) { .gv { grid-template-columns: 1fr; } .info { position: static; max-height: none; } }
  @media (max-width: 600px) { .chl { font-size: 20px; } .numt { font-size: 20px; } .lbl { font-size: 22px; } .sm { font-size: 17px; } .idea-t { font-size: 18px; } }
</style>
