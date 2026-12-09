// Draws pieces off the main thread, so heavy styles never freeze the page.
import { generate, type ArtOptions } from 'p5art';

export interface Job extends ArtOptions {
  id: number;
  key: string;
}

self.onmessage = ({ data }: MessageEvent<Job>) => {
  const { id, key, ...options } = data;
  const t = performance.now();
  try {
    const art = generate(options);
    self.postMessage({ id, key, ...art, ms: performance.now() - t });
  } catch (e) {
    self.postMessage({ id, key, error: e instanceof Error ? e.message : String(e) });
  }
};
