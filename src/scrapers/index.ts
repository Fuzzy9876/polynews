import type { Scraper } from './base';
import { ClsScraper } from './cls';
import { EastMoneyScraper } from './eastmoney';
import { FutuScraper } from './futunn';
import { SinaScraper } from './sina';
import { ThsScraper } from './ths';

export const scrapers: Scraper[] = [
  new SinaScraper(),
  new EastMoneyScraper(),
  new FutuScraper(),
  new ThsScraper(),
  new ClsScraper(),
];
