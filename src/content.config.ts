import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CATEGORY_IDS } from './data/categories';
import { MOTIFS } from './data/motifs';

/** One YAML file per book: src/content/books/<slug>.yaml */
const books = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/books' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    author: z.string(),
    year: z.number().optional(),
    link: z.url().optional(),
    category: z.enum(CATEGORY_IDS),
    /** Other fields this book connects to (shown in "Connections" and the graph). */
    fields: z.array(z.enum(CATEGORY_IDS)).default([]),
    tags: z.array(z.string()).default([]),
    status: z.enum(['live', 'soon']).default('live'),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    motif: z.enum(MOTIFS),
    blurb: z.string(),
    /** Mental-health or otherwise sensitive material: shows a support banner. */
    sensitive: z.boolean().default(false),
    order: z.number().default(100),
  }),
});

const concept = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  label: z.string(),
  /** Ids of related concepts, local ("window-of-tolerance") or in another book ("dbt-skills/wise-mind"). */
  related: z.array(z.string()).default([]),
});

/** One MDX file per chapter: src/content/chapters/<book-slug>/NN-name.mdx */
const chapters = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/chapters' }),
  schema: z.object({
    title: z.string(),
    book: reference('books'),
    order: z.number(),
    summary: z.string(),
    bigIdea: z.string(),
    minutes: z.number().default(10),
    concepts: z.array(concept).default([]),
    practices: z.array(z.object({ id: z.string(), label: z.string() })).default([]),
    takeaways: z.array(z.string()).default([]),
  }),
});

export const collections = { books, chapters };
