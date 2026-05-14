import { handleGetArticles, handleGetCategories, handleGetSources } from './handlers';

export async function handleApiRequest(request: Request, db: D1Database): Promise<Response | null> {
    const url = new URL(request.url);

    if (request.method !== 'GET') {
        return Response.json({ success: false, error: 'Method not allowed' }, { status: 405 });
    }

    switch (url.pathname) {
        case '/api/articles':
            return handleGetArticles(request, db);
        case '/api/categories':
            return handleGetCategories(db);
        case '/api/sources':
            return handleGetSources(db);
        default:
            return null;
    }
}
