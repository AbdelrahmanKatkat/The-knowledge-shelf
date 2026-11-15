import { load, save } from './store';
import { FORM_ENDPOINT, sendForm } from '../data/site';

export interface Note {
  id: string;
  book: string;
  chapter?: string;
  chapterTitle?: string;
  quote?: string;
  text: string;
  at: number;
}

/**
 * Where notes go. Today: LocalSink (browser only). Later: an EmailSink that POSTs to a form service
 * (e.g. Web3Forms/Formspree) is added here and selected in `activeSink`, with no UI changes.
 * Practice data (journals, crisis plans) never goes through a sink.
 */
export interface NotesSink {
  readonly canSend: boolean;
  list(book?: string): Note[];
  add(note: Omit<Note, 'id' | 'at'>): Note;
  remove(id: string): void;
  send?(notes: Note[], from?: { name?: string; email?: string }): Promise<void>;
}

class LocalSink implements NotesSink {
  /** Becomes true once FORM_ENDPOINT is set in src/data/site.ts. */
  readonly canSend = !!FORM_ENDPOINT;
  async send(notes: Note[], from?: { name?: string; email?: string }) {
    await sendForm('Notes from The Knowledge Shelf', {
      name: from?.name ?? '',
      email: from?.email ?? '',
      message: notesToMarkdown(notes, notes[0]?.book ?? 'notes'),
    });
  }
  list(book?: string) {
    const all = load<Note[]>('notes') ?? [];
    return book ? all.filter((n) => n.book === book) : all;
  }
  add(note: Omit<Note, 'id' | 'at'>) {
    const n: Note = { ...note, id: Math.random().toString(36).slice(2, 10), at: Date.now() };
    save('notes', [...this.list(), n]);
    return n;
  }
  remove(id: string) {
    save('notes', this.list().filter((n) => n.id !== id));
  }
}

export const activeSink: NotesSink = new LocalSink();

export function notesToMarkdown(notes: Note[], title: string) {
  const lines = [`# Notes: ${title}`, ''];
  for (const n of notes) {
    lines.push(`## ${n.chapterTitle ?? 'General'} · ${new Date(n.at).toLocaleDateString()}`);
    if (n.quote) lines.push('', `> ${n.quote.replace(/\n/g, '\n> ')}`);
    lines.push('', n.text, '');
  }
  return lines.join('\n');
}
