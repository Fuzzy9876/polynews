import type { Scraper, ScraperResult } from './base';

interface FutuItem {
  id: string;
  title: string;
  content: string;
  detailUrl: string;
  time: string;
}

interface FutuResponse {
  data: {
    data: {
      news: FutuItem[];
    };
  };
}

export class FutuScraper implements Scraper {
  name = '富途牛牛';

  async scrape(): Promise<ScraperResult[]> {
    const now = Date.now();
    const url = `https://news.futunn.com/news-site-api/main/get-flash-list?pageSize=30&_t=${now}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Futu API returned ${response.status}`);
    const data: FutuResponse = await response.json();

    return (data?.data?.data?.news ?? []).map((item) => ({
      source: this.name,
      title: item.title || item.content,
      summary: item.content,
      url: item.detailUrl,
      published_at: parseInt(item.time),
      categories: [],
    }));
  }
}
