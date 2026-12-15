import { describe, expect, it } from 'vitest';
import { embedUrl } from '../src/lib/stream';

describe('enlaces de vídeo', () => {
  it('YouTube', () => {
    expect(embedUrl('https://www.youtube.com/watch?v=abc123')).toContain('/embed/abc123');
    expect(embedUrl('https://youtu.be/abc123')).toContain('/embed/abc123');
    expect(embedUrl('https://www.youtube.com/live/abc123')).toContain('/embed/abc123');
  });
  it('rechaza otros dominios y http', () => {
    expect(embedUrl('https://evil.example/x')).toBeNull();
    expect(embedUrl('http://youtube.com/watch?v=a')).toBeNull();
    expect(embedUrl('javascript:alert(1)')).toBeNull();
  });
});
