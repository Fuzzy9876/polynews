import { env, SELF } from 'cloudflare:test';
import { describe, it, expect, beforeEach } from 'vitest';
import { insertArticles } from '../../src/db/queries';
import { resetDatabase } from '../helpers';
import type { ArticlesResponse, CategoriesResponse, SourcesResponse } from '../../shared/types';

describe('API endpoints', () => {
    beforeEach(async () => {
        await resetDatabase();
    });

    describe('GET /api/articles', () => {
        beforeEach(async () => {
            const articles = Array.from({ length: 55 }, (_, i) => ({
                source: i % 2 === 0 ? 'CNN' : 'BBC',
                title: `Article ${i + 1}`,
                url: `https://example.com/${i + 1}`,
                summary: `Summary ${i + 1}`,
                published_at: 1715678400 + i,
                categories: i < 5 ? ['Tech'] : i < 10 ? ['Science'] : [],
            }));
            await insertArticles(env.DB, articles);
        });

        it('returns first page with default pagination', async () => {
            const res = await SELF.fetch('http://localhost/api/articles');
            expect(res.status).toBe(200);
            const body = await res.json<ArticlesResponse>();
            expect(body.success).toBe(true);
            expect(body.data).toHaveLength(50);
            expect(body.hasMore).toBe(true);
        });

        it('returns second page', async () => {
            const res = await SELF.fetch('http://localhost/api/articles?page=2');
            const body = await res.json<ArticlesResponse>();
            expect(body.success).toBe(true);
            expect(body.data).toHaveLength(5);
            expect(body.hasMore).toBe(false);
        });

        it('filters by source', async () => {
            const res = await SELF.fetch('http://localhost/api/articles?source=CNN');
            const body = await res.json<ArticlesResponse>();
            expect(body.success).toBe(true);
            expect(body.data.every((a) => a.source === 'CNN')).toBe(true);
        });

        it('filters by category', async () => {
            const res = await SELF.fetch('http://localhost/api/articles?category=Tech');
            const body = await res.json<ArticlesResponse>();
            expect(body.success).toBe(true);
            expect(body.data).toHaveLength(5);
            expect(body.data.every((a) => a.categories.includes('Tech'))).toBe(true);
        });

        it('returns articles sorted by publishedAt DESC', async () => {
            const res = await SELF.fetch('http://localhost/api/articles');
            const body = await res.json<ArticlesResponse>();
            for (let i = 1; i < body.data.length; i++) {
                expect(body.data[i - 1].publishedAt).toBeGreaterThanOrEqual(body.data[i].publishedAt);
            }
        });

        it('maps fields correctly', async () => {
            const res = await SELF.fetch('http://localhost/api/articles');
            const body = await res.json<ArticlesResponse>();
            const article = body.data[0];
            expect(typeof article.id).toBe('string');
            expect(typeof article.title).toBe('string');
            expect(typeof article.summary).toBe('string');
            expect(typeof article.url).toBe('string');
            expect(typeof article.source).toBe('string');
            expect(Array.isArray(article.categories)).toBe(true);
            expect(typeof article.publishedAt).toBe('number');
        });

        it('returns empty data for out-of-range page', async () => {
            const res = await SELF.fetch('http://localhost/api/articles?page=999');
            const body = await res.json<ArticlesResponse>();
            expect(body.success).toBe(true);
            expect(body.data).toHaveLength(0);
            expect(body.hasMore).toBe(false);
        });
    });

    describe('GET /api/categories', () => {
        it('returns empty array when no categories exist', async () => {
            const res = await SELF.fetch('http://localhost/api/categories');
            expect(res.status).toBe(200);
            const body = await res.json<CategoriesResponse>();
            expect(body.success).toBe(true);
            expect(body.data).toEqual([]);
        });

        it('returns all category names', async () => {
            await insertArticles(env.DB, [
                { source: 'CNN', title: 'Test', url: 'https://example.com/1', categories: ['Tech', 'Science'] },
            ]);
            const res = await SELF.fetch('http://localhost/api/categories');
            const body = await res.json<CategoriesResponse>();
            expect(body.success).toBe(true);
            expect(body.data).toContain('Tech');
            expect(body.data).toContain('Science');
        });
    });

    describe('GET /api/sources', () => {
        it('returns empty array when no articles exist', async () => {
            const res = await SELF.fetch('http://localhost/api/sources');
            expect(res.status).toBe(200);
            const body = await res.json<SourcesResponse>();
            expect(body.success).toBe(true);
            expect(body.data).toEqual([]);
        });

        it('returns distinct sources', async () => {
            await insertArticles(env.DB, [
                { source: 'CNN', title: 'Article 1', url: 'https://example.com/1' },
                { source: 'BBC', title: 'Article 2', url: 'https://example.com/2' },
                { source: 'CNN', title: 'Article 3', url: 'https://example.com/3' },
            ]);
            const res = await SELF.fetch('http://localhost/api/sources');
            const body = await res.json<SourcesResponse>();
            expect(body.success).toBe(true);
            expect(body.data).toHaveLength(2);
            expect(body.data).toContain('CNN');
            expect(body.data).toContain('BBC');
        });
    });

    describe('error handling', () => {
        it('returns 405 for non-GET requests', async () => {
            const res = await SELF.fetch('http://localhost/api/articles', { method: 'POST' });
            expect(res.status).toBe(405);
        });

        it('returns 404 for unknown API routes', async () => {
            const res = await SELF.fetch('http://localhost/api/unknown');
            expect(res.status).toBe(404);
        });
    });
});
