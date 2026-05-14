import { SELF } from 'cloudflare:test';
import { describe, it, expect } from 'vitest';

describe('fetch handler', () => {
  it('returns 404 for unknown routes', async () => {
    const response = await SELF.fetch('http://example.com/unknown');
    expect(response.status).toBe(404);
    expect(await response.text()).toBe('Not Found');
  });
});
