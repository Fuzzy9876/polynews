import type { Scraper, ScraperResult } from './base';

interface ClsSubject {
  subject_name: string;
}

interface ClsItem {
  id: number;
  title: string;
  content: string;
  ctime: number;
  shareurl: string;
  subjects: ClsSubject[];
}

interface ClsResponse {
  data: {
    roll_data: ClsItem[];
  };
}

export class ClsScraper implements Scraper {
  name = '财联社';

  async scrape(): Promise<ScraperResult[]> {
    const twentyMinutesAgo = Math.floor(Date.now() / 1000) - 20 * 60;
    const url = `https://www.cls.cn/nodeapi/updateTelegraphList?lastTime=${twentyMinutesAgo}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`CLS API returned ${response.status}`);
    const data: ClsResponse = await response.json();

    return (data?.data?.roll_data ?? []).map((item) => ({
      source: this.name,
      title: item.title || item.content,
      summary: this.cleanSummary(item.content),
      url: item.shareurl,
      published_at: item.ctime,
      categories: (item.subjects || []).map((s) => s.subject_name),
    }));
  }

  private cleanSummary(content: string): string {
    return content.replace(/^【.+?】/, '').trim();
  }
}
