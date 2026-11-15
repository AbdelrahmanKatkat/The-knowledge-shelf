<script lang="ts">
  import { onMount } from 'svelte';
  import { icon } from '../../data/icons';
  import { coverSvg } from '../../lib/cover';
  import { getProgress, type Progress } from '../../lib/store';
  import type { Tree, TreeBook, TreeChapter } from '../../lib/library';
  import Glyph from '../ui/Glyph.svelte';

  let { tree, graphHref, requestHref }: { tree: Tree; graphHref: string; requestHref: string } = $props();

  const fields = tree.fields.filter((f) => f.books.length);
  const emptyFields = tree.fields.filter((f) => !f.books.length);
  const firstLive = (f: (typeof fields)[number]) => f.books.find((b) => b.status === 'live') ?? f.books[0];

  let fieldId = $state(fields[0]?.id);
  let bookSlug = $state(firstLive(fields[0])?.slug);
  let open = $state<Record<string, boolean>>({});
  let kind = $state<'all' | 'practices' | 'ideas'>('all');
  let q = $state('');
  let progress = $state<Progress>({});

  const field = $derived(fields.find((f) => f.id === fieldId)!);
  const book = $derived(field?.books.find((b) => b.slug === bookSlug) ?? firstLive(field));
  const doneSet = $derived(new Set(progress[book?.slug ?? ''] ?? []));
  const chSlug = (c: TreeChapter) => c.id.split('/').pop()!;

  function pickField(id: string) {
    fieldId = id;
    bookSlug = firstLive(fields.find((f) => f.id === id)!)?.slug;
    open = {};
    sync();
  }
  function pickBook(f: string, slug: string) { fieldId = f; bookSlug = slug; open = {}; sync(); }
  function sync() {
    const u = new URL(location.href);
    u.searchParams.set('field', fieldId); if (bookSlug) u.searchParams.set('book', bookSlug);
    history.replaceState(null, '', u);
  }
  onMount(() => {
    const p = new URLSearchParams(location.search);
    const f = fields.find((x) => x.id === p.get('field'));
    if (f) { fieldId = f.id; bookSlug = f.books.find((b) => b.slug === p.get('book'))?.slug ?? firstLive(f)?.slug; }
    progress = getProgress();
  });

  // ---- search across everything, grouped field → book → chapter ----
  const needle = $derived(q.trim().toLowerCase());
  const hit = (s: string) => s.toLowerCase().includes(needle);
  const results = $derived.by(() => {
    if (!needle) return [];
    return fields.flatMap((f) => f.books.map((b) => ({
      f, b,
      chapters: b.chapters.map((c) => ({
        c,
        practices: kind === 'ideas' ? [] : c.practices.filter((p) => hit(p.label) || hit(c.title)),
        ideas: kind === 'practices' ? [] : c.ideas.filter((k) => hit(k.label) || hit(c.title)),
        titleHit: hit(c.title) || hit(c.summary),
      })).filter((x) => x.practices.length || x.ideas.length || x.titleHit),
    }))).filter((x) => x.chapters.length);
  });
  const totals = (b: TreeBook) => ({
    practices: b.chapters.reduce((s, c) => s + c.practices.length, 0),
    ideas: b.chapters.reduce((s, c) => s + c.ideas.length, 0),
  });
  const allOpen = $derived(book ? book.chapters.every((c) => open[c.id]) : false);
  const graphFocus = (c: TreeChapter, ideaId: string) => `${graphHref}?focus=concept:${c.id.split('/')[0]}/${ideaId}`;
</script>

<div class="ex">
  <!-- ============ Left: fields and their books ============ -->
  <aside class="rail panel" aria-label="Fields and books">
    <p class="eyebrow">Fields</p>
    <ul class="fields">
      {#each fields as f (f.id)}
        <li>
          <button class="fld" class:fr-tile-on={f.id === fieldId && !needle} class:fr-tile={f.id !== fieldId || !!needle} onclick={() => { q = ''; pickField(f.id); }} aria-expanded={f.id === fieldId}>
            {@html icon(f.icon, 26)}<span class="fl">{f.label}</span><span class="n">{f.books.length}</span>
          </button>
          {#if f.id === fieldId && !needle}
            <ul class="books">
              {#each f.books as b (b.slug)}
                <li>
                  <button class="bk" class:on={b.slug === book?.slug} onclick={() => pickBook(f.id, b.slug)}>
                    <span class="cv">{@html coverSvg(b, 'ex-' + b.slug)}</span>
                    <span class="bt"><b>{b.title}</b><small>{b.status === 'soon' ? 'Coming soon' : `${b.chapters.length} chapters`}</small></span>
                  </button>
                </li>
              {/each}
            </ul>
          {/if}
        </li>
      {/each}
    </ul>
    {#if emptyFields.length}
      <p class="eyebrow later">Coming later</p>
      <div class="later-list">{#each emptyFields as f}<span>{@html icon(f.icon, 16)} {f.label}</span>{/each}</div>
    {/if}
  </aside>

  <!-- ============ Main ============ -->
  <section class="main">
    <div class="toolbar panel">
      <label class="search">{@html icon('search', 20)}<input type="search" bind:value={q} placeholder="Search every practice, idea and chapter…" aria-label="Search" /></label>
      <div class="seg" role="group" aria-label="Show">
        <button class:on={kind === 'all'} onclick={() => (kind = 'all')}>Everything</button>
        <button class:on={kind === 'practices'} onclick={() => (kind = 'practices')}>{@html icon('hand', 16)} Practices</button>
        <button class:on={kind === 'ideas'} onclick={() => (kind = 'ideas')}>{@html icon('sparkle', 16)} Ideas</button>
      </div>
    </div>

    {#if needle}
      <!-- search results, grouped -->
      {#if !results.length}<p class="muted pad">Nothing matches “{q}”. Try another word.</p>{/if}
      {#each results as r (r.b.slug)}
        <div class="group panel">
          <p class="crumb">{@html icon(r.f.icon, 16)} {r.f.label} <span>›</span> <b>{r.b.title}</b></p>
          {#each r.chapters as x (x.c.id)}
            <div class="hit fr-tile">
              <a class="hit-t" href={x.c.href}><span class="num">{String(x.c.order).padStart(2, '0')}</span> {x.c.title}</a>
              <div class="items">
                {#each x.practices as p}<a class="pr" href={p.href}>{@html icon('hand', 16)} {p.label}</a>{/each}
                {#each x.ideas as k}<a class="chip" href={graphFocus(x.c, k.id)}>{k.label}</a>{/each}
              </div>
            </div>
          {/each}
        </div>
      {/each}
    {:else if book}
      <!-- selected book -->
      <header class="bh panel">
        <span class="bcv">{@html coverSvg(book, 'exh-' + book.slug)}</span>
        <div class="bmeta">
          <p class="eyebrow">{field.label}</p>
          <h2>{book.title}</h2>
          <p class="muted">{book.blurb}</p>
          {#if book.status === 'live'}
            <div class="counts">
              <span><b>{book.chapters.length}</b> chapters</span><span><b>{totals(book).practices}</b> practices</span><span><b>{totals(book).ideas}</b> ideas</span>
              <span><b>{doneSet.size}</b> explored</span>
            </div>
            <div class="bh-cta">
              <a class="btn primary" href={book.href}>{@html icon('play', 16)} Open book</a>
              <a class="btn" href="{graphHref}?focus=book:{book.slug}">{@html icon('graph', 18)} See its map</a>
            </div>
          {:else}
            <div class="bh-cta"><a class="btn primary" href={requestHref}>{@html icon('heart', 16)} Ask for this book first</a></div>
          {/if}
        </div>
      </header>

      {#if book.chapters.length}
        <div class="ch-tools">
          <span class="muted">Chapters</span>
          <button class="btn small" onclick={() => (open = allOpen ? {} : Object.fromEntries(book!.chapters.map((c) => [c.id, true])))}>{allOpen ? 'Collapse all' : 'Expand all'}</button>
        </div>
        <ol class="chapters">
          {#each book.chapters as c (c.id)}
            {@const isOpen = !!open[c.id]}
            {@const np = kind === 'ideas' ? 0 : c.practices.length}
            {@const ni = kind === 'practices' ? 0 : c.ideas.length}
            <li class:fr-tile-on={isOpen} class:fr-tile={!isOpen}>
              <button class="ch-h" aria-expanded={isOpen} onclick={() => (open[c.id] = !isOpen)}>
                <span class="chev" class:up={isOpen}>{@html icon('chevron', 18)}</span>
                <span class="num">{String(c.order).padStart(2, '0')}</span>
                <span class="ct">{c.title}</span>
                <span class="meta">
                  {#if np}<span class="m pr-m">{@html icon('hand', 14)} {np}</span>{/if}
                  {#if ni}<span class="m">{@html icon('sparkle', 14)} {ni}</span>{/if}
                  {#if doneSet.has(chSlug(c))}<span class="ok">{@html icon('check', 18)}</span>{/if}
                </span>
              </button>
              {#if isOpen}
                <div class="ch-b">
                  <div class="ch-top">
                    <div class="mini"><Glyph kind={c.glyph} /></div>
                    <div>
                      <p class="idea">“{c.bigIdea}”</p>
                      <p class="muted">{c.summary}</p>
                      <a class="btn small primary" href={c.href}>{@html icon('play', 14)} Open chapter</a>
                    </div>
                  </div>
                  {#if np}
                    <p class="sub">Practices</p>
                    <div class="prs">{#each c.practices as p}<a class="pr fr-card" href={p.href}>{@html icon('hand', 20)}<span>{p.label}</span></a>{/each}</div>
                  {/if}
                  {#if ni}
                    <p class="sub">Ideas <small>(open one to see what it connects to)</small></p>
                    <div class="ideas">{#each c.ideas as k}<a class="chip" href={graphFocus(c, k.id)}>{k.label}{#if k.links.length}<i>↔ {k.links.length}</i>{/if}</a>{/each}</div>
                  {/if}
                </div>
              {/if}
            </li>
          {/each}
        </ol>
      {:else}
        <p class="muted pad">This book is being turned into visuals and practices.</p>
      {/if}
    {/if}
  </section>
</div>

<style>
  .ex { display: grid; grid-template-columns: 320px minmax(0, 1fr); gap: 20px; align-items: start; }
  .rail { padding: 18px 14px; position: sticky; top: 96px; max-height: calc(100vh - 116px); overflow: auto; scrollbar-width: thin; }
  .rail .eyebrow { margin: 0 6px 10px; }
  .fields, .books { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  .fld { display: flex; align-items: center; gap: 12px; width: 100%; padding: 11px 14px; background: none; cursor: pointer; text-align: left; font-family: var(--font-display); font-size: 1.2rem; }
  .fld :global(.ico) { color: var(--brass-2); }
  .fl { flex: 1; }
  .n { font-family: var(--font-body); font-weight: 600; font-size: 0.95rem; }
  .books { margin: 8px 0 8px 10px; padding-left: 10px; border-left: 1px dashed var(--line-strong); }
  .bk { display: flex; align-items: center; gap: 12px; width: 100%; padding: 6px 8px; background: none; border: 1px solid transparent; border-radius: 8px; cursor: pointer; text-align: left; }
  .bk:hover { background: rgba(201, 164, 92, 0.08); }
  .bk.on { border-color: var(--line-strong); background: rgba(201, 164, 92, 0.12); }
  .cv { width: 38px; flex: none; filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.5)); }
  .cv :global(svg) { display: block; width: 100%; height: auto; }
  .bt { display: grid; line-height: 1.2; }
  .bt b { font-weight: 600; }
  .bt small { color: var(--muted); }
  .later { margin-top: 18px !important; }
  .later-list { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 6px; }
  .later-list span { display: inline-flex; align-items: center; gap: 6px; font-size: 0.85rem; color: var(--faint); border: 1px dashed rgba(201, 164, 92, 0.25); border-radius: 99px; padding: 2px 10px; }

  .main { display: grid; gap: 16px; min-width: 0; }
  .toolbar { display: flex; gap: 14px; align-items: center; padding: 14px 18px; flex-wrap: wrap; }
  .search { flex: 1; min-width: 240px; display: flex; align-items: center; gap: 10px; color: var(--brass-2); }
  .search input { background: rgba(0, 0, 0, 0.35); }
  .seg { display: flex; border: 1px solid var(--line-strong); border-radius: 10px; overflow: hidden; }
  .seg button { display: flex; align-items: center; gap: 6px; padding: 8px 14px; background: none; border: 0; cursor: pointer; font-weight: 600; color: var(--muted); }
  .seg button + button { border-left: 1px solid var(--line); }
  .seg button.on { background: linear-gradient(180deg, #fbf0d2, #e9d4a0); color: var(--ink); }

  .bh { display: grid; grid-template-columns: 120px 1fr; gap: 24px; padding: 22px 26px; }
  .bcv :global(svg) { width: 100%; height: auto; filter: drop-shadow(0 8px 12px rgba(0, 0, 0, 0.6)); }
  .bmeta h2 { font-size: 2.2rem; margin: 2px 0 6px; }
  .bmeta p { margin: 0 0 10px; max-width: 70ch; }
  .counts { display: flex; flex-wrap: wrap; gap: 6px 22px; color: var(--muted); }
  .counts b { color: var(--text); font-family: var(--font-display); font-size: 1.3rem; }
  .bh-cta { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 14px; }

  .ch-tools { display: flex; justify-content: space-between; align-items: center; padding: 0 4px; text-shadow: 0 1px 6px #000; }
  .chapters { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .ch-h { display: flex; align-items: center; gap: 14px; width: 100%; padding: 13px 18px; background: none; border: 0; cursor: pointer; text-align: left; }
  .chev { color: var(--brass-2); display: flex; transition: transform 0.2s; }
  .chev.up { transform: rotate(90deg); }
  .num { color: var(--brass-2); font-variant-numeric: tabular-nums; font-weight: 600; }
  .ct { flex: 1; font-family: var(--font-display); font-size: 1.3rem; line-height: 1.2; }
  .meta { display: flex; align-items: center; gap: 10px; }
  .m { display: inline-flex; align-items: center; gap: 4px; font-size: 0.85rem; color: var(--muted); }
  .pr-m { color: var(--green); }
  .ok { color: #c5e88a; display: flex; }
  .ch-b { padding: 0 20px 18px 50px; }
  .ch-top { display: grid; grid-template-columns: 220px 1fr; gap: 18px; align-items: start; margin-bottom: 8px; }
  .mini { padding: 10px; border-radius: 8px; background: rgba(0, 0, 0, 0.3); border: 1px solid rgba(201, 164, 92, 0.2); }
  .idea { font-family: var(--font-display); font-style: italic; font-size: 1.2rem; color: var(--brass-2); margin: 0 0 4px; }
  .ch-top p { margin: 0 0 10px; }
  .sub { font-size: 0.78rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); font-weight: 700; margin: 14px 0 8px; }
  .sub small { text-transform: none; letter-spacing: 0; font-weight: 400; }
  .prs { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
  .pr.fr-card { display: flex; align-items: center; gap: 10px; padding: 12px 14px; color: var(--text); text-decoration: none; }
  .pr :global(.ico) { color: var(--green); }
  .ideas { display: flex; flex-wrap: wrap; gap: 6px; }
  .ideas .chip, .items .chip { text-decoration: none; padding: 3px 12px; font-size: 0.9rem; }
  .chip i { font-style: normal; color: var(--brass); margin-left: 6px; font-size: 0.78rem; }
  .chip:hover { border-color: var(--brass-2); }

  .group { padding: 16px 18px; display: grid; gap: 8px; }
  .crumb { display: flex; align-items: center; gap: 6px; margin: 0 0 4px; color: var(--muted); }
  .crumb span { opacity: 0.6; }
  .hit { padding: 10px 14px; display: grid; gap: 8px; }
  .hit-t { color: var(--text); font-family: var(--font-display); font-size: 1.15rem; }
  .items { display: flex; flex-wrap: wrap; gap: 6px; }
  .items .pr { display: inline-flex; align-items: center; gap: 6px; padding: 3px 12px; border-radius: 99px; border: 1px solid rgba(143, 214, 148, 0.45); color: var(--green); font-size: 0.9rem; text-decoration: none; }
  .pad { padding: 10px 6px; text-shadow: 0 1px 6px #000; }

  @media (max-width: 960px) {
    .ex { grid-template-columns: 1fr; }
    .rail { position: static; max-height: none; }
    .ch-top { grid-template-columns: 1fr; }
    .ch-b { padding-left: 20px; }
  }
  @media (max-width: 560px) {
    .bh { grid-template-columns: 80px 1fr; gap: 14px; padding: 16px; }
    .bmeta h2 { font-size: 1.6rem; }
    .ct { font-size: 1.1rem; }
    .meta .m { display: none; }
  }
</style>
