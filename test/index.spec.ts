import { SELF } from 'cloudflare:test';
import { describe, it, expect } from 'vitest';

describe('fetch handler', () => {
  it('/message responds with "Hello, World!"', async () => {
    const response = await SELF.fetch('http://example.com/message');
    expect(await response.text()).toBe('Hello, World!');
  });

  it('/random responds with a UUID', async () => {
    const response = await SELF.fetch('http://example.com/random');
    const text = await response.text();
    expect(text).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/);
  });

  it('returns 404 for unknown routes', async () => {
    const response = await SELF.fetch('http://example.com/unknown');
    expect(response.status).toBe(404);
    expect(await response.text()).toBe('Not Found');
  });
});
