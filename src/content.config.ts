import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    author: z.string().default('Raihan Kabir'),
    affiliation: z.string().default('CS & Math Lecturer · MSc Candidate'),
    readingTime: z.string().default('6 min read'),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
    citation: z.string().optional(),
  }),
});

const publications = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/publications' }),
  schema: z.object({
    title: z.string(),
    authors: z.array(z.string()),
    venue: z.string(),
    venueShort: z.string().optional(),
    year: z.number(),
    status: z.enum(['published', 'under-review', 'preprint', 'in-progress']),
    selected: z.boolean().default(false),
    abstract: z.string(),
    bibtex: z.string(),
    pdf: z.string().optional(),
    code: z.string().optional(),
    arxiv: z.string().optional(),
    doi: z.string().optional(),
    slides: z.string().optional(),
    tags: z.array(z.string()).default([]),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    category: z.enum(['building', 'project', 'experiment']).default('project'),
    year: z.string(),
    stack: z.array(z.string()).default([]),
    repo: z.string().optional(),
    demo: z.string().optional(),
    status: z.enum(['active', 'maintained', 'archived']).default('active'),
    featured: z.boolean().default(false),
    order: z.number().default(100),
  }),
});

const events = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/events' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    location: z.string(),
    category: z.enum(['Conference', 'Workshop', 'Seminar', 'Teaching', 'Award', 'Community']).default('Seminar'),
    description: z.string(),
    coverImage: z.string(),
    photos: z
      .array(
        z.object({
          src: z.string(),
          caption: z.string().default(''),
        })
      )
      .default([]),
  }),
});

const milestones = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/milestones' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    category: z.enum(['Milestone', 'Award', 'Achievement', 'Appointment', 'Talk']).default('Milestone'),
    organization: z.string().optional(),
    summary: z.string(),
    link: z.string().optional(),
    pinned: z.boolean().default(false),
  }),
});

const courses = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/courses' }),
  schema: z.object({
    code: z.string(),
    title: z.string(),
    term: z.string(),
    level: z.enum(['Undergraduate', 'Graduate', 'Lab']).default('Undergraduate'),
    status: z.enum(['current', 'upcoming', 'past']).default('current'),
    summary: z.string(),
    schedule: z.string(),
    room: z.string().optional(),
    officeHours: z.string(),
    ta: z.string().optional(),
    prerequisites: z.string().optional(),
    announcements: z
      .array(
        z.object({
          date: z.string(),
          text: z.string(),
        })
      )
      .default([]),
    grading: z
      .array(
        z.object({
          component: z.string(),
          weight: z.string(),
          notes: z.string().optional(),
        })
      )
      .default([]),
    lectures: z
      .array(
        z.object({
          week: z.string(),
          date: z.string().optional(),
          topic: z.string(),
          reading: z.string().optional(),
          slides: z.string().optional(),
          notes: z.string().optional(),
          code: z.string().optional(),
        })
      )
      .default([]),
    assignments: z
      .array(
        z.object({
          title: z.string(),
          released: z.string().optional(),
          due: z.string(),
          link: z.string().optional(),
          solutions: z.string().optional(),
        })
      )
      .default([]),
    resources: z
      .array(
        z.object({
          type: z.string(),
          title: z.string(),
          description: z.string().optional(),
          url: z.string(),
        })
      )
      .default([]),
  }),
});

export const collections = {
  blog,
  publications,
  projects,
  events,
  milestones,
  courses,
};
