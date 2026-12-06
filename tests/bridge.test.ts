// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { PlatformBridge, parseClientVersion } from '../src/bridge/PlatformBridge';

describe('parseClientVersion', () => {
  it('strips trailing 3-digit build sequence', () => {
    expect(parseClientVersion(9462004)).toBe(9462);
    expect(parseClientVersion('9460000')).toBe(9460);
    expect(parseClientVersion(9550123)).toBe(9550);
  });

  it('returns null for invalid or missing values', () => {
    expect(parseClientVersion(undefined)).toBeNull();
    expect(parseClientVersion(null)).toBeNull();
    expect(parseClientVersion('abc')).toBeNull();
    expect(parseClientVersion(123)).toBeNull();
  });
});

describe('PlatformBridge StorageAdapter isolation', () => {
  beforeEach(() => {
    delete (globalThis as { xhs?: unknown }).xhs;
    window.localStorage.clear();
  });

  it('uses localStorage in H5 mode', async () => {
    const bridge = new PlatformBridge();
    expect(bridge.getPlatform()).toBe('h5');
    const wr = await bridge.writeStorage('k1', '{"dew":50}');
    expect(wr.ok).toBe(true);
    const rd = await bridge.readStorage('k1');
    expect(rd).toEqual({ ok: true, data: '{"dew":50}' });
  });

  it('never falls back to localStorage in XHS when version is unknown', async () => {
    window.localStorage.setItem('rf_save_v3', '{"dew":999}');
    (globalThis as { xhs?: unknown }).xhs = { miniTool: {} };
    const bridge = new PlatformBridge();
    expect(bridge.getPlatform()).toBe('xhs');

    const rd = await bridge.readStorage('rf_save_v3');
    expect(rd.ok).toBe(false);
    expect(rd.reason).toBe('version_unknown');

    const wr = await bridge.writeStorage('rf_save_v3', '{"dew":123}');
    expect(wr.ok).toBe(false);
    expect(wr.reason).toBe('version_unknown');
    expect(window.localStorage.getItem('rf_save_v3')).toBe('{"dew":999}');
  });

  it('handles iOS empty string return gracefully without falling back', async () => {
    (globalThis as { xhs?: unknown }).xhs = {
      launchOptions: { miniToolEnv: { buildVersion: 9460001 } },
      miniTool: {
        getStorage: ({ success }: { success: (res: { data: string }) => void }) => {
          success({ data: '' });
        },
        setStorage: ({ success }: { success: () => void }) => {
          success();
        },
      },
    };
    const bridge = new PlatformBridge();
    const rd = await bridge.readStorage('rf_save_v3');
    expect(rd).toEqual({ ok: true, data: null });
  });

  it('never falls back to localStorage if XHS storage fails', async () => {
    window.localStorage.setItem('rf_save_v3', '{"old":true}');
    (globalThis as { xhs?: unknown }).xhs = {
      launchOptions: { miniToolEnv: { buildVersion: 9500001 } },
      miniTool: {
        getStorage: ({ fail }: { fail: (e: unknown) => void }) => fail(new Error('quota')),
      },
    };
    const bridge = new PlatformBridge();
    const rd = await bridge.readStorage('rf_save_v3');
    expect(rd).toEqual({ ok: false, reason: 'storage_error' });
  });
});
