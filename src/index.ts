import { scrapers } from './scrapers';
import { insertArticles } from './db/queries';
import { handleApiRequest } from './api/routes';

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname.startsWith('/api/')) {
			const response = await handleApiRequest(request, env.DB);
			return response ?? new Response('Not Found', { status: 404 });
		}

		return new Response('Not Found', { status: 404 });
	},

	async scheduled(_event, env, ctx) {
		ctx.waitUntil(fetchAndStoreNews(env));
	},
} satisfies ExportedHandler<Env>;

async function fetchAndStoreNews(env: Env): Promise<void> {
	const start = performance.now();

	const results = await Promise.allSettled(
		scrapers.map(async (scraper) => {
			const scrapeStart = performance.now();
			const articles = await scraper.scrape();
			const scrapeMs = (performance.now() - scrapeStart).toFixed(0);

			const insertStart = performance.now();
			const count = await insertArticles(env.DB, articles);
			const insertMs = (performance.now() - insertStart).toFixed(0);

			console.log(`[${scraper.name}] scrape: ${scrapeMs}ms, insert: ${insertMs}ms, articles: ${count}`);
			return { source: scraper.name, count };
		})
	);

	for (const result of results) {
		if (result.status !== 'fulfilled') {
			console.error(`Scraper failed:`, result.reason);
		}
	}

	const totalMs = (performance.now() - start).toFixed(0);
	console.log(`[Total] ${totalMs}ms`);
}
