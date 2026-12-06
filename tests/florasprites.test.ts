import { describe, it, expect } from 'vitest';
import {
  BROMELIAD_CUP_LUX,
  FERN_VINE_TIP_DEW,
  GLOW_SHROOM_CLUSTER,
  GLOW_SHROOM_PULSE,
  MONSTERA_LEAF_FENESTRATED,
  ORCHID_BLOOM_DETAILED,
  renderFloraAsset,
} from '../src/pixel/FloraSprites';
import type { PixelGridAsset } from '../src/pixel/ExtraSprites';

const FLORA_ASSETS: Array<{ name: string; asset: PixelGridAsset; w: number; h: number }> = [
  { name: 'FERN_VINE_TIP_DEW', asset: FERN_VINE_TIP_DEW, w: 10, h: 14 },
  { name: 'ORCHID_BLOOM_DETAILED', asset: ORCHID_BLOOM_DETAILED, w: 16, h: 16 },
  { name: 'BROMELIAD_CUP_LUX', asset: BROMELIAD_CUP_LUX, w: 18, h: 12 },
  { name: 'MONSTERA_LEAF_FENESTRATED', asset: MONSTERA_LEAF_FENESTRATED, w: 16, h: 14 },
  { name: 'GLOW_SHROOM_CLUSTER', asset: GLOW_SHROOM_CLUSTER, w: 12, h: 10 },
  { name: 'GLOW_SHROOM_PULSE', asset: GLOW_SHROOM_PULSE, w: 12, h: 10 },
];

describe('FloraSprites', () => {
  it('validates dimensions and 100% legend coverage for all 6 detailed flora assets', () => {
    expect(FERN_VINE_TIP_DEW.legend.W).toBe('#e8ffff');

    for (let i = 0; i < FLORA_ASSETS.length; i++) {
      const { asset, w, h } = FLORA_ASSETS[i];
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

  it('safely returns null from renderFloraAsset when document is unavailable', () => {
    expect(renderFloraAsset(ORCHID_BLOOM_DETAILED)).toBeNull();
  });
});
