import type { Scraper, ScraperResult } from './base';

interface EastMoneyItem {
  code: string;
  title: string;
  summary: string;
  showTime: string;
}

interface EastMoneyResponse {
  data: {
    fastNewsList: EastMoneyItem[];
  };
}

export class EastMoneyScraper implements Scraper {
  name = '东方财富';

  async scrape(): Promise<ScraperResult[]> {
    const now = Date.now();
    const url = `https://np-weblist.eastmoney.com/comm/web/getFastNewsList?client=web&biz=web_724&fastColumn=102&sortEnd=&pageSize=50&req_trace=${now}&_=${now}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`EastMoney API returned ${response.status}`);
    const data: EastMoneyResponse = await response.json();

    return (data?.data?.fastNewsList ?? []).map((item) => ({
      source: this.name,
      title: item.title,
      summary: this.cleanSummary(item.summary),
      url: `https://finance.eastmoney.com/a/${item.code}.html`,
      published_at: this.parseDateTime(item.showTime),
      categories: [],
    }));
  }

  private parseDateTime(dateTimeStr: string): number {
    return Math.floor(new Date(`${dateTimeStr}+08:00`).getTime() / 1000);
  }

  private cleanSummary(summary: string): string {
    return summary.replace(/^【.+?】/, '').trim();
  }
}
