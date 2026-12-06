import { describe, it, expect } from 'vitest';
import {
  IOS_ICON_NAMES,
  createIosIconElement,
  renderIosIconSvg,
  type IosIconName,
} from '../src/ui/IosIcons';

const EXPECTED_24: IosIconName[] = [
  'mute',
  'unmute',
  'lens',
  'camera',
  'control_center',
  'archive',
  'sliders',
  'sun',
  'sunset',
  'moon',
  'audio',
  'observe',
  'feed',
  'prune',
  'plant',
  'care',
  'museum',
  'shield',
  'drop',
  'sparkles',
  'view',
  'close',
  'chevron_left',
  'chevron_right',
];

describe('IosIcons', () => {
  it('renders valid script-free SVG strings for all 24 SF-style icons', () => {
    expect(IOS_ICON_NAMES).toHaveLength(24);
    for (let i = 0; i < EXPECTED_24.length; i++) {
      const name = EXPECTED_24[i];
      const svg = renderIosIconSvg(name, 20, 'custom-cls');
      expect(svg.indexOf('<svg')).toBe(0);
      expect(svg.indexOf('</svg>')).toBeGreaterThan(0);
      expect(svg.indexOf('width="20"')).toBeGreaterThan(0);
      expect(svg.indexOf('height="20"')).toBeGreaterThan(0);
      expect(svg.indexOf('stroke-width="1.65"')).toBeGreaterThan(0);
      expect(svg.indexOf('custom-cls')).toBeGreaterThan(0);
      expect(svg.toLowerCase().indexOf('<script')).toBe(-1);
      expect(svg.toLowerCase().indexOf('onload')).toBe(-1);
      expect(svg.toLowerCase().indexOf('onclick')).toBe(-1);
    }
  });

  it('returns null from createIosIconElement safely when document is unavailable', () => {
    const el = createIosIconElement('control_center', 18);
    expect(el).toBeNull();
  });
});
