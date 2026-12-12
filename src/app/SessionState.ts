import { createCareMomentumState, type CareMomentumState } from '../engine/CareMomentum';
import { createCarryingCapacityState, type CarryingCapacityState } from '../engine/CarryingCapacity';
import { createSpeciesEcologyState, type SpeciesEcologyState } from '../engine/SpeciesEcology';
import { createCutsceneDirectorState, type CutsceneDirectorState } from '../engine/CutsceneDirector';
import type { EcoLensMode } from '../engine/EcoLensOverlay';
import { createInitialDramaState, type MicroDramaState } from '../engine/MicroDramaEngine';
import { createInitialMicroEventState, type MicroEventState } from '../engine/MicroEventEngine';
import type { OfflineDigestReport } from '../engine/OfflineGrowthEngine';
import { createSignatureActionState, type SignatureActionState } from '../engine/SignatureActionEngine';
import { createStarterChecklistState, type StarterChecklistState } from '../data/OnboardingGuide';
import type { CameraPreset } from '../pixel/HD2DRenderer';
import type { LightingPreset } from '../pixel/palette';
import type { StarterFaunaId, StarterFloraId } from '../pixel/WorldRecipe';

export type SessionTransitionMode = 'new_world' | 'load_slot' | 'showcase' | 'genesis';

export interface ActiveInspectCardState {
  targetId: string;
  title: string;
  subtitle: string;
  badge?: string;
  careTip: string;
  roleLine?: string;
  satietyPct?: number;
  heroUid?: string;
  isMutated?: boolean;
  mutationTag?: string;
  /** Default false: compact single-row bar; tap card to expand full details */
  expanded?: boolean;
}

export interface PlaySessionState {
  // Modals, drawers & overlays
  pureObserve: boolean;
  worldMenuOpen: boolean;
  audioModalOpen: boolean;
  wondersModalOpen: boolean;
  eqModalOpen: boolean;
  supplyModalOpen: boolean;
  backwallModalOpen: boolean;
  ccModalOpen: boolean;
  returnToCcOnSubModalClose: boolean;
  goldenFrogWishModalOpen: boolean;
  postcardDataUrl: string | null;

  // Camera memory & lens/planting modes
  prevCamPresetBeforeCc: CameraPreset | null;
  camPresetChangedInCc: boolean;
  ecoLensMode: EcoLensMode;
  prevCamPresetBeforeLens: CameraPreset | null;
  wallPlantingMode: boolean;

  // Genesis transient selections
  step7TrialLight: LightingPreset | null;
  activeStep6Seedling: StarterFloraId | null;
  step7LabOpen: boolean;
  step7ActiveFaunaBrush: StarterFaunaId | null;
  step7Act1Done: boolean;
  step7Act2Done: boolean;
  step7LastRenderedAct: number;

  // Inspection & onboarding
  activeInspectCard: ActiveInspectCardState | null;
  starterChecklist: StarterChecklistState;

  // Pacing, wonders, cutscenes & micro-events
  playElapsedSec: number;
  lastWonderUnlockDay: number;
  unseenWondersCount: number;
  lastPlayWaterChangeAt: number;
  playMossStrokes: number;
  playMossTended: boolean;
  hadSevereCrisis: boolean;
  sweetSpotStreakDays: number;
  microDramaState: MicroDramaState;
  cutsceneState: CutsceneDirectorState;
  signatureActionState: SignatureActionState;
  carryingState: CarryingCapacityState;
  speciesEcoState: SpeciesEcologyState;
  careMomentumState: CareMomentumState;
  statefulNo3: number;
  microEventState: MicroEventState;
  pendingOfflineReportForNote: OfflineDigestReport | null;
}

export interface ResetSessionOptions {
  nextMicroEventDay?: number;
  dramaSeedSec?: number;
}

export function createPlaySessionState(): PlaySessionState {
  return {
    pureObserve: false,
    worldMenuOpen: false,
    audioModalOpen: false,
    wondersModalOpen: false,
    eqModalOpen: false,
    supplyModalOpen: false,
    backwallModalOpen: false,
    ccModalOpen: false,
    returnToCcOnSubModalClose: false,
    goldenFrogWishModalOpen: false,
    postcardDataUrl: null,
    prevCamPresetBeforeCc: null,
    camPresetChangedInCc: false,
    ecoLensMode: 'off',
    prevCamPresetBeforeLens: null,
    wallPlantingMode: false,
    step7TrialLight: null,
    activeStep6Seedling: null,
    step7LabOpen: false,
    step7ActiveFaunaBrush: null,
    step7Act1Done: false,
    step7Act2Done: false,
    step7LastRenderedAct: 1,
    activeInspectCard: null,
    starterChecklist: createStarterChecklistState(false),
    playElapsedSec: 0,
    lastWonderUnlockDay: 0,
    unseenWondersCount: 0,
    lastPlayWaterChangeAt: 0,
    playMossStrokes: 0,
    playMossTended: false,
    hadSevereCrisis: false,
    sweetSpotStreakDays: 0,
    microDramaState: createInitialDramaState(16),
    cutsceneState: createCutsceneDirectorState(),
    signatureActionState: createSignatureActionState(),
    carryingState: createCarryingCapacityState(),
    speciesEcoState: createSpeciesEcologyState(),
    careMomentumState: createCareMomentumState(),
    statefulNo3: 8,
    microEventState: createInitialMicroEventState(1.0),
    pendingOfflineReportForNote: null,
  };
}

/**
 * Single authoritative reset function shared by launchPlayWorld, loadPlaySlot,
 * swapToShowcaseWorld, and swapToEmptyGenesisTank to prevent cross-slot state leaks.
 */
export function resetPlaySessionState(
  state: PlaySessionState,
  mode: SessionTransitionMode,
  options: ResetSessionOptions = {}
): PlaySessionState {
  const nextEventDay = options.nextMicroEventDay ?? 1.0;
  const dramaSeedSec = options.dramaSeedSec ?? 16;

  state.pureObserve = false;
  state.worldMenuOpen = false;
  state.audioModalOpen = false;
  state.wondersModalOpen = false;
  state.eqModalOpen = false;
  state.supplyModalOpen = false;
  state.backwallModalOpen = false;
  state.ccModalOpen = false;
  state.returnToCcOnSubModalClose = false;
  state.goldenFrogWishModalOpen = false;
  state.postcardDataUrl = null;

  state.prevCamPresetBeforeCc = null;
  state.camPresetChangedInCc = false;
  state.ecoLensMode = 'off';
  state.prevCamPresetBeforeLens = null;
  state.wallPlantingMode = false;

  state.step7TrialLight = null;
  state.activeStep6Seedling = null;
  state.step7LabOpen = false;
  state.step7ActiveFaunaBrush = null;
  state.step7Act1Done = false;
  state.step7Act2Done = false;
  state.step7LastRenderedAct = 1;

  state.activeInspectCard = null;
  state.starterChecklist = createStarterChecklistState(mode !== 'new_world');

  state.playElapsedSec = 0;
  state.lastWonderUnlockDay = 0;
  state.unseenWondersCount = 0;
  state.lastPlayWaterChangeAt = 0;
  state.playMossStrokes = 0;
  state.playMossTended = false;
  state.hadSevereCrisis = false;
  state.sweetSpotStreakDays = 0;

  state.microDramaState = createInitialDramaState(dramaSeedSec);
  state.cutsceneState = createCutsceneDirectorState();
  state.signatureActionState = createSignatureActionState();
  state.carryingState = createCarryingCapacityState();
  state.speciesEcoState = createSpeciesEcologyState();
  state.careMomentumState = createCareMomentumState();
  state.statefulNo3 = 8;
  state.microEventState = createInitialMicroEventState(nextEventDay);
  state.pendingOfflineReportForNote = null;

  return state;
}
