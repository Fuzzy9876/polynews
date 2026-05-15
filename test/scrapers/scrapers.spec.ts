import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SinaScraper } from '../../src/scrapers/sina';
import { EastMoneyScraper } from '../../src/scrapers/eastmoney';
import { FutuScraper } from '../../src/scrapers/futunn';
import { ThsScraper } from '../../src/scrapers/ths';
import { ClsScraper } from '../../src/scrapers/cls';

function mockFetch(data: unknown, ok = true, status = 200) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok,
      status,
      json: () => Promise.resolve(data),
    }),
  );
}

function mockFetchError(status: number) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: false,
      status,
      json: () => Promise.resolve({ error: 'fail' }),
    }),
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('SinaScraper', () => {
  const scraper = new SinaScraper();

  const validResponse = {
    result: {
      data: {
        feed: {
          list: [
            {
              id: 123,
              rich_text: '【标题】这是摘要内容',
              update_time: '2026-05-15 10:30:00',
              tag: [{ id: '1', name: '财经' }],
            },
          ],
        },
      },
    },
  };

  it('should parse valid response', async () => {
    mockFetch(validResponse);
    const results = await scraper.scrape();
    expect(results).toHaveLength(1);
    expect(results[0].source).toBe('新浪财经');
    expect(results[0].title).toBe('标题');
    expect(results[0].summary).toBe('这是摘要内容');
    expect(results[0].url).toBe('https://wap.cj.sina.cn/pc/7x24/123');
    expect(results[0].categories).toEqual(['财经']);
  });

  it('should handle text without brackets', async () => {
    mockFetch({
      result: {
        data: {
          feed: {
            list: [
              {
                id: 456,
                rich_text: '没有括号的纯文本标题',
                update_time: '2026-05-15 10:30:00',
                tag: [],
              },
            ],
          },
        },
      },
    });
    const results = await scraper.scrape();
    expect(results[0].title).toBe('没有括号的纯文本标题');
    expect(results[0].summary).toBe('没有括号的纯文本标题');
  });

  it('should throw on HTTP error', async () => {
    mockFetchError(429);
    await expect(scraper.scrape()).rejects.toThrow('Sina API returned 429');
  });

  it('should return empty array for empty feed', async () => {
    mockFetch({ result: { data: { feed: { list: [] } } } });
    const results = await scraper.scrape();
    expect(results).toEqual([]);
  });

  it('should return empty array for missing nested fields', async () => {
    mockFetch({ result: {} });
    const results = await scraper.scrape();
    expect(results).toEqual([]);
  });
});

describe('EastMoneyScraper', () => {
  const scraper = new EastMoneyScraper();

  const validResponse = {
    data: {
      fastNewsList: [
        {
          code: '20260515123',
          title: '测试标题',
          summary: '【重要】测试摘要',
          showTime: '2026-05-15 10:30:00',
        },
      ],
    },
  };

  it('should parse valid response', async () => {
    mockFetch(validResponse);
    const results = await scraper.scrape();
    expect(results).toHaveLength(1);
    expect(results[0].source).toBe('东方财富');
    expect(results[0].title).toBe('测试标题');
    expect(results[0].summary).toBe('测试摘要');
    expect(results[0].url).toBe('https://finance.eastmoney.com/a/20260515123.html');
  });

  it('should throw on HTTP error', async () => {
    mockFetchError(500);
    await expect(scraper.scrape()).rejects.toThrow('EastMoney API returned 500');
  });

  it('should return empty array for missing fastNewsList', async () => {
    mockFetch({ data: {} });
    const results = await scraper.scrape();
    expect(results).toEqual([]);
  });
});

describe('FutuScraper', () => {
  const scraper = new FutuScraper();

  const validResponse = {
    data: {
      data: {
        news: [
          {
            id: '1',
            title: '富途新闻标题',
            content: '富途新闻内容',
            detailUrl: 'https://news.futunn.com/1',
            time: '1715759400',
          },
        ],
      },
    },
  };

  it('should parse valid response', async () => {
    mockFetch(validResponse);
    const results = await scraper.scrape();
    expect(results).toHaveLength(1);
    expect(results[0].source).toBe('富途牛牛');
    expect(results[0].title).toBe('富途新闻标题');
    expect(results[0].summary).toBe('富途新闻内容');
    expect(results[0].url).toBe('https://news.futunn.com/1');
  });

  it('should fallback to content when title is empty', async () => {
    mockFetch({
      data: {
        data: {
          news: [
            {
              id: '2',
              title: '',
              content: '内容作为标题',
              detailUrl: 'https://news.futunn.com/2',
              time: '1715759400',
            },
          ],
        },
      },
    });
    const results = await scraper.scrape();
    expect(results[0].title).toBe('内容作为标题');
  });

  it('should throw on HTTP error', async () => {
    mockFetchError(403);
    await expect(scraper.scrape()).rejects.toThrow('Futu API returned 403');
  });

  it('should return empty array for missing news', async () => {
    mockFetch({ data: { data: {} } });
    const results = await scraper.scrape();
    expect(results).toEqual([]);
  });
});

describe('ThsScraper', () => {
  const scraper = new ThsScraper();

  const validResponse = {
    data: {
      list: [
        {
          id: '1',
          title: '同花顺标题',
          digest: '同花顺摘要',
          url: 'https://news.10jqka.com.cn/1',
          ctime: '1715759400',
          tagInfo: [
            { id: '1', name: 'A股', score: '0.8', type: 'stock' },
            { id: '2', name: '低分标签', score: '0.3', type: 'stock' },
          ],
        },
      ],
    },
  };

  it('should parse valid response and filter by score', async () => {
    mockFetch(validResponse);
    const results = await scraper.scrape();
    expect(results).toHaveLength(1);
    expect(results[0].source).toBe('同花顺财经');
    expect(results[0].title).toBe('同花顺标题');
    expect(results[0].categories).toEqual(['A股']);
  });

  it('should throw on HTTP error', async () => {
    mockFetchError(502);
    await expect(scraper.scrape()).rejects.toThrow('THS API returned 502');
  });

  it('should return empty array for missing list', async () => {
    mockFetch({ data: {} });
    const results = await scraper.scrape();
    expect(results).toEqual([]);
  });
});

describe('ClsScraper', () => {
  const scraper = new ClsScraper();

  const validResponse = {
    data: {
      roll_data: [
        {
          id: 1,
          title: '财联社标题',
          content: '【重要】财联社内容',
          ctime: 1715759400,
          shareurl: 'https://www.cls.cn/1',
          subjects: [{ subject_name: '宏观' }],
        },
      ],
    },
  };

  it('should parse valid response', async () => {
    mockFetch(validResponse);
    const results = await scraper.scrape();
    expect(results).toHaveLength(1);
    expect(results[0].source).toBe('财联社');
    expect(results[0].title).toBe('财联社标题');
    expect(results[0].summary).toBe('财联社内容');
    expect(results[0].url).toBe('https://www.cls.cn/1');
    expect(results[0].categories).toEqual(['宏观']);
  });

  it('should fallback to content when title is empty', async () => {
    mockFetch({
      data: {
        roll_data: [
          {
            id: 2,
            title: '',
            content: '内容作为标题',
            ctime: 1715759400,
            shareurl: 'https://www.cls.cn/2',
            subjects: [],
          },
        ],
      },
    });
    const results = await scraper.scrape();
    expect(results[0].title).toBe('内容作为标题');
  });

  it('should throw on HTTP error', async () => {
    mockFetchError(429);
    await expect(scraper.scrape()).rejects.toThrow('CLS API returned 429');
  });

  it('should return empty array for missing roll_data', async () => {
    mockFetch({ data: {} });
    const results = await scraper.scrape();
    expect(results).toEqual([]);
  });
});
