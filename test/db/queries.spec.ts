import { env } from 'cloudflare:test';
import { describe, it, expect, beforeEach } from 'vitest';
import { getArticles, getCategories, getSources, insertArticles } from '../../src/db/queries';
import { resetDatabase } from '../helpers';

describe('queries', () => {
  beforeEach(async () => {
    await resetDatabase();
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

    it('should return 0 for empty array', async () => {
      const count = await insertArticles(env.DB, []);
      expect(count).toBe(0);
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

    it('should count correctly when some articles have categories and some do not', async () => {
      const count = await insertArticles(env.DB, [
        { source: 'CNN', title: 'No Category', url: 'https://example.com/1' },
        {
          source: 'BBC',
          title: 'Has Category',
          url: 'https://example.com/2',
          categories: ['Tech'],
        },
        { source: 'ABC', title: 'Also No Category', url: 'https://example.com/3' },
      ]);
      expect(count).toBe(3);
    });

    it('should store null for missing summary and published_at', async () => {
      await insertArticles(env.DB, [
        { source: 'CNN', title: 'Test', url: 'https://example.com/1' },
      ]);

      const { results } = await env.DB.prepare('SELECT * FROM articles').run();
      expect(results[0].summary).toBeNull();
      expect(results[0].published_at).toBeNull();
    });

    it('should generate correct category slugs', async () => {
      await insertArticles(env.DB, [
        {
          source: 'CNN',
          title: 'Test',
          url: 'https://example.com/1',
          categories: ['AI & Machine Learning', 'C++ Programming'],
        },
      ]);

      const categories = await getCategories(env.DB);
      const slugs = categories.map((c) => c.slug);
      expect(slugs).toContain('ai-machine-learning');
      expect(slugs).toContain('c-programming');
    });

    it('should handle category names that produce empty slugs', async () => {
      const count = await insertArticles(env.DB, [
        {
          source: 'CNN',
          title: 'Test',
          url: 'https://example.com/1',
          categories: ['&', '+++'],
        },
      ]);
      expect(count).toBe(1);

      const categories = await getCategories(env.DB);
      expect(categories).toHaveLength(2);
      // All slugs should be non-empty
      for (const cat of categories) {
        expect(cat.slug.length).toBeGreaterThan(0);
      }
    });

    it('should silently ignore duplicate URLs', async () => {
      await insertArticles(env.DB, [
        { source: 'CNN', title: 'Original', url: 'https://example.com/1' },
      ]);
      const count = await insertArticles(env.DB, [
        { source: 'BBC', title: 'Updated', url: 'https://example.com/1' },
      ]);
      expect(count).toBe(0);

      const articles = await getArticles(env.DB);
      expect(articles).toHaveLength(1);
      expect(articles[0].title).toBe('Original');
    });

    it('should handle a large batch of articles', async () => {
      const articles = Array.from({ length: 200 }, (_, i) => ({
        source: 'CNN',
        title: `Article ${i}`,
        url: `https://example.com/${i}`,
        categories: i % 2 === 0 ? ['Even'] : ['Odd'],
      }));

      const count = await insertArticles(env.DB, articles);
      expect(count).toBe(200);

      const stored = await getArticles(env.DB);
      expect(stored).toHaveLength(200);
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

    it('should filter by from date range', async () => {
      const articles = await getArticles(env.DB, {
        from: Date.UTC(2026, 4, 14, 9, 30, 0) / 1000,
      });
      expect(articles).toHaveLength(1);
      expect(articles[0].title).toBe('AI Breakthrough');
    });

    it('should filter by to date range', async () => {
      const articles = await getArticles(env.DB, {
        to: Date.UTC(2026, 4, 14, 8, 30, 0) / 1000,
      });
      expect(articles).toHaveLength(1);
      expect(articles[0].title).toBe('Sports Update');
    });

    it('should filter by from and to date range combined', async () => {
      const articles = await getArticles(env.DB, {
        from: Date.UTC(2026, 4, 14, 8, 30, 0) / 1000,
        to: Date.UTC(2026, 4, 14, 9, 30, 0) / 1000,
      });
      expect(articles).toHaveLength(1);
      expect(articles[0].title).toBe('Climate Report');
    });

    it('should combine source and category filters', async () => {
      const articles = await getArticles(env.DB, {
        source: 'CNN',
        category: 'technology',
      });
      expect(articles).toHaveLength(1);
      expect(articles[0].title).toBe('AI Breakthrough');
    });

    it('should return empty array when no match', async () => {
      const articles = await getArticles(env.DB, { source: 'Reuters' });
      expect(articles).toEqual([]);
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

    it('should not be vulnerable to SQL injection via source filter', async () => {
      const articles = await getArticles(env.DB, {
        source: "'; DROP TABLE articles; --",
      });
      expect(articles).toEqual([]);

      // Table should still exist
      const allArticles = await getArticles(env.DB);
      expect(allArticles).toHaveLength(3);
    });

    it('should not be vulnerable to SQL injection via category filter', async () => {
      const articles = await getArticles(env.DB, {
        category: "'; DROP TABLE categories; --",
      });
      expect(articles).toEqual([]);

      const allArticles = await getArticles(env.DB);
      expect(allArticles).toHaveLength(3);
    });

    it('should not be vulnerable to SQL injection via q filter', async () => {
      const articles = await getArticles(env.DB, {
        q: "'; DROP TABLE articles; --",
      });
      expect(articles).toEqual([]);

      const allArticles = await getArticles(env.DB);
      expect(allArticles).toHaveLength(3);
    });

    it('should return empty for very large offset', async () => {
      const articles = await getArticles(env.DB, {}, 50, 999999);
      expect(articles).toEqual([]);
    });

    it('should return empty for non-existent source', async () => {
      const articles = await getArticles(env.DB, { source: 'NonExistent' });
      expect(articles).toEqual([]);
    });

    it('should return empty for non-existent category', async () => {
      const articles = await getArticles(env.DB, { category: 'nonexistent' });
      expect(articles).toEqual([]);
    });

    it('should handle articles with multiple categories', async () => {
      await insertArticles(env.DB, [
        {
          source: 'CNN',
          title: 'Multi Category',
          url: 'https://example.com/multi',
          categories: ['Technology', 'Science', 'Business'],
        },
      ]);

      const articles = await getArticles(env.DB, { source: 'CNN' });
      const multi = articles.find((a) => a.title === 'Multi Category');
      expect(multi?.categories).toHaveLength(3);
      expect(multi?.categories).toContain('Technology');
      expect(multi?.categories).toContain('Science');
      expect(multi?.categories).toContain('Business');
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
