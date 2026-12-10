import { describe, expect, it } from 'vitest';
import {
  ALL_HIDEF_FAUNA_ASSETS,
  HID_AMANO_WALK,
  HID_CRAB_IDLE,
  HID_CRAB_WAVE,
  HID_FROG_COBALT,
  HID_FROG_COBALT_STARLIGHT,
  HID_FROG_GLASS,
  HID_FROG_GOLDEN,
  HID_GOBY_HOP,
  HID_GOBY_REST,
  HID_ISOPOD_WALK_A,
  HID_ISOPOD_WALK_B,
  HID_MORPHO,
  HID_NEWT_LAND,
  HID_NEWT_SWIM,
  HID_OTO_SWIM,
  HID_SHRIMP_GOLDBACK_A,
  HID_SHRIMP_SNOW_A,
  HID_SHRIMP_WALK_A,
  HID_SHRIMP_WALK_B,
  HID_SNAIL_GLIDE_A,
  HID_SNAIL_GLIDE_B,
  HID_SNAIL_IVORY_A,
  HID_TETRA_SWIM_A,
  HID_TETRA_SWIM_B,
  createFaunaPortraitElement,
  getHiDefFaunaAsset,
  renderFaunaPortraitDataUrl,
  renderHiDefFaunaCanvas,
} from '../src/pixel/HiDefFaunaSprites';

describe('HiDefFaunaSprites (Phase 14 Step 1)', () => {
  it('verifies exact dimensions, row lengths, and 100% legend coverage for all assets', () => {
    const names = Object.keys(ALL_HIDEF_FAUNA_ASSETS);
    expect(names.length).toBeGreaterThanOrEqual(22);

    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      const asset = ALL_HIDEF_FAUNA_ASSETS[name];
      expect(asset.rows.length, `${name} height`).toBe(asset.height);
      for (let y = 0; y < asset.rows.length; y++) {
        const row = asset.rows[y];
        expect(row.length, `${name} row ${y} width`).toBe(asset.width);
        for (let x = 0; x < row.length; x++) {
          const ch = row.charAt(x);
          if (ch === '.') continue;
          expect(asset.legend[ch], `${name} missing legend char "${ch}"`).toBeTruthy();
        }
      }
    }
  });

  it('matches required Hi-Bit target dimensions for key species', () => {
    expect(HID_SNAIL_GLIDE_A.width).toBe(15);
    expect(HID_SNAIL_GLIDE_A.height).toBe(11);
    expect(HID_SNAIL_GLIDE_B.width).toBe(15);
    expect(HID_SNAIL_GLIDE_B.height).toBe(11);

    expect(HID_SHRIMP_WALK_A.width).toBe(16);
    expect(HID_SHRIMP_WALK_A.height).toBe(9);
    expect(HID_SHRIMP_WALK_B.width).toBe(16);
    expect(HID_SHRIMP_WALK_B.height).toBe(9);
    expect(HID_SHRIMP_GOLDBACK_A.width).toBe(16);
    expect(HID_SHRIMP_GOLDBACK_A.height).toBe(9);
    expect(HID_SHRIMP_SNOW_A.width).toBe(16);
    expect(HID_SHRIMP_SNOW_A.height).toBe(9);

    expect(HID_TETRA_SWIM_A.width).toBe(18);
    expect(HID_TETRA_SWIM_A.height).toBe(11);
    expect(HID_TETRA_SWIM_B.width).toBe(18);
    expect(HID_TETRA_SWIM_B.height).toBe(11);

    expect(HID_OTO_SWIM.width).toBe(16);
    expect(HID_OTO_SWIM.height).toBe(7);
    expect(HID_AMANO_WALK.width).toBe(16);
    expect(HID_AMANO_WALK.height).toBe(9);

    expect(HID_CRAB_IDLE.width).toBe(16);
    expect(HID_CRAB_IDLE.height).toBe(10);
    expect(HID_CRAB_WAVE.width).toBe(16);
    expect(HID_CRAB_WAVE.height).toBe(10);

    expect(HID_NEWT_LAND.width).toBe(20);
    expect(HID_NEWT_LAND.height).toBe(9);
    expect(HID_NEWT_SWIM.width).toBe(20);
    expect(HID_NEWT_SWIM.height).toBe(9);

    expect(HID_GOBY_REST.width).toBe(16);
    expect(HID_GOBY_REST.height).toBe(8);
    expect(HID_GOBY_HOP.width).toBe(16);
    expect(HID_GOBY_HOP.height).toBe(8);

    expect(HID_ISOPOD_WALK_A.width).toBe(12);
    expect(HID_ISOPOD_WALK_A.height).toBe(7);
    expect(HID_ISOPOD_WALK_B.width).toBe(12);
    expect(HID_ISOPOD_WALK_B.height).toBe(7);
  });

  it('applies 1px dark outline and high-contrast tetra colors', () => {
    const outlined = [
      HID_SNAIL_GLIDE_A,
      HID_SHRIMP_WALK_A,
      HID_TETRA_SWIM_A,
      HID_OTO_SWIM,
      HID_AMANO_WALK,
      HID_CRAB_IDLE,
      HID_NEWT_LAND,
      HID_GOBY_REST,
      HID_ISOPOD_WALK_A,
    ];
    // GDD 6.1-6：描边改为按物种色相偏移的深色（暗海蓝/深酒红/深靛蓝/深琥珀/深苔绿…），
    // 只要保持 1px 深色描边语义即可，不再锁死单一色值。
    const isDarkOutline = (hex: string): boolean => {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return r * 0.3 + g * 0.59 + b * 0.11 <= 90;
    };
    for (let i = 0; i < outlined.length; i++) {
      const outline = outlined[i].legend.o;
      expect(isDarkOutline(outline)).toBe(true);
      expect(outline).not.toBe('#000000');
    }
    expect(HID_TETRA_SWIM_A.legend.C).toBe('#3ef5ff');
    expect(HID_TETRA_SWIM_A.legend.R).toBe('#ff4260');
  });

  it('resolves all 12+ species, frame alternation, and F2 mutation variants', () => {
    const speciesIds = [
      'mystery_snail',
      'cherry_shrimp',
      'neon_tetra',
      'otocinclus',
      'amano_shrimp',
      'vampire_crab',
      'fire_newt',
      'stiphodon_goby',
      'rubber_isopod',
      'cobalt_dart',
      'golden_dart',
      'glass_frog',
      'morpho',
    ];
    for (let i = 0; i < speciesIds.length; i++) {
      expect(getHiDefFaunaAsset(speciesIds[i], 0)).not.toBeNull();
    }

    expect(getHiDefFaunaAsset('mystery_snail', 0)).toBe(HID_SNAIL_GLIDE_A);
    expect(getHiDefFaunaAsset('mystery_snail', 1)).toBe(HID_SNAIL_GLIDE_B);
    expect(getHiDefFaunaAsset('mystery_snail', 0, 'snail_ivory')).toBe(HID_SNAIL_IVORY_A);

    expect(getHiDefFaunaAsset('cherry_shrimp', 0)).toBe(HID_SHRIMP_WALK_A);
    expect(getHiDefFaunaAsset('cherry_shrimp', 1)).toBe(HID_SHRIMP_WALK_B);
    expect(getHiDefFaunaAsset('cherry_shrimp', 0, 'shrimp_goldback')).toBe(HID_SHRIMP_GOLDBACK_A);
    expect(getHiDefFaunaAsset('cherry_shrimp', 0, 'shrimp_snow')).toBe(HID_SHRIMP_SNOW_A);

    expect(getHiDefFaunaAsset('cobalt_dart', 0)).toBe(HID_FROG_COBALT);
    expect(getHiDefFaunaAsset('cobalt_dart', 0, 'frog_starlight')).toBe(HID_FROG_COBALT_STARLIGHT);
    expect(getHiDefFaunaAsset('golden_dart', 0)).toBe(HID_FROG_GOLDEN);
    expect(getHiDefFaunaAsset('glass_frog', 0)).toBe(HID_FROG_GLASS);
    expect(getHiDefFaunaAsset('morpho', 0)).toBe(HID_MORPHO);

    expect(getHiDefFaunaAsset('unknown_species')).toBeNull();
  });

  it('safely returns null in Node environment without throwing', () => {
    expect(renderHiDefFaunaCanvas(HID_SNAIL_GLIDE_A)).toBeNull();
    expect(renderFaunaPortraitDataUrl('mystery_snail', 3)).toBeNull();
    expect(createFaunaPortraitElement('mystery_snail', 44)).toBeNull();
    expect(renderFaunaPortraitDataUrl('unknown_species', 3)).toBeNull();
    expect(createFaunaPortraitElement('unknown_species', 44)).toBeNull();
  });
});
