export interface Article {
  id: number;
  source: string;
  title: string;
  url: string;
  summary: string | null;
  published_at: number | null;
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
  from?: number;
  to?: number;
}

export async function getArticles(db: D1Database, filter: ArticleFilter = {}, limit?: number, offset?: number): Promise<Article[]> {
  let query = `
    SELECT a.id, a.source, a.title, a.url, a.summary, a.published_at,
           GROUP_CONCAT(c.name, '|') AS category_names
    FROM articles a
    LEFT JOIN article_categories ac ON a.id = ac.article_id
    LEFT JOIN categories c ON ac.category_id = c.id
  `;
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filter.category) {
    conditions.push(`EXISTS (
      SELECT 1 FROM article_categories ac2
      INNER JOIN categories c2 ON ac2.category_id = c2.id
      WHERE ac2.article_id = a.id AND c2.name = ?
    )`);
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

  query += ' GROUP BY a.id ORDER BY a.published_at DESC';

  if (limit !== undefined) {
    query += ' LIMIT ?';
    params.push(limit);
  }

  if (offset !== undefined) {
    query += ' OFFSET ?';
    params.push(offset);
  }

  const { results } = await db.prepare(query).bind(...params).run<{
    id: number;
    source: string;
    title: string;
    url: string;
    summary: string | null;
    published_at: number | null;
    category_names: string | null;
  }>();

  if (!results || results.length === 0) {
    return [];
  }

  return results.map((row) => ({
    id: row.id,
    source: row.source,
    title: row.title,
    url: row.url,
    summary: row.summary,
    published_at: row.published_at,
    categories: row.category_names ? row.category_names.split('|') : [],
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
    published_at?: number;
    categories?: string[];
  }[]
): Promise<number> {
  if (articles.length === 0) return 0;

  // Step 1: Batch insert articles
  const insertStmts: D1PreparedStatement[] = [];
  for (const article of articles) {
    insertStmts.push(
      db
        .prepare(
          'INSERT OR IGNORE INTO articles (source, title, url, summary, published_at) VALUES (?, ?, ?, ?, ?)'
        )
        .bind(article.source, article.title, article.url, article.summary || null, article.published_at || null)
    );
  }

  const insertResults = await batchChunked(db, insertStmts);

  // Step 2: Collect newly inserted articles and their categories
  const categorySlug = (name: string) => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (slug) return slug;
    // Fallback: generate a deterministic unique slug from the original name
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = ((hash << 5) - hash + name.charCodeAt(i)) | 0;
    }
    return `cat-${Math.abs(hash).toString(36)}`;
  };

  const uniqueCategories = new Map<string, string>(); // name -> slug
  const articleCategories: { articleId: number; categoryNames: string[] }[] = [];
  let insertedCount = 0;

  for (let i = 0; i < insertResults.length; i++) {
    if (insertResults[i].meta?.changes > 0) {
      insertedCount++;
      const article = articles[i];
      const articleId = insertResults[i].meta.last_row_id;

      if (article.categories && article.categories.length > 0) {
        articleCategories.push({ articleId, categoryNames: article.categories });
        for (const name of article.categories) {
          if (!uniqueCategories.has(name)) {
            uniqueCategories.set(name, categorySlug(name));
          }
        }
      }
    }
  }

  if (articleCategories.length === 0) return insertedCount;

  // Step 3: Batch insert unique categories (if any), chunked to stay within D1 limits
  if (uniqueCategories.size > 0) {
    const categoryStmts: D1PreparedStatement[] = [];
    for (const [name, slug] of uniqueCategories) {
      categoryStmts.push(
        db.prepare('INSERT OR IGNORE INTO categories (name, slug) VALUES (?, ?)').bind(name, slug)
      );
    }
    await batchChunked(db, categoryStmts);

    // Step 4: Fetch all category IDs in one query
    const slugs = [...uniqueCategories.values()];
    const placeholders = slugs.map(() => '?').join(',');
    const { results: categoryRows } = await db
      .prepare(`SELECT id, slug FROM categories WHERE slug IN (${placeholders})`)
      .bind(...slugs)
      .run<{ id: number; slug: string }>();

    const slugToId = new Map<string, number>();
    if (categoryRows) {
      for (const row of categoryRows) {
        slugToId.set(row.slug, row.id);
      }
    }

    // Step 5: Batch insert article-category links
    const linkStmts: D1PreparedStatement[] = [];
    for (const { articleId, categoryNames } of articleCategories) {
      for (const name of categoryNames) {
        const slug = uniqueCategories.get(name)!;
        const categoryId = slugToId.get(slug);
        if (categoryId) {
          linkStmts.push(
            db
              .prepare('INSERT OR IGNORE INTO article_categories (article_id, category_id) VALUES (?, ?)')
              .bind(articleId, categoryId)
          );
        }
      }
    }

    if (linkStmts.length > 0) {
      await batchChunked(db, linkStmts);
    }
  }

  return insertedCount;
}

const BATCH_CHUNK_SIZE = 100;

async function batchChunked(db: D1Database, stmts: D1PreparedStatement[]): Promise<D1Result[]> {
  const results: D1Result[] = [];
  for (let i = 0; i < stmts.length; i += BATCH_CHUNK_SIZE) {
    const chunk = stmts.slice(i, i + BATCH_CHUNK_SIZE);
    const chunkResults = await db.batch(chunk);
    results.push(...chunkResults);
  }
  return results;
}

export async function deleteOldArticles(db: D1Database, days: number): Promise<number> {
  const cutoff = Math.floor(Date.now() / 1000) - days * 86400;
  const { meta } = await db
    .prepare('DELETE FROM articles WHERE published_at < ? AND published_at IS NOT NULL')
    .bind(cutoff)
    .run();
  return meta?.changes ?? 0;
}
