// 清配料 · 手机端双模式 PWA 控制器（扫配料表 + 拍正餐热量 + 今日三餐累计 + 公网直连视觉 API）
import { PROFILES, DEMO_SAMPLES, evaluateSnack } from './shared/gb2760-engine.mjs?v=6';
import { OIL_LEVELS, PORTION_RATIOS, MEAL_DEMO_SAMPLES, parseMealFromText, evaluateMeal } from './shared/meal-engine.mjs?v=6';
import {
  PROVIDER_PRESETS,
  VISION_EXTRACTION_PROMPT,
  MEAL_VISION_PROMPT,
  parseNutritionFromText,
  callVisionModel,
  testVisionConnection
} from './shared/vision-client.mjs?v=6';

const STORAGE_KEY_SETTINGS = 'clean_label_api_settings_v1';
const STORAGE_KEY_HISTORY = 'clean_label_scan_history_v1';
const STORAGE_KEY_DAILY = 'clean_label_daily_meals_v1';

function getTodayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    return raw ? JSON.parse(raw) : { providerId: 'siliconflow', apiKey: '', baseUrl: '', model: '' };
  } catch {
    return { providerId: 'siliconflow', apiKey: '', baseUrl: '', model: '' };
  }
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function loadDailyData() {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DAILY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && parsed.dateKey === today) {
      return {
        dateKey: today,
        targetKcal: Number(parsed.targetKcal) || 1800,
        logs: Array.isArray(parsed.logs) ? parsed.logs : []
      };
    }
    return {
      dateKey: today,
      targetKcal: (parsed && Number(parsed.targetKcal)) || 1800,
      logs: []
    };
  } catch {
    return { dateKey: today, targetKcal: 1800, logs: [] };
  }
}

const state = {
  activeTab: 'snack', // 'snack' | 'meal'
  profileId: 'general',
  providers: Object.values(PROVIDER_PRESETS),
  hasLocalBackend: false,
  hasServerKey: false,
  settings: loadSettings(),
  // 零食配料模式状态
  currentSource: null,
  currentReport: null,
  currentImageDataUrl: '',
  history: loadHistory(),
  // 正餐热量模式状态
  mealOilLevel: 'normal',
  mealPortionRatio: 1,
  currentMealSource: null,
  currentMealReport: null,
  currentMealImageDataUrl: '',
  daily: loadDailyData()
};

// DOM 引用
const els = {
  topbar: document.getElementById('topbar'),
  tabSnack: document.getElementById('tabSnack'),
  tabMeal: document.getElementById('tabMeal'),
  panelSnack: document.getElementById('panelSnack'),
  panelMeal: document.getElementById('panelMeal'),
  // 零食配料 DOM
  profileGroup: document.getElementById('profileGroup'),
  profileFocusText: document.getElementById('profileFocusText'),
  cameraInput: document.getElementById('cameraInput'),
  galleryInput: document.getElementById('galleryInput'),
  toggleTextModeBtn: document.getElementById('toggleTextModeBtn'),
  pastePanel: document.getElementById('pastePanel'),
  pasteProductName: document.getElementById('pasteProductName'),
  pasteFrontClaim: document.getElementById('pasteFrontClaim'),
  pasteIngredients: document.getElementById('pasteIngredients'),
  pasteNutrition: document.getElementById('pasteNutrition'),
  statusBanner: document.getElementById('statusBanner'),
  sampleList: document.getElementById('sampleList'),
  reportSection: document.getElementById('reportSection'),
  reportSheet: document.getElementById('reportSheet'),
  reportProductName: document.getElementById('reportProductName'),
  reportMeta: document.getElementById('reportMeta'),
  reportScore: document.getElementById('reportScore'),
  reportVerdict: document.getElementById('reportVerdict'),
  reportSummary: document.getElementById('reportSummary'),
  capturedPreviewWrap: document.getElementById('capturedPreviewWrap'),
  capturedPreviewImg: document.getElementById('capturedPreviewImg'),
  tricksBlock: document.getElementById('tricksBlock'),
  tricksList: document.getElementById('tricksList'),
  energyCallout: document.getElementById('energyCallout'),
  macroGrid: document.getElementById('macroGrid'),
  risksTitle: document.getElementById('risksTitle'),
  risksList: document.getElementById('risksList'),
  swapList: document.getElementById('swapList'),
  rawIngredientsText: document.getElementById('rawIngredientsText'),
  generatePosterBtn: document.getElementById('generatePosterBtn'),
  historySection: document.getElementById('historySection'),
  historyList: document.getElementById('historyList'),
  clearHistoryBtn: document.getElementById('clearHistoryBtn'),
  // 正餐热量与今日累计 DOM
  dailyBudgetNumbers: document.getElementById('dailyBudgetNumbers'),
  dailyBudgetRemaining: document.getElementById('dailyBudgetRemaining'),
  dailyBudgetFill: document.getElementById('dailyBudgetFill'),
  dailyBudgetMacros: document.getElementById('dailyBudgetMacros'),
  editTargetBtn: document.getElementById('editTargetBtn'),
  targetEditorForm: document.getElementById('targetEditorForm'),
  dailyTargetInput: document.getElementById('dailyTargetInput'),
  todayLogsDetails: document.getElementById('todayLogsDetails'),
  todayLogsSummary: document.getElementById('todayLogsSummary'),
  todayLogsList: document.getElementById('todayLogsList'),
  mealCameraInput: document.getElementById('mealCameraInput'),
  mealGalleryInput: document.getElementById('mealGalleryInput'),
  toggleMealTextBtn: document.getElementById('toggleMealTextBtn'),
  mealTextForm: document.getElementById('mealTextForm'),
  mealTextInput: document.getElementById('mealTextInput'),
  mealStatusBanner: document.getElementById('mealStatusBanner'),
  mealSampleList: document.getElementById('mealSampleList'),
  mealReportSection: document.getElementById('mealReportSection'),
  mealReportSheet: document.getElementById('mealReportSheet'),
  mealReportName: document.getElementById('mealReportName'),
  mealReportMeta: document.getElementById('mealReportMeta'),
  mealTotalKcal: document.getElementById('mealTotalKcal'),
  mealVerdict: document.getElementById('mealVerdict'),
  mealSummary: document.getElementById('mealSummary'),
  mealPreviewWrap: document.getElementById('mealPreviewWrap'),
  mealPreviewImg: document.getElementById('mealPreviewImg'),
  oilLevelGroup: document.getElementById('oilLevelGroup'),
  portionRatioGroup: document.getElementById('portionRatioGroup'),
  barProtein: document.getElementById('barProtein'),
  barCarb: document.getElementById('barCarb'),
  barFat: document.getElementById('barFat'),
  mealMacroGrid: document.getElementById('mealMacroGrid'),
  mealBurnNote: document.getElementById('mealBurnNote'),
  mealDishList: document.getElementById('mealDishList'),
  mealAlertsBlock: document.getElementById('mealAlertsBlock'),
  mealAlertsList: document.getElementById('mealAlertsList'),
  mealTipsList: document.getElementById('mealTipsList'),
  logMealTodayBtn: document.getElementById('logMealTodayBtn'),
  generateMealPosterBtn: document.getElementById('generateMealPosterBtn'),
  // 全局共享弹层与底部
  lanHint: document.getElementById('lanHint'),
  openSettingsBtn: document.getElementById('openSettingsBtn'),
  apiStatusText: document.getElementById('apiStatusText'),
  settingsModal: document.getElementById('settingsModal'),
  closeSettingsBtn: document.getElementById('closeSettingsBtn'),
  settingsForm: document.getElementById('settingsForm'),
  providerSelect: document.getElementById('providerSelect'),
  providerHint: document.getElementById('providerHint'),
  apiKeyInput: document.getElementById('apiKeyInput'),
  modelInput: document.getElementById('modelInput'),
  baseUrlInput: document.getElementById('baseUrlInput'),
  testApiBtn: document.getElementById('testApiBtn'),
  settingsTestBanner: document.getElementById('settingsTestBanner'),
  clearKeyBtn: document.getElementById('clearKeyBtn'),
  posterModal: document.getElementById('posterModal'),
  posterModalTitle: document.getElementById('posterModalTitle'),
  closePosterBtn: document.getElementById('closePosterBtn'),
  posterPreviewImg: document.getElementById('posterPreviewImg'),
  downloadPosterLink: document.getElementById('downloadPosterLink'),
  posterCanvas: document.getElementById('posterCanvas')
};

function saveSettings(next) {
  state.settings = next;
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(next));
  } catch {
    // 忽略隐私模式限制
  }
  updateApiStatusUi();
}

function saveDailyData() {
  state.daily.dateKey = getTodayDateKey();
  try {
    localStorage.setItem(STORAGE_KEY_DAILY, JSON.stringify(state.daily));
  } catch {
    // 忽略隐私模式限制
  }
}

function pushHistory(source, report) {
  const entry = {
    id: `${Date.now()}`,
    timeText: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    source,
    productName: report.productName,
    score: report.score,
    grade: report.grade,
    profileLabel: report.profile.label
  };
  state.history = [entry, ...state.history.filter((h) => h.productName !== report.productName)].slice(0, 8);
  try {
    localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(state.history));
  } catch {
    // 忽略存储限制
  }
  renderHistory();
}

function showBanner(el, message, isError = false) {
  if (!message) {
    el.hidden = true;
    el.textContent = '';
    el.classList.remove('is-error');
    return;
  }
  el.hidden = false;
  el.textContent = message;
  el.classList.toggle('is-error', isError);
}

function updateApiStatusUi() {
  const ready = Boolean(state.settings.apiKey || state.hasServerKey);
  els.openSettingsBtn.classList.toggle('has-key', ready);
  els.apiStatusText.textContent = ready ? '识图已就绪' : '配置识图 Key';
}

// 顶栏双标签切换
function switchTab(nextTab) {
  state.activeTab = nextTab === 'meal' ? 'meal' : 'snack';
  const isSnack = state.activeTab === 'snack';
  els.tabSnack.setAttribute('aria-selected', String(isSnack));
  els.tabMeal.setAttribute('aria-selected', String(!isSnack));
  els.panelSnack.hidden = !isSnack;
  els.panelMeal.hidden = isSnack;
  window.scrollTo({ top: 0, behavior: 'auto' });
}

// ============================================================
// 模块 A：零食配料表逻辑
// ============================================================
function renderProfiles() {
  els.profileGroup.innerHTML = '';
  for (const p of PROFILES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seg-item';
    btn.role = 'radio';
    btn.textContent = p.label;
    btn.setAttribute('aria-checked', String(p.id === state.profileId));
    btn.addEventListener('click', () => {
      state.profileId = p.id;
      renderProfiles();
      renderSamples();
      if (state.currentSource) {
        const nextReport = evaluateSnack(state.currentSource, state.profileId);
        if (state.currentSource.aiSummary) nextReport.aiSummary = state.currentSource.aiSummary;
        renderReport(nextReport, state.currentImageDataUrl, false);
      }
      if (state.currentMealSource) {
        recomputeCurrentMeal(false);
      }
    });
    els.profileGroup.appendChild(btn);
  }
  const active = PROFILES.find((p) => p.id === state.profileId) || PROFILES[0];
  els.profileFocusText.textContent = active.focus;
}

function renderSamples() {
  els.sampleList.innerHTML = '';
  for (const sample of DEMO_SAMPLES) {
    const preview = evaluateSnack(sample, state.profileId);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sample-row';
    if (state.currentSource && state.currentSource.id === sample.id) {
      btn.classList.add('is-active');
    }

    const info = document.createElement('div');
    info.className = 'sample-info';
    const title = document.createElement('p');
    title.className = 'sample-name';
    title.textContent = sample.name;
    const desc = document.createElement('p');
    desc.className = 'sample-desc';
    desc.textContent = `${sample.tag} · ${preview.verdict}`;
    info.append(title, desc);

    const scoreEl = document.createElement('span');
    scoreEl.className = `sample-score-preview grade-${preview.grade}`;
    scoreEl.textContent = `${preview.score}分`;

    btn.append(info, scoreEl);
    btn.addEventListener('click', () => {
      showBanner(els.statusBanner, '');
      state.currentSource = sample;
      state.currentImageDataUrl = '';
      const report = evaluateSnack(sample, state.profileId);
      renderSamples();
      renderReport(report, '', true);
    });
    els.sampleList.appendChild(btn);
  }
}

function renderReport(report, imageDataUrl = '', shouldScroll = true) {
  state.currentReport = report;
  els.reportSection.hidden = false;
  els.reportSheet.dataset.grade = report.grade;

  els.reportProductName.textContent = report.productName;
  els.reportMeta.textContent = `当前标准：${report.profile.label} · 共识别 ${report.ingredientCount || 0} 种配料`;
  els.reportScore.textContent = String(report.score);
  els.reportVerdict.textContent = report.verdict;
  els.reportSummary.textContent = report.aiSummary ? `${report.aiSummary} ${report.summary}` : report.summary;

  if (imageDataUrl) {
    els.capturedPreviewWrap.hidden = false;
    els.capturedPreviewImg.src = imageDataUrl;
  } else {
    els.capturedPreviewWrap.hidden = true;
    els.capturedPreviewImg.removeAttribute('src');
  }

  els.tricksList.innerHTML = '';
  if (report.tricks && report.tricks.length > 0) {
    els.tricksBlock.hidden = false;
    for (const trick of report.tricks) {
      const li = document.createElement('li');
      li.className = 'trick-item';
      const t = document.createElement('p');
      t.className = 'trick-title';
      t.textContent = trick.title;
      const d = document.createElement('p');
      d.className = 'trick-detail';
      d.textContent = trick.detail;
      li.append(t, d);
      els.tricksList.appendChild(li);
    }
  } else {
    els.tricksBlock.hidden = true;
  }

  const e = report.energy;
  if (e.kjPer100 > 0) {
    els.energyCallout.innerHTML = `每 100g 约 <strong>${e.kcalPer100} 大卡</strong>（${e.kjPer100} kJ）；吃一整份（${e.servingSizeG}g）约 <strong>${e.totalKcal} 大卡</strong>，约等于 <strong>${e.riceBowls} 碗米饭</strong>，需慢跑约 <strong>${e.jogMinutes} 分钟</strong>消耗。`;
  } else {
    els.energyCallout.textContent = '未提供营养成分表能量值；建议同时拍进营养成分表以精准换算大卡。';
  }

  const fmtMacro = (val, unit) => (val === null || val === undefined ? '未填' : `${val}${unit}`);
  const macroRows = [
    { label: '蛋白质', val: fmtMacro(report.macros.proteinG, 'g') },
    { label: '脂肪', val: fmtMacro(report.macros.fatG, 'g') },
    { label: '碳水', val: fmtMacro(report.macros.carbG, 'g') },
    { label: '钠含量', val: fmtMacro(report.macros.sodiumMg, 'mg') }
  ];
  els.macroGrid.innerHTML = '';
  for (const m of macroRows) {
    const cell = document.createElement('div');
    cell.className = 'macro-cell';
    const dt = document.createElement('dt');
    dt.textContent = m.label;
    const dd = document.createElement('dd');
    dd.textContent = m.val;
    cell.append(dt, dd);
    els.macroGrid.appendChild(cell);
  }

  els.risksList.innerHTML = '';
  if (report.matchedRisks.length === 0) {
    els.risksTitle.textContent = '配料风险拆解（未命中常见高危添加剂）';
    const li = document.createElement('li');
    li.className = 'risk-item';
    li.textContent = '当前配料表十分干净，未发现反式脂肪马甲、人工合成色素、常见化学防腐剂或高危代糖。';
    els.risksList.appendChild(li);
  } else {
    els.risksTitle.textContent = `配料风险拆解（命中 ${report.matchedRisks.length} 类重点项）`;
    for (const r of report.matchedRisks) {
      const li = document.createElement('li');
      li.className = 'risk-item';
      const head = document.createElement('div');
      head.className = 'risk-row-head';

      const cat = document.createElement('span');
      cat.className = `risk-cat grade-${r.severity === 'high' ? 'red' : r.severity === 'medium' ? 'yellow' : 'green'}`;
      cat.textContent = r.category;

      const pen = document.createElement('span');
      pen.className = `risk-penalty grade-${r.severity === 'high' ? 'red' : 'yellow'}`;
      pen.textContent = `-${r.penalty}分`;

      head.append(cat, pen);

      const hits = document.createElement('p');
      hits.className = 'risk-hits';
      hits.textContent = `命中原料：${r.hits.join('、')}`;

      const note = document.createElement('p');
      note.className = 'risk-note';
      note.textContent = r.note;

      li.append(head, hits, note);
      els.risksList.appendChild(li);
    }
  }

  els.swapList.innerHTML = '';
  for (const s of report.swapSuggestions || []) {
    const li = document.createElement('li');
    li.className = 'swap-item';
    li.textContent = s;
    els.swapList.appendChild(li);
  }

  els.rawIngredientsText.textContent =
    report.ingredientsList && report.ingredientsList.length > 0
      ? report.ingredientsList.join('、')
      : '无原始配料文本';

  if (shouldScroll) {
    els.reportSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function renderHistory() {
  if (!state.history.length) {
    els.historySection.hidden = true;
    return;
  }
  els.historySection.hidden = false;
  els.historyList.innerHTML = '';
  for (const item of state.history) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'history-row';

    const info = document.createElement('div');
    info.className = 'sample-info';
    const name = document.createElement('p');
    name.className = 'sample-name';
    name.textContent = item.productName;
    const meta = document.createElement('p');
    meta.className = 'sample-desc';
    meta.textContent = `${item.timeText} · ${item.profileLabel}标准`;
    info.append(name, meta);

    const score = document.createElement('span');
    score.className = `sample-score-preview grade-${item.grade}`;
    score.textContent = `${item.score}分`;

    btn.append(info, score);
    btn.addEventListener('click', () => {
      state.currentSource = item.source;
      state.currentImageDataUrl = '';
      const report = evaluateSnack(item.source, state.profileId);
      renderReport(report, '', true);
    });
    els.historyList.appendChild(btn);
  }
}

// ============================================================
// 模块 B：拍正餐算热量 + 今日三餐累计条
// ============================================================
function renderDailyBudget() {
  // 跨天自动归零当日记录
  const today = getTodayDateKey();
  if (state.daily.dateKey !== today) {
    state.daily.dateKey = today;
    state.daily.logs = [];
    saveDailyData();
  }

  const target = state.daily.targetKcal || 1800;
  const totalKcal = state.daily.logs.reduce((s, l) => s + (Number(l.kcal) || 0), 0);
  const totalProtein = Number(state.daily.logs.reduce((s, l) => s + (Number(l.proteinG) || 0), 0).toFixed(1));
  const totalFat = Number(state.daily.logs.reduce((s, l) => s + (Number(l.fatG) || 0), 0).toFixed(1));
  const totalCarb = Number(state.daily.logs.reduce((s, l) => s + (Number(l.carbG) || 0), 0).toFixed(1));

  els.dailyBudgetNumbers.textContent = `${totalKcal} / ${target} 大卡`;
  const diff = target - totalKcal;
  if (diff >= 0) {
    els.dailyBudgetRemaining.textContent = `还剩 ${diff} 大卡`;
    els.dailyBudgetRemaining.classList.remove('is-over');
  } else {
    els.dailyBudgetRemaining.textContent = `已超标 ${Math.abs(diff)} 大卡`;
    els.dailyBudgetRemaining.classList.add('is-over');
  }

  const pct = Math.min(100, Math.round((totalKcal / Math.max(1, target)) * 100));
  els.dailyBudgetFill.style.width = `${pct}%`;
  els.dailyBudgetFill.classList.toggle('is-over', totalKcal > target);
  els.dailyBudgetFill.classList.toggle('is-warn', totalKcal <= target && pct >= 80);

  els.dailyBudgetMacros.innerHTML = `
    <div><dt>蛋白质</dt><dd>${totalProtein}g</dd></div>
    <div><dt>脂肪</dt><dd>${totalFat}g</dd></div>
    <div><dt>碳水</dt><dd>${totalCarb}g</dd></div>
  `;

  els.dailyTargetInput.value = String(target);

  if (state.daily.logs.length === 0) {
    els.todayLogsDetails.hidden = true;
  } else {
    els.todayLogsDetails.hidden = false;
    els.todayLogsSummary.textContent = `今日已记录 ${state.daily.logs.length} 顿，点击展开查看或删除`;
    els.todayLogsList.innerHTML = '';
    for (const log of state.daily.logs) {
      const li = document.createElement('li');
      li.className = 'today-log-item';

      const info = document.createElement('div');
      info.className = 'today-log-info';
      const name = document.createElement('p');
      name.className = 'today-log-name';
      name.textContent = `${log.timeText} · ${log.name}`;
      const meta = document.createElement('p');
      meta.className = 'today-log-meta';
      meta.textContent = `${log.kcal} 大卡 · 蛋白 ${log.proteinG}g / 脂 ${log.fatG}g / 碳水 ${log.carbG}g`;
      info.append(name, meta);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'text-action danger-text';
      delBtn.textContent = '删除';
      delBtn.addEventListener('click', () => {
        state.daily.logs = state.daily.logs.filter((x) => x.id !== log.id);
        saveDailyData();
        renderDailyBudget();
      });

      li.append(info, delBtn);
      els.todayLogsList.appendChild(li);
    }
  }
}

function renderMealSamples() {
  els.mealSampleList.innerHTML = '';
  for (const sample of MEAL_DEMO_SAMPLES) {
    const preview = evaluateMeal(sample, {
      oilLevel: sample.defaultOil || 'normal',
      portionRatio: 1,
      profileId: state.profileId
    });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sample-row';
    if (state.currentMealSource && state.currentMealSource.id === sample.id) {
      btn.classList.add('is-active');
    }

    const info = document.createElement('div');
    info.className = 'sample-info';
    const title = document.createElement('p');
    title.className = 'sample-name';
    title.textContent = sample.name;
    const desc = document.createElement('p');
    desc.className = 'sample-desc';
    desc.textContent = `${sample.tag} · 蛋白 ${preview.macros.proteinG}g / 碳水 ${preview.macros.carbG}g`;
    info.append(title, desc);

    const kcalEl = document.createElement('span');
    kcalEl.className = `sample-score-preview grade-${preview.grade}`;
    kcalEl.textContent = `${preview.totalKcal}大卡`;

    btn.append(info, kcalEl);
    btn.addEventListener('click', () => {
      showBanner(els.mealStatusBanner, '');
      state.currentMealSource = sample;
      state.currentMealImageDataUrl = '';
      state.mealOilLevel = sample.defaultOil || 'normal';
      state.mealPortionRatio = 1;
      renderMealSamples();
      recomputeCurrentMeal(true);
    });
    els.mealSampleList.appendChild(btn);
  }
}

function renderMealAdjustControls() {
  els.oilLevelGroup.innerHTML = '';
  for (const o of OIL_LEVELS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seg-item';
    btn.role = 'radio';
    btn.textContent = o.label;
    btn.setAttribute('aria-checked', String(o.id === state.mealOilLevel));
    btn.addEventListener('click', () => {
      state.mealOilLevel = o.id;
      recomputeCurrentMeal(false);
    });
    els.oilLevelGroup.appendChild(btn);
  }

  els.portionRatioGroup.innerHTML = '';
  for (const p of PORTION_RATIOS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seg-item';
    btn.role = 'radio';
    btn.textContent = p.label.replace('吃了', '').replace('吃光', '');
    btn.setAttribute('aria-checked', String(p.ratio === state.mealPortionRatio));
    btn.addEventListener('click', () => {
      state.mealPortionRatio = p.ratio;
      recomputeCurrentMeal(false);
    });
    els.portionRatioGroup.appendChild(btn);
  }
}

function recomputeCurrentMeal(shouldScroll = false) {
  if (!state.currentMealSource) return;
  const report = evaluateMeal(state.currentMealSource, {
    oilLevel: state.mealOilLevel,
    portionRatio: state.mealPortionRatio,
    profileId: state.profileId
  });
  renderMealReport(report, state.currentMealImageDataUrl, shouldScroll);
}

function renderMealReport(report, imageDataUrl = '', shouldScroll = true) {
  state.currentMealReport = report;
  els.mealReportSection.hidden = false;
  els.mealReportSheet.dataset.grade = report.grade;

  els.mealReportName.textContent = report.mealName;
  els.mealReportMeta.textContent = `均衡度 ${report.score} 分 · 约 ${report.totalGrams}g · ${report.oilLevel.label}`;
  els.mealTotalKcal.textContent = String(report.totalKcal);
  els.mealVerdict.textContent = report.verdict;
  els.mealSummary.textContent = report.summary;

  if (imageDataUrl) {
    els.mealPreviewWrap.hidden = false;
    els.mealPreviewImg.src = imageDataUrl;
  } else {
    els.mealPreviewWrap.hidden = true;
    els.mealPreviewImg.removeAttribute('src');
  }

  renderMealAdjustControls();

  // 三大营养素占比条
  const m = report.macros;
  els.barProtein.style.width = `${m.proteinPct}%`;
  els.barCarb.style.width = `${m.carbPct}%`;
  els.barFat.style.width = `${m.fatPct}%`;

  els.mealMacroGrid.innerHTML = `
    <div class="macro-cell"><dt>蛋白质 ${m.proteinPct}%</dt><dd class="grade-green">${m.proteinG}g</dd></div>
    <div class="macro-cell"><dt>碳水 ${m.carbPct}%</dt><dd class="grade-yellow">${m.carbG}g</dd></div>
    <div class="macro-cell"><dt>脂肪 ${m.fatPct}%</dt><dd class="grade-red">${m.fatG}g</dd></div>
  `;
  els.mealBurnNote.textContent = `约等于 ${report.riceBowls} 碗标准米饭，慢跑约 ${report.jogMinutes} 分钟可消耗完本餐热量。`;

  // 逐菜明细
  els.mealDishList.innerHTML = '';
  for (const dish of report.items) {
    const li = document.createElement('li');
    li.className = 'dish-item';
    if (dish.isHiddenOil) li.classList.add('is-hidden-oil');

    const left = document.createElement('div');
    left.className = 'sample-info';
    const name = document.createElement('p');
    name.className = 'dish-name';
    name.textContent = `${dish.name}（约 ${dish.grams}g）`;
    const sub = document.createElement('p');
    sub.className = 'dish-macros';
    sub.textContent = `蛋白 ${dish.proteinG}g · 脂肪 ${dish.fatG}g · 碳水 ${dish.carbG}g`;
    left.append(name, sub);

    const kcal = document.createElement('span');
    kcal.className = 'dish-kcal';
    kcal.textContent = `${dish.kcal} 大卡`;

    li.append(left, kcal);
    els.mealDishList.appendChild(li);
  }

  // 预警项
  els.mealAlertsList.innerHTML = '';
  if (report.alerts && report.alerts.length > 0) {
    els.mealAlertsBlock.hidden = false;
    for (const a of report.alerts) {
      const li = document.createElement('li');
      li.className = 'trick-item';
      const p = document.createElement('p');
      p.className = 'trick-detail';
      p.textContent = a;
      li.appendChild(p);
      els.mealAlertsList.appendChild(li);
    }
  } else {
    els.mealAlertsBlock.hidden = true;
  }

  // 建议项
  els.mealTipsList.innerHTML = '';
  for (const tip of report.tips || []) {
    const li = document.createElement('li');
    li.className = 'swap-item';
    li.textContent = tip;
    els.mealTipsList.appendChild(li);
  }

  // 重置记入按钮文案
  els.logMealTodayBtn.textContent = `记入今日三餐累计（+${report.totalKcal} 大卡）`;

  if (shouldScroll) {
    els.mealReportSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

// ============================================================
// 图片压缩与双模式拍照请求（低内存解码 + iOS 相机切回网络缓冲）
// ============================================================
async function compressImageFile(file) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('图片格式无法解码，请改用普通照片或截图重试'));
      image.src = objectUrl;
    });

    const maxSide = 1024;
    let { width, height } = img;
    if (width > maxSide || height > maxSide) {
      const ratio = Math.min(maxSide / width, maxSide / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.76);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

// 专治 iOS 相机拍完切回 Safari 瞬间网络栈未恢复导致首包 Load failed
async function waitForPageActive() {
  if (document.visibilityState !== 'visible') {
    await new Promise((resolve) => {
      const onVis = () => {
        if (document.visibilityState === 'visible') {
          document.removeEventListener('visibilitychange', onVis);
          resolve();
        }
      };
      document.addEventListener('visibilitychange', onVis);
      setTimeout(() => {
        document.removeEventListener('visibilitychange', onVis);
        resolve();
      }, 1200);
    });
  }
  await new Promise((resolve) => setTimeout(resolve, 350));
}

async function handleSnackImagePicked(file) {
  if (!file) return;
  showBanner(els.statusBanner, '正在压缩照片并准备识别配料表与营养成分表...');
  try {
    const compressedUrl = await compressImageFile(file);
    await waitForPageActive();
    const kb = Math.round((compressedUrl.length * 3) / 4 / 1024);
    showBanner(els.statusBanner, `照片已压缩至 ${kb} KB，正在呼叫视觉大模型分析...`);

    // 通道 1：本地 Node 服务在线时走本地代理
    if (state.hasLocalBackend) {
      const headers = { 'Content-Type': 'application/json' };
      if (state.settings.apiKey) headers['X-AI-API-Key'] = state.settings.apiKey;

      const res = await fetch('./api/analyze-image', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          imageDataUrl: compressedUrl,
          profileId: state.profileId,
          providerId: state.settings.providerId,
          baseUrl: state.settings.baseUrl,
          model: state.settings.model
        })
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        showBanner(els.statusBanner, data.error || '识图失败，请稍后重试', true);
        if (data.code === 'MISSING_API_KEY') els.settingsModal.showModal();
        return;
      }

      showBanner(els.statusBanner, '');
      state.currentSource = data.rawExtracted;
      state.currentImageDataUrl = compressedUrl;
      renderSamples();
      renderReport(data.report, compressedUrl, true);
      pushHistory(data.rawExtracted, data.report);
      return;
    }

    // 通道 2：公网静态 PWA 模式，浏览器直连用户所选视觉大模型官方接口
    const apiKey = String(state.settings.apiKey || '').trim();
    if (!apiKey) {
      showBanner(
        els.statusBanner,
        '公网实拍前请先点右上角「配置识图 Key」填入免费 Key（硅基流动/阿里云百炼国内直连），或用下方「粘贴配料表文字」0 元免费测！',
        true
      );
      els.settingsModal.showModal();
      return;
    }

    const extracted = await callVisionModel({
      imageDataUrl: compressedUrl,
      providerId: state.settings.providerId || 'siliconflow',
      apiKey,
      baseUrl: state.settings.baseUrl,
      model: state.settings.model,
      prompt: VISION_EXTRACTION_PROMPT
    });
    if (extracted._resolvedModel && extracted._resolvedModel !== state.settings.model) {
      els.modelInput.value = extracted._resolvedModel;
      saveSettings({ ...state.settings, model: extracted._resolvedModel });
    }

    const rawExtracted = {
      name: extracted.productName,
      productName: extracted.productName,
      frontClaim: extracted.frontClaim,
      servingSizeG: extracted.servingSizeG || 100,
      ingredientsText: extracted.ingredientsText,
      nutritionPer100: extracted.nutritionPer100 || {},
      swapSuggestions: extracted.swapSuggestions || [],
      aiSummary: extracted.aiSummary || ''
    };
    const report = evaluateSnack(rawExtracted, state.profileId);
    if (rawExtracted.aiSummary) report.aiSummary = rawExtracted.aiSummary;

    showBanner(els.statusBanner, '');
    state.currentSource = rawExtracted;
    state.currentImageDataUrl = compressedUrl;
    renderSamples();
    renderReport(report, compressedUrl, true);
    pushHistory(rawExtracted, report);
  } catch (err) {
    showBanner(els.statusBanner, err?.message || '照片处理失败，请重试', true);
  } finally {
    els.cameraInput.value = '';
    els.galleryInput.value = '';
  }
}

async function handleMealImagePicked(file) {
  if (!file) return;
  showBanner(els.mealStatusBanner, '正在压缩餐食照片并准备逐菜拆解...');
  try {
    const compressedUrl = await compressImageFile(file);
    await waitForPageActive();
    const kb = Math.round((compressedUrl.length * 3) / 4 / 1024);
    showBanner(els.mealStatusBanner, `照片已压缩至 ${kb} KB，正在呼叫视觉大模型拆菜算热量...`);

    if (state.hasLocalBackend) {
      const headers = { 'Content-Type': 'application/json' };
      if (state.settings.apiKey) headers['X-AI-API-Key'] = state.settings.apiKey;

      const res = await fetch('./api/analyze-meal-image', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          imageDataUrl: compressedUrl,
          profileId: state.profileId,
          providerId: state.settings.providerId,
          baseUrl: state.settings.baseUrl,
          model: state.settings.model
        })
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        showBanner(els.mealStatusBanner, data.error || '餐食识图失败，请稍后重试', true);
        if (data.code === 'MISSING_API_KEY') els.settingsModal.showModal();
        return;
      }

      showBanner(els.mealStatusBanner, '');
      state.currentMealSource = data.rawExtracted;
      state.currentMealImageDataUrl = compressedUrl;
      state.mealOilLevel = data.rawExtracted.defaultOil || 'normal';
      state.mealPortionRatio = 1;
      renderMealSamples();
      renderMealReport(data.report, compressedUrl, true);
      return;
    }

    const apiKey = String(state.settings.apiKey || '').trim();
    if (!apiKey) {
      showBanner(
        els.mealStatusBanner,
        '公网拍正餐前请先点右上角「配置识图 Key」填入免费 Key（硅基流动/阿里云百炼国内直连），或直接用下方「输入菜名算热量」0 元体验！',
        true
      );
      els.settingsModal.showModal();
      return;
    }

    const extracted = await callVisionModel({
      imageDataUrl: compressedUrl,
      providerId: state.settings.providerId || 'siliconflow',
      apiKey,
      baseUrl: state.settings.baseUrl,
      model: state.settings.model,
      prompt: MEAL_VISION_PROMPT
    });
    if (extracted._resolvedModel && extracted._resolvedModel !== state.settings.model) {
      els.modelInput.value = extracted._resolvedModel;
      saveSettings({ ...state.settings, model: extracted._resolvedModel });
    }

    const normalized = {
      name: extracted.name || '拍照识别餐食',
      defaultOil: ['light', 'normal', 'heavy'].includes(extracted.defaultOil) ? extracted.defaultOil : 'normal',
      items: Array.isArray(extracted.items) ? extracted.items : [],
      tips: Array.isArray(extracted.tips) ? extracted.tips : []
    };
    const report = evaluateMeal(normalized, {
      oilLevel: normalized.defaultOil,
      portionRatio: 1,
      profileId: state.profileId
    });

    showBanner(els.mealStatusBanner, '');
    state.currentMealSource = normalized;
    state.currentMealImageDataUrl = compressedUrl;
    state.mealOilLevel = normalized.defaultOil;
    state.mealPortionRatio = 1;
    renderMealSamples();
    renderMealReport(report, compressedUrl, true);
  } catch (err) {
    showBanner(els.mealStatusBanner, err?.message || '餐食照片处理失败，请重试', true);
  } finally {
    els.mealCameraInput.value = '';
    els.mealGalleryInput.value = '';
  }
}

// ============================================================
// 9:16 高清海报渲染引擎（零食避雷海报 & 正餐热量打卡海报）
// ============================================================
function wrapCanvasText(ctx, text, maxWidth, maxLines = 3) {
  const chars = Array.from(String(text || ''));
  const lines = [];
  let line = '';
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = ch;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

async function renderSnackPoster(report) {
  const canvas = els.posterCanvas;
  const ctx = canvas.getContext('2d');
  const W = 1080;
  const H = 1920;

  const palette = {
    green: { main: '#15803D', soft: '#ECF9F0', label: '绿灯 · 放心购' },
    yellow: { main: '#A15C07', soft: '#FEF7E6', label: '黄灯 · 偶尔吃' },
    red: { main: '#C81E1E', soft: '#FEF0F0', label: '红灯 · 建议避雷' }
  }[report.grade] || { main: '#0F6B46', soft: '#EBF5F0', label: '配料体检' };

  ctx.fillStyle = '#F6F7F5';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = palette.main;
  ctx.fillRect(0, 0, W, 24);

  ctx.fillStyle = '#141916';
  ctx.font = '700 44px "PingFang SC", -apple-system, sans-serif';
  ctx.fillText('清配料 · 零食避雷实测报告', 72, 114);
  ctx.fillStyle = '#515C56';
  ctx.font = '500 32px "PingFang SC", -apple-system, sans-serif';
  ctx.fillText(`检测标准：${report.profile.label}人群  |  配料总数：${report.ingredientCount} 项`, 72, 168);

  const cardX = 64;
  const cardY = 220;
  const cardW = W - 128;
  const cardH = 1490;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 32);
  ctx.fill();
  ctx.strokeStyle = '#DFE4DF';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#141916';
  ctx.font = '700 48px "PingFang SC", -apple-system, sans-serif';
  const titleLines = wrapCanvasText(ctx, report.productName, 600, 2);
  let y = cardY + 96;
  for (const l of titleLines) {
    ctx.fillText(l, cardX + 54, y);
    y += 64;
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.main;
  ctx.font = '800 132px "SF Pro Display", "PingFang SC", sans-serif';
  ctx.fillText(String(report.score), cardX + cardW - 54, cardY + 158);
  ctx.fillStyle = '#515C56';
  ctx.font = '600 30px "PingFang SC", sans-serif';
  ctx.fillText(palette.label, cardX + cardW - 54, cardY + 206);
  ctx.textAlign = 'left';

  const verdictY = cardY + 244;
  ctx.fillStyle = palette.soft;
  ctx.beginPath();
  ctx.roundRect(cardX + 48, verdictY, cardW - 96, 156, 20);
  ctx.fill();
  ctx.fillStyle = palette.main;
  ctx.font = '700 40px "PingFang SC", sans-serif';
  ctx.fillText(report.verdict, cardX + 80, verdictY + 62);
  ctx.fillStyle = '#141916';
  ctx.font = '500 30px "PingFang SC", sans-serif';
  wrapCanvasText(ctx, report.summary, cardW - 160, 2).forEach((line, idx) => {
    ctx.fillText(line, cardX + 80, verdictY + 114 + idx * 42);
  });

  let cursorY = verdictY + 206;
  ctx.fillStyle = '#141916';
  ctx.font = '700 34px "PingFang SC", sans-serif';
  ctx.fillText('热量换算与四大营养素（每 100g）', cardX + 54, cursorY);
  cursorY += 30;

  ctx.fillStyle = '#F6F7F5';
  ctx.beginPath();
  ctx.roundRect(cardX + 48, cursorY, cardW - 96, 152, 20);
  ctx.fill();

  const e = report.energy;
  ctx.fillStyle = '#141916';
  ctx.font = '700 32px "PingFang SC", sans-serif';
  const energyLine =
    e.kjPer100 > 0
      ? `一整份(${e.servingSizeG}g) ≈ ${e.totalKcal} 大卡  ≈ ${e.riceBowls} 碗米饭 / 慢跑 ${e.jogMinutes} 分钟`
      : '未录入能量表数据';
  ctx.fillText(energyLine, cardX + 74, cursorY + 58);

  const fmtM = (v, unit) => (v === null || v === undefined ? '未填' : `${v}${unit}`);
  ctx.fillStyle = '#4E5953';
  ctx.font = '600 29px "PingFang SC", sans-serif';
  ctx.fillText(
    `蛋白质 ${fmtM(report.macros.proteinG, 'g')}   |   脂肪 ${fmtM(report.macros.fatG, 'g')}   |   碳水 ${fmtM(report.macros.carbG, 'g')}   |   钠 ${fmtM(report.macros.sodiumMg, 'mg')}`,
    cardX + 74,
    cursorY + 114
  );

  const swapY = cardY + cardH - 186;
  const maxContentY = swapY - 64;

  cursorY += 206;
  if (report.tricks.length > 0) {
    ctx.fillStyle = '#C81E1E';
    ctx.font = '700 34px "PingFang SC", sans-serif';
    ctx.fillText('揪出的商家文字游戏', cardX + 54, cursorY);
    cursorY += 42;
    for (const trick of report.tricks.slice(0, 2)) {
      if (cursorY + 116 > maxContentY) break;
      ctx.fillStyle = '#C81E1E';
      ctx.fillRect(cardX + 54, cursorY - 24, 8, 86);
      ctx.font = '700 30px "PingFang SC", sans-serif';
      ctx.fillText(trick.title, cardX + 80, cursorY + 4);
      ctx.fillStyle = '#141916';
      ctx.font = '400 27px "PingFang SC", sans-serif';
      wrapCanvasText(ctx, trick.detail, cardW - 150, 2).forEach((l, i) => ctx.fillText(l, cardX + 80, cursorY + 44 + i * 35));
      cursorY += 122;
    }
  }

  if (cursorY + 110 <= maxContentY) {
    ctx.fillStyle = '#141916';
    ctx.font = '700 34px "PingFang SC", sans-serif';
    ctx.fillText(report.matchedRisks.length ? '重点风险配料清单' : '配料表干净度验证', cardX + 54, cursorY + 10);
    cursorY += 56;
    if (report.matchedRisks.length === 0) {
      ctx.fillStyle = '#15803D';
      ctx.font = '600 30px "PingFang SC", sans-serif';
      ctx.fillText('未检出反式脂肪马甲、人工色素、常见化学防腐剂与高危代糖。', cardX + 54, cursorY);
    } else {
      let drawn = 0;
      for (const r of report.matchedRisks) {
        if (drawn >= 3 || cursorY + 86 > maxContentY) break;
        ctx.fillStyle = r.severity === 'high' ? '#C81E1E' : '#A15C07';
        ctx.font = '700 30px "PingFang SC", sans-serif';
        ctx.fillText(`${r.category}（-${r.penalty}分）`, cardX + 54, cursorY);
        ctx.fillStyle = '#4E5953';
        ctx.font = '500 27px "PingFang SC", sans-serif';
        const hitLine = wrapCanvasText(ctx, `命中：${r.hits.join('、')}`, cardW - 120, 1)[0];
        ctx.fillText(hitLine, cardX + 54, cursorY + 40);
        cursorY += 94;
        drawn += 1;
      }
      const remaining = report.matchedRisks.length - drawn;
      if (remaining > 0 && cursorY + 34 <= maxContentY) {
        ctx.fillStyle = '#515C56';
        ctx.font = '500 26px "PingFang SC", sans-serif';
        ctx.fillText(`另有 ${remaining} 项次要风险，详见完整检验报告`, cardX + 54, cursorY + 4);
      }
    }
  }

  ctx.strokeStyle = '#DFE4DF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 48, swapY - 28);
  ctx.lineTo(cardX + cardW - 48, swapY - 28);
  ctx.stroke();

  ctx.fillStyle = '#0F6B46';
  ctx.font = '700 32px "PingFang SC", sans-serif';
  ctx.fillText('更安心的替代方向', cardX + 54, swapY + 18);
  ctx.fillStyle = '#141916';
  ctx.font = '500 28px "PingFang SC", sans-serif';
  const swapText = (report.swapSuggestions && report.swapSuggestions[0]) || '优先选配料少于 5 行、无冗余添加剂的同类原味款';
  wrapCanvasText(ctx, swapText, cardW - 110, 2).forEach((l, i) => ctx.fillText(l, cardX + 54, swapY + 66 + i * 40));

  ctx.fillStyle = '#4E5953';
  ctx.font = '600 30px "PingFang SC", sans-serif';
  ctx.fillText('清配料 · 买零食前拍一拍，远离科技狠活', 72, H - 86);
  return canvas.toDataURL('image/png');
}

async function renderMealPoster(report) {
  const canvas = els.posterCanvas;
  const ctx = canvas.getContext('2d');
  const W = 1080;
  const H = 1920;

  const palette = {
    green: { main: '#15803D', soft: '#ECF9F0', label: '均衡绿灯餐' },
    yellow: { main: '#A15C07', soft: '#FEF7E6', label: '注意控油餐' },
    red: { main: '#C81E1E', soft: '#FEF0F0', label: '热量预警餐' }
  }[report.grade] || { main: '#0F6B46', soft: '#EBF5F0', label: '正餐热量记录' };

  ctx.fillStyle = '#F6F7F5';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = palette.main;
  ctx.fillRect(0, 0, W, 24);

  ctx.fillStyle = '#141916';
  ctx.font = '700 44px "PingFang SC", -apple-system, sans-serif';
  ctx.fillText('清配料 · 今日餐食热量打卡', 72, 114);
  ctx.fillStyle = '#515C56';
  ctx.font = '500 32px "PingFang SC", -apple-system, sans-serif';
  ctx.fillText(`烹调油量：${report.oilLevel.label}  |  均衡分：${report.score} 分  |  约 ${report.totalGrams}g`, 72, 168);

  const cardX = 64;
  const cardY = 220;
  const cardW = W - 128;
  const cardH = 1490;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 32);
  ctx.fill();
  ctx.strokeStyle = '#DFE4DF';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#141916';
  ctx.font = '700 46px "PingFang SC", -apple-system, sans-serif';
  let y = cardY + 96;
  for (const l of wrapCanvasText(ctx, report.mealName, 560, 2)) {
    ctx.fillText(l, cardX + 54, y);
    y += 60;
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.main;
  ctx.font = '800 112px "SF Pro Display", "PingFang SC", sans-serif';
  ctx.fillText(String(report.totalKcal), cardX + cardW - 54, cardY + 150);
  ctx.fillStyle = '#515C56';
  ctx.font = '600 30px "PingFang SC", sans-serif';
  ctx.fillText(`大卡 · ${palette.label}`, cardX + cardW - 54, cardY + 202);
  ctx.textAlign = 'left';

  const verdictY = cardY + 244;
  ctx.fillStyle = palette.soft;
  ctx.beginPath();
  ctx.roundRect(cardX + 48, verdictY, cardW - 96, 150, 20);
  ctx.fill();
  ctx.fillStyle = palette.main;
  ctx.font = '700 38px "PingFang SC", sans-serif';
  ctx.fillText(report.verdict, cardX + 80, verdictY + 60);
  ctx.fillStyle = '#141916';
  ctx.font = '500 30px "PingFang SC", sans-serif';
  ctx.fillText(`约等于 ${report.riceBowls} 碗标准米饭 · 慢跑约 ${report.jogMinutes} 分钟消耗`, cardX + 80, verdictY + 112);

  // 三大宏量营养素占比条
  let cursorY = verdictY + 208;
  const m = report.macros;
  ctx.fillStyle = '#141916';
  ctx.font = '700 34px "PingFang SC", sans-serif';
  ctx.fillText('三大营养素供能占比', cardX + 54, cursorY);
  cursorY += 28;

  const barW = cardW - 108;
  const barH = 26;
  const pW = Math.round((barW * m.proteinPct) / 100);
  const cW = Math.round((barW * m.carbPct) / 100);
  const fW = Math.max(0, barW - pW - cW);
  ctx.fillStyle = '#15803D';
  ctx.fillRect(cardX + 54, cursorY, pW, barH);
  ctx.fillStyle = '#A15C07';
  ctx.fillRect(cardX + 54 + pW, cursorY, cW, barH);
  ctx.fillStyle = '#C81E1E';
  ctx.fillRect(cardX + 54 + pW + cW, cursorY, fW, barH);

  cursorY += 72;
  ctx.fillStyle = '#141916';
  ctx.font = '600 30px "PingFang SC", sans-serif';
  ctx.fillText(
    `蛋白质 ${m.proteinG}g (${m.proteinPct}%)   |   碳水 ${m.carbG}g (${m.carbPct}%)   |   脂肪 ${m.fatG}g (${m.fatPct}%)`,
    cardX + 54,
    cursorY
  );

  // 逐菜明细（严格动态防重叠）
  const tipY = cardY + cardH - 196;
  const maxContentY = tipY - 64;
  cursorY += 76;

  ctx.fillStyle = '#141916';
  ctx.font = '700 34px "PingFang SC", sans-serif';
  ctx.fillText('本餐逐菜热量拆解', cardX + 54, cursorY);
  cursorY += 54;

  let drawn = 0;
  for (const dish of report.items) {
    if (drawn >= 5 || cursorY + 86 > maxContentY) break;
    ctx.fillStyle = dish.isHiddenOil ? '#C81E1E' : '#141916';
    ctx.font = '700 30px "PingFang SC", sans-serif';
    ctx.fillText(`${dish.name}（约 ${dish.grams}g）`, cardX + 54, cursorY);
    ctx.textAlign = 'right';
    ctx.fillText(`${dish.kcal} 大卡`, cardX + cardW - 54, cursorY);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#4E5953';
    ctx.font = '500 26px "PingFang SC", sans-serif';
    ctx.fillText(`蛋白 ${dish.proteinG}g · 脂肪 ${dish.fatG}g · 碳水 ${dish.carbG}g`, cardX + 54, cursorY + 38);
    cursorY += 94;
    drawn += 1;
  }

  // 底部补救建议与当日累计
  ctx.strokeStyle = '#DFE4DF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 48, tipY - 28);
  ctx.lineTo(cardX + cardW - 48, tipY - 28);
  ctx.stroke();

  ctx.fillStyle = '#0F6B46';
  ctx.font = '700 32px "PingFang SC", sans-serif';
  ctx.fillText('吃法微调与下餐建议', cardX + 54, tipY + 16);
  ctx.fillStyle = '#141916';
  ctx.font = '500 28px "PingFang SC", sans-serif';
  const mainTip = (report.tips && report.tips[0]) || '下餐补足绿叶蔬菜与清淡优质蛋白，保持热量平衡。';
  wrapCanvasText(ctx, mainTip, cardW - 110, 2).forEach((l, i) => ctx.fillText(l, cardX + 54, tipY + 64 + i * 40));

  ctx.fillStyle = '#4E5953';
  ctx.font = '600 30px "PingFang SC", sans-serif';
  ctx.fillText('清配料 · 零食避雷 × 正餐热量一眼看穿', 72, H - 86);
  return canvas.toDataURL('image/png');
}

// ============================================================
// 初始化配置与事件绑定
// ============================================================
function syncProviderFields(providerId, keepCustomValues = false) {
  const preset = state.providers.find((p) => p.id === providerId) || state.providers[0];
  if (!preset) return;
  els.providerHint.textContent = preset.signupHint;
  if (!keepCustomValues) {
    els.baseUrlInput.value = preset.baseUrl;
    els.modelInput.value = preset.defaultModel;
  }
}

function populateProviderSelect(defaultProviderId = 'siliconflow') {
  els.providerSelect.innerHTML = '';
  for (const p of state.providers) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.name;
    els.providerSelect.appendChild(opt);
  }

  const savedId = state.settings.providerId || defaultProviderId;
  els.providerSelect.value = savedId;
  els.apiKeyInput.value = state.settings.apiKey || '';
  const preset = state.providers.find((p) => p.id === savedId) || state.providers[0];
  els.baseUrlInput.value = state.settings.baseUrl || (preset ? preset.baseUrl : '');
  els.modelInput.value = state.settings.model || (preset ? preset.defaultModel : '');
  syncProviderFields(savedId, true);
}

async function initConfig() {
  // 先用内置预设立刻渲染，确保纯静态公网模式 0ms 就绪
  populateProviderSelect('siliconflow');
  updateApiStatusUi();

  // 仅在本地或局域网 IP 下探测 Node 代理后端，公网静态站跳过探测以消除 404 日志
  const host = window.location.hostname;
  const isLocalHost = host === 'localhost' || host === '127.0.0.1' || /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
  if (!isLocalHost) {
    state.hasLocalBackend = false;
    return;
  }

  try {
    const res = await fetch('./api/config');
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) return;
    const data = await res.json();
    if (!data.ok) return;

    state.hasLocalBackend = true;
    state.providers = data.providers || Object.values(PROVIDER_PRESETS);
    state.hasServerKey = Boolean(data.hasServerKey);
    updateApiStatusUi();

    if (data.lanUrl && !data.lanUrl.includes('127.0.0.1')) {
      els.lanHint.hidden = false;
      els.lanHint.textContent = `同一 Wi-Fi 手机真机访问：${data.lanUrl}`;
    }

    populateProviderSelect(data.serverProvider || 'siliconflow');
  } catch {
    // 纯静态公网部署（如 GitHub Pages）自动进入浏览器本地引擎 + 直连视觉 API 模式
    state.hasLocalBackend = false;
  }
}

// 滚动顶栏
window.addEventListener('scroll', () => {
  els.topbar.classList.toggle('is-scrolled', window.scrollY > 8);
}, { passive: true });

// 双标签事件
els.tabSnack.addEventListener('click', () => switchTab('snack'));
els.tabMeal.addEventListener('click', () => switchTab('meal'));

// 零食配料事件
els.cameraInput.addEventListener('change', (e) => handleSnackImagePicked(e.target.files?.[0]));
els.galleryInput.addEventListener('change', (e) => handleSnackImagePicked(e.target.files?.[0]));

els.toggleTextModeBtn.addEventListener('click', () => {
  const nextHidden = !els.pastePanel.hidden;
  els.pastePanel.hidden = nextHidden;
  els.toggleTextModeBtn.setAttribute('aria-expanded', String(!nextHidden));
  if (!nextHidden) els.pasteIngredients.focus();
});

els.pastePanel.addEventListener('submit', async (e) => {
  e.preventDefault();
  const ingredientsText = els.pasteIngredients.value.trim();
  if (!ingredientsText) {
    showBanner(els.statusBanner, '请先粘贴或输入配料表文字。', true);
    return;
  }
  showBanner(els.statusBanner, '正在按国标 GB 2760 规则分析...');
  try {
    const payload = {
      productName: els.pasteProductName.value.trim() || '自定义零食配料检测',
      frontClaim: els.pasteFrontClaim.value.trim(),
      ingredientsText,
      nutritionText: els.pasteNutrition.value.trim(),
      profileId: state.profileId
    };

    let report;
    if (state.hasLocalBackend) {
      const res = await fetch('./api/analyze-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showBanner(els.statusBanner, data.error || '分析失败，请重试', true);
        return;
      }
      report = data.report;
    } else {
      const parsedNutrition = parseNutritionFromText(payload.nutritionText || payload.ingredientsText);
      report = evaluateSnack(
        {
          name: payload.productName,
          frontClaim: payload.frontClaim,
          servingSizeG: 100,
          ingredientsText: payload.ingredientsText,
          nutritionPer100: parsedNutrition
        },
        state.profileId
      );
    }

    showBanner(els.statusBanner, '');
    const source = {
      name: payload.productName,
      frontClaim: payload.frontClaim,
      ingredientsText: payload.ingredientsText,
      servingSizeG: report.energy.servingSizeG,
      nutritionPer100: {
        energyKj: report.energy.kjPer100,
        proteinG: report.macros.proteinG,
        fatG: report.macros.fatG,
        carbG: report.macros.carbG,
        sodiumMg: report.macros.sodiumMg
      }
    };
    state.currentSource = source;
    state.currentImageDataUrl = '';
    renderSamples();
    renderReport(report, '', true);
    pushHistory(source, report);
  } catch (err) {
    showBanner(els.statusBanner, err?.message || '分析失败，请重试', true);
  }
});

// 正餐热量与今日累计事件
els.editTargetBtn.addEventListener('click', () => {
  els.targetEditorForm.hidden = !els.targetEditorForm.hidden;
  if (!els.targetEditorForm.hidden) els.dailyTargetInput.focus();
});

els.targetEditorForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const nextVal = Math.max(1000, Math.min(4000, Number(els.dailyTargetInput.value) || 1800));
  state.daily.targetKcal = nextVal;
  saveDailyData();
  els.targetEditorForm.hidden = true;
  renderDailyBudget();
});

els.targetEditorForm.querySelectorAll('.preset-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    const val = Number(chip.dataset.kcal) || 1800;
    els.dailyTargetInput.value = String(val);
    state.daily.targetKcal = val;
    saveDailyData();
    els.targetEditorForm.hidden = true;
    renderDailyBudget();
  });
});

els.mealCameraInput.addEventListener('change', (e) => handleMealImagePicked(e.target.files?.[0]));
els.mealGalleryInput.addEventListener('change', (e) => handleMealImagePicked(e.target.files?.[0]));

els.toggleMealTextBtn.addEventListener('click', () => {
  const nextHidden = !els.mealTextForm.hidden;
  els.mealTextForm.hidden = nextHidden;
  els.toggleMealTextBtn.setAttribute('aria-expanded', String(!nextHidden));
  if (!nextHidden) els.mealTextInput.focus();
});

els.mealTextForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const mealText = els.mealTextInput.value.trim();
  if (!mealText) {
    showBanner(els.mealStatusBanner, '请先输入菜名，例如：青椒肉丝盖饭 + 一碗紫菜蛋花汤', true);
    return;
  }
  showBanner(els.mealStatusBanner, '正在按中餐营养基准拆解每道菜热量...');
  try {
    let rawExtracted;
    let report;

    if (state.hasLocalBackend) {
      const res = await fetch('./api/analyze-meal-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mealText, profileId: state.profileId })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showBanner(els.mealStatusBanner, data.error || '拆解失败，请重试', true);
        return;
      }
      rawExtracted = data.rawExtracted;
      report = data.report;
    } else {
      rawExtracted = parseMealFromText(mealText);
      report = evaluateMeal(rawExtracted, {
        oilLevel: rawExtracted.defaultOil || 'normal',
        portionRatio: 1,
        profileId: state.profileId
      });
    }

    showBanner(els.mealStatusBanner, '');
    state.currentMealSource = rawExtracted;
    state.currentMealImageDataUrl = '';
    state.mealOilLevel = rawExtracted.defaultOil || 'normal';
    state.mealPortionRatio = 1;
    renderMealSamples();
    renderMealReport(report, '', true);
  } catch (err) {
    showBanner(els.mealStatusBanner, err?.message || '拆解失败，请重试', true);
  }
});

els.logMealTodayBtn.addEventListener('click', () => {
  const r = state.currentMealReport;
  if (!r) return;
  state.daily.logs.unshift({
    id: `${Date.now()}`,
    timeText: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    name: r.mealName,
    kcal: r.totalKcal,
    proteinG: r.macros.proteinG,
    fatG: r.macros.fatG,
    carbG: r.macros.carbG
  });
  saveDailyData();
  renderDailyBudget();
  els.logMealTodayBtn.textContent = `已记入今日（+${r.totalKcal} 大卡）`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// 弹层与海报事件
els.openSettingsBtn.addEventListener('click', () => els.settingsModal.showModal());
els.closeSettingsBtn.addEventListener('click', () => els.settingsModal.close());
els.providerSelect.addEventListener('change', (e) => syncProviderFields(e.target.value, false));

els.settingsForm.addEventListener('submit', (e) => {
  e.preventDefault();
  saveSettings({
    providerId: els.providerSelect.value,
    apiKey: els.apiKeyInput.value.trim(),
    baseUrl: els.baseUrlInput.value.trim(),
    model: els.modelInput.value.trim()
  });
  els.settingsModal.close();
  const msg = '视觉模型设置已保存到当前浏览器本地，零食拍配料表和拍正餐都可直接识图了。';
  showBanner(state.activeTab === 'meal' ? els.mealStatusBanner : els.statusBanner, msg);
});

els.testApiBtn.addEventListener('click', async () => {
  showBanner(els.settingsTestBanner, '正在测试接口连通性与 Key 有效性...');
  try {
    const res = await testVisionConnection({
      providerId: els.providerSelect.value,
      apiKey: els.apiKeyInput.value,
      baseUrl: els.baseUrlInput.value,
      model: els.modelInput.value
    });
    if (res.autoSwitched && res.model) {
      els.modelInput.value = res.model;
      saveSettings({
        providerId: els.providerSelect.value,
        apiKey: els.apiKeyInput.value.trim(),
        baseUrl: els.baseUrlInput.value.trim(),
        model: res.model
      });
      showBanner(els.settingsTestBanner, `连接成功！旧模型已下线，已自动切换并保存为你账号可用的最新模型 ${res.model}（${res.ms}ms），现在可直接去拍照了。`);
    } else {
      showBanner(els.settingsTestBanner, `连接成功！模型 ${res.model} 响应正常（${res.ms}ms），点上方「保存设置」即可开拍。`);
    }
  } catch (err) {
    showBanner(els.settingsTestBanner, err?.message || '连接测试失败', true);
  }
});

els.clearKeyBtn.addEventListener('click', () => {
  els.apiKeyInput.value = '';
  saveSettings({ ...state.settings, apiKey: '' });
  showBanner(els.settingsTestBanner, '已清除当前浏览器本地保存的 API Key。');
  showBanner(els.statusBanner, '已清除当前浏览器本地保存的 API Key。');
});

els.generatePosterBtn.addEventListener('click', async () => {
  if (!state.currentReport) return;
  const pngUrl = await renderSnackPoster(state.currentReport);
  els.posterModalTitle.textContent = '避雷测评海报';
  els.posterPreviewImg.src = pngUrl;
  els.downloadPosterLink.href = pngUrl;
  els.downloadPosterLink.download = `清配料-${state.currentReport.productName.slice(0, 12)}.png`;
  els.posterModal.showModal();
});

els.generateMealPosterBtn.addEventListener('click', async () => {
  if (!state.currentMealReport) return;
  const pngUrl = await renderMealPoster(state.currentMealReport);
  els.posterModalTitle.textContent = '餐食热量打卡海报';
  els.posterPreviewImg.src = pngUrl;
  els.downloadPosterLink.href = pngUrl;
  els.downloadPosterLink.download = `清配料-餐食-${state.currentMealReport.mealName.slice(0, 10)}.png`;
  els.posterModal.showModal();
});

els.closePosterBtn.addEventListener('click', () => els.posterModal.close());

els.clearHistoryBtn.addEventListener('click', () => {
  state.history = [];
  localStorage.removeItem(STORAGE_KEY_HISTORY);
  renderHistory();
});

// 注册 Service Worker（相对路径，兼容本地与 GitHub Pages 子目录）
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// 启动初始化
renderProfiles();
renderSamples();
renderHistory();
renderDailyBudget();
renderMealSamples();
initConfig();
