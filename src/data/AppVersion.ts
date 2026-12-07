export interface AppVersionInfo {
  semver: string;
  buildHash: string;
}

const FALLBACK_SEMVER = '0.5.2';

export function getAppVersionInfo(): AppVersionInfo {
  const semver =
    typeof __APP_VERSION__ === 'string' && __APP_VERSION__.trim().length > 0
      ? __APP_VERSION__.trim()
      : FALLBACK_SEMVER;
  const buildHash =
    typeof __APP_BUILD_HASH__ === 'string' && __APP_BUILD_HASH__.trim().length > 0
      ? __APP_BUILD_HASH__.trim()
      : '';
  return { semver, buildHash };
}

/**
 * Formats industry-standard SemVer 2.0.0 with optional Git short commit hash,
 * e.g. "v0.5.2 (f11b0e0)" or "v0.5.2".
 */
export function formatAppVersionLabel(info?: AppVersionInfo): string {
  const v = info ?? getAppVersionInfo();
  const base = v.semver.indexOf('v') === 0 ? v.semver : `v${v.semver}`;
  return v.buildHash ? `${base} (${v.buildHash})` : base;
}
