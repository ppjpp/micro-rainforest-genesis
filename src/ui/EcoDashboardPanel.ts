import {
  buildEcoDashboardModel,
  type EcoDashboardActionTarget,
  type EcoDashboardMode,
  type EcoLensMode,
  type EcoLensSnapshot,
} from '../engine/EcoLensOverlay';

export interface EcoDashboardCallbacks {
  onSwitchMode: (mode: EcoLensMode) => void;
  onAction: (target: EcoDashboardActionTarget) => void;
}

/**
 * Renders the Panorama-Desktop Professional Ecological Telemetry Dashboard
 * strictly in the open wall space ABOVE the docked overview tank (zero tank overlap).
 */
export function createEcoDashboardPanel(
  snapshot: EcoLensSnapshot,
  mode: EcoDashboardMode,
  callbacks: EcoDashboardCallbacks
): HTMLElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }

  const model = buildEcoDashboardModel(snapshot, mode);

  const panel = document.createElement('div');
  panel.id = 'eco-pro-dashboard';
  panel.className = 'eco-dash-panel hud-interactive';

  // Top Header: Mode switcher tabs + close button
  const head = document.createElement('div');
  head.className = 'eco-dash-head';

  const tabs = document.createElement('div');
  tabs.className = 'eco-dash-tabs';

  const tabSpecs: Array<{ id: EcoLensMode; label: string }> = [
    { id: 'nitrogen', label: '💧 净水养分' },
    { id: 'microclimate', label: '🌫️ 湿气溶氧' },
    { id: 'shelter', label: '🐾 标牌' },
  ];
  for (let i = 0; i < tabSpecs.length; i++) {
    const t = tabSpecs[i];
    const btn = document.createElement('button');
    btn.id = `btn-ecolens-${t.id}`;
    btn.type = 'button';
    btn.className = `eco-dash-tab${t.id === mode ? ' active' : ''}`;
    btn.textContent = t.label;
    btn.addEventListener('click', () => callbacks.onSwitchMode(t.id));
    tabs.appendChild(btn);
  }

  const closeBtn = document.createElement('button');
  closeBtn.id = 'btn-ecolens-off';
  closeBtn.type = 'button';
  closeBtn.className = 'eco-dash-close';
  closeBtn.textContent = '收起';
  closeBtn.addEventListener('click', () => callbacks.onSwitchMode('off'));

  head.appendChild(tabs);
  head.appendChild(closeBtn);
  panel.appendChild(head);

  // Metric Cards Grid (3-column for Nitrogen Cycle, 2x2 for Microclimate)
  const grid = document.createElement('div');
  grid.className = mode === 'nitrogen' ? 'eco-dash-grid eco-dash-grid--3' : 'eco-dash-grid eco-dash-grid--2';

  for (let i = 0; i < model.cards.length; i++) {
    const c = model.cards[i];
    const card = document.createElement('div');
    card.className = `eco-dash-card grade-${c.grade}`;

    const top = document.createElement('div');
    top.className = 'eco-dash-card-top';
    const titleEl = document.createElement('span');
    titleEl.className = 'eco-dash-card-title';
    titleEl.textContent = c.title;
    const dot = document.createElement('span');
    dot.className = `eco-dash-dot grade-${c.grade}`;
    top.appendChild(titleEl);
    top.appendChild(dot);

    const valEl = document.createElement('div');
    valEl.className = 'eco-dash-card-val';
    valEl.textContent = c.value;

    card.appendChild(top);
    card.appendChild(valEl);

    if (c.meterPct !== undefined) {
      const track = document.createElement('div');
      track.className = 'eco-dash-meter';
      if (c.sweetMinPct !== undefined && c.sweetMaxPct !== undefined) {
        const sweet = document.createElement('div');
        sweet.className = 'eco-dash-sweet';
        sweet.style.left = `${c.sweetMinPct}%`;
        sweet.style.width = `${Math.max(4, c.sweetMaxPct - c.sweetMinPct)}%`;
        track.appendChild(sweet);
      }
      const fill = document.createElement('div');
      fill.className = `eco-dash-fill grade-${c.grade}`;
      fill.style.width = `${c.meterPct}%`;
      track.appendChild(fill);
      card.appendChild(track);
    }

    const subEl = document.createElement('div');
    subEl.className = 'eco-dash-card-sub';
    subEl.textContent = c.sub;
    card.appendChild(subEl);

    grid.appendChild(card);
  }
  panel.appendChild(grid);

  // Bottom 1-line Causal Verdict + Optional Quick Action
  const foot = document.createElement('div');
  foot.className = `eco-dash-foot grade-${model.verdictGrade}`;

  const verdictEl = document.createElement('span');
  verdictEl.className = 'eco-dash-verdict';
  verdictEl.textContent = model.verdict;
  foot.appendChild(verdictEl);

  if (model.actionLabel && model.actionTarget) {
    const actBtn = document.createElement('button');
    actBtn.id = 'btn-eco-dash-action';
    actBtn.type = 'button';
    actBtn.className = 'eco-dash-action';
    actBtn.textContent = model.actionLabel;
    const target = model.actionTarget;
    actBtn.addEventListener('click', () => callbacks.onAction(target));
    foot.appendChild(actBtn);
  }

  panel.appendChild(foot);
  return panel;
}
