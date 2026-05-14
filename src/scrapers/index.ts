import type { Scraper } from './base';
import { EastMoneyScraper } from './eastmoney';
import { SinaScraper } from './sina';

export const scrapers: Scraper[] = [new SinaScraper(), new EastMoneyScraper()];
