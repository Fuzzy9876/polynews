import { env } from 'cloudflare:test';

export async function resetDatabase(): Promise<void> {
  await env.DB.prepare('DROP TABLE IF EXISTS article_categories').run();
  await env.DB.prepare('DROP TABLE IF EXISTS categories').run();
  await env.DB.prepare('DROP TABLE IF EXISTS articles').run();
  await env.DB.prepare(
    'CREATE TABLE articles (id INTEGER PRIMARY KEY AUTOINCREMENT, source TEXT NOT NULL, title TEXT NOT NULL, url TEXT NOT NULL UNIQUE, summary TEXT, published_at INTEGER)'
  ).run();
  await env.DB.prepare(
    'CREATE TABLE categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, slug TEXT NOT NULL UNIQUE)'
  ).run();
  await env.DB.prepare(
    'CREATE TABLE article_categories (article_id INTEGER NOT NULL, category_id INTEGER NOT NULL, PRIMARY KEY (article_id, category_id), FOREIGN KEY (article_id) REFERENCES articles(id), FOREIGN KEY (category_id) REFERENCES categories(id))'
  ).run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_articles_published_at ON articles(published_at DESC)').run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_articles_source ON articles(source)').run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_articles_source_published_at ON articles(source, published_at DESC)').run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_article_categories_category_id ON article_categories(category_id)').run();
}
