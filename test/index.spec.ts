import { SELF } from 'cloudflare:test';
import { describe, it, expect } from 'vitest';

describe('fetch handler', () => {
  it('serves static assets for non-API routes', async () => {
    const response = await SELF.fetch('http://example.com/unknown');
    expect(response.status).toBe(200);
  });
});
