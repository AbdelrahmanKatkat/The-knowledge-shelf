<script lang="ts">
  import { onMount } from 'svelte';
  import { coverSvg } from '../../lib/cover';
  import { icon } from '../../data/icons';
  import { getProgress, getLastVisited, type Progress } from '../../lib/store';
  import type { LibraryBook } from '../../lib/library';
  import Glyph from '../ui/Glyph.svelte';

  interface Cat { id: string; label: string; icon: string }
  let { books, categories, requestHref, graphHref, exploreHref }: { books: LibraryBook[]; categories: Cat[]; requestHref: string; graphHref: string; exploreHref: string } = $props();

  let filter = $state<string>('all');
  let selectedSlug = $state(books.find((b) => b.status === 'live')?.slug ?? books[0]?.slug);
  let progress = $state<Progress>({});
  let last = $state<Record<string, { chapter: string; at: number }>>({});
  let openChapter = $state<string | null>(null);
  let rail: HTMLElement | undefined = $state();

  const selected = $derived(books.find((b) => b.slug === selectedSlug)!);
  const catOf = (id: string) => categories.find((c) => c.id === id);
  const usedCats = $derived(categories.filter((c) => books.some((b) => b.category === c.id)));
  /** One shelf row per field (live books), then a "coming to the shelf" row with the request slot. */
  const rows = $derived.by(() => {
    const r = usedCats
      .filter((c) => filter === 'all' || c.id === filter)
      .map((c) => ({ key: c.id, label: c.label, icon: c.icon, books: books.filter((b) => b.category === c.id && b.status === 'live') }))
      .filter((x) => x.books.length);
    const soon = books.filter((b) => b.status === 'soon' && (filter === 'all' || b.category === filter));
    r.push({ key: 'soon', label: 'Coming to the shelf', icon: 'sparkle', books: soon });
    return r;
  });

  function pct(b: LibraryBook) {
    if (!b.chapters.length) return 0;
    return Math.round(((progress[b.slug]?.length ?? 0) / b.chapters.length) * 100);
  }
  function catPct(id: string) {
    const bs = books.filter((b) => b.category === id && b.chapters.length);
    return bs.length ? Math.round(bs.reduce((s, b) => s + pct(b), 0) / bs.length) : 0;
  }
  const done = (b: LibraryBook, ch: string) => progress[b.slug]?.includes(ch) ?? false;

  const continueItems = $derived.by(() => {
    const items: { key: string; title: string; sub: string; href: string; pct: number; glyph: string }[] = [];
    const live = books.filter((b) => b.status === 'live' && b.chapters.length);
    for (const b of live) {
      const l = last[b.slug];
      const i = l ? b.chapters.findIndex((c) => c.id === l.chapter) : -1;
      if (i >= 0) {
        const cur = b.chapters[i];
        items.push({ key: cur.href, title: cur.title, sub: 'Continue', href: cur.href, pct: pct(b), glyph: cur.glyph });
        const nx = b.chapters[i + 1];
        if (nx) items.push({ key: nx.href, title: nx.title, sub: 'Up next', href: nx.href, pct: pct(b), glyph: nx.glyph });
      }
    }
    for (const b of live) for (const c of b.chapters) {
      if (items.length >= 8) break;
      if (!items.some((x) => x.href === c.href)) items.push({ key: c.href, title: c.title, sub: `Chapter ${c.order}`, href: c.href, pct: done(b, c.id) ? 100 : 0, glyph: c.glyph });
    }
    return items;
  });

  /** Connections: the selected book in the middle; its fields and sibling books around it. */
  const connections = $derived.by(() => {
    const ids = [selected.category, ...(selected.fields ?? [])].filter((v, i, a) => a.indexOf(v) === i);
    const fields = ids.map((id) => ({ kind: 'field', id, label: (catOf(id)?.label ?? id).split(' &')[0], icon: catOf(id)?.icon ?? 'book', href: `${exploreHref}?field=${id}`, primary: id === selected.category }));
    const sib = books
      .filter((b) => b.slug !== selected.slug && (b.category === selected.category || b.fields?.includes(selected.category)))
      .slice(0, 2)
      .map((b) => ({ kind: 'book', id: b.slug, label: b.title.replace(/^The /, '').split(' ').slice(0, 2).join(' '), icon: 'book', href: b.href, primary: false }));
    return [...fields, ...sib].slice(0, 6);
  });

  function refresh() { progress = getProgress(); last = getLastVisited(); }
  onMount(() => {
    refresh();
    const on = () => refresh();
    addEventListener('storage', on);
    addEventListener('ks:store', on);
    return () => { removeEventListener('storage', on); removeEventListener('ks:store', on); };
  });
  function select(b: LibraryBook) { selectedSlug = b.slug; openChapter = null; }
  const scrollRail = (d: number) => rail?.scrollBy({ left: d * 340, behavior: 'smooth' });
  const SPINES = ['#5b2a24', '#2c4a36', '#6b4a2a', '#24402f', '#4f2621'];
</script>

<div class="lib">
  <!-- ============ Fields ============ -->
  <aside class="side panel" aria-label="Fields">
    <button class="cat all" class:fr-tile-on={filter === 'all'} class:fr-tile={filter !== 'all'} onclick={() => (filter = 'all')}>
      {@html icon('book', 30)}<span class="cat-name">All Books</span><span class="cat-count">{books.length}</span>
    </button>
    {#each usedCats as c (c.id)}
      {@const n = books.filter((b) => b.category === c.id).length}
      <button class="cat" class:on={filter === c.id} onclick={() => (filter = c.id)}>
        {@html icon(c.icon, 32)}
        <span class="cat-body">
          <span class="cat-row"><span class="cat-name">{c.label}</span><span class="cat-count">{n}</span></span>
          <span class="cat-row"><span class="bar"><i style="width:{catPct(c.id)}%"></i></span><small>{catPct(c.id)}%</small></span>
        </span>
      </button>
    {/each}
    <a class="cat add" href={requestHref}>{@html icon('plus', 26)}<span class="cat-name">Request a book</span></a>
  </aside>

  <!-- ============ Hero ============ -->
  <section class="hero">
    <h1>Explore ideas. <span>See how they</span> <em class="hl">connect.</em></h1>
    <p>A visual library of books: ideas you can see, diagrams you can move, practices you can use.</p>
  </section>

  <!-- ============ Shelf cabinet ============ -->
  <section class="cabinet" aria-label="Bookshelf">
    {#each rows as row (row.key)}
      <div class="row">
        <span class="lights" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="plaque">{@html icon(row.icon, 20)}{row.label}</span>
        <div class="books">
          {#if row.key !== 'soon'}
            <span class="spines" aria-hidden="true">{#each SPINES.slice(0, 3) as c, i}<i style="--c:{c};--h:{82 + i * 6}%"></i>{/each}</span>
          {/if}
          {#each row.books as b (b.slug)}
            <button class="book" class:sel={b.slug === selectedSlug} class:soon={b.status === 'soon'} onclick={() => select(b)} aria-pressed={b.slug === selectedSlug} aria-label="{b.title}{b.status === 'soon' ? ' (coming soon)' : ''}">
              <span class="cover">{@html coverSvg(b, b.slug)}</span>
              {#if b.status === 'soon'}<span class="soon-tag">Coming soon</span>{/if}
            </button>
          {/each}
          {#if row.key === 'soon'}
            <a class="book ghost" href={requestHref}><span>{@html icon('plus', 28)}</span><small>Request<br />a book</small></a>
            <span class="spines lean" aria-hidden="true">{#each SPINES.slice(2) as c, i}<i style="--c:{c};--h:{76 + i * 8}%"></i>{/each}</span>
          {/if}
        </div>
        <div class="plank" aria-hidden="true"></div>
      </div>
    {/each}
  </section>

  <!-- ============ Selected book ============ -->
  <section class="book-panel panel" aria-live="polite">
    <span class="ribbon" aria-hidden="true"></span>
    <div class="bp-head">
      <span class="bp-cover">{@html coverSvg(selected, 'p-' + selected.slug)}</span>
      <div class="bp-title">
        <h2>{selected.title}</h2>
        <div class="tags">{#each selected.tags.slice(0, 3) as t}<span class="chip">{t}</span>{/each}</div>
      </div>
    </div>
    <ul class="stats">
      <li>{@html icon('book', 26)} Chapters: <b>{selected.chapters.length || '—'}</b></li>
      <li>{@html icon('cube', 26)} Interactive diagrams: <b>{selected.visuals || '—'}</b></li>
      <li>{@html icon('hand', 26)} Practices: <b>{selected.practices || '—'}</b></li>
      <li>{@html icon('clock', 26)} Progress: <b>{pct(selected)}%</b></li>
    </ul>
    <div class="bar big"><i style="width:{pct(selected)}%"></i></div>
    <div class="bp-cta">
      {#if selected.status === 'live'}
        <a class="btn primary big" href={selected.href}>{@html icon('play', 20)} Explore Book</a>
        <a class="btn big" href="{graphHref}?focus=book:{selected.slug}">{@html icon('graph', 22)} View Concepts</a>
      {:else}
        <button class="btn primary big" disabled>Coming soon</button>
        <a class="btn big" href={requestHref}>{@html icon('heart', 20)} Ask for it first</a>
      {/if}
    </div>
  </section>

  <!-- ============ Inside this book ============ -->
  <section class="inside panel">
    <h3 class="panel-title">{@html icon('book', 30)} Inside This Book</h3>
    {#if !selected.chapters.length}
      <p class="muted">This book's chapters are being built. Request it to move it up the queue.</p>
    {/if}
    <ol class="acc">
      {#each selected.chapters as ch, i (ch.id)}
        {@const isOpen = openChapter === ch.id}
        <li class:fr-tile-on={isOpen} class:fr-tile={!isOpen}>
          <button class="acc-h" aria-expanded={isOpen} onclick={() => (openChapter = isOpen ? null : ch.id)}>
            <span class="chev" class:up={isOpen}>{@html icon('chevron', 18)}</span>
            <span class="num">{String(i + 1).padStart(2, '0')}</span>
            <span class="t">{ch.title}</span>
            {#if done(selected, ch.id)}<span class="ok">{@html icon('check', 20)}</span>{/if}
          </button>
          {#if isOpen}
            <div class="acc-b">
              <div class="mini"><Glyph kind={ch.glyph} /></div>
              <p>{ch.summary}</p>
              <a class="btn primary" href={ch.href}>{@html icon('play', 16)} Open Interactive Chapter</a>
              <a class="btn" href="{ch.href}#notes">{@html icon('note', 18)} View Notes</a>
            </div>
          {/if}
        </li>
      {/each}
    </ol>
  </section>

  <!-- ============ Bottom row ============ -->
  <div class="bottom">
    <div class="bezel">
      <section class="cont panel">
        <h3 class="panel-title">{@html icon('clock', 28)} Continue Exploring</h3>
        <div class="rail-wrap">
          <button class="rail-btn" onclick={() => scrollRail(-1)} aria-label="Scroll left">{@html icon('left', 20)}</button>
          <div class="rail" bind:this={rail}>
            {#each continueItems as it (it.key)}
              <a class="card fr-card" href={it.href}>
                <span class="card-t">{it.title}</span>
                <span class="card-s">{it.sub}</span>
                <span class="card-art"><Glyph kind={it.glyph} /></span>
                <span class="card-p"><span class="bar gold"><i style="width:{it.pct}%"></i></span><b>{it.pct}%</b></span>
              </a>
            {/each}
          </div>
          <button class="rail-btn" onclick={() => scrollRail(1)} aria-label="Scroll right">{@html icon('chevron', 20)}</button>
        </div>
      </section>
    </div>
    <div class="bezel">
      <section class="conn panel">
        <h3 class="panel-title">{@html icon('graph', 28)} Connections Across Books</h3>
        <svg viewBox="0 0 560 230" class="conn-svg" role="img" aria-label="{selected.title} connects to {connections.map((c) => c.label).join(', ')}">
          <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#d8b36a" /></marker></defs>
          {#each connections as n, i (n.id)}
            {@const a = (i / connections.length) * Math.PI * 2 - Math.PI / 2 - 0.4}
            {@const x = 280 + Math.cos(a) * 200}
            {@const y = 115 + Math.sin(a) * 82}
            {@const len = Math.hypot(x - 280, y - 115)}
            <line x1={280 + ((x - 280) / len) * 46} y1={115 + ((y - 115) / len) * 46} x2={x - ((x - 280) / len) * 40} y2={y - ((y - 115) / len) * 40} class="cl" marker-end="url(#arr)" />
            <a href={n.href} class="cn" class:primary={n.primary} class:bk={n.kind === 'book'}>
              <circle cx={x} cy={y} r="38" />
              <g transform="translate({x - 13} {y - 26})">{@html icon(n.icon, 26)}</g>
              <text x={x} y={y + 18} text-anchor="middle">{n.label.length > 12 ? n.label.slice(0, 11) + '…' : n.label}</text>
            </a>
          {/each}
          <a href="{graphHref}?focus=book:{selected.slug}" class="hub" aria-label="Open {selected.title} in the knowledge graph">
            <circle cx="280" cy="115" r="44" />
            <g transform="translate(258 93)">{@html icon('book', 44)}</g>
          </a>
        </svg>
      </section>
    </div>
  </div>
</div>

<style>
  .lib {
    display: grid; gap: 18px;
    grid-template-columns: 270px minmax(0, 1fr) 340px 360px;
    grid-template-areas:
      'side hero hero inside'
      'side shelf book inside'
      'side bottom bottom bottom';
    align-items: start;
  }
  .side { grid-area: side; padding: 14px 12px; display: flex; flex-direction: column; }
  .hero { grid-area: hero; padding: 4px 6px 0; text-shadow: 0 2px 10px rgba(0, 0, 0, 0.85); }
  .cabinet { grid-area: shelf; }
  .book-panel { grid-area: book; padding: 22px 22px 24px; align-self: stretch; display: flex; flex-direction: column; gap: 14px; }
  .inside { grid-area: inside; padding: 20px 18px; align-self: stretch; }
  .bottom { grid-area: bottom; display: grid; grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr); gap: 18px; }
  .bottom .bezel { display: flex; min-width: 0; }
  .cont, .conn, .rail-wrap { min-width: 0; }
  .bottom .panel { flex: 1; padding: 18px 20px; }

  /* ---- fields ---- */
  .cat { display: flex; align-items: center; gap: 14px; width: 100%; text-align: left; padding: 12px; background: none; border: 0; border-bottom: 1px solid rgba(201, 164, 92, 0.16); cursor: pointer; color: var(--text); text-decoration: none !important; }
  .cat :global(.ico) { color: var(--brass-2); }
  .cat:hover { background: rgba(201, 164, 92, 0.07); }
  .cat.on { background: rgba(201, 164, 92, 0.1); }
  .cat.all { font-family: var(--font-display); font-weight: 600; font-size: 1.3rem; padding: 14px 16px; margin-bottom: 6px; border-bottom: 0; }
  .cat-body { flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .cat-row { display: flex; align-items: center; gap: 10px; }
  .cat-row .bar { flex: 1; height: 6px; }
  .cat-row small { color: var(--text); font-size: 0.8rem; width: 34px; text-align: right; }
  .cat-name { flex: 1; font-size: 1.08rem; }
  .cat-count { font-weight: 600; font-size: 1.1rem; }
  .cat.add { border-bottom: 0; margin-top: 4px; font-family: var(--font-display); font-size: 1.2rem; }

  /* ---- hero ---- */
  h1 { font-style: italic; font-weight: 600; font-size: clamp(2.2rem, 3.2vw, 3.3rem); margin: 0 0 4px; color: var(--cream); }
  h1 span { color: var(--cream); }
  .hero p { margin: 0; font-size: 1.2rem; color: var(--cream); }

  /* ---- cabinet ---- */
  .cabinet {
    padding: 14px 22px 4px; border-radius: 6px; position: relative;
    background:
      radial-gradient(60% 40% at 50% 0%, rgba(255, 190, 110, 0.12), transparent 70%),
      var(--grain),
      linear-gradient(180deg, #2a170c, #3a2213 50%, #2a170c);
    box-shadow:
      inset 14px 0 0 -2px #4a2c19, inset -14px 0 0 -2px #4a2c19,
      inset 16px 0 0 -2px rgba(255, 210, 160, 0.12), inset -16px 0 0 -2px rgba(0, 0, 0, 0.4),
      inset 0 10px 0 -2px #4a2c19, inset 0 12px 0 -2px rgba(255, 210, 160, 0.15),
      0 16px 34px rgba(0, 0, 0, 0.6);
  }
  .row { position: relative; padding-top: 16px; }
  .row + .row { margin-top: 8px; }
  .lights { position: absolute; top: 4px; left: 0; right: 0; display: flex; justify-content: space-around; pointer-events: none; padding: 0 14%; }
  .lights i { width: 46px; height: 5px; border-radius: 4px; background: #ffd9a0; box-shadow: 0 0 10px 2px rgba(255, 196, 120, 0.8), 0 26px 50px 22px rgba(255, 180, 100, 0.13); }
  .plaque { position: relative; z-index: 2; margin: 6px 0 0 4px; }
  .books { display: flex; align-items: flex-end; gap: 14px; padding: 12px 10px 0; min-height: 222px; overflow-x: auto; scrollbar-width: none; }
  .spines { display: flex; align-items: flex-end; gap: 2px; height: 196px; flex: none; }
  .spines i { display: block; width: 15px; height: var(--h); border-radius: 2px 2px 0 0; background: linear-gradient(90deg, rgba(0, 0, 0, 0.45), var(--c) 25%, var(--c) 70%, rgba(0, 0, 0, 0.5)); box-shadow: inset 0 10px 0 -8px rgba(230, 200, 140, 0.55), inset 0 -16px 0 -14px rgba(230, 200, 140, 0.55), inset 0 40px 0 -38px rgba(230, 200, 140, 0.35); }
  .spines.lean { margin-left: auto; }
  .spines.lean i:last-child { transform: rotate(9deg); transform-origin: bottom left; }
  .book { position: relative; flex: none; width: 138px; padding: 0; border: 0; background: none; cursor: pointer; transition: transform 0.25s ease; }
  .book:hover, .book.sel { transform: translateY(-6px); }
  .cover { display: block; filter: drop-shadow(-3px 6px 6px rgba(0, 0, 0, 0.6)); }
  .cover :global(svg) { display: block; width: 100%; height: auto; }
  .book.sel .cover { filter: drop-shadow(0 0 10px rgba(255, 210, 140, 0.55)) drop-shadow(-3px 6px 6px rgba(0, 0, 0, 0.6)); }
  .book.soon .cover { filter: saturate(0.7) brightness(0.85) drop-shadow(-3px 6px 6px rgba(0, 0, 0, 0.6)); }
  .soon-tag { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); font-size: 0.68rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; background: var(--cream); color: var(--ink); padding: 3px 8px; border-radius: 5px; white-space: nowrap; }
  .book.ghost { height: 200px; width: 116px; border: 1.5px dashed rgba(227, 197, 132, 0.6); border-radius: 4px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: var(--brass-2); text-decoration: none !important; text-align: center; background: rgba(0, 0, 0, 0.18); }
  .book.ghost small { color: var(--cream); font-size: 0.9rem; line-height: 1.2; }
  .plank { height: 16px; margin: 0 -8px; border-radius: 2px; background: var(--grain), linear-gradient(180deg, #9a6a3f, #6e4326 30%, #4a2c19); box-shadow: 0 8px 12px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 220, 170, 0.35); }

  /* ---- book panel ---- */
  .ribbon { position: absolute; top: 4px; right: 30px; width: 30px; height: 52px; background: linear-gradient(90deg, #b8893f, #e3c584 50%, #b8893f); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%); filter: drop-shadow(0 3px 3px rgba(0, 0, 0, 0.5)); }
  .bp-head { display: flex; gap: 16px; align-items: flex-start; }
  .bp-cover { width: 92px; flex: none; padding: 5px; border: 1px solid var(--line-strong); border-radius: 4px; background: rgba(0, 0, 0, 0.25); box-shadow: 0 6px 14px rgba(0, 0, 0, 0.5); }
  .bp-cover :global(svg) { display: block; width: 100%; height: auto; }
  .bp-title { min-width: 0; padding-right: 30px; }
  .bp-title h2 { font-size: 1.95rem; line-height: 1.08; margin: 0 0 10px; }
  .tags { display: flex; flex-wrap: wrap; gap: 6px; }
  .stats { list-style: none; padding: 14px 0 0; margin: 0; display: grid; gap: 10px; border-top: 1px solid rgba(201, 164, 92, 0.22); }
  .stats li { display: flex; align-items: center; gap: 12px; font-size: 1.12rem; }
  .stats b { font-weight: 600; }
  .stats :global(.ico) { color: var(--cream); }
  .bar.big { height: 10px; margin: 2px 0 4px 38px; }
  .bp-cta { display: grid; gap: 12px; margin-top: auto; }

  /* ---- inside ---- */
  .acc { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
  .acc-h { display: flex; align-items: center; gap: 12px; width: 100%; padding: 9px 12px; background: none; border: 0; cursor: pointer; text-align: left; }
  .chev { color: var(--brass-2); display: flex; transition: transform 0.2s; }
  .chev.up { transform: rotate(90deg); }
  .num { font-variant-numeric: tabular-nums; font-size: 1.05rem; }
  .t { flex: 1; font-size: 1.05rem; line-height: 1.25; }
  .ok { color: #c5e88a; display: flex; }
  .acc-b { padding: 0 12px 14px; display: grid; gap: 10px; }
  .mini { padding: 8px; border-radius: 6px; background: rgba(0, 0, 0, 0.3); border: 1px solid rgba(201, 164, 92, 0.2); }
  .acc-b p { margin: 0; font-size: 1rem; line-height: 1.45; }

  /* ---- continue ---- */
  .rail-wrap { display: flex; align-items: center; gap: 10px; }
  .rail { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; flex: 1; padding: 2px; }
  .rail-btn { flex: none; width: 40px; height: 40px; border-radius: 50%; border: 1px solid var(--line-strong); background: rgba(0, 0, 0, 0.45); cursor: pointer; display: grid; place-items: center; color: var(--cream); }
  .rail-btn:hover { border-color: var(--brass-2); }
  .card { scroll-snap-align: start; flex: none; width: 160px; height: 178px; padding: 14px 14px 12px; color: var(--text); text-decoration: none !important; display: flex; flex-direction: column; transition: transform 0.2s; }
  .card:hover { transform: translateY(-3px); }
  .card-t { font-size: 1.05rem; line-height: 1.2; font-weight: 500; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .card-s { font-size: 0.78rem; color: var(--brass); text-transform: uppercase; letter-spacing: 0.08em; margin-top: 3px; }
  .card-art { flex: 1; display: flex; align-items: center; opacity: 0.9; }
  .card-p { display: flex; align-items: center; gap: 8px; font-size: 0.88rem; }
  .card-p .bar { flex: 1; height: 6px; }

  /* ---- connections ---- */
  .conn-svg { width: 100%; height: auto; overflow: visible; }
  .cl { stroke: #d8b36a; stroke-width: 1.6; opacity: 0.75; }
  .cn circle { fill: rgba(12, 35, 24, 0.95); stroke: #d8b36a; stroke-width: 2; transition: all 0.2s; }
  .cn.primary circle { stroke: var(--green); }
  .cn.bk circle { stroke-dasharray: 4 3; }
  .cn:hover circle { fill: rgba(30, 64, 44, 1); filter: drop-shadow(0 0 8px rgba(216, 179, 106, 0.6)); }
  .cn :global(svg) { color: var(--brass-2); }
  .cn text { fill: var(--cream); font: 600 13px var(--font-body); }
  .hub circle { fill: rgba(18, 52, 34, 1); stroke: var(--green); stroke-width: 3; filter: drop-shadow(0 0 14px rgba(143, 214, 148, 0.7)); }
  .hub :global(svg) { color: var(--cream); }

  /* ---- responsive ---- */
  @media (max-width: 1500px) {
    .lib { grid-template-columns: 240px minmax(0, 1fr) 320px; grid-template-areas: 'side hero hero' 'side shelf book' 'inside inside inside' 'bottom bottom bottom'; }
    .acc { grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; }
  }
  @media (max-width: 1100px) {
    .lib { grid-template-columns: minmax(0, 1fr) 320px; grid-template-areas: 'hero hero' 'side side' 'shelf book' 'inside inside' 'bottom bottom'; }
    .side { flex-direction: row; flex-wrap: wrap; }
    .side .cat { width: auto; flex: 1 1 220px; border-bottom: 0; }
    .bottom { grid-template-columns: 1fr; }
  }
  @media (max-width: 760px) {
    .lib { grid-template-columns: minmax(0, 1fr); grid-template-areas: 'hero' 'side' 'shelf' 'book' 'inside' 'bottom'; }
    .acc { grid-template-columns: 1fr; }
    .book { width: 104px; }
    .book.ghost { height: 151px; width: 96px; }
    .books { min-height: 172px; }
    .spines { height: 140px; }
    .cabinet { padding: 10px 14px 4px; }
  }
</style>
