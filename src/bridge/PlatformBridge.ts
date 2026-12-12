export type RuntimePlatform = 'xhs' | 'h5';

export interface SafeWindowMetrics {
  safeTop: number;
  safeBottom: number;
  capsuleRight: number;
  capsuleHeight: number;
}

export interface StorageResult<T = string> {
  ok: boolean;
  data?: T | null;
  reason?: 'version_unknown' | 'sdk_missing' | 'storage_error' | 'quota_exceeded';
}

interface XhsMiniToolApi {
  getLaunchOptions?: (opts?: {
    success?: (res: { miniToolEnv?: { buildVersion?: string | number } }) => void;
    fail?: () => void;
  }) => Promise<{ miniToolEnv?: { buildVersion?: string | number } }> | void;
  setStorage?: (opts: {
    key: string;
    data: string;
    encrypt?: boolean;
    success?: () => void;
    fail?: (err: unknown) => void;
  }) => Promise<unknown> | void;
  getStorage?: (opts: {
    key: string;
    encrypt?: boolean;
    success?: (res: { data?: string }) => void;
    fail?: (err: unknown) => void;
  }) => Promise<{ data?: string }> | void;
  removeStorage?: (opts: {
    key: string;
    success?: () => void;
    fail?: (err: unknown) => void;
  }) => Promise<unknown> | void;
  getWindowInfo?: (opts?: {
    success?: (res: XhsWindowInfo) => void;
    fail?: () => void;
  }) => Promise<XhsWindowInfo> | void;
  writeTempFile?: (opts: {
    data: string;
    success?: (res: { filePath: string }) => void;
    fail?: (err: unknown) => void;
  }) => Promise<{ filePath: string }> | void;
  saveImageToPhotosAlbum?: (opts: {
    filePath: string;
    success?: () => void;
    fail?: (err: unknown) => void;
  }) => Promise<unknown> | void;
  postNote?: (opts: {
    title?: string;
    content?: string;
    pageType?: string;
    mediaInfo: { image_resources?: Array<{ url: string }> };
    success?: () => void;
    fail?: (err: unknown) => void;
  }) => Promise<unknown> | void;
  interactionOpenApi?: (opts: {
    payload: {
      action: 'post_comment';
      content?: string;
      media_bean?: { media_type: 'image'; cover_image_url: string };
      miniToolSnapshotInfo?: string;
    };
    saveToAlbum?: boolean;
  }) => Promise<unknown> | void;
  share?: (opts: { type: 'card' | 'image'; image_resource?: string }) => Promise<unknown> | void;
  vibrateShort?: (opts: { type: 'light' | 'medium' | 'heavy' }) => Promise<unknown> | void;
  startGyroscope?: (opts?: { interval?: 'ui' | 'normal' }) => Promise<unknown> | void;
  stopGyroscope?: () => Promise<unknown> | void;
  onGyroscopeChange?: (cb: (data: { x: number; y: number; z: number }) => void) => void;
  offGyroscopeChange?: (cb?: (data: { x: number; y: number; z: number }) => void) => void;
  setKeepScreenOn?: (opts: { keepScreenOn: boolean }) => Promise<unknown> | void;
}

interface XhsWindowInfo {
  windowWidth?: number;
  statusBarHeight?: number;
  safeArea?: { top?: number; bottom?: number; height?: number };
  menuButtons?: { capsule?: { left?: number; top?: number; width?: number; height?: number } };
}

interface XhsLaunchOptions {
  miniToolEnv?: { buildVersion?: string | number; miniToolSnapshotInfo?: string };
  miniToolSnapshotInfo?: string;
  query?: Record<string, string | undefined>;
  extraData?: Record<string, unknown>;
}

interface XhsGlobal {
  launchOptions?: XhsLaunchOptions;
  miniTool?: XhsMiniToolApi;
}

export const GOLDEN_FROG_WISH_SNAPSHOT = 'wish_golden_frog';

function getXhsGlobal(): XhsGlobal | undefined {
  return (globalThis as { xhs?: XhsGlobal }).xhs;
}

/**
 * Parses Xiaohongshu buildVersion by stripping the trailing 3-digit build sequence.
 * e.g., 9462004 -> 9462 (representing client 9.46.2).
 */
export function parseClientVersion(rawBuildVersion: unknown): number | null {
  if (rawBuildVersion === null || rawBuildVersion === undefined) return null;
  const num = Number(rawBuildVersion);
  if (!Number.isFinite(num) || num < 1000) return null;
  return Math.floor(num / 1000);
}

function invokeXhsAsync<T>(
  fn: ((opts: Record<string, unknown>) => Promise<T> | void) | undefined,
  opts: Record<string, unknown> = {}
): Promise<T> {
  return new Promise((resolve, reject) => {
    if (typeof fn !== 'function') {
      reject(new Error('sdk_method_missing'));
      return;
    }
    let settled = false;
    const wrappedOpts = Object.assign({}, opts, {
      success: (res: T) => {
        if (!settled) {
          settled = true;
          resolve(res);
        }
      },
      fail: (err: unknown) => {
        if (!settled) {
          settled = true;
          reject(err instanceof Error ? err : new Error(String(err || 'xhs_api_fail')));
        }
      },
    });
    try {
      const maybePromise = fn(wrappedOpts);
      if (maybePromise && typeof (maybePromise as Promise<T>).then === 'function') {
        (maybePromise as Promise<T>).then(
          (res) => {
            if (!settled) {
              settled = true;
              resolve(res);
            }
          },
          (err) => {
            if (!settled) {
              settled = true;
              reject(err);
            }
          }
        );
      }
    } catch (err) {
      if (!settled) {
        settled = true;
        reject(err);
      }
    }
  });
}

export class PlatformBridge {
  private cachedClientVer: number | null = null;
  private versionChecked = false;
  private gyroListening = false;
  private gyroCallback: ((data: { x: number; y: number; z: number }) => void) | null = null;
  private beforeSocialSave: (() => Promise<void> | void) | null = null;

  public getPlatform(): RuntimePlatform {
    return getXhsGlobal() ? 'xhs' : 'h5';
  }

  public setBeforeSocialHook(fn: () => Promise<void> | void): void {
    this.beforeSocialSave = fn;
  }

  public async resolveClientVersion(): Promise<number | null> {
    if (this.versionChecked) return this.cachedClientVer;
    const xhs = getXhsGlobal();
    if (!xhs) {
      this.versionChecked = true;
      this.cachedClientVer = null;
      return null;
    }
    const syncVer = parseClientVersion(xhs.launchOptions?.miniToolEnv?.buildVersion);
    if (syncVer !== null) {
      this.cachedClientVer = syncVer;
      this.versionChecked = true;
      return syncVer;
    }
    if (xhs.miniTool && typeof xhs.miniTool.getLaunchOptions === 'function') {
      try {
        const res = await invokeXhsAsync<{ miniToolEnv?: { buildVersion?: string | number } }>(
          xhs.miniTool.getLaunchOptions as (opts: Record<string, unknown>) => Promise<{ miniToolEnv?: { buildVersion?: string | number } }>
        );
        this.cachedClientVer = parseClientVersion(res?.miniToolEnv?.buildVersion);
      } catch {
        this.cachedClientVer = null;
      }
    }
    this.versionChecked = true;
    return this.cachedClientVer;
  }

  /**
   * Storage strictly obeys XHS §2.4 / §3.7:
   * - XHS >= 9460 uses xhs.miniTool.setStorage/getStorage;
   * - Unknown version, missing SDK/method, or storage failures NEVER fall back to localStorage;
   * - Only confirmed clientVer < 9460 may use browser storage compat path;
   * - Standalone H5 uses localStorage.
   */
  public async readStorage(key: string): Promise<StorageResult<string>> {
    if (this.getPlatform() === 'h5') {
      try {
        return { ok: true, data: window.localStorage.getItem(key) };
      } catch {
        return { ok: false, reason: 'storage_error' };
      }
    }

    const ver = await this.resolveClientVersion();
    if (ver === null) {
      return { ok: false, reason: 'version_unknown' };
    }
    if (ver < 9460) {
      try {
        return { ok: true, data: window.localStorage.getItem(key) };
      } catch {
        return { ok: false, reason: 'storage_error' };
      }
    }

    const miniTool = getXhsGlobal()?.miniTool;
    if (!miniTool || typeof miniTool.getStorage !== 'function') {
      return { ok: false, reason: 'sdk_missing' };
    }
    try {
      const res = await invokeXhsAsync<{ data?: string }>(
        miniTool.getStorage as unknown as (opts: Record<string, unknown>) => Promise<{ data?: string }>,
        { key, encrypt: false }
      );
      // iOS returns { data: "" } when key is absent; never treat empty string as valid JSON
      const raw = res && typeof res.data === 'string' && res.data.length > 0 ? res.data : null;
      return { ok: true, data: raw };
    } catch {
      return { ok: false, reason: 'storage_error' };
    }
  }

  public async writeStorage(key: string, data: string): Promise<StorageResult<void>> {
    if (this.getPlatform() === 'h5') {
      try {
        window.localStorage.setItem(key, data);
        return { ok: true };
      } catch {
        return { ok: false, reason: 'storage_error' };
      }
    }

    const ver = await this.resolveClientVersion();
    if (ver === null) {
      return { ok: false, reason: 'version_unknown' };
    }
    if (ver < 9460) {
      try {
        window.localStorage.setItem(key, data);
        return { ok: true };
      } catch {
        return { ok: false, reason: 'storage_error' };
      }
    }

    const miniTool = getXhsGlobal()?.miniTool;
    if (!miniTool || typeof miniTool.setStorage !== 'function') {
      return { ok: false, reason: 'sdk_missing' };
    }
    try {
      await invokeXhsAsync(
        miniTool.setStorage as unknown as (opts: Record<string, unknown>) => Promise<unknown>,
        { key, data, encrypt: false }
      );
      return { ok: true };
    } catch {
      return { ok: false, reason: 'storage_error' };
    }
  }

  public async removeStorage(key: string): Promise<StorageResult<void>> {
    if (this.getPlatform() === 'h5') {
      try {
        window.localStorage.removeItem(key);
        return { ok: true };
      } catch {
        return { ok: false, reason: 'storage_error' };
      }
    }

    const ver = await this.resolveClientVersion();
    if (ver === null) {
      return { ok: false, reason: 'version_unknown' };
    }
    if (ver < 9460) {
      try {
        window.localStorage.removeItem(key);
        return { ok: true };
      } catch {
        return { ok: false, reason: 'storage_error' };
      }
    }

    const miniTool = getXhsGlobal()?.miniTool;
    if (!miniTool) {
      return { ok: false, reason: 'sdk_missing' };
    }
    try {
      if (typeof miniTool.removeStorage === 'function') {
        await invokeXhsAsync(
          miniTool.removeStorage as unknown as (opts: Record<string, unknown>) => Promise<unknown>,
          { key }
        );
        return { ok: true };
      }
      if (typeof miniTool.setStorage === 'function') {
        await invokeXhsAsync(
          miniTool.setStorage as unknown as (opts: Record<string, unknown>) => Promise<unknown>,
          { key, data: '', encrypt: false }
        );
        return { ok: true };
      }
      return { ok: false, reason: 'sdk_missing' };
    } catch {
      return { ok: false, reason: 'storage_error' };
    }
  }

  public async getSafeWindowMetrics(): Promise<SafeWindowMetrics> {
    const defaults: SafeWindowMetrics = {
      safeTop: 12,
      safeBottom: 14,
      capsuleRight: 12,
      capsuleHeight: 36,
    };
    if (this.getPlatform() === 'h5') return defaults;

    const ver = await this.resolveClientVersion();
    const miniTool = getXhsGlobal()?.miniTool;
    if (ver === null || ver < 9490 || !miniTool || typeof miniTool.getWindowInfo !== 'function') {
      return defaults;
    }
    try {
      const info = await invokeXhsAsync<XhsWindowInfo>(
        miniTool.getWindowInfo as unknown as (opts: Record<string, unknown>) => Promise<XhsWindowInfo>
      );
      const safeTop = Math.max(12, info.safeArea?.top ?? info.statusBarHeight ?? 12);
      const capsule = info.menuButtons?.capsule;
      let capsuleRight = 12;
      if (capsule && info.windowWidth && capsule.left) {
        capsuleRight = Math.max(12, info.windowWidth - capsule.left + 8);
      }
      return {
        safeTop,
        safeBottom: 14,
        capsuleRight,
        capsuleHeight: capsule?.height ?? 36,
      };
    } catch {
      return defaults;
    }
  }

  public vibrateShort(type: 'light' | 'medium' | 'heavy' = 'light'): void {
    if (this.getPlatform() !== 'xhs') return;
    const ver = this.cachedClientVer;
    const fn = getXhsGlobal()?.miniTool?.vibrateShort;
    if (ver !== null && ver >= 9500 && typeof fn === 'function') {
      void invokeXhsAsync(fn as unknown as (opts: Record<string, unknown>) => Promise<unknown>, { type }).catch(() => {});
    }
  }

  public async setKeepScreenOn(keepScreenOn: boolean): Promise<void> {
    if (this.getPlatform() !== 'xhs') return;
    const ver = await this.resolveClientVersion();
    const fn = getXhsGlobal()?.miniTool?.setKeepScreenOn;
    if (ver !== null && ver >= 9550 && typeof fn === 'function') {
      await invokeXhsAsync(fn as unknown as (opts: Record<string, unknown>) => Promise<unknown>, {
        keepScreenOn: Boolean(keepScreenOn),
      }).catch(() => {});
    }
  }

  public async startGyroscope(onDelta: (data: { x: number; y: number; z: number }) => void): Promise<void> {
    if (this.getPlatform() !== 'xhs' || this.gyroListening) return;
    const ver = await this.resolveClientVersion();
    const miniTool = getXhsGlobal()?.miniTool;
    if (
      ver === null ||
      ver < 9500 ||
      !miniTool ||
      typeof miniTool.startGyroscope !== 'function' ||
      typeof miniTool.onGyroscopeChange !== 'function'
    ) {
      return;
    }
    this.gyroCallback = onDelta;
    this.gyroListening = true;
    miniTool.onGyroscopeChange(onDelta);
    try {
      await invokeXhsAsync(
        miniTool.startGyroscope as unknown as (opts: Record<string, unknown>) => Promise<unknown>,
        { interval: 'ui' }
      );
    } catch {
      this.stopGyroscope();
    }
  }

  public stopGyroscope(): void {
    if (!this.gyroListening) return;
    const miniTool = getXhsGlobal()?.miniTool;
    if (miniTool && typeof miniTool.offGyroscopeChange === 'function' && this.gyroCallback) {
      miniTool.offGyroscopeChange(this.gyroCallback);
    }
    if (miniTool && typeof miniTool.stopGyroscope === 'function') {
      void invokeXhsAsync(miniTool.stopGyroscope as unknown as (opts: Record<string, unknown>) => Promise<unknown>).catch(() => {});
    }
    this.gyroListening = false;
    this.gyroCallback = null;
  }

  public async saveImageDataUrl(dataUrl: string, filename: string): Promise<boolean> {
    if (this.beforeSocialSave) {
      await this.beforeSocialSave();
    }
    if (this.getPlatform() === 'h5') {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return true;
    }

    const ver = await this.resolveClientVersion();
    const miniTool = getXhsGlobal()?.miniTool;
    if (
      ver === null ||
      ver < 9420 ||
      !miniTool ||
      typeof miniTool.writeTempFile !== 'function' ||
      typeof miniTool.saveImageToPhotosAlbum !== 'function'
    ) {
      return false;
    }
    try {
      const temp = await invokeXhsAsync<{ filePath: string }>(
        miniTool.writeTempFile as unknown as (opts: Record<string, unknown>) => Promise<{ filePath: string }>,
        { data: dataUrl }
      );
      await invokeXhsAsync(
        miniTool.saveImageToPhotosAlbum as unknown as (opts: Record<string, unknown>) => Promise<unknown>,
        { filePath: temp.filePath }
      );
      return true;
    } catch {
      return false;
    }
  }

  public async postNoteWithImage(dataUrl: string, title: string, content: string): Promise<boolean> {
    if (this.beforeSocialSave) {
      await this.beforeSocialSave();
    }
    if (this.getPlatform() !== 'xhs') return false;
    const miniTool = getXhsGlobal()?.miniTool;
    if (!miniTool || typeof miniTool.writeTempFile !== 'function' || typeof miniTool.postNote !== 'function') {
      return false;
    }
    try {
      const temp = await invokeXhsAsync<{ filePath: string }>(
        miniTool.writeTempFile as unknown as (opts: Record<string, unknown>) => Promise<{ filePath: string }>,
        { data: dataUrl }
      );
      await invokeXhsAsync(miniTool.postNote as unknown as (opts: Record<string, unknown>) => Promise<unknown>, {
        title: title.slice(0, 20),
        content: content.slice(0, 1000),
        pageType: 'photo_publish',
        mediaInfo: { image_resources: [{ url: temp.filePath }] },
      });
      return true;
    } catch {
      return false;
    }
  }

  public async postWishComment(
    content: string,
    snapshotInfo: string,
    coverImageDataUrl?: string
  ): Promise<boolean> {
    if (this.beforeSocialSave) {
      await this.beforeSocialSave();
    }
    if (this.getPlatform() !== 'xhs') return false;
    const miniTool = getXhsGlobal()?.miniTool;
    if (!miniTool || typeof miniTool.interactionOpenApi !== 'function') {
      return false;
    }
    try {
      const payload: {
        action: 'post_comment';
        content: string;
        miniToolSnapshotInfo: string;
        media_bean?: { media_type: 'image'; cover_image_url: string };
      } = {
        action: 'post_comment',
        content: content.slice(0, 300),
        miniToolSnapshotInfo: snapshotInfo,
      };
      if (coverImageDataUrl && typeof miniTool.writeTempFile === 'function') {
        try {
          const temp = await invokeXhsAsync<{ filePath: string }>(
            miniTool.writeTempFile as unknown as (opts: Record<string, unknown>) => Promise<{ filePath: string }>,
            { data: coverImageDataUrl }
          );
          if (temp && typeof temp.filePath === 'string' && temp.filePath.length > 0) {
            payload.media_bean = { media_type: 'image', cover_image_url: temp.filePath };
          }
        } catch {
          // Proceed without cover image if temp file creation is unavailable.
        }
      }
      await invokeXhsAsync(
        miniTool.interactionOpenApi as unknown as (opts: Record<string, unknown>) => Promise<unknown>,
        { payload }
      );
      return true;
    } catch {
      return false;
    }
  }

  public async detectLaunchWishSnapshot(expectedToken: string): Promise<boolean> {
    const matchesToken = (val: unknown): boolean => {
      if (typeof val !== 'string' || val.length === 0) return false;
      return val === expectedToken || val.indexOf(expectedToken) !== -1;
    };

    try {
      if (typeof window !== 'undefined' && window.location && window.location.search) {
        const params = new URLSearchParams(window.location.search);
        const w = params.get('wish') || '';
        const snap = params.get('miniToolSnapshotInfo') || '';
        if (matchesToken(snap) || w === 'golden_frog' || matchesToken(w)) {
          return true;
        }
      }
    } catch {
      // Ignore malformed URL search params.
    }

    const inspectLaunchObj = (obj: XhsLaunchOptions | undefined | null): boolean => {
      if (!obj || typeof obj !== 'object') return false;
      if (matchesToken(obj.miniToolSnapshotInfo)) return true;
      if (matchesToken(obj.miniToolEnv?.miniToolSnapshotInfo)) return true;
      if (obj.query) {
        if (matchesToken(obj.query.miniToolSnapshotInfo) || obj.query.wish === 'golden_frog' || matchesToken(obj.query.wish)) {
          return true;
        }
      }
      if (obj.extraData && typeof obj.extraData === 'object') {
        const ex = obj.extraData as Record<string, unknown>;
        if (matchesToken(ex.miniToolSnapshotInfo) || ex.wish === 'golden_frog' || matchesToken(ex.wish)) {
          return true;
        }
      }
      return false;
    };

    const xhs = getXhsGlobal();
    if (!xhs) return false;
    if (inspectLaunchObj(xhs.launchOptions)) return true;

    if (xhs.miniTool && typeof xhs.miniTool.getLaunchOptions === 'function') {
      try {
        const res = await invokeXhsAsync<XhsLaunchOptions>(
          xhs.miniTool.getLaunchOptions as unknown as (opts: Record<string, unknown>) => Promise<XhsLaunchOptions>
        );
        if (inspectLaunchObj(res)) return true;
      } catch {
        return false;
      }
    }
    return false;
  }
}

export const platformBridge = new PlatformBridge();
