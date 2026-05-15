import { scrapers } from './scrapers';
import { insertArticles, deleteOldArticles } from './db/queries';
import { handleApiRequest } from './api/routes';

const SECURITY_HEADERS: Record<string, string> = {
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'DENY',
	'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'Permissions-Policy': 'accelerometer=(), camera=(), geolocation=(), microphone=()',
	'Content-Security-Policy':
		"default-src 'self'; " +
		"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://font.webstatic.cn; " +
		"font-src 'self' https://fonts.gstatic.com https://font.webstatic.cn; " +
		"img-src 'self' data:; " +
		"connect-src 'self'; " +
		"frame-ancestors 'none'",
};

function withSecurityHeaders(response: Response): Response {
	const headers = new Headers(response.headers);
	for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
		if (!headers.has(key)) {
			headers.set(key, value);
		}
	}
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers,
	});
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname.startsWith('/api/')) {
			const response = await handleApiRequest(request, env.DB);
			return withSecurityHeaders(response ?? new Response('Not Found', { status: 404 }));
		}

		return withSecurityHeaders(await env.ASSETS.fetch(request));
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

	// Cleanup articles older than 7 days
	const deleted = await deleteOldArticles(env.DB, 7);
	if (deleted > 0) console.log(`[Cleanup] Deleted ${deleted} old articles`);

	const totalMs = (performance.now() - start).toFixed(0);
	console.log(`[Total] ${totalMs}ms`);
}
