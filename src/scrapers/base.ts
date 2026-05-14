export interface ScraperResult {
  source: string;
  title: string;
  url: string;
  summary?: string;
  published_at?: number;
  categories?: string[];
}

export interface Scraper {
  name: string;
  scrape(): Promise<ScraperResult[]>;
}
