import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * FAQ entries live in frontmatter, not in the markdown body.
 *
 * This is deliberate: the same array renders the visible accordion AND the
 * FAQPage JSON-LD. Google treats structured data that doesn't match visible
 * content as a violation, and the surest way to keep them identical is to give
 * them one source rather than two that must be kept in sync by hand.
 */
const faqSchema = z.array(
  z.object({
    question: z.string(),
    answer: z.string(),
  })
);

const services = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/services' }),
  schema: z.object({
    title: z.string().max(60, 'Title tag should stay under 60 characters'),
    h1: z.string(),
    description: z.string().min(120).max(170),
    /** Short label for nav, cards and breadcrumbs. */
    shortName: z.string(),
    summary: z.string(),
    order: z.number().default(50),
    materials: z
      .array(z.object({ name: z.string(), blurb: z.string() }))
      .default([]),
    process: z
      .array(z.object({ step: z.string(), detail: z.string() }))
      .default([]),
    costRows: z
      .array(z.object({ label: z.string(), range: z.string(), note: z.string().optional() }))
      .default([]),
    costCaveat: z.string().optional(),
    faqs: faqSchema.default([]),
  }),
});

const locations = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/locations' }),
  schema: z.object({
    title: z.string().max(70),
    h1: z.string(),
    description: z.string().min(120).max(170),
    city: z.string(),
    /** Genuinely local detail — the thing that stops a city page being a doorway. */
    neighbourhoods: z.array(z.string()).default([]),
    intro: z.string(),
    /**
     * No permit fields here by design. By-law content is a separate funnel that
     * lives entirely in the `guides` collection — city pages stay about the work
     * rather than restating requirements.
     */
    nearby: z.array(z.string()).default([]),
    faqs: faqSchema.default([]),
  }),
});

const guides = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/guides' }),
  schema: z.object({
    title: z.string().max(75),
    h1: z.string(),
    description: z.string().min(120).max(170),
    city: z.string(),
    publishedDate: z.coerce.date(),
    modifiedDate: z.coerce.date().optional(),

    /**
     * Accuracy guardrail — enforced by the type system, not by discipline.
     *
     * Every permit figure we publish must carry the official source it came from
     * and the date it was checked. Three of the sources currently ranking on
     * page one for Vaughan disagree with each other; being the one that shows
     * its work is the entire differentiator. A guide cannot build without these.
     */
    sourceUrl: z.string().url(),
    sourceLabel: z.string(),
    verifiedDate: z.coerce.date(),

    /** The direct answer, surfaced above the fold for featured-snippet capture. */
    quickAnswer: z.string(),
    facts: z
      .array(z.object({ label: z.string(), value: z.string(), note: z.string().optional() }))
      .default([]),

    relatedServiceSlug: z.string().optional(),
    relatedLocationSlug: z.string().optional(),
    faqs: faqSchema.default([]),
  }),
});

export const collections = { services, locations, guides };
