import { describe, expect, it } from 'vitest';
import { formatAppVersionLabel, getAppVersionInfo } from '../src/data/AppVersion';

describe('AppVersion SemVer formatting', () => {
  it('returns a valid SemVer 2.0.0 version string from build metadata or fallback', () => {
    const info = getAppVersionInfo();
    expect(info.semver).toMatch(/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/);
    const label = formatAppVersionLabel(info);
    expect(label.startsWith('v')).toBe(true);
  });

  it('formats SemVer with and without Git short commit hash cleanly', () => {
    expect(formatAppVersionLabel({ semver: '0.5.2', buildHash: 'f11b0e0' })).toBe('v0.5.2 (f11b0e0)');
    expect(formatAppVersionLabel({ semver: '0.5.2', buildHash: '' })).toBe('v0.5.2');
  });
});
