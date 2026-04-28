import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const articles = defineCollection({
	loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/articles" }),
	schema: z.object({
		title: z.string().default('Draft'),
		description: z.string().default('Draft'),
		pubDate: z.coerce.date().optional(),
		date: z.coerce.date().optional(),
		updatedDate: z.coerce.date().optional(),
		heroImage: z.string().optional(),
		image: z.string().optional(),
		category: z.enum(['Recipes', 'Diet', 'Health', 'Fitness', 'Exercises', 'Rehabilitation', 'Appliances']).optional(),
		author: z.string().default('BG GREEK Editorial'),
		tags: z.array(z.string()).optional(),
	}).refine((data) => data.pubDate != null || data.date != null, {
		message: 'Either pubDate or date is required',
		path: ['pubDate'],
	}),
});

export const collections = { articles };
