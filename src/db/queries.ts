import type { Env } from '../types';

export interface Article {
  id: number;
  source: string;
  title: string;
  url: string;
  summary: string | null;
  published_at: string | null;
  categories?: string[];
}

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface ArticleFilter {
  source?: string;
  category?: string;
  q?: string;
  from?: string;
  to?: string;
}

export async function getArticles(db: D1Database, filter: ArticleFilter = {}): Promise<Article[]> {
  let query = `
    SELECT DISTINCT a.id, a.source, a.title, a.url, a.summary, a.published_at
    FROM articles a
  `;
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filter.category) {
    query += `
      INNER JOIN article_categories ac ON a.id = ac.article_id
      INNER JOIN categories c ON ac.category_id = c.id
    `;
    conditions.push('c.slug = ?');
    params.push(filter.category);
  }

  if (filter.source) {
    conditions.push('a.source = ?');
    params.push(filter.source);
  }

  if (filter.q) {
    conditions.push('(a.title LIKE ? OR a.summary LIKE ?)');
    const keyword = `%${filter.q}%`;
    params.push(keyword, keyword);
  }

  if (filter.from) {
    conditions.push('a.published_at >= ?');
    params.push(filter.from);
  }

  if (filter.to) {
    conditions.push('a.published_at <= ?');
    params.push(filter.to);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY a.published_at DESC';

  const { results } = await db.prepare(query).bind(...params).run<Article>();

  if (!results || results.length === 0) {
    return [];
  }

  const articleIds = results.map((a) => a.id);
  const placeholders = articleIds.map(() => '?').join(',');
  const { results: categoryRows } = await db
    .prepare(
      `SELECT ac.article_id, c.name
       FROM article_categories ac
       INNER JOIN categories c ON ac.category_id = c.id
       WHERE ac.article_id IN (${placeholders})`
    )
    .bind(...articleIds)
    .run<{ article_id: number; name: string }>();

  const categoryMap = new Map<number, string[]>();
  if (categoryRows) {
    for (const row of categoryRows) {
      const existing = categoryMap.get(row.article_id) || [];
      existing.push(row.name);
      categoryMap.set(row.article_id, existing);
    }
  }

  return results.map((article) => ({
    ...article,
    categories: categoryMap.get(article.id) || [],
  }));
}

export async function getCategories(db: D1Database): Promise<Category[]> {
  const { results } = await db.prepare('SELECT * FROM categories ORDER BY name').run<Category>();
  return results || [];
}

export async function getSources(db: D1Database): Promise<string[]> {
  const { results } = await db
    .prepare('SELECT DISTINCT source FROM articles ORDER BY source')
    .run<{ source: string }>();
  return results?.map((r) => r.source) || [];
}

export async function insertArticles(
  db: D1Database,
  articles: {
    source: string;
    title: string;
    url: string;
    summary?: string;
    published_at?: string;
    categories?: string[];
  }[]
): Promise<number> {
  if (articles.length === 0) return 0;

  const stmts: D1PreparedStatement[] = [];

  for (const article of articles) {
    stmts.push(
      db
        .prepare(
          'INSERT OR IGNORE INTO articles (source, title, url, summary, published_at) VALUES (?, ?, ?, ?, ?)'
        )
        .bind(article.source, article.title, article.url, article.summary || null, article.published_at || null)
    );
  }

  const results = await db.batch(stmts);
  let insertedCount = 0;

  for (let i = 0; i < results.length; i++) {
    if (results[i].meta?.changes > 0) {
      insertedCount++;
      const article = articles[i];

      if (article.categories && article.categories.length > 0) {
        await linkArticleCategories(db, article.url, article.categories);
      }
    }
  }

  return insertedCount;
}

async function linkArticleCategories(db: D1Database, articleUrl: string, categoryNames: string[]): Promise<void> {
  const article = await db.prepare('SELECT id FROM articles WHERE url = ?').bind(articleUrl).first<{ id: number }>();
  if (!article) return;

  for (const name of categoryNames) {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    await db
      .prepare('INSERT OR IGNORE INTO categories (name, slug) VALUES (?, ?)')
      .bind(name, slug)
      .run();

    const category = await db.prepare('SELECT id FROM categories WHERE slug = ?').bind(slug).first<{ id: number }>();
    if (category) {
      await db
        .prepare('INSERT OR IGNORE INTO article_categories (article_id, category_id) VALUES (?, ?)')
        .bind(article.id, category.id)
        .run();
    }
  }
}
