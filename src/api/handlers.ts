import { getArticles, getCategories, getSources } from '../db/queries';
import type { ArticlesResponse, CategoriesResponse, SourcesResponse } from '../../shared/types';

const PAGE_SIZE = 50;

function jsonResponse(data: unknown, status = 200): Response {
    return Response.json(data, {
        status,
        headers: { 'Cache-Control': 'public, max-age=60' },
    });
}

export async function handleGetArticles(request: Request, db: D1Database): Promise<Response> {
    try {
        const url = new URL(request.url);
        const page = Math.min(1000, Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1));
        const rawSource = url.searchParams.get('source') || undefined;
        const rawCategory = url.searchParams.get('category') || undefined;
        const source = rawSource && rawSource.length <= 50 ? rawSource : undefined;
        const category = rawCategory && rawCategory.length <= 50 ? rawCategory : undefined;

        const offset = (page - 1) * PAGE_SIZE;
        // Fetch one extra to determine hasMore
        const rows = await getArticles(db, { source, category }, PAGE_SIZE + 1, offset);
        const hasMore = rows.length > PAGE_SIZE;
        const data = rows.slice(0, PAGE_SIZE).map((row) => ({
            id: String(row.id),
            title: row.title,
            summary: row.summary ?? '',
            url: row.url,
            source: row.source,
            categories: row.categories ?? [],
            publishedAt: row.published_at ?? 0,
        }));

        const response: ArticlesResponse = { success: true, data, hasMore };
        return jsonResponse(response);
    } catch (error) {
        console.error('handleGetArticles error:', error);
        const response: ArticlesResponse = {
            success: false,
            data: [],
            hasMore: false,
            error: 'Internal server error',
        };
        return jsonResponse(response, 500);
    }
}

export async function handleGetCategories(db: D1Database): Promise<Response> {
    try {
        const rows = await getCategories(db);
        const response: CategoriesResponse = { success: true, data: rows.map((r) => r.name) };
        return jsonResponse(response);
    } catch (error) {
        console.error('handleGetCategories error:', error);
        const response: CategoriesResponse = {
            success: false,
            data: [],
            error: 'Internal server error',
        };
        return jsonResponse(response, 500);
    }
}

export async function handleGetSources(db: D1Database): Promise<Response> {
    try {
        const data = await getSources(db);
        const response: SourcesResponse = { success: true, data };
        return jsonResponse(response);
    } catch (error) {
        console.error('handleGetSources error:', error);
        const response: SourcesResponse = {
            success: false,
            data: [],
            error: 'Internal server error',
        };
        return jsonResponse(response, 500);
    }
}
