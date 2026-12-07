import { describe, expect, it } from 'vitest';
import {
  SIGNATURE_COOLDOWN_SEC,
  computeSignaturePose,
  createSignatureActionState,
  drawSignatureActionFx,
  getActiveSignatureAction,
  normalizeSignatureSpecies,
  stepSignatureActions,
  triggerSignatureAction,
} from '../src/engine/SignatureActionEngine';

interface MockCanvasCall {
  op: string;
  args: number[];
}

function createMockCtx(): { ctx: CanvasRenderingContext2D; calls: MockCanvasCall[] } {
  const calls: MockCanvasCall[] = [];
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    save: () => calls.push({ op: 'save', args: [] }),
    restore: () => calls.push({ op: 'restore', args: [] }),
    beginPath: () => calls.push({ op: 'beginPath', args: [] }),
    stroke: () => calls.push({ op: 'stroke', args: [] }),
    fillRect: (x: number, y: number, w: number, h: number) =>
      calls.push({ op: 'fillRect', args: [x, y, w, h] }),
    arc: (x: number, y: number, r: number, s: number, e: number) =>
      calls.push({ op: 'arc', args: [x, y, r, s, e] }),
  } as unknown as CanvasRenderingContext2D;
  return { ctx, calls };
}

describe('SignatureActionEngine (Phase 15 Step 1)', () => {
  it('normalizes all species IDs and aliases cleanly', () => {
    const cases: Array<[string, string]> = [
      ['mystery_snail', 'mystery_snail'],
      ['snail', 'mystery_snail'],
      ['cherry_shrimp', 'cherry_shrimp'],
      ['shrimp', 'cherry_shrimp'],
      ['amano_shrimp', 'amano_shrimp'],
      ['amano', 'amano_shrimp'],
      ['neon_tetra', 'neon_tetra'],
      ['ember_tetra', 'neon_tetra'],
      ['tetra', 'neon_tetra'],
      ['otocinclus', 'otocinclus'],
      ['oto', 'otocinclus'],
      ['vampire_crab', 'vampire_crab'],
      ['crab', 'vampire_crab'],
      ['fire_newt', 'fire_newt'],
      ['newt', 'fire_newt'],
      ['stiphodon_goby', 'stiphodon_goby'],
      ['goby', 'stiphodon_goby'],
      ['rubber_isopod', 'rubber_isopod'],
      ['isopod', 'rubber_isopod'],
      ['cobalt_dart', 'cobalt_dart'],
      ['cobalt', 'cobalt_dart'],
      ['cobalt_frog', 'cobalt_dart'],
      ['golden_dart', 'golden_dart'],
      ['golden', 'golden_dart'],
      ['golden_frog', 'golden_dart'],
      ['glass_frog', 'glass_frog'],
      ['morpho', 'morpho'],
      ['blue_morpho', 'morpho'],
    ];
    for (let i = 0; i < cases.length; i++) {
      expect(normalizeSignatureSpecies(cases[i][0])).toBe(cases[i][1]);
    }
    expect(normalizeSignatureSpecies('unknown_beast')).toBeNull();
    expect(normalizeSignatureSpecies('')).toBeNull();
  });

  it('triggers all 13 canonical species with 1.4-1.6s durations, Chinese captions, and valid poses', () => {
    const speciesList = [
      'mystery_snail',
      'cherry_shrimp',
      'amano_shrimp',
      'neon_tetra',
      'otocinclus',
      'vampire_crab',
      'fire_newt',
      'stiphodon_goby',
      'rubber_isopod',
      'cobalt_dart',
      'golden_dart',
      'glass_frog',
      'morpho',
    ];

    let state = createSignatureActionState();
    for (let i = 0; i < speciesList.length; i++) {
      const sp = speciesList[i];
      const res = triggerSignatureAction(state, sp, 10 + i * 0.01);
      expect(res.triggered, sp).toBe(true);
      expect(res.action, sp).not.toBeNull();
      expect(res.caption, sp).toBeTruthy();
      expect(/[a-zA-Z_]/.test(res.caption || '')).toBe(false);
      expect(res.action!.durationSec).toBeGreaterThanOrEqual(1.4);
      expect(res.action!.durationSec).toBeLessThanOrEqual(1.6);

      const pose = computeSignaturePose(res.action, 10 + i * 0.01 + 0.35);
      expect(Number.isFinite(pose.offsetX)).toBe(true);
      expect(Number.isFinite(pose.offsetY)).toBe(true);
      expect(Number.isFinite(pose.scaleX)).toBe(true);
      expect(Number.isFinite(pose.scaleY)).toBe(true);
      expect(Number.isFinite(pose.rotationRad)).toBe(true);
      expect(Number.isFinite(pose.flashBoost)).toBe(true);

      state = res.nextState;
      expect(getActiveSignatureAction(state, sp)).toBe(res.action);
    }
  });

  it('enforces 2.5s per-species cooldown without resetting active animation', () => {
    expect(SIGNATURE_COOLDOWN_SEC).toBe(2.5);
    let state = createSignatureActionState();

    const first = triggerSignatureAction(state, 'snail', 10.0);
    expect(first.triggered).toBe(true);
    state = first.nextState;

    const repeat = triggerSignatureAction(state, 'mystery_snail', 11.2);
    expect(repeat.triggered).toBe(false);
    expect(repeat.action).toBe(first.action);
    expect(repeat.action!.startedAtSec).toBe(10.0);

    // Different species can still trigger concurrently
    const other = triggerSignatureAction(state, 'crab', 11.2);
    expect(other.triggered).toBe(true);
    state = other.nextState;

    // After 2.5s cooldown passes, same species can trigger again
    const third = triggerSignatureAction(state, 'mystery_snail', 12.6);
    expect(third.triggered).toBe(true);
    expect(third.action!.startedAtSec).toBe(12.6);
  });

  it('handles frog sleep branch, newt underwater/land branches, and frame override hints', () => {
    const base = createSignatureActionState();

    const frogAwake = triggerSignatureAction(base, 'cobalt_dart', 20, { isSleeping: false });
    expect(frogAwake.action!.kind).toBe('frog_throat_croak');
    expect(computeSignaturePose(frogAwake.action, 20.4).audioCue).toBe('croak');

    const frogSleep = triggerSignatureAction(base, 'cobalt_dart', 20, { isSleeping: true });
    expect(frogSleep.action!.kind).toBe('frog_sleep_bubble');
    expect(computeSignaturePose(frogSleep.action, 20.4).audioCue).toBeNull();

    const newtWater = triggerSignatureAction(base, 'fire_newt', 30, { isUnderwater: true });
    expect(newtWater.action!.kind).toBe('newt_breath_rise');
    expect(computeSignaturePose(newtWater.action, 30.6).offsetY).toBeLessThan(-1);

    const newtLand = triggerSignatureAction(base, 'fire_newt', 30, { isUnderwater: false });
    expect(newtLand.action!.kind).toBe('newt_belly_nod');

    const iso = triggerSignatureAction(base, 'rubber_isopod', 40);
    expect(computeSignaturePose(iso.action, 40.3).forceBallRoll).toBe(true);
    expect(computeSignaturePose(iso.action, 40.8).forceBallRoll).toBe(false);

    const crab = triggerSignatureAction(base, 'vampire_crab', 40);
    expect(computeSignaturePose(crab.action, 40.4).forceWaveFrame).toBe(true);

    const goby = triggerSignatureAction(base, 'stiphodon_goby', 40);
    expect(computeSignaturePose(goby.action, 40.4).forceHopFrame).toBe(true);

    const glass = triggerSignatureAction(base, 'glass_frog', 40);
    expect(computeSignaturePose(glass.action, 40.4).heartPulseRate).toBeGreaterThan(2);
  });

  it('prunes expired actions cleanly via stepSignatureActions', () => {
    const start = triggerSignatureAction(createSignatureActionState(), 'morpho', 50);
    expect(getActiveSignatureAction(start.nextState, 'morpho')).not.toBeNull();

    const stillActive = stepSignatureActions(start.nextState, 50.8);
    expect(getActiveSignatureAction(stillActive, 'morpho')).not.toBeNull();

    const expired = stepSignatureActions(stillActive, 52.0);
    expect(getActiveSignatureAction(expired, 'morpho')).toBeNull();
  });

  it('draws pixel FX for all species safely with zero NaN coordinates and handles null ctx', () => {
    const speciesList = [
      { id: 'mystery_snail', opts: {} },
      { id: 'cherry_shrimp', opts: {} },
      { id: 'neon_tetra', opts: {} },
      { id: 'otocinclus', opts: {} },
      { id: 'vampire_crab', opts: {} },
      { id: 'fire_newt', opts: { isUnderwater: true } },
      { id: 'fire_newt', opts: { isUnderwater: false } },
      { id: 'stiphodon_goby', opts: {} },
      { id: 'rubber_isopod', opts: {} },
      { id: 'cobalt_dart', opts: { isSleeping: false } },
      { id: 'cobalt_dart', opts: { isSleeping: true } },
      { id: 'glass_frog', opts: {} },
      { id: 'morpho', opts: {} },
    ];

    for (let i = 0; i < speciesList.length; i++) {
      const item = speciesList[i];
      const res = triggerSignatureAction(createSignatureActionState(), item.id, 100, item.opts);
      const { ctx, calls } = createMockCtx();

      drawSignatureActionFx(ctx, 220, 180, res.action, 100.5);
      expect(calls.length, item.id).toBeGreaterThan(2);

      for (let j = 0; j < calls.length; j++) {
        for (let k = 0; k < calls[j].args.length; k++) {
          expect(Number.isFinite(calls[j].args[k]), `${item.id} finite arg`).toBe(true);
        }
      }

      // Safe no-op on null ctx or NaN coords
      expect(() => drawSignatureActionFx(null, 220, 180, res.action, 100.5)).not.toThrow();
      expect(() => drawSignatureActionFx(ctx, Number.NaN, 180, res.action, 100.5)).not.toThrow();
    }
  });
});
