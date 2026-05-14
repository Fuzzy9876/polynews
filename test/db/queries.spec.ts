import { env } from 'cloudflare:test';
import { describe, it, expect, beforeEach } from 'vitest';
import { getArticles, getCategories, getSources, insertArticles } from '../../src/db/queries';

describe('queries', () => {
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

  describe('insertArticles', () => {
    it('should insert a single article', async () => {
      const count = await insertArticles(env.DB, [
        { source: 'CNN', title: 'Test Article', url: 'https://example.com/1' },
      ]);
      expect(count).toBe(1);
    });

    it('should insert multiple articles', async () => {
      const count = await insertArticles(env.DB, [
        { source: 'CNN', title: 'Article 1', url: 'https://example.com/1' },
        { source: 'BBC', title: 'Article 2', url: 'https://example.com/2' },
      ]);
      expect(count).toBe(2);
    });

    it('should deduplicate by URL', async () => {
      await insertArticles(env.DB, [
        { source: 'CNN', title: 'Article 1', url: 'https://example.com/1' },
      ]);
      const count = await insertArticles(env.DB, [
        { source: 'CNN', title: 'Article 1 Updated', url: 'https://example.com/1' },
      ]);
      expect(count).toBe(0);
    });

    it('should link categories', async () => {
      await insertArticles(env.DB, [
        {
          source: 'CNN',
          title: 'Tech News',
          url: 'https://example.com/1',
          categories: ['Technology', 'Science'],
        },
      ]);

      const articles = await getArticles(env.DB);
      expect(articles[0].categories).toContain('Technology');
      expect(articles[0].categories).toContain('Science');
    });
  });

  describe('getArticles', () => {
    beforeEach(async () => {
      await insertArticles(env.DB, [
        {
          source: 'CNN',
          title: 'AI Breakthrough',
          url: 'https://cnn.com/1',
          summary: 'New AI model released',
          published_at: Date.UTC(2026, 4, 14, 10, 0, 0) / 1000,
          categories: ['Technology'],
        },
        {
          source: 'BBC',
          title: 'Climate Report',
          url: 'https://bbc.com/1',
          summary: 'Global warming update',
          published_at: Date.UTC(2026, 4, 14, 9, 0, 0) / 1000,
          categories: ['Science'],
        },
        {
          source: 'CNN',
          title: 'Sports Update',
          url: 'https://cnn.com/2',
          summary: 'Football results',
          published_at: Date.UTC(2026, 4, 14, 8, 0, 0) / 1000,
        },
      ]);
    });

    it('should return all articles', async () => {
      const articles = await getArticles(env.DB);
      expect(articles).toHaveLength(3);
    });

    it('should filter by source', async () => {
      const articles = await getArticles(env.DB, { source: 'CNN' });
      expect(articles).toHaveLength(2);
      expect(articles.every((a) => a.source === 'CNN')).toBe(true);
    });

    it('should filter by category', async () => {
      const articles = await getArticles(env.DB, { category: 'technology' });
      expect(articles).toHaveLength(1);
      expect(articles[0].title).toBe('AI Breakthrough');
    });

    it('should search by keyword', async () => {
      const articles = await getArticles(env.DB, { q: 'AI' });
      expect(articles).toHaveLength(1);
      expect(articles[0].title).toBe('AI Breakthrough');
    });

    it('should filter by date range', async () => {
      const articles = await getArticles(env.DB, {
        from: Date.UTC(2026, 4, 14, 9, 30, 0) / 1000,
      });
      expect(articles).toHaveLength(1);
      expect(articles[0].title).toBe('AI Breakthrough');
    });

    it('should order by published_at DESC', async () => {
      const articles = await getArticles(env.DB);
      expect(articles[0].title).toBe('AI Breakthrough');
      expect(articles[1].title).toBe('Climate Report');
      expect(articles[2].title).toBe('Sports Update');
    });

    it('should include categories array', async () => {
      const articles = await getArticles(env.DB);
      const aiArticle = articles.find((a) => a.title === 'AI Breakthrough');
      expect(aiArticle?.categories).toEqual(['Technology']);

      const sportsArticle = articles.find((a) => a.title === 'Sports Update');
      expect(sportsArticle?.categories).toEqual([]);
    });
  });

  describe('getCategories', () => {
    it('should return empty array when no categories', async () => {
      const categories = await getCategories(env.DB);
      expect(categories).toEqual([]);
    });

    it('should return all categories', async () => {
      await insertArticles(env.DB, [
        { source: 'CNN', title: 'Test', url: 'https://example.com/1', categories: ['Tech', 'Science'] },
      ]);

      const categories = await getCategories(env.DB);
      expect(categories).toHaveLength(2);
      expect(categories.map((c) => c.name)).toContain('Tech');
      expect(categories.map((c) => c.name)).toContain('Science');
    });
  });

  describe('getSources', () => {
    it('should return empty array when no articles', async () => {
      const sources = await getSources(env.DB);
      expect(sources).toEqual([]);
    });

    it('should return distinct sources', async () => {
      await insertArticles(env.DB, [
        { source: 'CNN', title: 'Article 1', url: 'https://example.com/1' },
        { source: 'BBC', title: 'Article 2', url: 'https://example.com/2' },
        { source: 'CNN', title: 'Article 3', url: 'https://example.com/3' },
      ]);

      const sources = await getSources(env.DB);
      expect(sources).toHaveLength(2);
      expect(sources).toContain('BBC');
      expect(sources).toContain('CNN');
    });
  });
});
