import { describe, expect, it } from 'vitest';
import { createPlaySessionState, resetPlaySessionState } from '../src/app/SessionState';
import { evaluateStarterChecklist } from '../src/data/OnboardingGuide';

describe('PlaySessionState unified reset', () => {
  it('clears all transient modals, camera memory, lens, and pacing counters across transitions', () => {
    const state = createPlaySessionState();
    state.ccModalOpen = true;
    state.wondersModalOpen = true;
    state.worldMenuOpen = true;
    state.audioModalOpen = true;
    state.eqModalOpen = true;
    state.pureObserve = true;
    state.postcardDataUrl = 'data:image/png;base64,abc';
    state.ecoLensMode = 'nitrogen';
    state.prevCamPresetBeforeLens = 'standard';
    state.prevCamPresetBeforeCc = 'macro';
    state.camPresetChangedInCc = true;
    state.wallPlantingMode = true;
    state.playElapsedSec = 420;
    state.lastWonderUnlockDay = 5;
    state.unseenWondersCount = 3;
    state.hadSevereCrisis = true;
    state.activeInspectCard = {
      targetId: 'cobalt_dart',
      title: '蓝宝',
      subtitle: 'F0',
      careTip: '保持湿润',
    };

    resetPlaySessionState(state, 'load_slot', { nextMicroEventDay: 18 });

    expect(state.ccModalOpen).toBe(false);
    expect(state.wondersModalOpen).toBe(false);
    expect(state.worldMenuOpen).toBe(false);
    expect(state.audioModalOpen).toBe(false);
    expect(state.eqModalOpen).toBe(false);
    expect(state.pureObserve).toBe(false);
    expect(state.postcardDataUrl).toBeNull();
    expect(state.ecoLensMode).toBe('off');
    expect(state.prevCamPresetBeforeLens).toBeNull();
    expect(state.prevCamPresetBeforeCc).toBeNull();
    expect(state.camPresetChangedInCc).toBe(false);
    expect(state.wallPlantingMode).toBe(false);
    expect(state.playElapsedSec).toBe(0);
    expect(state.lastWonderUnlockDay).toBe(0);
    expect(state.unseenWondersCount).toBe(0);
    expect(state.hadSevereCrisis).toBe(false);
    expect(state.activeInspectCard).toBeNull();
    expect(state.microEventState.nextEligibleDay).toBe(18);
    // Returning save skips starter checklist
    expect(evaluateStarterChecklist(state.starterChecklist).shouldShow).toBe(false);
  });

  it('shows starter checklist only for new_world and suppresses it for showcase and genesis', () => {
    const state = createPlaySessionState();
    resetPlaySessionState(state, 'new_world');
    expect(evaluateStarterChecklist(state.starterChecklist).shouldShow).toBe(true);

    resetPlaySessionState(state, 'showcase');
    expect(evaluateStarterChecklist(state.starterChecklist).shouldShow).toBe(false);

    resetPlaySessionState(state, 'genesis');
    expect(evaluateStarterChecklist(state.starterChecklist).shouldShow).toBe(false);
  });
});
