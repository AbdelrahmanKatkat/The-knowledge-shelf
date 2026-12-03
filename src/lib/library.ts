import { getCollection, type CollectionEntry } from 'astro:content';
import { categoryOf, CATEGORIES } from '../data/categories';
import { url } from './url';

export type Book = CollectionEntry<'books'>;
export type Chapter = CollectionEntry<'chapters'>;

/** "cptsd-toolkit/01-nervous-system" -> "01-nervous-system" */
export const chapterSlug = (c: Chapter) => c.id.split('/').pop()!;
export const chapterUrl = (c: Chapter) => url(`books/${c.data.book.id}/${chapterSlug(c)}/`);
export const bookUrl = (slug: string) => url(`books/${slug}/`);

export async function getBooks() {
  const books = await getCollection('books');
  return books.sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title));
}

export async function getChapters(book?: string) {
  const all = await getCollection('chapters');
  return all
    .filter((c) => !book || c.data.book.id === book)
    .sort((a, b) => a.data.order - b.data.order);
}

/** Count the interactive blocks used in a chapter body (client islands = visuals + practices). */
export function countBlocks(c: Chapter) {
  const body = c.body ?? '';
  const visuals = (body.match(/<(StateMap|Spectrum|Cycle|Compare|Layers|FlipCards|Reveal|Wheel|Venn|GradientDescent|Neuron|TensorShapes|FitCurve|TrainCurves|ConvLab|Temperature|PixelGrid|StridePad|Augmenter|IoUBoxes|NmsLab|AnchorGrid|VisionTasks|BottleneckLab|GanTug|QGrid|TraceGraph|SwimLane|StateDiagram|DecisionTable|ThreePoint|ValueCalc|AgentLoop|Topology|RetrievalLab|TradeoffLab|GuardLayers|BanditSim|Journey)\b/g) ?? []).length;
  const practices = (body.match(/<(Breathing|Grounding|Checklist|Journal|Menu|CrisisPlan|TriggerLog|StateCheckin|SelfTree|ThoughtCatcher|WeekTracker|ProblemPicker|VisionPicker|ReqSorter|QuizDeck|AnswerCards|StoryBuilder|QuadGrid|PriorityBoard)\b/g) ?? []).length;
  return { visuals, practices };
}

/** The chapter's main visual, used for small thumbnails (Inside This Book, Continue). */
export function chapterGlyph(c: Chapter): string {
  const m = (c.body ?? '').match(/<(AgentLoop|Topology|RetrievalLab|TradeoffLab|GuardLayers|BanditSim|AgentCanvas|EvalBoard|TraceGraph|SwimLane|StateDiagram|DecisionTable|ThreePoint|ValueCalc|ReqSorter|QuizDeck|AnswerCards|StoryBuilder|QuadGrid|PriorityBoard|PixelGrid|StridePad|Augmenter|IoUBoxes|NmsLab|AnchorGrid|VisionTasks|BottleneckLab|GanTug|QGrid|VisionPicker|GradientDescent|Neuron|TensorShapes|FitCurve|TrainCurves|ConvLab|Temperature|ProblemPicker|Venn|WeekTracker|StateMap|Spectrum|Cycle|Compare|Layers|FlipCards|Reveal|Wheel|Breathing|Grounding|CrisisPlan|SelfTree|TriggerLog)(?![A-Za-z])/);
  return m ? m[1] : 'Reveal';
}

/** Plain, serialisable summary used by client islands (library shelf, search, graph). */
export async function librarySummary() {
  const books = await getBooks();
  const chapters = await getChapters();
  return books.map((b) => {
    const chs = chapters.filter((c) => c.data.book.id === b.id);
    const counts = chs.map(countBlocks);
    return {
      slug: b.id,
      ...b.data,
      categoryLabel: categoryOf(b.data.category).label,
      href: bookUrl(b.id),
      visuals: counts.reduce((s, c) => s + c.visuals, 0),
      practices: chs.reduce((s, c) => s + c.data.practices.length, 0),
      chapters: chs.map((c) => ({
        id: chapterSlug(c),
        title: c.data.title,
        summary: c.data.summary,
        bigIdea: c.data.bigIdea,
        glyph: chapterGlyph(c),
        practices: c.data.practices.length,
        concepts: c.data.concepts.map((k) => k.label),
        order: c.data.order,
        minutes: c.data.minutes,
        href: chapterUrl(c),
      })),
    };
  });
}
export type LibraryBook = Awaited<ReturnType<typeof librarySummary>>[number];

/** Nodes and links for the knowledge graph: categories, books, chapters, concepts. */
export async function buildGraph() {
  const books = await getBooks();
  const chapters = await getChapters();
  type N = { id: string; label: string; kind: 'category' | 'book' | 'chapter' | 'concept'; href?: string; color?: string; book?: string };
  const nodes = new Map<string, N>();
  const links: { source: string; target: string; kind: string }[] = [];
  const add = (n: N) => { if (!nodes.has(n.id)) nodes.set(n.id, n); };

  for (const b of books) {
    const cat = categoryOf(b.data.category);
    add({ id: `cat:${cat.id}`, label: cat.label, kind: 'category' });
    add({ id: `book:${b.id}`, label: b.data.title, kind: 'book', href: bookUrl(b.id), color: b.data.color });
    links.push({ source: `cat:${cat.id}`, target: `book:${b.id}`, kind: 'in' });
  }
  for (const c of chapters) {
    const bid = c.data.book.id;
    const cid = `ch:${c.id}`;
    add({ id: cid, label: c.data.title, kind: 'chapter', href: chapterUrl(c), book: bid });
    links.push({ source: `book:${bid}`, target: cid, kind: 'has' });
    for (const k of c.data.concepts) {
      const kid = `concept:${bid}/${k.id}`;
      add({ id: kid, label: k.label, kind: 'concept', href: chapterUrl(c), book: bid });
      links.push({ source: cid, target: kid, kind: 'teaches' });
      for (const r of k.related) {
        const target = `concept:${r.includes('/') ? r : `${bid}/${r}`}`;
        links.push({ source: kid, target, kind: 'related' });
      }
    }
  }
  // drop links whose target concept doesn't exist (yet), e.g. a book that isn't written
  const valid = links.filter((l) => nodes.has(l.source) && nodes.has(l.target));
  return { nodes: [...nodes.values()], links: valid };
}

/**
 * Field → book → chapter → (practices, ideas) tree for Explore and the Knowledge Graph.
 * Idea links (`related`) are resolved to the chapter that teaches the target idea.
 */
export async function buildTree() {
  const books = await getBooks();
  const chapters = await getChapters();
  const where = new Map<string, string>(); // "book/concept" -> chapter id
  for (const c of chapters) for (const k of c.data.concepts) where.set(`${c.data.book.id}/${k.id}`, c.id);

  const bookNode = (b: Book) => {
    const chs = chapters.filter((c) => c.data.book.id === b.id);
    return {
      slug: b.id, title: b.data.title, author: b.data.author, color: b.data.color, motif: b.data.motif,
      status: b.data.status, category: b.data.category, fields: b.data.fields, blurb: b.data.blurb, href: bookUrl(b.id),
      chapters: chs.map((c) => ({
        id: c.id, order: c.data.order, title: c.data.title, summary: c.data.summary, bigIdea: c.data.bigIdea,
        href: chapterUrl(c), glyph: chapterGlyph(c),
        inbound: [...new Set(inbound.get(c.id) ?? [])],
        practices: c.data.practices.map((p) => ({ ...p, href: `${chapterUrl(c)}#${p.id}` })),
        ideas: c.data.concepts.map((k) => ({
          id: k.id, label: k.label,
          links: k.related
            .map((r) => where.get(r.includes('/') ? r : `${b.id}/${r}`))
            .filter((x): x is string => !!x && x !== c.id),
        })),
      })),
    };
  };
  // chapters in other books that link INTO each chapter (so bridges show from both sides)
  const inbound = new Map<string, string[]>();
  for (const c of chapters) for (const k of c.data.concepts) for (const r of k.related) {
    const target = where.get(r.includes('/') ? r : `${c.data.book.id}/${r}`);
    if (target && target.split('/')[0] !== c.data.book.id) inbound.set(target, [...(inbound.get(target) ?? []), c.id]);
  }
  const fields = CATEGORIES.map((cat) => ({
    id: cat.id, label: cat.label, icon: cat.icon,
    books: books.filter((b) => b.data.category === cat.id).map(bookNode),
    related: [...new Set(books.filter((b) => b.data.category === cat.id).flatMap((b) => b.data.fields))].filter((f) => f !== cat.id),
  }));
  return { fields };
}
export type Tree = Awaited<ReturnType<typeof buildTree>>;
export type TreeField = Tree['fields'][number];
export type TreeBook = TreeField['books'][number];
export type TreeChapter = TreeBook['chapters'][number];
