import type { Scraper, ScraperResult } from './base';

export class SinaScraper implements Scraper {
  name = '新浪财经';

  async scrape(): Promise<ScraperResult[]> {
    // TODO: Implement Sina news scraping logic
    return [];
  }
}
