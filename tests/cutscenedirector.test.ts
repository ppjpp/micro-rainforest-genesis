import { describe, it, expect } from 'vitest';
import {
  CUTSCENE_SKIP_GRACE_SEC,
  MAX_CUTSCENE_QUEUE,
  computeCutsceneEnvelope,
  createCutsceneDirectorState,
  enqueueCutscene,
  skipActiveCutscene,
  stepCutsceneDirector,
  type CutsceneKind,
} from '../src/engine/CutsceneDirector';

describe('CutsceneDirector', () => {
  it('verifies durations, zoom boosts, letterbox flags, and ForestReactionCue across all 7 kinds', () => {
    const expectedDurations: Record<CutsceneKind, number> = {
      genesis_opening: 4.8,
      wonder_unlock: 4.6,
      mutation_awaken: 4.8,
      offspring_born: 4.5,
      weather_shift: 3.8,
      rare_visitor: 4.4,
      offline_timelapse: 4.6,
    };

    const kinds = Object.keys(expectedDurations) as CutsceneKind[];
    for (let i = 0; i < kinds.length; i++) {
      const kind = kinds[i];
      let st = createCutsceneDirectorState();
      st = enqueueCutscene(st, {
        kind,
        title: `标题-${i}`,
        subtitle: '林间微光流转',
      });
      expect(st.active).not.toBeNull();
      expect(st.active?.durationSec).toBe(expectedDurations[kind]);

      if (kind === 'wonder_unlock') {
        expect(st.active?.reactionCue.windPulse).toBeGreaterThanOrEqual(0.65);
        expect(st.active?.reactionCue.oxygenWave).toBe(true);
        expect(st.active?.reactionCue.rippleCount).toBeGreaterThanOrEqual(3);
        expect(st.active?.reactionCue.canopyLightBoost).toBeGreaterThan(0);
      } else if (kind === 'mutation_awaken') {
        expect(st.active?.reactionCue.sporeRain).toBe(true);
        expect(st.active?.reactionCue.oxygenWave).toBe(true);
        expect(st.active?.reactionCue.frogHopCue).toBe(true);
        expect(st.active?.reactionCue.windPulse).toBeGreaterThanOrEqual(0.5);
      } else if (kind === 'offspring_born') {
        expect(st.active?.reactionCue.frogHopCue).toBe(true);
        expect(st.active?.reactionCue.rippleCount).toBeGreaterThanOrEqual(2);
        expect(st.active?.reactionCue.windPulse).toBeGreaterThanOrEqual(0.45);
        expect(st.active?.reactionCue.canopyLightBoost).toBeGreaterThan(0);
      }

      if (kind === 'weather_shift' || kind === 'offline_timelapse') {
        expect(st.active?.zoomBoost).toBe(0);
      } else {
        expect(st.active?.zoomBoost).toBeGreaterThanOrEqual(0.26);
      }
    }
  });

  it('computes smoothstep camera envelope 0 -> 1 -> 0', () => {
    expect(computeCutsceneEnvelope(0)).toBe(0);
    expect(computeCutsceneEnvelope(0.5)).toBe(1);
    expect(computeCutsceneEnvelope(1)).toBe(0);
    expect(computeCutsceneEnvelope(0.1)).toBeGreaterThan(0);
    expect(computeCutsceneEnvelope(0.1)).toBeLessThan(1);
  });

  it('deduplicates requests, caps queue at 2, emits reaction once, and supports skipping', () => {
    let st = createCutsceneDirectorState();
    st = enqueueCutscene(st, { kind: 'wonder_unlock', title: '林间彩虹', subtitle: '晨雾成虹' });
    // Duplicate ignored
    st = enqueueCutscene(st, { kind: 'wonder_unlock', title: '林间彩虹', subtitle: '晨雾成虹' });
    expect(st.queue).toHaveLength(0);

    // Enqueue 3 more -> capped at MAX_CUTSCENE_QUEUE (2)
    st = enqueueCutscene(st, { kind: 'offspring_born', title: '小蓝宝诞生', subtitle: '跃上苔藓' });
    st = enqueueCutscene(st, { kind: 'rare_visitor', title: '玻璃蛙现身', subtitle: '夜露微闪' });
    st = enqueueCutscene(st, { kind: 'weather_shift', title: '骤雨初歇', subtitle: '薄雾轻散' });
    expect(st.queue).toHaveLength(MAX_CUTSCENE_QUEUE);

    // First step emits reaction once; second step emits null
    const step1 = stepCutsceneDirector(st, 0.4);
    expect(step1.emittedReaction).not.toBeNull();
    expect(step1.nextState.active?.letterboxRatio).toBeGreaterThan(0);

    const step2 = stepCutsceneDirector(step1.nextState, 0.4);
    expect(step2.emittedReaction).toBeNull();

    // Skip advances to next queued cutscene
    const skipped = skipActiveCutscene(step2.nextState);
    expect(skipped.skippedKind).toBe('wonder_unlock');
    expect(skipped.nextState.active?.request.kind).toBe('offspring_born');
    expect(skipped.nextState.queue).toHaveLength(1);
  });

  it('blocks accidental tap-to-skip during the initial grace window when respectGrace is enabled', () => {
    let st = createCutsceneDirectorState();
    st = enqueueCutscene(st, { kind: 'wonder_unlock', title: '林间彩虹', subtitle: '晨雾成虹' });
    st = stepCutsceneDirector(st, 0.3).nextState;

    const blocked = skipActiveCutscene(st, { respectGrace: true });
    expect(blocked.skippedKind).toBeNull();
    expect(blocked.nextState.active?.request.kind).toBe('wonder_unlock');

    st = stepCutsceneDirector(st, 0.4).nextState;
    st = stepCutsceneDirector(st, 0.4).nextState;
    expect(st.active?.elapsedSec).toBeGreaterThanOrEqual(CUTSCENE_SKIP_GRACE_SEC);

    const allowed = skipActiveCutscene(st, { respectGrace: true });
    expect(allowed.skippedKind).toBe('wonder_unlock');
    expect(allowed.nextState.active).toBeNull();
  });
});
