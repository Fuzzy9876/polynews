import { scrapers } from './scrapers';
import { insertArticles } from './db/queries';

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);
		switch (url.pathname) {
			case '/message':
				return new Response('Hello, World!');
			case '/random':
				return new Response(crypto.randomUUID());
			default:
				return new Response('Not Found', { status: 404 });
		}
	},

	async scheduled(_event, env, ctx) {
		ctx.waitUntil(fetchAndStoreNews(env));
	},
} satisfies ExportedHandler<Env>;

async function fetchAndStoreNews(env: Env): Promise<void> {
	const results = await Promise.allSettled(
		scrapers.map(async (scraper) => {
			const articles = await scraper.scrape();
			const count = await insertArticles(env.DB, articles);
			return { source: scraper.name, count };
		})
	);

	for (const result of results) {
		if (result.status === 'fulfilled') {
			console.log(`[${result.value.source}] inserted ${result.value.count} articles`);
		} else {
			console.error(`Scraper failed:`, result.reason);
		}
	}
}
