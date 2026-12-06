import { describe, it, expect } from 'vitest';
import {
  SPECIES_BADGE_IDS,
  WONDER_IDS,
  createMuseumBadgeElement,
  getSpeciesEmblemSvg,
  getWonderBadgeSvg,
} from '../src/ui/MuseumBadges';

describe('MuseumBadges', () => {
  it('generates valid, script-free SVG badges for all 18 wonders W01-W18', () => {
    expect(WONDER_IDS).toHaveLength(18);
    for (let i = 0; i < WONDER_IDS.length; i++) {
      const svg = getWonderBadgeSvg(WONDER_IDS[i]);
      expect(svg.indexOf('<svg')).toBe(0);
      expect(svg.indexOf('</svg>')).toBeGreaterThan(0);
      expect(svg.toLowerCase().indexOf('<script')).toBe(-1);
      expect(svg.toLowerCase().indexOf('http')).toBe(-1);
    }
  });

  it('generates valid, script-free SVG emblems for all 12 species', () => {
    expect(SPECIES_BADGE_IDS).toHaveLength(12);
    for (let i = 0; i < SPECIES_BADGE_IDS.length; i++) {
      const svg = getSpeciesEmblemSvg(SPECIES_BADGE_IDS[i]);
      expect(svg.indexOf('<svg')).toBe(0);
      expect(svg.indexOf('</svg>')).toBeGreaterThan(0);
      expect(svg.toLowerCase().indexOf('<script')).toBe(-1);
      expect(svg.toLowerCase().indexOf('http')).toBe(-1);
    }
  });

  it('returns null from createMuseumBadgeElement safely when document is unavailable', () => {
    const el = createMuseumBadgeElement(getWonderBadgeSvg('W01'));
    expect(el).toBeNull();
  });
});
