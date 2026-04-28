import fs from 'node:fs';
import path from 'node:path';
import { getCollection, type CollectionEntry } from 'astro:content';
import type { APIRoute } from 'astro';

const CATEGORY_ORDER = [
	'Recipes',
	'Diet',
	'Health',
	'Fitness',
	'Exercises',
	'Rehabilitation',
	'Appliances',
] as const;

const normalizeCategory = (value: string) => {
	const found = CATEGORY_ORDER.find((c) => c.toLowerCase() === value.toLowerCase());
	return found ?? value;
};

function escapeXml(value: string) {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');
}

function toW3CDate(date: Date) {
	const year = date.getUTCFullYear();
	const month = String(date.getUTCMonth() + 1).padStart(2, '0');
	const day = String(date.getUTCDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}

function routeFromPageFile(filePath: string) {
	const normalized = filePath.split(path.sep).join('/');
	const rel = normalized.startsWith('./') ? normalized.slice(2) : normalized;

	let route = rel.replace(/\.astro$/i, '');
	if (route.endsWith('/index')) route = route.slice(0, -'/index'.length) || '';
	if (route === 'index') route = '';
	return `/${route}`.replace(/\/+/g, '/');
}

function isDynamicPagePath(route: string) {
	return route.includes('[') || route.includes(']');
}

function getPageLastMod(filePath: string) {
	try {
		return fs.statSync(filePath).mtime;
	} catch {
		return new Date();
	}
}

type ChangeFreq = 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';

function daysBetweenUtc(a: Date, b: Date) {
	const msPerDay = 24 * 60 * 60 * 1000;
	const aUtc = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate());
	const bUtc = Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate());
	return Math.floor(Math.abs(aUtc - bUtc) / msPerDay);
}

function getSitemapHintsForRoute(route: string, lastmod: Date, kind: 'page' | 'article') {
	if (route === '/') return { changefreq: 'weekly' as ChangeFreq, priority: 1.0 };

	const policyRoutes = new Set([
		'/privacy',
		'/terms',
		'/cookies',
		'/disclaimer',
		'/affiliate-disclosure',
	]);
	if (policyRoutes.has(route)) return { changefreq: 'yearly' as ChangeFreq, priority: 0.2 };

	const evergreenRoutes = new Set(['/about', '/contact']);
	if (evergreenRoutes.has(route)) return { changefreq: 'yearly' as ChangeFreq, priority: 0.3 };

	if (
		route === '/diet' ||
		route === '/fitness' ||
		route === '/greek-recipes' ||
		route === '/mediterranean-diet' ||
		route === '/appliances' ||
		route === '/recipes' ||
		route.startsWith('/category/')
	) {
		return { changefreq: 'weekly' as ChangeFreq, priority: 0.8 };
	}

	if (kind === 'article') {
		const ageDays = daysBetweenUtc(new Date(), lastmod);

		if (route.startsWith('/recipes/')) {
			if (ageDays <= 30) return { changefreq: 'weekly' as ChangeFreq, priority: 0.7 };
			return { changefreq: 'monthly' as ChangeFreq, priority: 0.5 };
		}

		if (ageDays <= 30) return { changefreq: 'weekly' as ChangeFreq, priority: 0.7 };
		if (ageDays <= 180) return { changefreq: 'monthly' as ChangeFreq, priority: 0.6 };
		return { changefreq: 'yearly' as ChangeFreq, priority: 0.5 };
	}

	if (
		route === '/diet' ||
		route.startsWith('/diet/') ||
		route === '/fitness' ||
		route.startsWith('/fitness/') ||
		route === '/greek-recipes' ||
		route.startsWith('/greek-recipes/') ||
		route === '/mediterranean-diet' ||
		route.startsWith('/mediterranean-diet/') ||
		route === '/appliances' ||
		route.startsWith('/appliances/')
	) {
		return { changefreq: 'monthly' as ChangeFreq, priority: 0.6 };
	}

	return { changefreq: 'monthly' as ChangeFreq, priority: 0.5 };
}

function getArticleUrlAndLastMod(article: CollectionEntry<'articles'>) {
	const category = (article.data.category ?? normalizeCategory(article.id.split('/')[0])).toLowerCase();
	const slug = article.id.split('/').pop()!;
	const url = `/${category}/${slug}`;
	const lastMod = (article.data.updatedDate ?? article.data.pubDate ?? article.data.date ?? new Date()) as Date;
	return { url, lastMod };
}

export const GET: APIRoute = async ({ site }) => {
	if (!site) {
		return new Response('Astro site is not configured.', { status: 500 });
	}

	const urls: Array<{ loc: string; lastmod: Date; changefreq: string; priority: number }> = [];

	const pageModules = import.meta.glob('./**/*.astro', { eager: true });
	for (const filePath of Object.keys(pageModules)) {
		const route = routeFromPageFile(filePath);
		if (isDynamicPagePath(route)) continue;
		if (route === '/sitemap.xml') continue;
		if (route === '/robots.txt') continue;

		const fullFsPath = path.resolve(process.cwd(), 'src', 'pages', filePath.replace(/^\.\//, ''));
		const lastmod = getPageLastMod(fullFsPath);
		const hints = getSitemapHintsForRoute(route, lastmod, 'page');
		urls.push({
			loc: new URL(route, site).href,
			lastmod,
			changefreq: hints.changefreq,
			priority: hints.priority,
		});
	}

	const articles = await getCollection('articles');
	for (const article of articles) {
		const { url, lastMod } = getArticleUrlAndLastMod(article);
		const hints = getSitemapHintsForRoute(url, lastMod, 'article');
		urls.push({
			loc: new URL(url, site).href,
			lastmod: lastMod,
			changefreq: hints.changefreq,
			priority: hints.priority,
		});
	}

	const deduped = new Map<string, { lastmod: Date; changefreq: string; priority: number }>();
	for (const item of urls) {
		const existing = deduped.get(item.loc);
		if (!existing || item.lastmod > existing.lastmod) {
			deduped.set(item.loc, { lastmod: item.lastmod, changefreq: item.changefreq, priority: item.priority });
		}
	}

	const sorted = [...deduped.entries()]
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([loc, data]) => ({ loc, ...data }));

	const xml = [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...sorted.map(
			({ loc, lastmod, changefreq, priority }) =>
				`  <url><loc>${escapeXml(loc)}</loc><lastmod>${escapeXml(toW3CDate(lastmod))}</lastmod><changefreq>${escapeXml(changefreq)}</changefreq><priority>${escapeXml(priority.toFixed(1))}</priority></url>`
		),
		'</urlset>',
	].join('\n');

	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'public, max-age=3600',
		},
	});
};
