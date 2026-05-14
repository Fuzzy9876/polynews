export interface ScraperResult {
  source: string;
  title: string;
  url: string;
  summary?: string;
  published_at?: string;
  categories?: string[];
}

export interface Scraper {
  name: string;
  scrape(): Promise<ScraperResult[]>;
}
