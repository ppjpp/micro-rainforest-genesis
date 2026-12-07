import { describe, it, expect } from 'vitest';
import {
  BABY_FROGLET,
  FROG_STARLIGHT_IDLE,
  MARIMO_PEARLING,
  SHRIMP_GOLDBACK_A,
  SHRIMP_GOLDBACK_B,
  SHRIMP_SNOW_CRYSTAL,
  SNAIL_IVORY_GLIDE,
  renderRareCritterAsset,
} from '../src/pixel/RareCritterSprites';
import type { PixelGridAsset } from '../src/pixel/ExtraSprites';

const RARE_ASSETS: Array<{ name: string; asset: PixelGridAsset; w: number; h: number }> = [
  { name: 'SHRIMP_GOLDBACK_A', asset: SHRIMP_GOLDBACK_A, w: 12, h: 7 },
  { name: 'SHRIMP_GOLDBACK_B', asset: SHRIMP_GOLDBACK_B, w: 12, h: 7 },
  { name: 'SHRIMP_SNOW_CRYSTAL', asset: SHRIMP_SNOW_CRYSTAL, w: 12, h: 7 },
  { name: 'FROG_STARLIGHT_IDLE', asset: FROG_STARLIGHT_IDLE, w: 14, h: 10 },
  { name: 'SNAIL_IVORY_GLIDE', asset: SNAIL_IVORY_GLIDE, w: 12, h: 8 },
  { name: 'MARIMO_PEARLING', asset: MARIMO_PEARLING, w: 10, h: 8 },
  { name: 'BABY_FROGLET', asset: BABY_FROGLET, w: 10, h: 7 },
];

describe('RareCritterSprites', () => {
  it('validates exact dimensions and 100% legend coverage for all 7 rare critter assets', () => {
    expect(RARE_ASSETS).toHaveLength(7);
    for (let i = 0; i < RARE_ASSETS.length; i++) {
      const { asset, w, h } = RARE_ASSETS[i];
      expect(asset.width).toBe(w);
      expect(asset.height).toBe(h);
      expect(asset.rows).toHaveLength(h);
      for (let y = 0; y < asset.rows.length; y++) {
        const row = asset.rows[y];
        expect(row.length).toBe(w);
        for (let x = 0; x < row.length; x++) {
          const ch = row.charAt(x);
          if (ch !== '.') {
            expect(asset.legend[ch]).toBeDefined();
          }
        }
      }
    }
  });

  it('safely returns null from renderRareCritterAsset when document is unavailable', () => {
    expect(renderRareCritterAsset(FROG_STARLIGHT_IDLE)).toBeNull();
  });
});
