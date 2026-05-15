import type { Scraper, ScraperResult } from './base';

interface ThsTagInfo {
  id: string;
  name: string;
  score: string;
  type: string;
}

interface ThsItem {
  id: string;
  title: string;
  digest: string;
  url: string;
  ctime: string;
  tagInfo: ThsTagInfo[];
}

interface ThsResponse {
  data: {
    list: ThsItem[];
  };
}

export class ThsScraper implements Scraper {
  name = '同花顺财经';

  async scrape(): Promise<ScraperResult[]> {
    const twentyMinutesAgo = Math.floor(Date.now() / 1000) - 20 * 60;
    const url = `https://news.10jqka.com.cn/tapp/news/push/stock/?page=1&tag=&track=website&ctime=${twentyMinutesAgo}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`THS API returned ${response.status}`);
    const data: ThsResponse = await response.json();

    return (data?.data?.list ?? []).map((item) => ({
      source: this.name,
      title: item.title,
      summary: item.digest,
      url: item.url,
      published_at: parseInt(item.ctime),
      categories: item.tagInfo
        .filter((t) => parseFloat(t.score) >= 0.5)
        .map((t) => t.name),
    }));
  }
}
