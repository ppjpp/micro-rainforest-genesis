import { describe, it, expect } from 'vitest';
import {
  AMANO_SHRIMP,
  FIRE_NEWT_BASK,
  FIRE_NEWT_LAND,
  FIRE_NEWT_SWIM,
  FIRE_NEWT_SWIM_B,
  GLASS_FROG,
  LEAF_LITTER,
  OTOCINCLUS,
  PLANARIA_WORM,
  STIPHODON_GOBY,
  STIPHODON_GOBY_HOP,
  TADPOLE_PAIR,
  VAMPIRE_CRAB,
  VAMPIRE_CRAB_STEP,
  VAMPIRE_CRAB_WAVE,
  VARIANT_PALETTES,
  applyVariantLegend,
  renderPixelGridToCanvas,
  type PixelGridAsset,
  type VariantPaletteId,
} from '../src/pixel/ExtraSprites';

const ALL_ASSETS: Array<{ name: string; asset: PixelGridAsset }> = [
  { name: 'GLASS_FROG', asset: GLASS_FROG },
  { name: 'TADPOLE_PAIR', asset: TADPOLE_PAIR },
  { name: 'OTOCINCLUS', asset: OTOCINCLUS },
  { name: 'AMANO_SHRIMP', asset: AMANO_SHRIMP },
  { name: 'PLANARIA_WORM', asset: PLANARIA_WORM },
  { name: 'LEAF_LITTER', asset: LEAF_LITTER },
  { name: 'VAMPIRE_CRAB', asset: VAMPIRE_CRAB },
  { name: 'VAMPIRE_CRAB_WAVE', asset: VAMPIRE_CRAB_WAVE },
  { name: 'VAMPIRE_CRAB_STEP', asset: VAMPIRE_CRAB_STEP },
  { name: 'FIRE_NEWT_LAND', asset: FIRE_NEWT_LAND },
  { name: 'FIRE_NEWT_SWIM', asset: FIRE_NEWT_SWIM },
  { name: 'FIRE_NEWT_SWIM_B', asset: FIRE_NEWT_SWIM_B },
  { name: 'FIRE_NEWT_BASK', asset: FIRE_NEWT_BASK },
  { name: 'STIPHODON_GOBY', asset: STIPHODON_GOBY },
  { name: 'STIPHODON_GOBY_HOP', asset: STIPHODON_GOBY_HOP },
];

describe('ExtraSprites', () => {
  it('validates exact dimensions and 100% legend coverage for all 15 pixel assets', () => {
    expect(ALL_ASSETS).toHaveLength(15);
    for (let i = 0; i < ALL_ASSETS.length; i++) {
      const { asset } = ALL_ASSETS[i];
      expect(asset.rows).toHaveLength(asset.height);
      for (let y = 0; y < asset.rows.length; y++) {
        const row = asset.rows[y];
        expect(row.length).toBe(asset.width);
        for (let x = 0; x < row.length; x++) {
          const ch = row.charAt(x);
          if (ch !== '.') {
            expect(asset.legend[ch]).toBeDefined();
          }
        }
      }
    }
  });

  it('remaps all 5 F2 variant palettes cleanly without mutating base legends', () => {
    const variants: VariantPaletteId[] = [
      'shrimp_goldback',
      'shrimp_snow',
      'frog_starlight',
      'snail_ivory',
      'rotala_crimson',
    ];

    for (let i = 0; i < variants.length; i++) {
      const vId = variants[i];
      expect(VARIANT_PALETTES[vId]).toBeDefined();

      const originalShrimpC = AMANO_SHRIMP.legend.C;
      const remappedShrimp = applyVariantLegend(AMANO_SHRIMP.legend, vId);
      expect(AMANO_SHRIMP.legend.C).toBe(originalShrimpC);
      expect(Object.keys(remappedShrimp).length).toBe(Object.keys(AMANO_SHRIMP.legend).length);

      const remappedFrog = applyVariantLegend(GLASS_FROG.legend, vId);
      if (vId === 'frog_starlight') {
        expect(remappedFrog.G).toBe(VARIANT_PALETTES.frog_starlight.G);
      }
    }
  });

  it('safely returns null in Node environment when document is unavailable', () => {
    const res = renderPixelGridToCanvas(VAMPIRE_CRAB_WAVE);
    expect(res).toBeNull();
  });
});
