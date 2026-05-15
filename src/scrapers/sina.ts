import type { Scraper, ScraperResult } from './base';

interface SinaItem {
  id: number;
  rich_text: string;
  update_time: string;
  tag: Array<{ id: string; name: string }>;
}

interface SinaResponse {
  result: {
    data: {
      feed: {
        list: SinaItem[];
      };
    };
  };
}

export class SinaScraper implements Scraper {
  name = '新浪财经';

  async scrape(): Promise<ScraperResult[]> {
    const response = await fetch('https://app.cj.sina.com.cn/api/news/pc?size=50');
    if (!response.ok) throw new Error(`Sina API returned ${response.status}`);
    const data: SinaResponse = await response.json();

    return (data?.result?.data?.feed?.list ?? []).map((item) => {
      const { title, summary } = this.extractTitleAndSummary(item.rich_text);

      return {
        source: this.name,
        title,
        summary,
        url: `https://wap.cj.sina.cn/pc/7x24/${item.id}`,
        published_at: this.parseDateTime(item.update_time),
        categories: item.tag.map((t) => t.name),
      };
    });
  }

  private parseDateTime(dateTimeStr: string): number {
    return Math.floor(new Date(`${dateTimeStr}+08:00`).getTime() / 1000);
  }

  private extractTitleAndSummary(richText: string): { title: string; summary: string } {
    const match = richText.match(/【(.+?)】/);
    if (match) {
      return {
        title: match[1],
        summary: richText.replace(/【.+?】/, '').trim(),
      };
    }
    return { title: richText, summary: richText };
  }
}
