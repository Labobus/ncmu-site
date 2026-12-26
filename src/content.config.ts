import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { existsSync } from 'node:fs';
import type { Catalog } from './catalogs';

function loader(name: Catalog | 'sections') {
  return glob({
    base: './src/content/' + name,
    pattern: '*/*.md',
    generateId({ entry }) {
      if (!/^[a-z]{2}\/[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(entry))
        throw new Error('Недопустимый путь материала: ' + entry);
      return entry.slice(0, -3);
    },
  });
}

const text = z.string().trim().min(1);
const url = z.url({ protocol: /^https?$/ });
const date = z.union([z.date().transform(value => value.toISOString().slice(0, 10)), z.iso.date()]);
const image = z.strictObject({
  src: text.regex(/^\/images\/[a-zA-Z0-9_-]+\.(webp|png|jpe?g|avif)$/)
    .refine(path => existsSync('public' + path), 'Нет файла изображения в public/images'),
  alt: text,
});
const base = {
  title: text,
  order: z.number().int().default(100),
  draft: z.boolean().default(true),
  image: image.optional(),
};
const material = {
  ...base,
  summary: text,
  categories: z.array(text).default([]),
  date: date.optional(),
  source: url.optional(),
};
const research = z.array(reference('research'));
const projects = z.array(reference('projects'));
const team = z.array(reference('team')).default([]);
const technologies = z.array(reference('technologies')).default([]);
const linked = { projects: projects.default([]), research: research.default([]) };
const output = {
  ...material,
  date,
  authors: z.array(text).min(1),
  ...linked, team, technologies,
};

export const collections = {
  sections: defineCollection({
    loader: loader('sections'),
    schema: z.strictObject({
      ...base, order: z.number().int(), summary: text.optional(),
      homeSummary: text.optional(),
      partners: z.array(z.strictObject({
        name: text, url,
        logo: text.regex(/^\/images\/[a-z0-9-]+\.(png|svg)$/).refine(path => existsSync('public' + path)),
      })).optional(),
      menu: z.boolean().default(true), shortTitle: text.optional(),
    }),
  }),
  research: defineCollection({
    loader: loader('research'),
    schema: z.strictObject({
      ...material,
      icon: z.enum(['sprout', 'vision', 'activity']).optional(),
    }),
  }),
  technologies: defineCollection({
    loader: loader('technologies'),
    schema: z.strictObject({ ...material, ...linked, team }),
  }),
  projects: defineCollection({
    loader: loader('projects'),
    schema: z.strictObject({
      ...material, code: text, image, research: research.min(1),
      team,
      photos: z.array(image).default([]),
      charts: z.array(image).default([]),
      videos: z.array(z.strictObject({
        title: text,
        src: text.regex(/^\/videos\/[a-zA-Z0-9_-]+\.(mp4|webm)$/).refine(path => existsSync('public' + path)),
        captions: text.regex(/^\/videos\/[a-zA-Z0-9_-]+\.vtt$/).refine(path => existsSync('public' + path)),
      })).default([]),
      result: text.optional(), stage: text.optional(), slide: text.optional(),
    }),
  }),
  publications: defineCollection({
    loader: loader('publications'),
    schema: z.strictObject({ ...output, date: z.union([date, z.string().regex(/^\d{4}$/)]), type: text, journal: text, doi: text.regex(/^10\.\d{4,9}\/\S+$/).optional() }),
  }),
  patents: defineCollection({
    loader: loader('patents'),
    schema: z.strictObject({ ...output, number: text, holder: text }),
  }),
  team: defineCollection({
    loader: loader('team'),
    schema: z.strictObject({ ...material, email: z.email().optional() }),
  }),
  equipment: defineCollection({
    loader: loader('equipment'),
    schema: z.strictObject({ ...material, ...linked, technologies, model: text.optional() }),
  }),
  partners: defineCollection({
    loader: loader('partners'),
    schema: z.strictObject({ ...material, projects: projects.default([]), website: url.optional() }),
  }),
  news: defineCollection({
    loader: loader('news'),
    schema: z.strictObject({
      ...material, ...linked, date, categories: z.array(text).min(1),
      gallery: z.array(image).default([]),
    }),
  }),
};
