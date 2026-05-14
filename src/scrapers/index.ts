import type { Scraper } from './base';
import { EastMoneyScraper } from './eastmoney';
import { FutuScraper } from './futunn';
import { SinaScraper } from './sina';

export const scrapers: Scraper[] = [new SinaScraper(), new EastMoneyScraper(), new FutuScraper()];
