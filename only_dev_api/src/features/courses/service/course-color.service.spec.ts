import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { CourseColorService, toHex } from './course-color.service.js';

describe('toHex', () => {
  it('formats rgb as #rrggbb', () => {
    expect(toHex({ r: 255, g: 0, b: 16 })).toBe('#ff0010');
    expect(toHex({ r: 0, g: 0, b: 0 })).toBe('#000000');
  });
});

describe('CourseColorService.dominantColorOf', () => {
  it('returns the dominant color of a downloaded image', async () => {
    const png = await sharp({
      create: { width: 40, height: 40, channels: 3, background: { r: 200, g: 30, b: 30 } },
    })
      .png()
      .toBuffer();
    const service = new CourseColorService({} as any, {} as any);
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async () => new Response(png, { status: 200 })) as any;
    try {
      const hex = await service.dominantColorOf('https://example.test/a.png');
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      expect(r).toBeGreaterThan(150);
      expect(g).toBeLessThan(80);
      expect(b).toBeLessThan(80);
    } finally {
      globalThis.fetch = realFetch;
    }
  });
});
