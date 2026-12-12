import { describe, it, expect } from 'vitest';
import {
  GRADUATION_TOAST_TEXT,
  STEP_PLAIN_GUIDE,
  createStarterChecklistState,
  evaluateStarterChecklist,
  formatRecipeBenefitPlain,
  getGenesisStepPlainGuide,
  markStarterAction,
  translateMetricsToPlainStatus,
} from '../src/data/OnboardingGuide';

describe('OnboardingGuide', () => {
  it('provides complete 7-step plain guide with grouped options for step 1 and step 5', () => {
    expect(STEP_PLAIN_GUIDE).toHaveLength(7);

    for (let s = 1; s <= 7; s++) {
      const guide = getGenesisStepPlainGuide(s);
      expect(guide.step).toBe(s);
      expect(guide.title.length).toBeGreaterThan(0);
      expect(guide.plainSubtitle.length).toBeGreaterThan(0);
      expect(guide.gestureHint.indexOf('👇')).toBe(0);
      expect(guide.optionGroups.length).toBeGreaterThanOrEqual(2);
      // Zero engineering jargon in plain subtitle
      expect(guide.plainSubtitle).not.toContain('moldRisk');
      expect(guide.plainSubtitle).not.toContain('pH');
    }

    const step1 = getGenesisStepPlainGuide(1);
    expect(step1.optionGroups[0].label).toBe('① 挑一个玻璃缸');
    expect(step1.optionGroups[1].label).toBe('② 选桌面展台风格');

    const step5 = getGenesisStepPlainGuide(5);
    expect(step5.optionGroups[0].label).toBe('① 选注入什么样的水');
    expect(step5.optionGroups[1].label).toBe('② 长按注水并调水流');

    // Out-of-bounds clamping
    expect(getGenesisStepPlainGuide(0).step).toBe(1);
    expect(getGenesisStepPlainGuide(99).step).toBe(7);
  });

  it('formats recipe benefit diffs into plain Chinese phrases', () => {
    expect(formatRecipeBenefitPlain('moldRisk -30%')).toContain('更透气不易发闷');
    expect(formatRecipeBenefitPlain('tannin clarity improved')).toContain('水质更清澈透亮');
    expect(formatRecipeBenefitPlain('soft flow for shrimp')).toContain('水流更柔和适合小鱼小虾');
  });

  it('translates water and air metrics into jargon-free status text', () => {
    const clear = translateMetricsToPlainStatus({
      clarityPct: 95,
      humidityPct: 76,
      dissolvedO2: 7.4,
      tempC: 24,
      nh3: 0.02,
      nitrite: 0.01,
    });
    expect(clear.waterClarityText).toBe('水体晶澈');
    expect(clear.airComfortText).toBe('舒适透气');
    expect(clear.comfortLabel).toBe('生灵惬意');
    expect(clear.needsCareHint).toBeNull();

    const foggy = translateMetricsToPlainStatus({
      fogPct: 45,
      humidityPct: 94,
    });
    expect(foggy.waterClarityText).toBe('略微发雾');
    expect(foggy.airComfortText).toBe('略显憋闷');
    expect(foggy.comfortLabel).toBe('需要留心');
    expect(foggy.needsCareHint).not.toBeNull();

    const green = translateMetricsToPlainStatus({
      greenWater: 0.5,
      humidityPct: 48,
      nh3: 0.5,
    });
    expect(green.waterClarityText).toBe('水色泛绿');
    expect(green.airComfortText).toBe('空气偏干');
    expect(green.comfortLabel).toBe('亟待照料');
    expect(green.needsCareHint).not.toContain('NH');
    expect(green.needsCareHint).not.toContain('DO');
  });

  it('tracks the 3-step starter checklist and emits progressive graduation toast', () => {
    let state = createStarterChecklistState();
    let evalRes = evaluateStarterChecklist(state);
    expect(evalRes.completedCount).toBe(0);
    expect(evalRes.isComplete).toBe(false);
    expect(evalRes.shouldShow).toBe(true);
    expect(evalRes.graduationToast).toBeNull();

    state = markStarterAction(state, 'tap_critter');
    state = markStarterAction(state, 'feed');
    evalRes = evaluateStarterChecklist(state);
    expect(evalRes.completedCount).toBe(2);
    expect(evalRes.shouldShow).toBe(true);

    state = markStarterAction(state, 'mist');
    evalRes = evaluateStarterChecklist(state);
    expect(evalRes.completedCount).toBe(3);
    expect(evalRes.isComplete).toBe(true);
    expect(evalRes.shouldShow).toBe(false);
    expect(evalRes.graduationToast).toBe(GRADUATION_TOAST_TEXT);
    expect(evalRes.graduationToast).toContain('剪枝扦插');
    expect(evalRes.graduationToast).toContain('生态透视镜');
    expect(evalRes.graduationToast).not.toContain('已掌握全部秘诀');

    const dismissed = markStarterAction(createStarterChecklistState(), 'dismiss');
    expect(evaluateStarterChecklist(dismissed).shouldShow).toBe(false);

    const returningSave = createStarterChecklistState(true);
    expect(evaluateStarterChecklist(returningSave).shouldShow).toBe(false);
  });
});
