import type { Scraper } from './base';
import { SinaScraper } from './sina';

export const scrapers: Scraper[] = [new SinaScraper()];
