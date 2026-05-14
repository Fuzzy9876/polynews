import { env, createExecutionContext, waitOnExecutionContext } from 'cloudflare:test';
import { describe, it, expect, beforeEach } from 'vitest';
import worker from '../src';

describe('scheduled handler', () => {
  beforeEach(async () => {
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
  });

  it(
    'should call scrapers and insert articles into database',
    async () => {
      const event = {
        scheduledTime: Date.now(),
        cron: '*/15 * * * *',
        noRetry: () => {},
        waitUntil: () => {},
        passThroughOnException: () => {},
      } as ScheduledEvent;

      const ctx = createExecutionContext();
      await worker.scheduled(event, env, ctx);
      await waitOnExecutionContext(ctx);

      const { results } = await env.DB.prepare('SELECT * FROM articles').run();
      expect(results.length).toBeGreaterThan(0);

      const article = results[0] as { source: string; title: string; url: string };
      expect(article.source).toBeTruthy();
      expect(article.title).toBeTruthy();
      expect(article.url).toBeTruthy();
    },
    30000
  );
});
