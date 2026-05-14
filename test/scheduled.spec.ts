import { env, createExecutionContext, waitOnExecutionContext } from 'cloudflare:test';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { resetDatabase } from './helpers';

vi.mock('../src/scrapers', () => ({
  scrapers: [
    {
      name: 'Mock Source A',
      scrape: vi.fn().mockResolvedValue([
        {
          source: 'Mock Source A',
          title: 'Test Article 1',
          url: 'https://mock.com/1',
          summary: 'Summary 1',
          published_at: Math.floor(Date.now() / 1000),
          categories: ['Tech'],
        },
      ]),
    },
    {
      name: 'Mock Source B',
      scrape: vi.fn().mockResolvedValue([
        {
          source: 'Mock Source B',
          title: 'Test Article 2',
          url: 'https://mock.com/2',
          summary: 'Summary 2',
          published_at: Math.floor(Date.now() / 1000),
        },
      ]),
    },
  ],
}));

import worker from '../src';

describe('scheduled handler', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('should call scrapers and insert articles into database', async () => {
    const event = {
      scheduledTime: Date.now(),
      cron: '*/15 * * * *',
    } as ScheduledEvent;

    const ctx = createExecutionContext();
    await worker.scheduled(event, env, ctx);
    await waitOnExecutionContext(ctx);

    const articles = await env.DB.prepare('SELECT * FROM articles ORDER BY title').run();
    expect(articles.results).toHaveLength(2);
    expect(articles.results[0].title).toBe('Test Article 1');
    expect(articles.results[1].title).toBe('Test Article 2');

    // Verify categories were linked for the first article
    const categories = await env.DB.prepare(
      'SELECT c.name FROM categories c INNER JOIN article_categories ac ON c.id = ac.category_id'
    ).run();
    expect(categories.results).toHaveLength(1);
    expect(categories.results[0].name).toBe('Tech');
  });

  it('should handle scraper failures gracefully', async () => {
    const { scrapers } = await import('../src/scrapers');
    const failingScraper = scrapers[0];
    vi.spyOn(failingScraper, 'scrape').mockRejectedValueOnce(new Error('Network error'));

    const event = {
      scheduledTime: Date.now(),
      cron: '*/15 * * * *',
    } as ScheduledEvent;

    const ctx = createExecutionContext();
    await worker.scheduled(event, env, ctx);
    await waitOnExecutionContext(ctx);

    // The second scraper's articles should still be inserted
    const articles = await env.DB.prepare('SELECT * FROM articles').run();
    expect(articles.results).toHaveLength(1);
    expect(articles.results[0].title).toBe('Test Article 2');
  });
});
