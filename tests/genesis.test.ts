import { describe, expect, it } from 'vitest';
import { CyclingEngine } from '../src/genesis/CyclingEngine';
import { GenesisController, SHOWCASE_DURATION, TIMELAPSE_DURATION } from '../src/genesis/GenesisController';
import {
  computeBaseHumidity,
  computeDrainageThinZones,
  computeRecipeChemistrySummary,
  computeSculptedSandProfile,
  createDefaultEmptyRecipe,
  getRecipeWaterY,
} from '../src/pixel/WorldRecipe';
import { TANK_BOTTOM_Y, WATER_Y } from '../src/pixel/palette';

describe('WorldRecipe chemistry & sculpted substrate', () => {
  it('binds coral gravel, azalea bogwood, carbon filter, and deep stream geometry cleanly', () => {
    const base = createDefaultEmptyRecipe('黑水测试');
    const woodSummary = computeRecipeChemistrySummary(base);
    expect(woodSummary.waterY).toBe(WATER_Y);
    expect(woodSummary.tanninStrength).toBeGreaterThan(0.6);
    expect(woodSummary.biofilmRisk).toBeGreaterThan(0.5);

    const carbonCopy = { ...base, activatedCarbon: true };
    const carbonSummary = computeRecipeChemistrySummary(carbonCopy);
    expect(carbonSummary.tanninStrength).toBeLessThan(woodSummary.tanninStrength * 0.6);

    const alkaliTank = {
      ...base,
      enclosure: 'deep_stream' as const,
      drainage: 'coral_gravel' as const,
      substrate: 'river_sand' as const,
      hardscape: 'seiryu_cliff' as const,
      waterSource: 'spring_mineral' as const,
    };
    const alkaliSummary = computeRecipeChemistrySummary(alkaliTank);
    expect(getRecipeWaterY(alkaliTank.enclosure)).toBe(198);
    expect(alkaliSummary.targetPh).toBeGreaterThan(7.8);
  });

  it('produces smooth bounded sculpted sand profiles without NaN', () => {
    const offsets = new Array(16).fill(0);
    offsets[3] = 16;
    offsets[10] = -16;
    const sand = computeSculptedSandProfile(offsets, 212);
    expect(sand.length).toBe(640);
    for (let x = 0; x < sand.length; x++) {
      expect(Number.isFinite(sand[x])).toBe(true);
      expect(sand[x]).toBeGreaterThanOrEqual(248);
      expect(sand[x]).toBeLessThanOrEqual(TANK_BOTTOM_Y - 26);
    }
  });
});

describe('GenesisController 26s showcase & 7-step build flow', () => {
  it('choreographs the 26s showcase and reveals CTA only in the final 5 seconds', () => {
    const gc = new GenesisController();
    gc.startShowcase();

    let cuesSeen: string[] = [];
    // Advance to t = 10s (Act II daylight showcase)
    for (let i = 0; i < 200; i++) {
      const snap = gc.stepShowcase(0.05, 0.72);
      cuesSeen = cuesSeen.concat(snap.cuesToFire);
    }
    const snap10 = gc.stepShowcase(0.01, 0.72);
    expect(snap10.lighting).toBe('day');
    expect(snap10.ctaOpacity).toBe(0);
    expect(snap10.actCaption.length).toBeGreaterThan(2);
    expect(cuesSeen).toContain('pearling');
    expect(cuesSeen).toContain('mist');
    expect(cuesSeen).toContain('hunt');

    // Advance to t ~ 18s (Act III bioluminescent night, CTA still 0)
    for (let i = 0; i < 160; i++) {
      const snap = gc.stepShowcase(0.05, 0.72);
      cuesSeen = cuesSeen.concat(snap.cuesToFire);
    }
    const snap18 = gc.stepShowcase(0.01, 0.72);
    expect(snap18.lighting).toBe('night');
    expect(snap18.ctaOpacity).toBe(0);
    expect(cuesSeen).toContain('fireflies');

    // Advance into final 5s fade-in window (t ~ 23.2s)
    for (let i = 0; i < 104; i++) gc.stepShowcase(0.05, 0.72);
    const snap23 = gc.stepShowcase(0.01, 0.72);
    expect(snap23.ctaOpacity).toBeGreaterThan(0);
    expect(snap23.ctaOpacity).toBeLessThan(1);

    // Reach >= 26s finale
    for (let i = 0; i < 60; i++) gc.stepShowcase(0.05, 0.72);
    const snapEnd = gc.stepShowcase(0.01, 0.72);
    expect(snapEnd.elapsed).toBeGreaterThanOrEqual(SHOWCASE_DURATION);
    expect(snapEnd.ctaOpacity).toBe(1);
  });

  it('walks through all 7 interactive Genesis steps and completes cycling timelapse', () => {
    const gc = new GenesisController();
    gc.beginTransitionToGenesis();
    let swapped = false;
    for (let i = 0; i < 25; i++) {
      const res = gc.stepTransition(0.05);
      if (res.shouldSwapToEmpty) swapped = true;
    }
    expect(swapped).toBe(true);
    expect(gc.phase).toBe('genesis');
    expect(gc.stepIndex).toBe(1);

    // Step 1 -> Step 2 (drainage)
    gc.setEnclosure('semi_closed');
    gc.setBackdropMood('azure_cavern');
    expect(gc.recipe.backdropMood).toBe('azure_cavern');
    gc.goNextStep();
    expect(gc.stepIndex).toBe(2);
    for (let i = 0; i < 6; i++) gc.pourDrainageAt(260 + i * 20);
    expect(computeDrainageThinZones(gc.recipe.drainageProfile)).toBeGreaterThan(0);
    gc.fillDrainageAll();
    expect(gc.drainageFill).toBeGreaterThan(0.9);
    expect(computeDrainageThinZones(gc.recipe.drainageProfile)).toBe(0);

    // Step 3 waits for substrate selection, triggers reveal animation, then sculpt + flatten reset
    gc.goNextStep();
    expect(gc.stepIndex).toBe(3);
    expect(gc.getBuildStage()).toBe('drainage');
    gc.setSubstrate('aquasoil');
    expect(gc.getBuildStage()).toBe('substrate');
    expect(gc.getRevealMetrics().substrateAlpha).toBeLessThan(1);
    expect(gc.substrateFill).toBe(1);
    gc.sculptTerrainAt(320, 310, -14);
    expect(gc.recipe.sculptOffsets.some((v) => v < -4)).toBe(true);
    gc.flattenSubstrate();
    expect(gc.recipe.sculptOffsets.every((v) => v === 0)).toBe(true);
    expect(gc.substrateFill).toBe(1);
    expect(gc.needsRebake).toBe(true);

    // Step 4 waits for hardscape selection & auto-matches backdropMood -> Step 5 (hold valve water fill)
    gc.goNextStep();
    expect(gc.stepIndex).toBe(4);
    expect(gc.getBuildStage()).toBe('substrate');
    gc.setHardscape('lava_cavern');
    expect(gc.recipe.backdropMood).toBe('starlight_grotto');
    gc.setHardscape('azalea_wood');
    expect(gc.recipe.backdropMood).toBe('emerald_mist');
    gc.setHardscape('seiryu_cliff');
    expect(gc.recipe.backdropMood).toBe('azure_cavern');
    expect(gc.getBuildStage()).toBe('hardscape');
    expect(gc.getRevealMetrics().hardscapeDropOffsetY).toBeLessThan(0);
    gc.setFocalFeature('grotto_pool');
    expect(gc.recipe.focalFeature).toBe('grotto_pool');
    gc.goNextStep();
    expect(gc.stepIndex).toBe(5);
    gc.setFillingWater(true);
    for (let i = 0; i < 65; i++) gc.step(0.05);
    expect(gc.waterFillLevel).toBeCloseTo(1, 2);

    // Step 6 starts blank (player agency + max 4 curated cap) -> Step 7 (Interactive Nitrogen Cycle)
    gc.goNextStep();
    expect(gc.stepIndex).toBe(6);
    expect(gc.recipe.starterFlora).toHaveLength(0);
    expect(gc.recipe.microbePioneers).toHaveLength(0);
    expect(gc.getChemistry().warnings.some((w) => w.indexOf('硝化菌') !== -1)).toBe(true);

    expect(gc.toggleStarterFlora('rotala', true)).toBe('added');
    expect(gc.toggleStarterFlora('anubias', true)).toBe('added');
    expect(gc.toggleStarterFlora('bromeliad', true)).toBe('added');
    expect(gc.toggleStarterFlora('orchid', true)).toBe('added');
    expect(gc.toggleStarterFlora('pitcher', true)).toBe('full');
    expect(gc.recipe.starterFlora).toHaveLength(4);
    expect(gc.toggleMicrobePioneer('nitrifier')).toBe(true);
    expect(gc.getChemistry().warnings.some((w) => w.indexOf('硝化菌') !== -1)).toBe(false);

    gc.goNextStep();
    expect(gc.stepIndex).toBe(7);
    const earlyTel = gc.getTimelapseTelemetry();
    expect(earlyTel.bloom).toBeGreaterThan(0.1);

    gc.setCyclingTimeScale(60);
    gc.applyCyclingNitrifier();
    for (let i = 0; i < 200; i++) gc.step(0.05);
    const doneTel = gc.getTimelapseTelemetry();
    expect(gc.timelapseDone).toBe(true);
    expect(gc.timelapseDay).toBeGreaterThanOrEqual(7);
    expect(doneTel.bloom).toBeLessThan(0.16);
    expect(TIMELAPSE_DURATION).toBe(5);

    const finalRecipe = gc.completeGenesis();
    expect(gc.phase).toBe('play');
    expect(finalRecipe.name).toBe('青苔秘境 #01');
  });
});

describe('CyclingEngine 14-day nitrogen cycle & Creator interventions', () => {
  it('progresses through NH3 -> NO2- -> NO3- convergence under 60x time dial', () => {
    const engine = new CyclingEngine(createDefaultEmptyRecipe('养水测试'));
    engine.setTimeScale(60);

    let peakNh3 = 0;
    let peakNo2 = 0;
    for (let i = 0; i < 220; i++) {
      engine.step(0.05, []);
      peakNh3 = Math.max(peakNh3, engine.ammonia);
      peakNo2 = Math.max(peakNo2, engine.nitrite);
    }
    const snap = engine.getSnapshot();
    expect(peakNh3).toBeGreaterThan(0.5);
    expect(peakNo2).toBeGreaterThan(0.35);
    expect(snap.isCycled).toBe(true);
    expect(snap.ammonia).toBeLessThanOrEqual(0.16);
    expect(snap.nitrite).toBeLessThanOrEqual(0.18);
    expect(snap.bloom).toBeLessThan(0.16);
    expect(snap.history.length).toBeGreaterThanOrEqual(10);
  });

  it('responds accurately to nitrifier dosing, 25% water change, shrimp/snail grazing, aeration, light dim, and toxic stress', () => {
    const recipe = createDefaultEmptyRecipe('干预测试');
    recipe.microbePioneers = [];
    const engine = new CyclingEngine(recipe);
    engine.setTimeScale(60);

    // Advance into toxic peak without nitrifier boost
    for (let i = 0; i < 55; i++) engine.step(0.05, []);
    const beforeWc = engine.getSnapshot();
    expect(beforeWc.ammonia + beforeWc.nitrite).toBeGreaterThan(0.6);

    // Premature tetra stocking during toxic peak triggers stress & warning
    engine.step(0.05, ['tetra']);
    expect(engine.getSnapshot().prematureWarning).not.toBeNull();
    expect(engine.getSnapshot().stressLevel).toBeGreaterThan(0.2);

    // 25% water change sharply lowers NH3, NO2-, bloom, and tannin
    const wcRes = engine.waterChange25();
    expect(wcRes.ok).toBe(true);
    const afterWc = engine.getSnapshot();
    expect(afterWc.ammonia).toBeLessThan(beforeWc.ammonia * 0.85);
    expect(afterWc.bloom).toBeLessThan(beforeWc.bloom);
    expect(afterWc.tannin).toBeLessThan(beforeWc.tannin);

    // Dosing nitrifier + boosting aeration accelerates bacteria & dissolved O2
    const aobBefore = engine.aob;
    const o2Before = engine.dissolvedO2;
    expect(engine.doseNitrifier().ok).toBe(true);
    expect(engine.aob).toBeGreaterThan(aobBefore);
    expect(engine.toggleAerationBoost()).toBe(true);
    expect(engine.toggleLightDim()).toBe(true);

    // Deploy shrimp/snail cleanup crew to graze white wood biofilm & brown algae
    engine.biofilm = 0.65;
    engine.brownAlgae = 0.45;
    engine.deployCleanupCrew();
    for (let i = 0; i < 60; i++) engine.step(0.05, ['shrimp', 'snail']);
    const grazed = engine.getSnapshot();
    expect(grazed.biofilm).toBeLessThan(0.35);
    expect(grazed.brownAlgae).toBeLessThan(0.25);
    expect(grazed.dissolvedO2).toBeGreaterThan(o2Before);
  });

  it('wires bioBonus, algaeRisk, moldRisk, baseHumidity, thin drainage, and mossCoverage', () => {
    expect(computeBaseHumidity({ enclosure: 'open', lidOpenPct: 50 })).toBe(62);
    expect(computeBaseHumidity({ enclosure: 'deep_stream', lidOpenPct: 50 })).toBe(76);
    expect(computeBaseHumidity({ enclosure: 'semi_closed', lidOpenPct: 0 })).toBe(88);
    expect(computeBaseHumidity({ enclosure: 'semi_closed', lidOpenPct: 100 })).toBe(58);

    // 1. bioBonus accelerates NOB colonization
    const fastRecipe = createDefaultEmptyRecipe('轻石挂菌');
    fastRecipe.drainage = 'volcanic_pumice';
    fastRecipe.hardscape = 'lava_cavern';
    const slowRecipe = createDefaultEmptyRecipe('陶粒对比');
    slowRecipe.drainage = 'ceramsite';
    slowRecipe.hardscape = 'seiryu_cliff';
    const fastEng = new CyclingEngine(fastRecipe);
    const slowEng = new CyclingEngine(slowRecipe);
    fastEng.setTimeScale(60);
    slowEng.setTimeScale(60);
    for (let i = 0; i < 70; i++) {
      fastEng.step(0.05, []);
      slowEng.step(0.05, []);
    }
    expect(fastEng.nob).toBeGreaterThan(slowEng.nob);

    // 2. algaeRisk: aquasoil grows more brown algae than river_sand
    const soilRecipe = createDefaultEmptyRecipe('黑土生藻');
    soilRecipe.substrate = 'aquasoil';
    const sandRecipe = createDefaultEmptyRecipe('溪沙净水');
    sandRecipe.substrate = 'river_sand';
    const soilEng = new CyclingEngine(soilRecipe);
    const sandEng = new CyclingEngine(sandRecipe);
    soilEng.setTimeScale(60);
    sandEng.setTimeScale(60);
    for (let i = 0; i < 90; i++) {
      soilEng.step(0.05, []);
      sandEng.step(0.05, []);
    }
    expect(soilEng.brownAlgae).toBeGreaterThan(sandEng.brownAlgae);

    // 3. moldRisk: closed high-humidity tank without springtails grows whiteMold
    const moldRecipe = createDefaultEmptyRecipe('闷缸白霉');
    moldRecipe.enclosure = 'semi_closed';
    moldRecipe.lidOpenPct = 0;
    moldRecipe.microbePioneers = ['nitrifier'];
    const safeMoldRecipe = { ...moldRecipe, microbePioneers: ['nitrifier' as const, 'springtail' as const] };
    const moldEng = new CyclingEngine(moldRecipe);
    const safeMoldEng = new CyclingEngine(safeMoldRecipe);
    moldEng.setTimeScale(60);
    safeMoldEng.setTimeScale(60);
    for (let i = 0; i < 90; i++) {
      moldEng.step(0.05, []);
      safeMoldEng.step(0.05, []);
    }
    expect(moldEng.whiteMold).toBeGreaterThan(0.15);
    expect(safeMoldEng.whiteMold).toBeLessThan(0.05);

    // 4. thin drainage & mossCoverage causal notes
    const thinRecipe = createDefaultEmptyRecipe('薄排水与苔藓');
    thinRecipe.drainageProfile = [0.2, 0.2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
    const thinEng = new CyclingEngine(thinRecipe);
    thinEng.reset(thinRecipe, 0.8);
    const thinSnap = thinEng.getSnapshot();
    expect(thinSnap.anaerobicZones).toBe(2);
    expect(thinSnap.causalNotes.some((n) => n.indexOf('厌氧黑斑') !== -1)).toBe(true);
    expect(thinSnap.causalNotes.some((n) => n.indexOf('苔藓') !== -1)).toBe(true);
  });
});
