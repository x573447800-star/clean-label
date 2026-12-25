// 识食 · 方案 05 抹茶拿铁撞色风双模式 PWA 控制器
import { PROFILES, evaluateSnack } from './shared/gb2760-engine.mjs?v=17';
import { OIL_LEVELS, PORTION_RATIOS, parseMealFromText, evaluateMeal } from './shared/meal-engine.mjs?v=17';
import {
  PROVIDER_PRESETS,
  VISION_EXTRACTION_PROMPT,
  MEAL_VISION_PROMPT,
  parseNutritionFromText,
  callVisionModel,
  testVisionConnection
} from './shared/vision-client.mjs?v=17';

const STORAGE_KEY_SETTINGS = 'clean_label_api_settings_v1';
const STORAGE_KEY_HISTORY = 'clean_label_scan_history_v1';
const STORAGE_KEY_DAILY = 'clean_label_daily_meals_v1';

const RING_CIRC_88 = 226.2; // 2 * PI * 36

// 面向年轻女性的清爽口吻人群映射（底层 100% 复用严谨的 5 档国标算法）
const PROFILE_UI_ORDER = ['diet', 'general', 'child', 'pregnant', 'low_sodium'];
const PROFILE_UI_COPY = {
  diet: { label: '轻控糖', focus: '严查隐形糖、高热量与反式脂肪，减脂期放心吃' },
  general: { label: '日常吃', focus: '避开科技狠活、人造奶油与冗余添加剂' },
  child: { label: '给娃挑', focus: '严查人工色素、防腐剂、代糖与隐形高钠' },
  pregnant: { label: '孕期选', focus: '严查咖啡因、酒精、高钠与争议防腐剂' },
  low_sodium: { label: '低钠去肿', focus: '严查高钠盐分与重口增鲜剂，告别水肿负担' }
};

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
        targetKcal: Number(parsed.targetKcal) || 1500,
        logs: Array.isArray(parsed.logs) ? parsed.logs : []
      };
    }
    return {
      dateKey: today,
      targetKcal: (parsed && Number(parsed.targetKcal)) || 1500,
      logs: []
    };
  } catch {
    return { dateKey: today, targetKcal: 1500, logs: [] };
  }
}

const state = {
  activeTab: 'snack',
  profileId: 'diet', // 默认更贴合年轻女性的「轻控糖」
  providers: Object.values(PROVIDER_PRESETS),
  hasLocalBackend: false,
  hasServerKey: false,
  settings: loadSettings(),
  currentSource: null,
  currentReport: null,
  currentImageDataUrl: '',
  history: loadHistory(),
  mealOilLevel: 'normal',
  mealPortionRatio: 1,
  currentMealSource: null,
  currentMealReport: null,
  currentMealImageDataUrl: '',
  daily: loadDailyData()
};

const els = {
  topbar: document.getElementById('topbar'),
  tabSnack: document.getElementById('tabSnack'),
  tabMeal: document.getElementById('tabMeal'),
  panelSnack: document.getElementById('panelSnack'),
  panelMeal: document.getElementById('panelMeal'),
  profileGroup: document.getElementById('profileGroup'),
  activeProfileBadge: document.getElementById('activeProfileBadge'),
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
  reportSection: document.getElementById('reportSection'),
  reportSheet: document.getElementById('reportSheet'),
  reportScoreRing: document.getElementById('reportScoreRing'),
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
  // 今日轻控卡仪表盘（方案 05 抹茶悬浮卡）
  dailyBudgetRing: document.getElementById('dailyBudgetRing'),
  dailyBudgetEatenNum: document.getElementById('dailyBudgetEatenNum'),
  dailyBudgetRemainingText: document.getElementById('dailyBudgetRemainingText'),
  dailyBudgetPct: document.getElementById('dailyBudgetPct'),
  dailyProteinVal: document.getElementById('dailyProteinVal'),
  dailyProteinBar: document.getElementById('dailyProteinBar'),
  dailyCarbVal: document.getElementById('dailyCarbVal'),
  dailyCarbBar: document.getElementById('dailyCarbBar'),
  dailyFatVal: document.getElementById('dailyFatVal'),
  dailyFatBar: document.getElementById('dailyFatBar'),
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
  mealReportSection: document.getElementById('mealReportSection'),
  mealReportSheet: document.getElementById('mealReportSheet'),
  mealScoreRing: document.getElementById('mealScoreRing'),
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
  lanHint: document.getElementById('lanHint'),
  forceUpdateBtn: document.getElementById('forceUpdateBtn'),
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

function getProfileLabel(id) {
  return PROFILE_UI_COPY[id]?.label || PROFILES.find((p) => p.id === id)?.label || '日常吃';
}

function saveSettings(next) {
  state.settings = next;
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(next));
  } catch {
    // 忽略存储限制
  }
  updateApiStatusUi();
}

function saveDailyData() {
  state.daily.dateKey = getTodayDateKey();
  try {
    localStorage.setItem(STORAGE_KEY_DAILY, JSON.stringify(state.daily));
  } catch {
    // 忽略存储限制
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
    profileLabel: getProfileLabel(state.profileId)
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
  els.apiStatusText.textContent = ready ? '已连接' : '配置 Key';
}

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
// 模块 A：扫配料
// ============================================================
function renderProfiles() {
  els.profileGroup.innerHTML = '';
  for (const id of PROFILE_UI_ORDER) {
    const meta = PROFILE_UI_COPY[id];
    if (!meta) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'profile-pill';
    btn.role = 'radio';
    btn.textContent = meta.label;
    btn.setAttribute('aria-checked', String(id === state.profileId));
    btn.addEventListener('click', () => {
      state.profileId = id;
      renderProfiles();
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
  const activeCopy = PROFILE_UI_COPY[state.profileId] || PROFILE_UI_COPY.diet;
  if (els.activeProfileBadge) {
    els.activeProfileBadge.textContent = `${activeCopy.label}模式`;
  }
  els.profileFocusText.textContent = activeCopy.focus;
}

function renderReport(report, imageDataUrl = '', shouldScroll = true) {
  state.currentReport = report;
  els.reportSection.hidden = false;
  els.reportSheet.dataset.grade = report.grade;

  els.reportProductName.textContent = report.productName;
  els.reportMeta.textContent = `${getProfileLabel(state.profileId)}模式 · 共 ${report.ingredientCount || 0} 种成分`;
  els.reportScore.textContent = String(report.score);
  els.reportVerdict.textContent = report.verdict;
  els.reportSummary.textContent = report.aiSummary ? `${report.aiSummary} ${report.summary}` : report.summary;

  const pct = Math.max(0.05, Math.min(1, report.score / 100));
  els.reportScoreRing.style.strokeDashoffset = String((RING_CIRC_88 * (1 - pct)).toFixed(2));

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
    els.energyCallout.innerHTML = `每 100g 约 <strong>${e.kcalPer100} 大卡</strong>（${e.kjPer100} kJ）；吃一整份（${e.servingSizeG}g）约 <strong>${e.totalKcal} 大卡</strong>，相当于 <strong>${e.riceBowls} 碗米饭</strong>，慢跑约 <strong>${e.jogMinutes} 分钟</strong>。`;
  } else {
    els.energyCallout.textContent = '未识别到营养表能量值，拍全营养成分表可精准换算大卡。';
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
    els.risksTitle.textContent = '成分拆解（配料很干净）';
    const li = document.createElement('li');
    li.className = 'risk-item';
    li.textContent = '没有发现反式脂肪马甲、人工色素、常见防腐剂或高危代糖，可以放心选。';
    els.risksList.appendChild(li);
  } else {
    els.risksTitle.textContent = `成分拆解（需留意 ${report.matchedRisks.length} 类）`;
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
      hits.textContent = `命中成分：${r.hits.join('、')}`;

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

    const badge = document.createElement('div');
    badge.className = `mini-ring-badge grade-${item.grade}`;
    badge.innerHTML = `<span class="mini-ring-val">${item.score}</span><span class="mini-ring-unit">分</span>`;

    const info = document.createElement('div');
    info.className = 'sample-info';
    const name = document.createElement('p');
    name.className = 'sample-name';
    name.textContent = item.productName;
    const meta = document.createElement('p');
    meta.className = 'sample-desc';
    meta.textContent = `${item.timeText} · ${item.profileLabel}`;
    info.append(name, meta);

    btn.append(badge, info);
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
// 模块 B：拍正餐 + 今日轻控卡仪表盘
// ============================================================
function renderDailyBudget() {
  const today = getTodayDateKey();
  if (state.daily.dateKey !== today) {
    state.daily.dateKey = today;
    state.daily.logs = [];
    saveDailyData();
  }

  const target = state.daily.targetKcal || 1500;
  const totalKcal = state.daily.logs.reduce((s, l) => s + (Number(l.kcal) || 0), 0);
  const totalProtein = Number(state.daily.logs.reduce((s, l) => s + (Number(l.proteinG) || 0), 0).toFixed(1));
  const totalFat = Number(state.daily.logs.reduce((s, l) => s + (Number(l.fatG) || 0), 0).toFixed(1));
  const totalCarb = Number(state.daily.logs.reduce((s, l) => s + (Number(l.carbG) || 0), 0).toFixed(1));

  els.dailyBudgetEatenNum.textContent = String(totalKcal);

  const diff = target - totalKcal;
  if (diff >= 0) {
    els.dailyBudgetRemainingText.textContent = `目标 ${target} · 还能吃 ${diff} 大卡`;
    els.dailyBudgetRemainingText.classList.remove('is-over');
    els.dailyBudgetRing.classList.remove('is-over');
  } else {
    els.dailyBudgetRemainingText.textContent = `目标 ${target} · 已超标 ${Math.abs(diff)} 大卡`;
    els.dailyBudgetRemainingText.classList.add('is-over');
    els.dailyBudgetRing.classList.add('is-over');
  }

  const ratio = Math.min(1, totalKcal / Math.max(1, target));
  const pctNum = Math.round((totalKcal / Math.max(1, target)) * 100);
  els.dailyBudgetPct.textContent = `${pctNum}%`;
  els.dailyBudgetRing.style.strokeDashoffset = String((RING_CIRC_88 * (1 - ratio)).toFixed(2));

  // 女性常见轻控卡日均参考：蛋白 65g / 碳水 170g / 脂肪 50g
  els.dailyProteinVal.textContent = `${totalProtein}g`;
  els.dailyCarbVal.textContent = `${totalCarb}g`;
  els.dailyFatVal.textContent = `${totalFat}g`;
  els.dailyProteinBar.style.width = `${Math.min(100, Math.round((totalProtein / 65) * 100))}%`;
  els.dailyCarbBar.style.width = `${Math.min(100, Math.round((totalCarb / 170) * 100))}%`;
  els.dailyFatBar.style.width = `${Math.min(100, Math.round((totalFat / 50) * 100))}%`;

  els.dailyTargetInput.value = String(target);

  if (state.daily.logs.length === 0) {
    els.todayLogsDetails.hidden = true;
  } else {
    els.todayLogsDetails.hidden = false;
    els.todayLogsSummary.textContent = `今日已记 ${state.daily.logs.length} 顿，点击展开`;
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
      meta.textContent = `${log.kcal} 大卡 · 蛋白 ${log.proteinG}g / 碳水 ${log.carbG}g / 脂 ${log.fatG}g`;
      info.append(name, meta);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'subtle-action danger-text';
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

  const pct = Math.max(0.08, Math.min(1, report.score / 100));
  els.mealScoreRing.style.strokeDashoffset = String((RING_CIRC_88 * (1 - pct)).toFixed(2));

  if (imageDataUrl) {
    els.mealPreviewWrap.hidden = false;
    els.mealPreviewImg.src = imageDataUrl;
  } else {
    els.mealPreviewWrap.hidden = true;
    els.mealPreviewImg.removeAttribute('src');
  }

  renderMealAdjustControls();

  const m = report.macros;
  els.barProtein.style.width = `${m.proteinPct}%`;
  els.barCarb.style.width = `${m.carbPct}%`;
  els.barFat.style.width = `${m.fatPct}%`;

  els.mealMacroGrid.innerHTML = `
    <div class="macro-cell"><dt>蛋白质 ${m.proteinPct}%</dt><dd class="grade-green">${m.proteinG}g</dd></div>
    <div class="macro-cell"><dt>碳水 ${m.carbPct}%</dt><dd class="grade-yellow">${m.carbG}g</dd></div>
    <div class="macro-cell"><dt>脂肪 ${m.fatPct}%</dt><dd class="grade-red">${m.fatG}g</dd></div>
  `;
  els.mealBurnNote.textContent = `约等于 ${report.riceBowls} 碗标准米饭，慢跑约 ${report.jogMinutes} 分钟可消耗完。`;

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

  els.mealTipsList.innerHTML = '';
  for (const tip of report.tips || []) {
    const li = document.createElement('li');
    li.className = 'swap-item';
    li.textContent = tip;
    els.mealTipsList.appendChild(li);
  }

  els.logMealTodayBtn.textContent = `记入今日饮食（+${report.totalKcal} 大卡）`;

  if (shouldScroll) {
    els.mealReportSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

// ============================================================
// 图片低内存压缩 + iOS 相机切回防断链 + 视觉模型直连/代理双通道
// ============================================================
async function compressImageFile(file) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('图片格式无法解码，请换普通照片或截图重试'));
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
  showBanner(els.statusBanner, '正在压缩照片并准备读取配料表...');
  try {
    const compressedUrl = await compressImageFile(file);
    await waitForPageActive();
    const kb = Math.round((compressedUrl.length * 3) / 4 / 1024);
    showBanner(els.statusBanner, `照片已优化至 ${kb} KB，正在分析成分与热量...`);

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
      renderReport(data.report, compressedUrl, true);
      pushHistory(data.rawExtracted, data.report);
      return;
    }

    const apiKey = String(state.settings.apiKey || '').trim();
    if (!apiKey) {
      showBanner(els.statusBanner, '拍照识图前请先点右上角「配置 Key」，或者点下方「粘贴文字查」直接免费测。', true);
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
  showBanner(els.mealStatusBanner, '正在压缩餐食照片并准备估算热量...');
  try {
    const compressedUrl = await compressImageFile(file);
    await waitForPageActive();
    const kb = Math.round((compressedUrl.length * 3) / 4 / 1024);
    showBanner(els.mealStatusBanner, `照片已优化至 ${kb} KB，正在拆解每道菜的热量...`);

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
      renderMealReport(data.report, compressedUrl, true);
      return;
    }

    const apiKey = String(state.settings.apiKey || '').trim();
    if (!apiKey) {
      showBanner(els.mealStatusBanner, '拍餐前请先点右上角「配置 Key」，或点下方「输菜名算热量」直接体验。', true);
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
    renderMealReport(report, compressedUrl, true);
  } catch (err) {
    showBanner(els.mealStatusBanner, err?.message || '餐食照片处理失败，请重试', true);
  } finally {
    els.mealCameraInput.value = '';
    els.mealGalleryInput.value = '';
  }
}

// ============================================================
// 识食 · 小红书奶油杂志风 9:16 避雷与打卡海报渲染引擎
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

function drawSoftPosterRing(ctx, cx, cy, radius, ratio, color, mainText, subText) {
  ctx.save();
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#EEF1ED';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.06, Math.min(1, ratio)));
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = '800 64px "SF Pro Rounded", "PingFang SC", sans-serif';
  ctx.fillText(mainText, cx, cy + 16);
  ctx.fillStyle = '#68756E';
  ctx.font = '600 26px "PingFang SC", sans-serif';
  ctx.fillText(subText, cx, cy + 54);
  ctx.textAlign = 'left';
}

async function renderSnackPoster(report) {
  const canvas = els.posterCanvas;
  const ctx = canvas.getContext('2d');
  const W = 1080;
  const H = 1920;

  const palette = {
    green: { main: '#527441', soft: '#EEF4E9', label: '绿灯 · 安心选' },
    yellow: { main: '#D9891E', soft: '#FFF6E5', label: '黄灯 · 偶尔吃' },
    red: { main: '#E04B5C', soft: '#FFEFF1', label: '红灯 · 建议避雷' }
  }[report.grade] || { main: '#527441', soft: '#EEF4E9', label: '成分测评' };

  // 方案 05 抹茶拿铁撞色海报底：上方浓郁抹茶绿横幅 + 下方奶油拿铁白底
  ctx.fillStyle = '#F6F7F1';
  ctx.fillRect(0, 0, W, H);
  const topGrad = ctx.createLinearGradient(0, 0, 0, 380);
  topGrad.addColorStop(0, '#4E703D');
  topGrad.addColorStop(1, '#6E9157');
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.roundRect(0, -40, W, 420, 48);
  ctx.fill();

  // 顶部纯白品牌标
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 48px "PingFang SC", sans-serif';
  ctx.fillText('识食 · 成分红黑榜实测', 72, 118);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '500 31px "PingFang SC", sans-serif';
  ctx.fillText(`${getProfileLabel(state.profileId)}模式  ·  共识别 ${report.ingredientCount} 种成分`, 72, 174);

  // 纯白大圆角卡片
  const cardX = 60;
  const cardY = 224;
  const cardW = W - 120;
  const cardH = 1490;
  ctx.save();
  ctx.shadowColor = 'rgba(31, 45, 38, 0.08)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 44);
  ctx.fill();
  ctx.restore();

  // 商品标题与右侧柔和圆环
  ctx.fillStyle = '#1F2723';
  ctx.font = '700 46px "PingFang SC", sans-serif';
  let y = cardY + 104;
  for (const l of wrapCanvasText(ctx, report.productName, 580, 2)) {
    ctx.fillText(l, cardX + 56, y);
    y += 62;
  }
  ctx.fillStyle = palette.main;
  ctx.font = '700 31px "PingFang SC", sans-serif';
  ctx.fillText(palette.label, cardX + 56, y + 18);

  drawSoftPosterRing(ctx, cardX + cardW - 144, cardY + 148, 94, report.score / 100, palette.main, String(report.score), '成分分');

  // 柔和判词条
  const verdictY = cardY + 278;
  ctx.fillStyle = palette.soft;
  ctx.beginPath();
  ctx.roundRect(cardX + 48, verdictY, cardW - 96, 148, 28);
  ctx.fill();
  ctx.fillStyle = palette.main;
  ctx.font = '700 37px "PingFang SC", sans-serif';
  ctx.fillText(report.verdict, cardX + 80, verdictY + 58);
  ctx.fillStyle = '#38443E';
  ctx.font = '500 29px "PingFang SC", sans-serif';
  wrapCanvasText(ctx, report.summary, cardW - 160, 2).forEach((line, idx) => {
    ctx.fillText(line, cardX + 80, verdictY + 108 + idx * 38);
  });

  // 热量换算区
  let cursorY = verdictY + 198;
  ctx.fillStyle = '#1F2723';
  ctx.font = '700 33px "PingFang SC", sans-serif';
  ctx.fillText('热量换算与营养（每 100g）', cardX + 56, cursorY);
  cursorY += 28;

  ctx.fillStyle = '#F2F8F4';
  ctx.beginPath();
  ctx.roundRect(cardX + 48, cursorY, cardW - 96, 146, 24);
  ctx.fill();

  const e = report.energy;
  ctx.fillStyle = '#2D9C66';
  ctx.font = '700 31px "PingFang SC", sans-serif';
  const energyLine =
    e.kjPer100 > 0
      ? `一整份(${e.servingSizeG}g) ≈ ${e.totalKcal} 大卡  ≈ ${e.riceBowls} 碗米饭 / 慢跑 ${e.jogMinutes} 分钟`
      : '未录入能量表数据';
  ctx.fillText(energyLine, cardX + 76, cursorY + 56);

  const fmtM = (v, unit) => (v === null || v === undefined ? '未填' : `${v}${unit}`);
  ctx.fillStyle = '#5B6962';
  ctx.font = '600 28px "PingFang SC", sans-serif';
  ctx.fillText(
    `蛋白质 ${fmtM(report.macros.proteinG, 'g')}   ·   脂肪 ${fmtM(report.macros.fatG, 'g')}   ·   碳水 ${fmtM(report.macros.carbG, 'g')}   ·   钠 ${fmtM(report.macros.sodiumMg, 'mg')}`,
    cardX + 76,
    cursorY + 110
  );

  const swapY = cardY + cardH - 186;
  const maxContentY = swapY - 62;

  cursorY += 198;
  if (report.tricks.length > 0) {
    ctx.fillStyle = '#D64556';
    ctx.font = '700 33px "PingFang SC", sans-serif';
    ctx.fillText('抓到的营销小套路', cardX + 56, cursorY);
    cursorY += 38;
    for (const trick of report.tricks.slice(0, 2)) {
      if (cursorY + 114 > maxContentY) break;
      ctx.fillStyle = '#FFF7F0';
      ctx.beginPath();
      ctx.roundRect(cardX + 48, cursorY - 20, cardW - 96, 108, 20);
      ctx.fill();
      ctx.fillStyle = '#D64556';
      ctx.font = '700 28px "PingFang SC", sans-serif';
      ctx.fillText(trick.title, cardX + 74, cursorY + 14);
      ctx.fillStyle = '#38443E';
      ctx.font = '400 26px "PingFang SC", sans-serif';
      wrapCanvasText(ctx, trick.detail, cardW - 150, 2).forEach((l, i) => ctx.fillText(l, cardX + 74, cursorY + 50 + i * 32));
      cursorY += 122;
    }
  }

  if (cursorY + 108 <= maxContentY) {
    ctx.fillStyle = '#1F2723';
    ctx.font = '700 33px "PingFang SC", sans-serif';
    ctx.fillText(report.matchedRisks.length ? '重点留意成分' : '成分干净度验证', cardX + 56, cursorY + 10);
    cursorY += 54;
    if (report.matchedRisks.length === 0) {
      ctx.fillStyle = '#2D9C66';
      ctx.font = '600 29px "PingFang SC", sans-serif';
      ctx.fillText('未检出反式脂肪马甲、人工色素、常见防腐剂与高危代糖。', cardX + 56, cursorY);
    } else {
      let drawn = 0;
      for (const r of report.matchedRisks) {
        if (drawn >= 3 || cursorY + 84 > maxContentY) break;
        ctx.fillStyle = r.severity === 'high' ? '#D64556' : '#D9891E';
        ctx.font = '700 29px "PingFang SC", sans-serif';
        ctx.fillText(`${r.category}（-${r.penalty}分）`, cardX + 56, cursorY);
        ctx.fillStyle = '#68756E';
        ctx.font = '500 26px "PingFang SC", sans-serif';
        const hitLine = wrapCanvasText(ctx, `命中：${r.hits.join('、')}`, cardW - 120, 1)[0];
        ctx.fillText(hitLine, cardX + 56, cursorY + 38);
        cursorY += 90;
        drawn += 1;
      }
      const remaining = report.matchedRisks.length - drawn;
      if (remaining > 0 && cursorY + 32 <= maxContentY) {
        ctx.fillStyle = '#919E97';
        ctx.font = '500 25px "PingFang SC", sans-serif';
        ctx.fillText(`另有 ${remaining} 项轻度留意项，详见完整报告`, cardX + 56, cursorY + 4);
      }
    }
  }

  ctx.strokeStyle = '#EFF2EE';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 48, swapY - 26);
  ctx.lineTo(cardX + cardW - 48, swapY - 26);
  ctx.stroke();

  ctx.fillStyle = '#2D9C66';
  ctx.font = '700 31px "PingFang SC", sans-serif';
  ctx.fillText('更安心的平替方向', cardX + 56, swapY + 18);
  ctx.fillStyle = '#38443E';
  ctx.font = '500 27px "PingFang SC", sans-serif';
  const swapText = (report.swapSuggestions && report.swapSuggestions[0]) || '优先选配料不超过 5 行、无冗余添加剂的原味款';
  wrapCanvasText(ctx, swapText, cardW - 110, 2).forEach((l, i) => ctx.fillText(l, cardX + 56, swapY + 64 + i * 38));

  ctx.fillStyle = '#68756E';
  ctx.font = '600 30px "PingFang SC", sans-serif';
  ctx.fillText('识食 · 买零食前拍一拍，轻松控糖不踩雷', 72, H - 84);
  return canvas.toDataURL('image/png');
}

async function renderMealPoster(report) {
  const canvas = els.posterCanvas;
  const ctx = canvas.getContext('2d');
  const W = 1080;
  const H = 1920;

  const palette = {
    green: { main: '#527441', soft: '#EEF4E9', label: '轻盈均衡餐' },
    yellow: { main: '#D9891E', soft: '#FFF6E5', label: '注意控油餐' },
    red: { main: '#E04B5C', soft: '#FFEFF1', label: '高热量预警' }
  }[report.grade] || { main: '#527441', soft: '#EEF4E9', label: '今日饮食记录' };

  ctx.fillStyle = '#F6F7F1';
  ctx.fillRect(0, 0, W, H);
  const topGrad = ctx.createLinearGradient(0, 0, 0, 380);
  topGrad.addColorStop(0, '#4E703D');
  topGrad.addColorStop(1, '#6E9157');
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.roundRect(0, -40, W, 420, 48);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 48px "PingFang SC", sans-serif';
  ctx.fillText('识食 · 今日饮食热量打卡', 72, 118);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '500 31px "PingFang SC", sans-serif';
  ctx.fillText(`${report.oilLevel.label}  ·  均衡度 ${report.score} 分  ·  约 ${report.totalGrams}g`, 72, 174);

  const cardX = 60;
  const cardY = 224;
  const cardW = W - 120;
  const cardH = 1490;
  ctx.save();
  ctx.shadowColor = 'rgba(31, 45, 38, 0.08)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 44);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#1F2723';
  ctx.font = '700 44px "PingFang SC", sans-serif';
  let y = cardY + 104;
  for (const l of wrapCanvasText(ctx, report.mealName, 540, 2)) {
    ctx.fillText(l, cardX + 56, y);
    y += 58;
  }
  ctx.fillStyle = palette.main;
  ctx.font = '700 30px "PingFang SC", sans-serif';
  ctx.fillText(palette.label, cardX + 56, y + 18);

  drawSoftPosterRing(ctx, cardX + cardW - 144, cardY + 148, 94, report.score / 100, palette.main, String(report.totalKcal), '大卡');

  const verdictY = cardY + 278;
  ctx.fillStyle = palette.soft;
  ctx.beginPath();
  ctx.roundRect(cardX + 48, verdictY, cardW - 96, 146, 28);
  ctx.fill();
  ctx.fillStyle = palette.main;
  ctx.font = '700 36px "PingFang SC", sans-serif';
  ctx.fillText(report.verdict, cardX + 80, verdictY + 58);
  ctx.fillStyle = '#38443E';
  ctx.font = '500 29px "PingFang SC", sans-serif';
  ctx.fillText(`约等于 ${report.riceBowls} 碗标准米饭 · 慢跑约 ${report.jogMinutes} 分钟消耗`, cardX + 80, verdictY + 108);

  let cursorY = verdictY + 202;
  const m = report.macros;
  ctx.fillStyle = '#1F2723';
  ctx.font = '700 33px "PingFang SC", sans-serif';
  ctx.fillText('三大营养素供能占比', cardX + 56, cursorY);
  cursorY += 26;

  const barW = cardW - 112;
  const barH = 22;
  const pW = Math.round((barW * m.proteinPct) / 100);
  const cW = Math.round((barW * m.carbPct) / 100);
  const fW = Math.max(0, barW - pW - cW);
  ctx.fillStyle = '#3BB679';
  ctx.fillRect(cardX + 56, cursorY, pW, barH);
  ctx.fillStyle = '#F2AE43';
  ctx.fillRect(cardX + 56 + pW, cursorY, cW, barH);
  ctx.fillStyle = '#F06A7A';
  ctx.fillRect(cardX + 56 + pW + cW, cursorY, fW, barH);

  cursorY += 68;
  ctx.fillStyle = '#38443E';
  ctx.font = '600 29px "PingFang SC", sans-serif';
  ctx.fillText(
    `蛋白质 ${m.proteinG}g (${m.proteinPct}%)   ·   碳水 ${m.carbG}g (${m.carbPct}%)   ·   脂肪 ${m.fatG}g (${m.fatPct}%)`,
    cardX + 56,
    cursorY
  );

  const tipY = cardY + cardH - 190;
  const maxContentY = tipY - 62;
  cursorY += 72;

  ctx.fillStyle = '#1F2723';
  ctx.font = '700 33px "PingFang SC", sans-serif';
  ctx.fillText('本餐逐菜明细', cardX + 56, cursorY);
  cursorY += 52;

  let drawn = 0;
  for (const dish of report.items) {
    if (drawn >= 5 || cursorY + 84 > maxContentY) break;
    ctx.fillStyle = dish.isHiddenOil ? '#E04B5C' : '#1F2723';
    ctx.font = '700 29px "PingFang SC", sans-serif';
    ctx.fillText(`${dish.name}（约 ${dish.grams}g）`, cardX + 56, cursorY);
    ctx.textAlign = 'right';
    ctx.fillText(`${dish.kcal} 大卡`, cardX + cardW - 56, cursorY);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#68756E';
    ctx.font = '500 25px "PingFang SC", sans-serif';
    ctx.fillText(`蛋白 ${dish.proteinG}g · 脂肪 ${dish.fatG}g · 碳水 ${dish.carbG}g`, cardX + 56, cursorY + 36);
    cursorY += 90;
    drawn += 1;
  }

  ctx.strokeStyle = '#EFF2EE';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 48, tipY - 26);
  ctx.lineTo(cardX + cardW - 48, tipY - 26);
  ctx.stroke();

  ctx.fillStyle = '#2D9C66';
  ctx.font = '700 31px "PingFang SC", sans-serif';
  ctx.fillText('怎么吃更轻盈', cardX + 56, tipY + 18);
  ctx.fillStyle = '#38443E';
  ctx.font = '500 27px "PingFang SC", sans-serif';
  const mainTip = (report.tips && report.tips[0]) || '下一餐补足绿叶蔬菜与清淡优质蛋白，保持热量平衡。';
  wrapCanvasText(ctx, mainTip, cardW - 110, 2).forEach((l, i) => ctx.fillText(l, cardX + 56, tipY + 64 + i * 38));

  ctx.fillStyle = '#68756E';
  ctx.font = '600 30px "PingFang SC", sans-serif';
  ctx.fillText('识食 · 轻控糖配料 × 正餐热量小助手', 72, H - 84);
  return canvas.toDataURL('image/png');
}

// ============================================================
// 初始化与事件绑定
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
  populateProviderSelect('siliconflow');
  updateApiStatusUi();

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
      els.lanHint.textContent = `同一 Wi-Fi 手机访问：${data.lanUrl}`;
    }

    populateProviderSelect(data.serverProvider || 'siliconflow');
  } catch {
    state.hasLocalBackend = false;
  }
}

window.addEventListener('scroll', () => {
  els.topbar.classList.toggle('is-scrolled', window.scrollY > 8);
}, { passive: true });

els.tabSnack.addEventListener('click', () => switchTab('snack'));
els.tabMeal.addEventListener('click', () => switchTab('meal'));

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
  showBanner(els.statusBanner, '正在按国标规则解析成分...');
  try {
    const payload = {
      productName: els.pasteProductName.value.trim() || '零食成分检测',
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
    renderReport(report, '', true);
    pushHistory(source, report);
  } catch (err) {
    showBanner(els.statusBanner, err?.message || '分析失败，请重试', true);
  }
});

els.editTargetBtn.addEventListener('click', () => {
  els.targetEditorForm.hidden = !els.targetEditorForm.hidden;
  if (!els.targetEditorForm.hidden) els.dailyTargetInput.focus();
});

els.targetEditorForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const nextVal = Math.max(1000, Math.min(3500, Number(els.dailyTargetInput.value) || 1500));
  state.daily.targetKcal = nextVal;
  saveDailyData();
  els.targetEditorForm.hidden = true;
  renderDailyBudget();
});

els.targetEditorForm.querySelectorAll('.preset-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    const val = Number(chip.dataset.kcal) || 1500;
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
    showBanner(els.mealStatusBanner, '请先输入菜名，例如：鸡胸肉沙拉 + 冰美式', true);
    return;
  }
  showBanner(els.mealStatusBanner, '正在按中餐营养基准拆解热量...');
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
  const msg = '视觉模型设置已保存到手机本地，现在可直接拍配料或拍正餐了。';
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
      showBanner(els.settingsTestBanner, `连接成功！已自动切换为你账号可用的最新模型 ${res.model}（${res.ms}ms）。`);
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
  els.posterModalTitle.textContent = '识食 · 红黑榜避雷海报';
  els.posterPreviewImg.src = pngUrl;
  els.downloadPosterLink.href = pngUrl;
  els.downloadPosterLink.download = `识食-${state.currentReport.productName.slice(0, 12)}.png`;
  els.posterModal.showModal();
});

els.generateMealPosterBtn.addEventListener('click', async () => {
  if (!state.currentMealReport) return;
  const pngUrl = await renderMealPoster(state.currentMealReport);
  els.posterModalTitle.textContent = '识食 · 今日饮食打卡海报';
  els.posterPreviewImg.src = pngUrl;
  els.downloadPosterLink.href = pngUrl;
  els.downloadPosterLink.download = `识食-餐食-${state.currentMealReport.mealName.slice(0, 10)}.png`;
  els.posterModal.showModal();
});

els.closePosterBtn.addEventListener('click', () => els.posterModal.close());

els.clearHistoryBtn.addEventListener('click', () => {
  state.history = [];
  localStorage.removeItem(STORAGE_KEY_HISTORY);
  renderHistory();
});

// 底部「更新版本」：清缓存 + 卸载旧 Service Worker + 强制拉取公网最新版
if (els.forceUpdateBtn) {
  els.forceUpdateBtn.addEventListener('click', async () => {
    els.forceUpdateBtn.textContent = '正在更新...';
    els.forceUpdateBtn.disabled = true;
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // 忽略清理异常，继续强制刷新
    }
    const cleanUrl = `${window.location.origin}${window.location.pathname}?t=${Date.now()}`;
    window.location.replace(cleanUrl);
  });
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js?v=17').catch(() => {});
  });
}

renderProfiles();
renderHistory();
renderDailyBudget();
initConfig();
