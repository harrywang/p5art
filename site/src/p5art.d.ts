// Types for the package's own source (../src/index.js), which vite.config.ts aliases as 'p5art'.
declare module 'p5art' {
  export interface ArtOptions {
    style?: string;
    seed?: string | number;
    size?: number | null;
    width?: number;
    height?: number;
    fit?: 'contain' | 'cover' | 'none';
    background?: string | null;
    mono?: boolean;
    title?: string;
    idPrefix?: string;
    adapt?: boolean;
  }
  export interface StyleInfo { name: string; title: string; source: string; width: number; height: number }
  export function createArt(options?: ArtOptions): string;
  export function generate(options?: ArtOptions): { style: string; seed: string; svg: string };
  export function styles(): StyleInfo[];
  export const STYLES: string[];
}

// The style list, worked out at build time by vite.config.ts (no sketches in the page's bundle).
declare module 'virtual:p5art-styles' {
  import type { StyleInfo } from 'p5art';
  const styles: StyleInfo[];
  export default styles;
}
