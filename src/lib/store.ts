/**
 * Versioned, failure-safe browser storage. Everything a reader writes (progress, journals, plans)
 * lives only in their own browser under keys "ks:v1:<name>".
 */
const PREFIX = 'ks:v1:';

export function load<T>(key: string): T | undefined {
  try {
    const raw = globalThis.localStorage?.getItem(PREFIX + key);
    return raw == null ? undefined : (JSON.parse(raw) as T);
  } catch {
    return undefined;
  }
}

export function save(key: string, value: unknown): void {
  try {
    globalThis.localStorage?.setItem(PREFIX + key, JSON.stringify(value));
    globalThis.dispatchEvent?.(new CustomEvent('ks:store', { detail: { key } }));
  } catch {
    /* storage blocked or full: the page still works, it just won't remember */
  }
}

export function remove(key: string): void {
  try { globalThis.localStorage?.removeItem(PREFIX + key); } catch { /* ignore */ }
}

/** All keys this site stored (without prefix). */
export function keys(): string[] {
  try {
    return Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).map((k) => k.slice(PREFIX.length));
  } catch {
    return [];
  }
}

// ---------- Reading progress ----------
export type Progress = Record<string, string[]>; // book slug -> completed chapter ids
export const getProgress = (): Progress => load<Progress>('progress') ?? {};
export function setChapterDone(book: string, chapter: string, done: boolean) {
  const p = getProgress();
  const set = new Set(p[book] ?? []);
  done ? set.add(chapter) : set.delete(chapter);
  p[book] = [...set];
  save('progress', p);
}
export function setLastVisited(book: string, chapter: string) {
  const l = load<Record<string, { chapter: string; at: number }>>('last') ?? {};
  l[book] = { chapter, at: Date.now() };
  save('last', l);
}
export const getLastVisited = () => load<Record<string, { chapter: string; at: number }>>('last') ?? {};

/** Download text as a file. */
export function downloadText(filename: string, text: string, type = 'text/markdown') {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
