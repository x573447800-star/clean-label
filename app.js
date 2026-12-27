// 识食 v28 · 极净三栏（正餐 / 宠粮 / 配料）+ 顶栏极简体重要素收纳 + 免填 Key 云端直连
import { PROFILES, evaluateSnack, evaluateSnackMultiGoals } from './shared/gb2760-engine.mjs?v=28';
import { OIL_LEVELS, PORTION_RATIOS, parseMealFromText, evaluateMeal } from './shared/meal-engine.mjs?v=28';
import {
  PROVIDER_PRESETS,
  VISION_EXTRACTION_PROMPT,
  MEAL_VISION_PROMPT,
  parseNutritionFromText,
  callVisionModel,
  testVisionConnection
} from './shared/vision-client.mjs?v=28';
import {
  MEMBERSHIP_PLANS,
  createInitialTrialRecord,
  getMembershipStatus,
  redeemActivationCode
} from './shared/trial-engine.mjs?v=28';
import {
  PET_SPECIES,
  PET_GOALS,
  PET_FOOD_DEMO_SAMPLES,
  evaluatePetFood,
  checkPetSafetyText,
  evaluatePetSafetyResult
} from './shared/pet-food-engine.mjs?v=28';

const CLOUD_GATEWAY_BASE = 'https://api.hmclab.cn';
const STORAGE_KEY_CLIENT_ID = 'shishi_cloud_client_id_v1';
const STORAGE_KEY_SETTINGS = 'clean_label_api_settings_v1';
const STORAGE_KEY_HISTORY = 'clean_label_scan_history_v1';
const STORAGE_KEY_DAILY = 'clean_label_daily_meals_v1';
const STORAGE_KEY_WEIGHT = 'shishi_weight_data_v1';
const STORAGE_KEY_GOALS = 'shishi_selected_goals_v1';
const STORAGE_KEY_TRIAL = 'shishi_trial_membership_v1';
const STORAGE_KEY_PET_PREFS = 'shishi_pet_prefs_v1';
const STORAGE_KEY_PET_HISTORY = 'shishi_pet_history_v1';

const PET_QUICK_CHIPS = ['葡萄', '百合', '洋葱', '大蒜', '巧克力', '木糖醇', '牛油果', '夏威夷果', '布洛芬', '绿萝', '鸡胸肉', '蓝莓'];

const RING_CIRC_88 = 226.2; // 2 * PI * 36
const RING_CIRC_48 = 119.38; // 2 * PI * 19

// 5 颗圆形星环偏好映射（顺时针从 12 点起：轻糖控 / 日常吃 / 给娃挑 / 润肤选 / 低钠去肿）
const PROFILE_UI_ORDER = ['diet', 'general', 'child', 'skin', 'low_sodium'];
const PROFILE_UI_COPY = {
  diet: {
    label: '轻糖控',
    circleLines: ['轻糖控'],
    focus: '严查隐形糖、高热量与反式脂肪，减脂期放心吃'
  },
  general: {
    label: '日常吃',
    circleLines: ['日常吃'],
    focus: '避开科技狠活、人造奶油与冗余添加剂'
  },
  child: {
    label: '给娃挑',
    circleLines: ['给娃挑'],
    focus: '严查人工色素、防腐剂、代糖与隐形高钠'
  },
  skin: {
    label: '润肤选',
    circleLines: ['润肤选'],
    focus: '抗糖抗痘，严查游离糖、精炼油与高钠促炎成分'
  },
  low_sodium: {
    label: '低钠去肿',
    circleLines: ['低钠', '去肿'],
    focus: '严查高钠盐分与重口增鲜剂，告别水肿负担'
  }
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

function loadWeightData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_WEIGHT);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object') {
      return {
        unit: 'kg',
        targetKg: Number(parsed.targetKg) > 0 ? Number(parsed.targetKg) : null,
        heightCm: Number(parsed.heightCm) > 0 ? Number(parsed.heightCm) : null,
        logs: Array.isArray(parsed.logs) ? parsed.logs : []
      };
    }
  } catch {
    // 忽略本地存储异常
  }
  return { unit: 'kg', targetKg: null, heightCm: null, logs: [] };
}

function loadSelectedGoals() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_GOALS);
    const arr = raw ? JSON.parse(raw) : null;
    if (Array.isArray(arr)) {
      const cleaned = arr.filter((id) => PROFILE_UI_ORDER.includes(id));
      if (cleaned.length > 0) return cleaned;
    }
  } catch {
    // 忽略异常
  }
  // 默认开启年轻女性最高频双目标：轻糖控 + 润肤选
  return ['diet', 'skin'];
}

function scoreToTier(score) {
  const s = Number(score) || 0;
  if (s >= 85) return { tier: 'excellent', label: '非常安心' };
  if (s >= 70) return { tier: 'good', label: '还不错' };
  if (s >= 48) return { tier: 'warn', label: '需留意' };
  return { tier: 'bad', label: '建议避雷' };
}

function loadTrialRecord() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TRIAL);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Number(parsed.trialStartedAt) > 0) {
        return {
          ...createInitialTrialRecord(parsed.trialStartedAt),
          ...parsed,
          usedCodes: Array.isArray(parsed.usedCodes) ? parsed.usedCodes : []
        };
      }
    }
  } catch {
    // 忽略本地存储异常
  }
  const initial = createInitialTrialRecord(Date.now());
  try {
    localStorage.setItem(STORAGE_KEY_TRIAL, JSON.stringify(initial));
  } catch {
    // 忽略存储限制
  }
  return initial;
}

const initialGoals = loadSelectedGoals();

const state = {
  activeTab: 'meal',
  lastMainTab: 'meal',
  selectedGoals: initialGoals,
  profileId: initialGoals[0] || 'diet',
  providers: Object.values(PROVIDER_PRESETS),
  hasLocalBackend: false,
  hasServerKey: false,
  settings: loadSettings(),
  currentSource: null,
  currentReport: null,
  currentImageDataUrl: '',
  selectedIngIndex: 0,
  history: loadHistory(),
  mealOilLevel: 'normal',
  mealPortionRatio: 1,
  currentMealSource: null,
  currentMealReport: null,
  currentMealImageDataUrl: '',
  daily: loadDailyData(),
  weight: loadWeightData(),
  weightTag: '晨起空腹',
  trial: loadTrialRecord(),
  selectedPlanId: 'yearly',
  // 识宠粮状态
  petMode: 'food',
  petSpecies: 'cat',
  petGoals: ['adult', 'sensitive'],
  petDemoIndex: 0,
  petHistory: (() => {
    try {
      const arr = JSON.parse(localStorage.getItem(STORAGE_KEY_PET_HISTORY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  })(),
  currentPetSource: null,
  currentPetReport: null,
  currentPetImageDataUrl: '',
  selectedPetIngIndex: 0
};

const els = {
  topbar: document.getElementById('topbar'),
  goalCountChip: document.getElementById('goalCountChip'),
  tabSnack: document.getElementById('tabSnack'),
  tabMeal: document.getElementById('tabMeal'),
  tabWeight: document.getElementById('tabWeight'),
  tabPet: document.getElementById('tabPet'),
  openWeightTabBtn: document.getElementById('openWeightTabBtn'),
  backFromWeightBtn: document.getElementById('backFromWeightBtn'),
  panelSnack: document.getElementById('panelSnack'),
  panelMeal: document.getElementById('panelMeal'),
  panelWeight: document.getElementById('panelWeight'),
  panelPet: document.getElementById('panelPet'),
  // 识宠粮模块元素
  petSpeciesHint: document.getElementById('petSpeciesHint'),
  petModeFoodBtn: document.getElementById('petModeFoodBtn'),
  petModeSafetyBtn: document.getElementById('petModeSafetyBtn'),
  petSpeciesGroup: document.getElementById('petSpeciesGroup'),
  petFoodSubpanel: document.getElementById('petFoodSubpanel'),
  petSafetySubpanel: document.getElementById('petSafetySubpanel'),
  petGoalGroup: document.getElementById('petGoalGroup'),
  petFoodCameraCta: document.getElementById('petFoodCameraCta'),
  petFoodCameraInput: document.getElementById('petFoodCameraInput'),
  petFoodGalleryLabel: document.getElementById('petFoodGalleryLabel'),
  petFoodGalleryInput: document.getElementById('petFoodGalleryInput'),
  togglePetPasteBtn: document.getElementById('togglePetPasteBtn'),
  petDemoSampleBtn: document.getElementById('petDemoSampleBtn'),
  petTrialPillBtn: document.getElementById('petTrialPillBtn'),
  petTrialPillText: document.getElementById('petTrialPillText'),
  petPasteForm: document.getElementById('petPasteForm'),
  petPasteName: document.getElementById('petPasteName'),
  petPasteIngredients: document.getElementById('petPasteIngredients'),
  petGaProtein: document.getElementById('petGaProtein'),
  petGaFat: document.getElementById('petGaFat'),
  petGaMoisture: document.getElementById('petGaMoisture'),
  petGaFiber: document.getElementById('petGaFiber'),
  petGaAsh: document.getElementById('petGaAsh'),
  petGaCa: document.getElementById('petGaCa'),
  petGaP: document.getElementById('petGaP'),
  petGaTaurine: document.getElementById('petGaTaurine'),
  petFoodStatusBanner: document.getElementById('petFoodStatusBanner'),
  petSafetySearchInput: document.getElementById('petSafetySearchInput'),
  petSafetyClearBtn: document.getElementById('petSafetyClearBtn'),
  petQuickChipGroup: document.getElementById('petQuickChipGroup'),
  petSafetyCameraCta: document.getElementById('petSafetyCameraCta'),
  petSafetyCameraInput: document.getElementById('petSafetyCameraInput'),
  petSafetyGalleryLabel: document.getElementById('petSafetyGalleryLabel'),
  petSafetyGalleryInput: document.getElementById('petSafetyGalleryInput'),
  petSafetyStatusBanner: document.getElementById('petSafetyStatusBanner'),
  petSafetyAiCard: document.getElementById('petSafetyAiCard'),
  petSafetyList: document.getElementById('petSafetyList'),
  petReportSection: document.getElementById('petReportSection'),
  petReportSheet: document.getElementById('petReportSheet'),
  petPreviewImg: document.getElementById('petPreviewImg'),
  petThumbFallback: document.getElementById('petThumbFallback'),
  petReportScore: document.getElementById('petReportScore'),
  petReportVerdict: document.getElementById('petReportVerdict'),
  petReportName: document.getElementById('petReportName'),
  petReportMeta: document.getElementById('petReportMeta'),
  petAiQuickTake: document.getElementById('petAiQuickTake'),
  petMoistureNote: document.getElementById('petMoistureNote'),
  petDmGrid: document.getElementById('petDmGrid'),
  petCapBox: document.getElementById('petCapBox'),
  petTricksBlock: document.getElementById('petTricksBlock'),
  petTricksList: document.getElementById('petTricksList'),
  petGoalsCountLabel: document.getElementById('petGoalsCountLabel'),
  petGoalBreakdownList: document.getElementById('petGoalBreakdownList'),
  petIngredientStatsText: document.getElementById('petIngredientStatsText'),
  petIngredientPillWall: document.getElementById('petIngredientPillWall'),
  petIngredientDetailCard: document.getElementById('petIngredientDetailCard'),
  petIngDetailName: document.getElementById('petIngDetailName'),
  petIngDetailCat: document.getElementById('petIngDetailCat'),
  petIngDetailNote: document.getElementById('petIngDetailNote'),
  petSwapList: document.getElementById('petSwapList'),
  petRawIngredientsText: document.getElementById('petRawIngredientsText'),
  petHistorySection: document.getElementById('petHistorySection'),
  petHistoryList: document.getElementById('petHistoryList'),
  clearPetHistoryBtn: document.getElementById('clearPetHistoryBtn'),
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
  reportSection: document.getElementById('reportSection'),
  reportSheet: document.getElementById('reportSheet'),
  resultThumbFallback: document.getElementById('resultThumbFallback'),
  reportProductName: document.getElementById('reportProductName'),
  reportMeta: document.getElementById('reportMeta'),
  reportScore: document.getElementById('reportScore'),
  reportVerdict: document.getElementById('reportVerdict'),
  capturedPreviewImg: document.getElementById('capturedPreviewImg'),
  goalsCountLabel: document.getElementById('goalsCountLabel'),
  goalBreakdownList: document.getElementById('goalBreakdownList'),
  tricksBlock: document.getElementById('tricksBlock'),
  tricksList: document.getElementById('tricksList'),
  energyCallout: document.getElementById('energyCallout'),
  macroGrid: document.getElementById('macroGrid'),
  risksTitle: document.getElementById('risksTitle'),
  ingredientStatsText: document.getElementById('ingredientStatsText'),
  ingredientPillWall: document.getElementById('ingredientPillWall'),
  ingredientDetailCard: document.getElementById('ingredientDetailCard'),
  ingDetailName: document.getElementById('ingDetailName'),
  ingDetailCat: document.getElementById('ingDetailCat'),
  ingDetailNote: document.getElementById('ingDetailNote'),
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
  // 体重记录模块元素（统一 kg）
  weightCurrentVal: document.getElementById('weightCurrentVal'),
  weightCurrentUnit: document.getElementById('weightCurrentUnit'),
  weightGoalDiffText: document.getElementById('weightGoalDiffText'),
  editWeightGoalBtn: document.getElementById('editWeightGoalBtn'),
  bmiStrip: document.getElementById('bmiStrip'),
  bmiText: document.getElementById('bmiText'),
  bmiStatusText: document.getElementById('bmiStatusText'),
  bmiPin: document.getElementById('bmiPin'),
  weightGoalForm: document.getElementById('weightGoalForm'),
  weightTargetLabel: document.getElementById('weightTargetLabel'),
  weightTargetInput: document.getElementById('weightTargetInput'),
  weightHeightInput: document.getElementById('weightHeightInput'),
  weightLogForm: document.getElementById('weightLogForm'),
  weightTagGroup: document.getElementById('weightTagGroup'),
  weightValueInput: document.getElementById('weightValueInput'),
  weightStatusBanner: document.getElementById('weightStatusBanner'),
  weightTrendDelta: document.getElementById('weightTrendDelta'),
  weightChartWrap: document.getElementById('weightChartWrap'),
  weightHistoryCard: document.getElementById('weightHistoryCard'),
  weightHistoryList: document.getElementById('weightHistoryList'),
  clearWeightBtn: document.getElementById('clearWeightBtn'),
  openSettingsFromWeightBtn: document.getElementById('openSettingsFromWeightBtn'),
  weightApiStatusText: document.getElementById('weightApiStatusText'),
  // 7 天免费试用与识食 Pro 会员解锁元素
  trialPillBtn: document.getElementById('trialPillBtn'),
  trialPillText: document.getElementById('trialPillText'),
  galleryTriggerLabel: document.getElementById('galleryTriggerLabel'),
  mealCameraCta: document.getElementById('mealCameraCta'),
  mealGalleryTriggerLabel: document.getElementById('mealGalleryTriggerLabel'),
  openPaywallFromWeightBtn: document.getElementById('openPaywallFromWeightBtn'),
  weightTrialStatusText: document.getElementById('weightTrialStatusText'),
  trialPreviewGroup: document.getElementById('trialPreviewGroup'),
  paywallModal: document.getElementById('paywallModal'),
  closePaywallBtn: document.getElementById('closePaywallBtn'),
  paywallStatusBadge: document.getElementById('paywallStatusBadge'),
  paywallTitle: document.getElementById('paywallTitle'),
  paywallSubtitle: document.getElementById('paywallSubtitle'),
  paywallPlanGrid: document.getElementById('paywallPlanGrid'),
  paywallUpgradeBtn: document.getElementById('paywallUpgradeBtn'),
  paywallBuyGuide: document.getElementById('paywallBuyGuide'),
  buyGuideTitle: document.getElementById('buyGuideTitle'),
  redeemCodeForm: document.getElementById('redeemCodeForm'),
  redeemCodeInput: document.getElementById('redeemCodeInput'),
  redeemStatusBanner: document.getElementById('redeemStatusBanner'),
  // 方案 07 沉浸全屏相机可选增强节点（方案 05 下为 null，零影响）
  headerModePill: document.getElementById('headerModePill'),
  camBackdrop: document.getElementById('camBackdrop'),
  toggleLiveCamBtn: document.getElementById('toggleLiveCamBtn'),
  liveCameraVideo: document.getElementById('liveCameraVideo'),
  liveCaptureCanvas: document.getElementById('liveCaptureCanvas'),
  cameraCta: document.getElementById('cameraCta'),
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

function saveSelectedGoals() {
  try {
    localStorage.setItem(STORAGE_KEY_GOALS, JSON.stringify(state.selectedGoals));
  } catch {
    // 忽略存储限制
  }
}

function pushHistory(source, report) {
  const tierInfo = scoreToTier(report.score);
  const entry = {
    id: `${Date.now()}`,
    dateKey: getTodayDateKey(),
    timeText: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    source,
    productName: report.productName,
    score: report.score,
    grade: report.grade,
    tierLabel: report.tierLabel || tierInfo.label,
    profileLabel: state.selectedGoals.map((id) => getProfileLabel(id)).join(' · ')
  };
  state.history = [entry, ...state.history.filter((h) => h.productName !== report.productName)].slice(0, 10);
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

function saveWeightData() {
  try {
    localStorage.setItem(STORAGE_KEY_WEIGHT, JSON.stringify(state.weight));
  } catch {
    // 忽略存储限制
  }
}

function saveTrialRecord() {
  try {
    localStorage.setItem(STORAGE_KEY_TRIAL, JSON.stringify(state.trial));
  } catch {
    // 忽略存储限制
  }
}

function getCurrentTrialStatus() {
  return getMembershipStatus(state.trial, Date.now());
}

function renderPaywallPlans() {
  if (!els.paywallPlanGrid) return;
  els.paywallPlanGrid.innerHTML = '';
  for (const plan of MEMBERSHIP_PLANS) {
    const isSelected = plan.id === state.selectedPlanId;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'plan-card';
    btn.role = 'radio';
    btn.setAttribute('aria-checked', String(isSelected));
    btn.innerHTML = `
      ${plan.badge ? `<span class="plan-badge">${plan.badge}</span>` : ''}
      <span class="plan-name">${plan.name}</span>
      <span class="plan-price-row">
        <strong class="plan-price">${plan.priceText}</strong>
        <span class="plan-unit">${plan.unitText}</span>
      </span>
      <span class="plan-sub">${plan.subText}</span>
    `;
    btn.addEventListener('click', () => {
      state.selectedPlanId = plan.id;
      renderPaywallPlans();
      updatePaywallCtaText();
    });
    els.paywallPlanGrid.appendChild(btn);
  }
  updatePaywallCtaText();
}

function updatePaywallCtaText() {
  const plan =
    MEMBERSHIP_PLANS.find((p) => p.id === state.selectedPlanId) ||
    MEMBERSHIP_PLANS.find((p) => p.recommended) ||
    MEMBERSHIP_PLANS[MEMBERSHIP_PLANS.length - 1];
  const st = getCurrentTrialStatus();
  if (els.paywallUpgradeBtn) {
    els.paywallUpgradeBtn.textContent =
      st.state === 'active_pro'
        ? `续费叠加 · ${plan.name} ${plan.priceText}`
        : `立即解锁 · ${plan.name} ${plan.priceText}`;
  }
  if (els.buyGuideTitle) {
    els.buyGuideTitle.textContent = `获取「识食 Pro ${plan.name}（${plan.priceText}）」专属激活码`;
  }
}

function renderTrialUi() {
  const st = getCurrentTrialStatus();
  const visualState = st.state === 'trial_active' && st.isEndingSoon ? 'ending_soon' : st.state;

  if (els.trialPillBtn && els.trialPillText) {
    els.trialPillBtn.dataset.state = visualState;
    els.trialPillText.textContent = st.pillLabel;
  }
  if (els.petTrialPillBtn && els.petTrialPillText) {
    els.petTrialPillBtn.dataset.state = visualState;
    els.petTrialPillText.textContent = st.pillLabel;
  }

  if (els.weightTrialStatusText) {
    els.weightTrialStatusText.textContent = st.shortLabel;
    els.weightTrialStatusText.classList.toggle('is-ready', st.canUsePro);
  }

  if (els.paywallStatusBadge) {
    els.paywallStatusBadge.dataset.state = visualState;
    els.paywallStatusBadge.textContent = st.shortLabel;
  }

  if (els.paywallTitle && els.paywallSubtitle) {
    if (st.state === 'active_pro') {
      els.paywallTitle.textContent = '感谢成为识食 Pro 会员';
      els.paywallSubtitle.textContent = st.isLifetime
        ? '你的终身 Pro 权益已生效，随时畅享全功能'
        : `当前方案：${st.planName}，有效期至 ${st.expiresAtText}`;
    } else if (st.state === 'trial_expired') {
      els.paywallTitle.textContent = '7 天免费试用已结束';
      els.paywallSubtitle.textContent = '解锁识食 Pro，继续使用 AI 拍照识图与 9:16 测评海报';
    } else {
      els.paywallTitle.textContent = '识食 Pro · 7 天免费试用';
      els.paywallSubtitle.textContent = `当前免费体验全功能中（有效期至 ${st.expiresAtText}），随时可提前升级`;
    }
  }

  if (els.trialPreviewGroup) {
    const activeOv = state.trial.previewOverride || 'none';
    els.trialPreviewGroup.querySelectorAll('.preset-chip').forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.override === activeOv);
    });
  }

  updatePaywallCtaText();
}

function openPaywallModal(triggerHint = '') {
  renderTrialUi();
  renderPaywallPlans();
  if (els.paywallBuyGuide) els.paywallBuyGuide.hidden = true;
  if (els.redeemStatusBanner) {
    if (triggerHint) showBanner(els.redeemStatusBanner, triggerHint, true);
    else showBanner(els.redeemStatusBanner, '');
  }
  if (els.paywallModal && !els.paywallModal.open) {
    els.paywallModal.showModal();
  }
}

function requireProAccess(featureLabel = 'AI 拍照识图') {
  const st = getCurrentTrialStatus();
  if (st.canUsePro) return true;
  openPaywallModal(`7 天免费试用已结束，激活识食 Pro 即可继续使用「${featureLabel}」。`);
  return false;
}

function getOrCreateClientId() {
  try {
    let cid = localStorage.getItem(STORAGE_KEY_CLIENT_ID);
    if (!cid) {
      cid =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `ss-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(STORAGE_KEY_CLIENT_ID, cid);
    }
    return cid;
  } catch {
    return 'ss-ephemeral';
  }
}

function getActiveProCode() {
  const st = getCurrentTrialStatus();
  if (st.state !== 'active_pro') return '';
  const used = Array.isArray(state.trial?.usedCodes) ? state.trial.usedCodes : [];
  for (let i = used.length - 1; i >= 0; i -= 1) {
    if (/^SS-[MQY]-[0-9A-Z]{4}-[0-9A-Z]{4}$/i.test(String(used[i] || ''))) {
      return String(used[i]).trim();
    }
  }
  return '';
}

async function callShishiCloudGateway(taskPath, imageDataUrl) {
  const endpoint = `${CLOUD_GATEWAY_BASE}${taskPath}`;
  const payload = {
    imageDataUrl,
    clientId: getOrCreateClientId(),
    proCode: getActiveProCode()
  };

  let lastErr = null;
  for (let attempt = 0; attempt <= 1; attempt += 1) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 48000) : null;
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined
      });
      if (timer) clearTimeout(timer);
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        const err = new Error(data?.error || `云端识图服务返回异常（HTTP ${res.status}），请稍后重试。`);
        err.status = res.status;
        err.code = data?.code || '';
        throw err;
      }
      return data;
    } catch (err) {
      if (timer) clearTimeout(timer);
      lastErr = err;
      const transient =
        !err?.status &&
        err?.name !== 'AbortError' &&
        /load failed|failed to fetch|networkerror|fetch failed/i.test(String(err?.message || ''));
      if (attempt === 0 && transient) {
        await new Promise((r) => setTimeout(r, 900));
        continue;
      }
      if (err?.name === 'AbortError') {
        throw new Error('云端识图响应较慢（超时），请检查网络后重拍一次。');
      }
      throw err;
    }
  }
  throw lastErr || new Error('云端识图连接失败，请稍后重试');
}

function updateApiStatusUi() {
  const hasPersonalKey = Boolean(state.settings.apiKey);
  if (els.weightApiStatusText) {
    els.weightApiStatusText.classList.toggle('is-ready', true);
    els.weightApiStatusText.textContent = hasPersonalKey
      ? '个人 Key 已连'
      : state.hasServerKey
        ? '本机服务已连'
        : '云端免配已就绪';
  }
}

function syncTopStatusChip() {
  const chip = els.goalCountChip || els.headerModePill;
  if (!chip) return;
  if (state.activeTab === 'snack') {
    chip.textContent = `已选 ${state.selectedGoals.length}/${PROFILE_UI_ORDER.length} 目标`;
  } else if (state.activeTab === 'meal') {
    const eaten = state.daily.logs.reduce((s, l) => s + (Number(l.kcal) || 0), 0);
    chip.textContent = `今日 ${eaten} kcal`;
  } else if (state.activeTab === 'pet') {
    const sp = state.petSpecies === 'dog' ? '狗狗' : '猫咪';
    chip.textContent = state.petMode === 'safety' ? `${sp} · 急救查` : `${sp} · ${state.petGoals.length} 目标`;
  } else {
    const latest = state.weight.logs[0];
    chip.textContent = latest ? `${formatWeightVal(latest.kg)} kg` : '轻盈曲线';
  }
}

function syncScheme07Chrome() {
  if (els.camBackdrop) {
    const isFrost =
      state.activeTab === 'weight' ||
      state.activeTab === 'pet' ||
      (state.activeTab === 'snack' && !els.reportSection.hidden) ||
      (state.activeTab === 'meal' && !els.mealReportSection.hidden);
    els.camBackdrop.dataset.stage = isFrost ? 'frost' : 'camera';
  }
  syncTopStatusChip();
}

function switchTab(nextTab) {
  const validTab = nextTab === 'snack' || nextTab === 'weight' || nextTab === 'pet' ? nextTab : 'meal';
  if (validTab !== 'weight') {
    state.lastMainTab = validTab;
  }
  state.activeTab = validTab;
  if (els.tabMeal) els.tabMeal.setAttribute('aria-selected', String(validTab === 'meal'));
  if (els.tabPet) els.tabPet.setAttribute('aria-selected', String(validTab === 'pet'));
  if (els.tabSnack) els.tabSnack.setAttribute('aria-selected', String(validTab === 'snack'));
  if (els.tabWeight) els.tabWeight.setAttribute('aria-selected', String(validTab === 'weight'));
  if (els.openWeightTabBtn) els.openWeightTabBtn.setAttribute('aria-pressed', String(validTab === 'weight'));
  els.panelMeal.hidden = validTab !== 'meal';
  if (els.panelPet) els.panelPet.hidden = validTab !== 'pet';
  els.panelSnack.hidden = validTab !== 'snack';
  els.panelWeight.hidden = validTab !== 'weight';
  syncScheme07Chrome();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

// ============================================================
// 模块 A：扫配料（Goodie AI 多选目标 × 正五边形五圆星环）
// ============================================================
function renderProfiles() {
  els.profileGroup.innerHTML = '';
  PROFILE_UI_ORDER.forEach((id, idx) => {
    const meta = PROFILE_UI_COPY[id];
    if (!meta) return;
    const isSelected = state.selectedGoals.includes(id);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `orbit-node orbit-pos-${idx}`;
    btn.setAttribute('aria-label', `${meta.label}${isSelected ? '（已选）' : ''}`);
    btn.setAttribute('aria-pressed', String(isSelected));

    const lines = meta.circleLines || [meta.label];
    for (const line of lines) {
      const span = document.createElement('span');
      span.textContent = line;
      btn.appendChild(span);
    }

    // Goodie 同款微型圆形对勾
    const check = document.createElement('span');
    check.className = 'orbit-node-check';
    check.setAttribute('aria-hidden', 'true');
    check.innerHTML = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.2L5 8.7L9.5 3.5"/></svg>';
    btn.appendChild(check);

    btn.addEventListener('click', () => {
      const exists = state.selectedGoals.includes(id);
      if (exists) {
        // 至少保留 1 个健康目标
        if (state.selectedGoals.length <= 1) return;
        state.selectedGoals = state.selectedGoals.filter((g) => g !== id);
      } else {
        state.selectedGoals = [...state.selectedGoals, id];
      }
      state.profileId = state.selectedGoals[0] || 'diet';
      saveSelectedGoals();
      renderProfiles();
      if (state.currentSource) {
        const nextReport = evaluateSnackMultiGoals(state.currentSource, state.selectedGoals);
        if (state.currentSource.aiSummary) nextReport.aiSummary = state.currentSource.aiSummary;
        renderReport(nextReport, state.currentImageDataUrl, false);
      }
      if (state.currentMealSource) {
        recomputeCurrentMeal(false);
      }
    });
    els.profileGroup.appendChild(btn);
  });

  const labels = state.selectedGoals.map((id) => getProfileLabel(id)).join(' · ');
  els.profileFocusText.textContent = `已选：${labels}（点击圆球可自由多选）`;
  syncScheme07Chrome();
}

function renderIngredientDetail(tags, activeIdx) {
  if (!els.ingredientDetailCard || !Array.isArray(tags) || tags.length === 0) {
    if (els.ingredientDetailCard) els.ingredientDetailCard.hidden = true;
    return;
  }
  const safeIdx = Math.max(0, Math.min(tags.length - 1, activeIdx));
  state.selectedIngIndex = safeIdx;
  const item = tags[safeIdx];

  els.ingredientPillWall.querySelectorAll('.ing-pill').forEach((pill, i) => {
    pill.setAttribute('aria-selected', String(i === safeIdx));
  });

  els.ingredientDetailCard.hidden = false;
  els.ingredientDetailCard.dataset.status = item.status;
  els.ingDetailName.textContent = item.name;
  els.ingDetailCat.textContent = item.penalty ? `${item.category} · -${item.penalty}分` : item.category;
  els.ingDetailNote.textContent = item.note;
}

function renderReport(report, imageDataUrl = '', shouldScroll = true) {
  // 兜底确保始终带有多目标分项与月牙配料标签
  const enriched =
    Array.isArray(report.goalBreakdowns) && Array.isArray(report.ingredientTags)
      ? report
      : evaluateSnackMultiGoals(
          state.currentSource || {
            name: report.productName,
            frontClaim: report.frontClaim,
            ingredientsText: (report.ingredientsList || []).join('、'),
            servingSizeG: report.energy?.servingSizeG || 100,
            nutritionPer100: {
              energyKj: report.energy?.kjPer100 || 0,
              proteinG: report.macros?.proteinG,
              fatG: report.macros?.fatG,
              carbG: report.macros?.carbG,
              sodiumMg: report.macros?.sodiumMg
            }
          },
          state.selectedGoals
        );

  state.currentReport = enriched;
  els.reportSection.hidden = false;

  const tierInfo = scoreToTier(enriched.score);
  els.reportSheet.dataset.grade = enriched.grade;
  els.reportSheet.dataset.tier = tierInfo.tier;

  // 1) Goodie 左图右分头卡
  els.reportScore.textContent = `${enriched.score}/100`;
  els.reportVerdict.textContent = enriched.tierLabel || tierInfo.label;
  els.reportProductName.textContent = enriched.productName;
  els.reportMeta.textContent = `共识别 ${enriched.ingredientCount || 0} 种成分 · ${enriched.verdict}`;

  if (imageDataUrl) {
    els.capturedPreviewImg.hidden = false;
    els.capturedPreviewImg.src = imageDataUrl;
    if (els.resultThumbFallback) els.resultThumbFallback.hidden = true;
  } else {
    els.capturedPreviewImg.hidden = true;
    els.capturedPreviewImg.removeAttribute('src');
    if (els.resultThumbFallback) els.resultThumbFallback.hidden = false;
  }

  // 2) Goodie 同款「你的健康目标」分项小圆环打分列表
  const goals = enriched.goalBreakdowns || [];
  if (els.goalsCountLabel) {
    els.goalsCountLabel.textContent = `${goals.length} 项逐一评估`;
  }
  if (els.goalBreakdownList) {
    els.goalBreakdownList.innerHTML = '';
    for (const g of goals) {
      const gTier = scoreToTier(g.score);
      const offset = (RING_CIRC_48 * (1 - Math.max(0.06, Math.min(1, g.score / 100)))).toFixed(2);

      const li = document.createElement('li');
      li.className = 'goal-breakdown-item';

      const ringBox = document.createElement('div');
      ringBox.className = 'goal-mini-ring';
      ringBox.dataset.tier = gTier.tier;
      ringBox.innerHTML = `
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <circle class="goal-mini-track" cx="24" cy="24" r="19"/>
          <circle class="goal-mini-arc" cx="24" cy="24" r="19" stroke-dasharray="${RING_CIRC_48}" stroke-dashoffset="${offset}"/>
        </svg>
        <span class="goal-mini-val">${g.score}</span>
      `;

      const copy = document.createElement('div');
      copy.className = 'goal-breakdown-copy';
      const title = document.createElement('p');
      title.className = 'goal-breakdown-title';
      title.textContent = g.headline;
      const reason = document.createElement('p');
      reason.className = 'goal-breakdown-reason';
      reason.textContent = g.reason;
      copy.append(title, reason);

      li.append(ringBox, copy);
      els.goalBreakdownList.appendChild(li);
    }
  }

  // 3) 抓到的营销小套路
  els.tricksList.innerHTML = '';
  if (enriched.tricks && enriched.tricks.length > 0) {
    els.tricksBlock.hidden = false;
    for (const trick of enriched.tricks) {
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

  // 4) Goodie 标志性「月牙色标配料胶囊墙」+ 点击原地展开解释卡
  const tags = enriched.ingredientTags || [];
  const riskCount = tags.filter((t) => t.status !== 'good').length;
  const goodCount = tags.length - riskCount;
  if (els.ingredientStatsText) {
    els.ingredientStatsText.textContent =
      riskCount > 0 ? `${goodCount} 安心 · ${riskCount} 留意` : `全部 ${goodCount} 项安心`;
  }
  if (els.ingredientPillWall) {
    els.ingredientPillWall.innerHTML = '';
    tags.forEach((tag, idx) => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'ing-pill';
      pill.role = 'option';
      pill.dataset.status = tag.status;
      pill.textContent = tag.name;
      pill.addEventListener('click', () => renderIngredientDetail(tags, idx));
      els.ingredientPillWall.appendChild(pill);
    });
    // 默认聚焦第一颗最需留意的红/橙配料，便于一眼看懂核心雷点
    let defaultIdx = tags.findIndex((t) => t.status === 'bad');
    if (defaultIdx < 0) defaultIdx = tags.findIndex((t) => t.status === 'warn');
    if (defaultIdx < 0) defaultIdx = 0;
    renderIngredientDetail(tags, defaultIdx);
  }

  // 5) 热量换算与营养
  const e = enriched.energy;
  if (e.kjPer100 > 0) {
    els.energyCallout.innerHTML = `每 100g 约 <strong>${e.kcalPer100} 大卡</strong>（${e.kjPer100} kJ）；吃一整份（${e.servingSizeG}g）约 <strong>${e.totalKcal} 大卡</strong>，相当于 <strong>${e.riceBowls} 碗米饭</strong>，慢跑约 <strong>${e.jogMinutes} 分钟</strong>。`;
  } else {
    els.energyCallout.textContent = '未识别到营养表能量值，拍全营养成分表可精准换算大卡。';
  }

  const fmtMacro = (val, unit) => (val === null || val === undefined ? '未填' : `${val}${unit}`);
  const macroRows = [
    { label: '蛋白质', val: fmtMacro(enriched.macros.proteinG, 'g') },
    { label: '脂肪', val: fmtMacro(enriched.macros.fatG, 'g') },
    { label: '碳水', val: fmtMacro(enriched.macros.carbG, 'g') },
    { label: '钠含量', val: fmtMacro(enriched.macros.sodiumMg, 'mg') }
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

  els.swapList.innerHTML = '';
  for (const s of enriched.swapSuggestions || []) {
    const li = document.createElement('li');
    li.className = 'swap-item';
    li.textContent = s;
    els.swapList.appendChild(li);
  }

  els.rawIngredientsText.textContent =
    enriched.ingredientsList && enriched.ingredientsList.length > 0
      ? enriched.ingredientsList.join('、')
      : '无原始配料文本';

  if (shouldScroll) {
    els.reportSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  syncScheme07Chrome();
}

function renderHistory() {
  if (!state.history.length) {
    els.historySection.hidden = true;
    return;
  }
  els.historySection.hidden = false;
  els.historyList.innerHTML = '';

  const today = getTodayDateKey();
  let lastDateHeading = '';

  for (const item of state.history) {
    const dKey = item.dateKey || today;
    const heading = dKey === today ? '今天' : dKey;
    if (heading !== lastDateHeading) {
      lastDateHeading = heading;
      const dateEl = document.createElement('p');
      dateEl.className = 'history-date-label';
      dateEl.textContent = heading;
      els.historyList.appendChild(dateEl);
    }

    const tierInfo = scoreToTier(item.score);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'history-row';

    const thumb = document.createElement('div');
    thumb.className = 'history-thumb';
    thumb.dataset.tier = tierInfo.tier;
    thumb.textContent = String(item.score);

    const main = document.createElement('div');
    main.className = 'history-main';

    const scoreRow = document.createElement('div');
    scoreRow.className = 'history-score-row';
    const scoreNum = document.createElement('span');
    scoreNum.className = 'history-score-num';
    scoreNum.dataset.tier = tierInfo.tier;
    scoreNum.textContent = `${item.score}/100`;
    const tierTag = document.createElement('span');
    tierTag.className = 'history-tier-tag';
    tierTag.dataset.tier = tierInfo.tier;
    tierTag.textContent = item.tierLabel || tierInfo.label;
    scoreRow.append(scoreNum, tierTag);

    const name = document.createElement('p');
    name.className = 'sample-name';
    name.textContent = item.productName;
    const meta = document.createElement('p');
    meta.className = 'sample-desc';
    meta.textContent = `${item.timeText} · ${item.profileLabel || '多目标'}`;
    main.append(scoreRow, name, meta);

    const arrow = document.createElement('span');
    arrow.className = 'history-chevron';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '›';

    btn.append(thumb, main, arrow);
    btn.addEventListener('click', () => {
      state.currentSource = item.source;
      state.currentImageDataUrl = '';
      const report = evaluateSnackMultiGoals(item.source, state.selectedGoals);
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
  syncScheme07Chrome();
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
  if (!requireProAccess('拍配料识图')) {
    els.cameraInput.value = '';
    els.galleryInput.value = '';
    return;
  }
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
      const multiReport = evaluateSnackMultiGoals(data.rawExtracted, state.selectedGoals);
      if (data.rawExtracted?.aiSummary) multiReport.aiSummary = data.rawExtracted.aiSummary;
      renderReport(multiReport, compressedUrl, true);
      pushHistory(data.rawExtracted, multiReport);
      return;
    }

    const apiKey = String(state.settings.apiKey || '').trim();
    let extracted;
    let cloudQuota = null;
    if (apiKey) {
      extracted = await callVisionModel({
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
    } else {
      const cloudRes = await callShishiCloudGateway('/v1/shishi/snack', compressedUrl);
      extracted = cloudRes.data || {};
      cloudQuota = cloudRes.quota || null;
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
    const report = evaluateSnackMultiGoals(rawExtracted, state.selectedGoals);
    if (rawExtracted.aiSummary) report.aiSummary = rawExtracted.aiSummary;

    showBanner(
      els.statusBanner,
      cloudQuota ? `云端识别完成 · 今日剩余 ${cloudQuota.remaining}/${cloudQuota.limit} 次` : ''
    );
    state.currentSource = rawExtracted;
    state.currentImageDataUrl = compressedUrl;
    renderReport(report, compressedUrl, true);
    pushHistory(rawExtracted, report);
  } catch (err) {
    showBanner(els.statusBanner, err?.message || '照片处理失败，请重试', true);
    if (err?.code === 'FREE_DAILY_LIMIT_REACHED') {
      openPaywallModal(err.message);
    }
  } finally {
    els.cameraInput.value = '';
    els.galleryInput.value = '';
  }
}

async function handleMealImagePicked(file) {
  if (!file) return;
  if (!requireProAccess('拍正餐估大卡')) {
    els.mealCameraInput.value = '';
    els.mealGalleryInput.value = '';
    return;
  }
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
    let extracted;
    let cloudQuota = null;
    if (apiKey) {
      extracted = await callVisionModel({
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
    } else {
      const cloudRes = await callShishiCloudGateway('/v1/shishi/meal', compressedUrl);
      extracted = cloudRes.data || {};
      cloudQuota = cloudRes.quota || null;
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

    showBanner(
      els.mealStatusBanner,
      cloudQuota ? `云端估卡完成 · 今日剩余 ${cloudQuota.remaining}/${cloudQuota.limit} 次` : ''
    );
    state.currentMealSource = normalized;
    state.currentMealImageDataUrl = compressedUrl;
    state.mealOilLevel = normalized.defaultOil;
    state.mealPortionRatio = 1;
    renderMealReport(report, compressedUrl, true);
  } catch (err) {
    showBanner(els.mealStatusBanner, err?.message || '餐食照片处理失败，请重试', true);
    if (err?.code === 'FREE_DAILY_LIMIT_REACHED') {
      openPaywallModal(err.message);
    }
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
  ctx.fillStyle = '#FAFBF9';
  ctx.fillRect(0, 0, W, H);
  const topGrad = ctx.createLinearGradient(0, 0, 0, 380);
  topGrad.addColorStop(0, '#466F39');
  topGrad.addColorStop(1, '#6C9858');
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

  ctx.fillStyle = '#FAFBF9';
  ctx.fillRect(0, 0, W, H);
  const topGrad = ctx.createLinearGradient(0, 0, 0, 380);
  topGrad.addColorStop(0, '#466F39');
  topGrad.addColorStop(1, '#6C9858');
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

// ============================================================
// 模块 C：体重记录（本地持久化 + 统一 kg + BMI + SVG 趋势图）
// ============================================================
function formatWeightVal(kg) {
  const num = Number(kg);
  if (!Number.isFinite(num) || num <= 0) return '--.-';
  return num.toFixed(1);
}

function getUnitLabel() {
  return 'kg';
}

function renderWeightChart(logs, targetKg) {
  if (!logs.length) {
    els.weightTrendDelta.textContent = '暂无曲线';
    els.weightTrendDelta.className = 'weight-delta-text';
    els.weightChartWrap.innerHTML = '<p class="weight-empty-hint">记满 2 次体重后，这里会自动绘出你的轻盈趋势线</p>';
    return;
  }

  // 取最近 10 笔，按时间从旧到新排列
  const recent = [...logs].slice(0, 10).reverse();
  const values = recent.map((item) => Number(item.kg));
  const targetDisp = targetKg ? Number(targetKg) : null;

  if (recent.length >= 2) {
    const delta = values[values.length - 1] - values[0];
    const absText = Math.abs(delta).toFixed(1);
    if (Math.abs(delta) < 0.05) {
      els.weightTrendDelta.textContent = `近 ${recent.length} 次持平`;
      els.weightTrendDelta.className = 'weight-delta-text';
    } else if (delta < 0) {
      els.weightTrendDelta.textContent = `近 ${recent.length} 次 -${absText} kg`;
      els.weightTrendDelta.className = 'weight-delta-text is-down';
    } else {
      els.weightTrendDelta.textContent = `近 ${recent.length} 次 +${absText} kg`;
      els.weightTrendDelta.className = 'weight-delta-text is-up';
    }
  } else {
    els.weightTrendDelta.textContent = '已记 1 次';
    els.weightTrendDelta.className = 'weight-delta-text';
  }

  const W = 320;
  const H = 152;
  const padL = 26;
  const padR = 26;
  const padT = 26;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const allY = targetDisp ? [...values, targetDisp] : [...values];
  let minY = Math.min(...allY);
  let maxY = Math.max(...allY);
  if (maxY - minY < 1.0) {
    minY -= 0.6;
    maxY += 0.6;
  } else {
    const span = maxY - minY;
    minY -= span * 0.16;
    maxY += span * 0.16;
  }

  const toX = (i) =>
    recent.length === 1 ? padL + plotW / 2 : padL + (plotW * i) / (recent.length - 1);
  const toY = (v) => padT + plotH * (1 - (v - minY) / (maxY - minY));

  const pts = recent.map((item, i) => ({
    x: Number(toX(i).toFixed(1)),
    y: Number(toY(values[i]).toFixed(1)),
    valText: values[i].toFixed(1),
    dateLabel: (item.dateKey || '').slice(5)
  }));

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const areaPath =
    pts.length > 1
      ? `${linePath} L${pts[pts.length - 1].x},${padT + plotH} L${pts[0].x},${padT + plotH} Z`
      : '';

  let targetSvg = '';
  if (targetDisp) {
    const ty = Number(toY(targetDisp).toFixed(1));
    targetSvg = `
      <line x1="${padL}" y1="${ty}" x2="${W - padR}" y2="${ty}" stroke="#89a874" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.75"/>
      <text x="${W - padR}" y="${Math.max(14, ty - 5)}" text-anchor="end" fill="#3f6a34" font-size="10.5" font-weight="600">目标 ${targetDisp.toFixed(1)} kg</text>
    `;
  }

  // 标注首点、尾点与最值点，避免拥挤重叠
  const labelIndices = new Set([0, pts.length - 1]);
  if (pts.length >= 4) {
    let minIdx = 0;
    let maxIdx = 0;
    values.forEach((v, idx) => {
      if (v < values[minIdx]) minIdx = idx;
      if (v > values[maxIdx]) maxIdx = idx;
    });
    labelIndices.add(minIdx);
    labelIndices.add(maxIdx);
  }

  const dotsSvg = pts
    .map((p, i) => {
      const isLast = i === pts.length - 1;
      const showVal = labelIndices.has(i);
      const showDate = i === 0 || isLast || (pts.length <= 5);
      return `
        <circle cx="${p.x}" cy="${p.y}" r="${isLast ? 5 : 3.8}" fill="${isLast ? '#3f6a34' : '#ffffff'}" stroke="#3f6a34" stroke-width="2.2"/>
        ${showVal ? `<text x="${p.x}" y="${Math.max(14, p.y - 10)}" text-anchor="middle" fill="${isLast ? '#111827' : '#667085'}" font-size="11" font-weight="${isLast ? '700' : '600'}">${p.valText}</text>` : ''}
        ${showDate ? `<text x="${p.x}" y="${H - 6}" text-anchor="middle" fill="#98a2b3" font-size="10.5">${p.dateLabel}</text>` : ''}
      `;
    })
    .join('');

  els.weightChartWrap.innerHTML = `
    <svg class="weight-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="近期体重变化折线图">
      <defs>
        <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#5d8f49" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#5d8f49" stop-opacity="0.01"/>
        </linearGradient>
      </defs>
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#edf0f3" stroke-width="1"/>
      ${targetSvg}
      ${areaPath ? `<path d="${areaPath}" fill="url(#weightAreaGrad)"/>` : ''}
      ${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="#3f6a34" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
      ${dotsSvg}
    </svg>
  `;
}

function renderWeightModule() {
  const { targetKg, heightCm, logs } = state.weight;

  els.weightCurrentUnit.textContent = 'kg';
  els.weightTargetLabel.textContent = '目标体重（kg）';
  els.weightValueInput.placeholder = '体重（kg），例 52.3';
  els.weightTargetInput.placeholder = '例如 49';
  els.weightTargetInput.value = targetKg ? formatWeightVal(targetKg) : '';
  els.weightHeightInput.value = heightCm ? String(heightCm) : '';

  const latest = logs[0] || null;
  els.weightCurrentVal.textContent = latest ? formatWeightVal(latest.kg) : '--.-';

  if (!latest) {
    els.weightGoalDiffText.textContent = targetKg
      ? `目标 ${formatWeightVal(targetKg)} kg · 记下第一笔开启曲线`
      : '记下第一笔，开启轻盈曲线';
    els.weightGoalDiffText.classList.remove('is-over');
  } else if (targetKg) {
    const diffDisp = latest.kg - targetKg;
    if (Math.abs(diffDisp) < 0.05) {
      els.weightGoalDiffText.textContent = `已达成目标 ${formatWeightVal(targetKg)} kg，继续保持`;
    } else if (diffDisp > 0) {
      els.weightGoalDiffText.textContent = `目标 ${formatWeightVal(targetKg)} kg · 还差 ${diffDisp.toFixed(1)} kg`;
    } else {
      els.weightGoalDiffText.textContent = `已低于目标 ${Math.abs(diffDisp).toFixed(1)} kg，注意均衡营养`;
    }
  } else {
    els.weightGoalDiffText.textContent = `最近记录于 ${latest.dateKey.slice(5)} ${latest.timeText} · 点「设目标」可看差距`;
  }

  // BMI 状态条
  if (latest && heightCm && heightCm >= 120) {
    const hM = heightCm / 100;
    const bmi = latest.kg / (hM * hM);
    let label = '标准轻盈';
    if (bmi < 18.5) label = '偏轻';
    else if (bmi >= 28) label = '偏高';
    else if (bmi >= 24) label = '略偏重';
    const pct = Math.max(4, Math.min(96, ((bmi - 15) / (32 - 15)) * 100));
    els.bmiStrip.hidden = false;
    els.bmiText.textContent = `BMI ${bmi.toFixed(1)}（身高 ${heightCm}cm）`;
    els.bmiStatusText.textContent = label;
    els.bmiPin.style.left = `${pct.toFixed(1)}%`;
  } else {
    els.bmiStrip.hidden = true;
  }

  // 时段单选态
  els.weightTagGroup.querySelectorAll('.weight-tag-btn').forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.tag === state.weightTag));
  });

  // 渲染 SVG 折线图
  renderWeightChart(logs, targetKg);
  syncScheme07Chrome();

  // 渲染历史记录列表
  if (!logs.length) {
    els.weightHistoryCard.hidden = true;
  } else {
    els.weightHistoryCard.hidden = false;
    els.weightHistoryList.innerHTML = '';
    logs.forEach((entry, idx) => {
      const li = document.createElement('li');
      li.className = 'weight-history-item';

      const left = document.createElement('div');
      left.className = 'weight-item-left';

      const valRow = document.createElement('div');
      valRow.className = 'weight-item-val-row';
      const valSpan = document.createElement('span');
      valSpan.className = 'weight-item-val';
      valSpan.textContent = `${formatWeightVal(entry.kg)} kg`;
      valRow.appendChild(valSpan);

      const prev = logs[idx + 1];
      if (prev) {
        const diff = entry.kg - prev.kg;
        const diffSpan = document.createElement('span');
        diffSpan.className = 'weight-item-diff';
        if (Math.abs(diff) < 0.05) {
          diffSpan.textContent = '持平';
        } else if (diff < 0) {
          diffSpan.classList.add('is-down');
          diffSpan.textContent = `${diff.toFixed(1)} kg`;
        } else {
          diffSpan.classList.add('is-up');
          diffSpan.textContent = `+${diff.toFixed(1)} kg`;
        }
        valRow.appendChild(diffSpan);
      }

      const meta = document.createElement('p');
      meta.className = 'weight-item-meta';
      meta.textContent = `${entry.dateKey} ${entry.timeText} · ${entry.tag || '日常'}`;
      left.append(valRow, meta);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'subtle-action danger-text';
      delBtn.textContent = '删除';
      delBtn.addEventListener('click', () => {
        state.weight.logs = state.weight.logs.filter((x) => x.id !== entry.id);
        saveWeightData();
        renderWeightModule();
      });

      li.append(left, delBtn);
      els.weightHistoryList.appendChild(li);
    });
  }
}

window.addEventListener('scroll', () => {
  els.topbar.classList.toggle('is-scrolled', window.scrollY > 8);
}, { passive: true });

if (els.tabMeal) els.tabMeal.addEventListener('click', () => switchTab('meal'));
if (els.tabPet) els.tabPet.addEventListener('click', () => switchTab('pet'));
if (els.tabSnack) els.tabSnack.addEventListener('click', () => switchTab('snack'));
if (els.tabWeight) els.tabWeight.addEventListener('click', () => switchTab('weight'));
if (els.openWeightTabBtn) {
  els.openWeightTabBtn.addEventListener('click', () => {
    switchTab(state.activeTab === 'weight' ? (state.lastMainTab || 'meal') : 'weight');
  });
}
if (els.backFromWeightBtn) {
  els.backFromWeightBtn.addEventListener('click', () => switchTab(state.lastMainTab || 'meal'));
}

// 体重记录事件绑定（统一 kg）
els.editWeightGoalBtn.addEventListener('click', () => {
  els.weightGoalForm.hidden = !els.weightGoalForm.hidden;
  if (!els.weightGoalForm.hidden) els.weightTargetInput.focus();
});

els.weightGoalForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const rawTarget = Number(els.weightTargetInput.value);
  const rawHeight = Number(els.weightHeightInput.value);

  if (els.weightTargetInput.value.trim() !== '') {
    if (!Number.isFinite(rawTarget) || rawTarget < 25 || rawTarget > 200) {
      showBanner(els.weightStatusBanner, '请输入合理的目标体重（25–200 kg）。', true);
      return;
    }
    state.weight.targetKg = Number(rawTarget.toFixed(2));
  } else {
    state.weight.targetKg = null;
  }

  if (els.weightHeightInput.value.trim() !== '') {
    if (!Number.isFinite(rawHeight) || rawHeight < 120 || rawHeight > 220) {
      showBanner(els.weightStatusBanner, '请输入合理的身高（120–220 cm）。', true);
      return;
    }
    state.weight.heightCm = Math.round(rawHeight);
  } else {
    state.weight.heightCm = null;
  }

  saveWeightData();
  els.weightGoalForm.hidden = true;
  showBanner(els.weightStatusBanner, '已保存目标体重与身高设置。');
  renderWeightModule();
});

els.weightTagGroup.querySelectorAll('.weight-tag-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.weightTag = btn.dataset.tag || '晨起空腹';
    renderWeightModule();
  });
});

els.weightLogForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const kg = Number(els.weightValueInput.value);
  if (!Number.isFinite(kg) || kg < 25 || kg > 200) {
    showBanner(els.weightStatusBanner, '请输入合理的体重数值（25–200 kg）。', true);
    return;
  }

  const prev = state.weight.logs[0] || null;
  const entry = {
    id: `${Date.now()}`,
    kg: Number(kg.toFixed(2)),
    tag: state.weightTag,
    dateKey: getTodayDateKey(),
    timeText: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    ts: Date.now()
  };

  state.weight.logs = [entry, ...state.weight.logs].slice(0, 90);
  saveWeightData();
  els.weightValueInput.value = '';

  let msg = `已记录 ${formatWeightVal(entry.kg)} kg（${entry.tag}）。`;
  if (prev) {
    const diff = entry.kg - prev.kg;
    if (diff < -0.05) msg += ` 比上次轻了 ${Math.abs(diff).toFixed(1)} kg！`;
    else if (diff > 0.05) msg += ` 比上次多 ${diff.toFixed(1)} kg，放轻松正常波动。`;
  }
  showBanner(els.weightStatusBanner, msg);
  renderWeightModule();
});

els.clearWeightBtn.addEventListener('click', () => {
  state.weight.logs = [];
  saveWeightData();
  showBanner(els.weightStatusBanner, '已清空本地体重记录。');
  renderWeightModule();
});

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

    let baseReport;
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
      baseReport = data.report;
    } else {
      const parsedNutrition = parseNutritionFromText(payload.nutritionText || payload.ingredientsText);
      baseReport = evaluateSnack(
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
      servingSizeG: baseReport.energy.servingSizeG,
      nutritionPer100: {
        energyKj: baseReport.energy.kjPer100,
        proteinG: baseReport.macros.proteinG,
        fatG: baseReport.macros.fatG,
        carbG: baseReport.macros.carbG,
        sodiumMg: baseReport.macros.sodiumMg
      }
    };
    const report = evaluateSnackMultiGoals(source, state.selectedGoals);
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

if (els.openSettingsFromWeightBtn) {
  els.openSettingsFromWeightBtn.addEventListener('click', () => els.settingsModal.showModal());
}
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
  if (!requireProAccess('生成 9:16 避雷测评海报')) return;
  const pngUrl = await renderSnackPoster(state.currentReport);
  els.posterModalTitle.textContent = '识食 · 红黑榜避雷海报';
  els.posterPreviewImg.src = pngUrl;
  els.downloadPosterLink.href = pngUrl;
  els.downloadPosterLink.download = `识食-${state.currentReport.productName.slice(0, 12)}.png`;
  els.posterModal.showModal();
});

els.generateMealPosterBtn.addEventListener('click', async () => {
  if (!state.currentMealReport) return;
  if (!requireProAccess('生成 9:16 饮食打卡海报')) return;
  const pngUrl = await renderMealPoster(state.currentMealReport);
  els.posterModalTitle.textContent = '识食 · 今日饮食打卡海报';
  els.posterPreviewImg.src = pngUrl;
  els.downloadPosterLink.href = pngUrl;
  els.downloadPosterLink.download = `识食-餐食-${state.currentMealReport.mealName.slice(0, 10)}.png`;
  els.posterModal.showModal();
});

// 7 天免费试用与会员解锁事件绑定（到期前先拦截点击，避免无谓唤起系统相机）
const interceptIfExpired = (label) => (e) => {
  if (!getCurrentTrialStatus().canUsePro) {
    e.preventDefault();
    requireProAccess(label);
  }
};
if (els.cameraCta) els.cameraCta.addEventListener('click', interceptIfExpired('配料识图'));
if (els.cameraInput) els.cameraInput.addEventListener('click', interceptIfExpired('配料识图'));
if (els.galleryTriggerLabel) els.galleryTriggerLabel.addEventListener('click', interceptIfExpired('相册选图查配料'));
if (els.galleryInput) els.galleryInput.addEventListener('click', interceptIfExpired('相册选图查配料'));
if (els.mealCameraCta) els.mealCameraCta.addEventListener('click', interceptIfExpired('正餐估大卡'));
if (els.mealCameraInput) els.mealCameraInput.addEventListener('click', interceptIfExpired('正餐估大卡'));
if (els.mealGalleryTriggerLabel) els.mealGalleryTriggerLabel.addEventListener('click', interceptIfExpired('相册选图算正餐'));
if (els.mealGalleryInput) els.mealGalleryInput.addEventListener('click', interceptIfExpired('相册选图算正餐'));

if (els.trialPillBtn) els.trialPillBtn.addEventListener('click', () => openPaywallModal());
if (els.openPaywallFromWeightBtn) els.openPaywallFromWeightBtn.addEventListener('click', () => openPaywallModal());
if (els.closePaywallBtn) els.closePaywallBtn.addEventListener('click', () => els.paywallModal.close());

if (els.paywallUpgradeBtn) {
  els.paywallUpgradeBtn.addEventListener('click', () => {
    if (els.paywallBuyGuide) els.paywallBuyGuide.hidden = false;
    if (els.redeemCodeInput) els.redeemCodeInput.focus();
  });
}

if (els.redeemCodeForm) {
  els.redeemCodeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = els.redeemCodeInput.value.trim();
    if (!raw) {
      showBanner(els.redeemStatusBanner, '请先粘贴或输入专属激活码（如 SS-Y-XXXX-XXXX）。', true);
      return;
    }
    const res = redeemActivationCode(state.trial, raw, Date.now());
    if (!res.ok) {
      showBanner(els.redeemStatusBanner, res.error, true);
      return;
    }
    state.trial = res.record;
    saveTrialRecord();
    els.redeemCodeInput.value = '';
    if (els.paywallBuyGuide) els.paywallBuyGuide.hidden = true;
    renderTrialUi();
    showBanner(els.redeemStatusBanner, res.message, false);
  });
}

if (els.trialPreviewGroup) {
  els.trialPreviewGroup.querySelectorAll('.preset-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.trial.previewOverride = chip.dataset.override || 'none';
      saveTrialRecord();
      renderTrialUi();
      showBanner(els.settingsTestBanner, `已切换试用预览态：${chip.textContent}（关闭设置即可查看界面效果）。`);
    });
  });
}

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
    navigator.serviceWorker.register('./sw.js?v=28').catch(() => {});
  });
}

// 方案 07 真机实时摄像头取景开关（支持 HTTPS 手机端真相机铺满背景并一拍即抓帧）
let liveCameraStream = null;
function stopLiveCamera() {
  if (liveCameraStream) {
    liveCameraStream.getTracks().forEach((t) => t.stop());
    liveCameraStream = null;
  }
  if (els.liveCameraVideo) {
    els.liveCameraVideo.srcObject = null;
    els.liveCameraVideo.hidden = true;
  }
  if (els.toggleLiveCamBtn) {
    els.toggleLiveCamBtn.textContent = '实景取景';
    els.toggleLiveCamBtn.classList.remove('is-live');
  }
}

if (els.toggleLiveCamBtn && els.liveCameraVideo) {
  els.toggleLiveCamBtn.addEventListener('click', async () => {
    if (liveCameraStream) {
      stopLiveCamera();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showBanner(els.statusBanner, '当前浏览器需 HTTPS 环境才能实时取景，直接点中央快门拍照一样好用。', true);
      return;
    }
    try {
      liveCameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
        audio: false
      });
      els.liveCameraVideo.srcObject = liveCameraStream;
      els.liveCameraVideo.hidden = false;
      els.toggleLiveCamBtn.textContent = '关闭实景';
      els.toggleLiveCamBtn.classList.add('is-live');
      showBanner(els.statusBanner, '');
    } catch {
      showBanner(els.statusBanner, '未开启摄像头权限，直接点中央快门调用系统相机拍照即可。', true);
    }
  });

  if (els.cameraCta && els.liveCaptureCanvas) {
    els.cameraCta.addEventListener('click', (e) => {
      if (!liveCameraStream || els.liveCameraVideo.hidden || !els.liveCameraVideo.videoWidth) return;
      e.preventDefault();
      const canvas = els.liveCaptureCanvas;
      canvas.width = els.liveCameraVideo.videoWidth;
      canvas.height = els.liveCameraVideo.videoHeight;
      canvas.getContext('2d').drawImage(els.liveCameraVideo, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (blob) handleSnackImagePicked(new File([blob], 'live-frame.jpg', { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.85
      );
    });
  }
}

// ============================================================
// 模块 D：识宠粮（猫粮/狗粮配料避雷 + 111 项离线毒物急救库）
// ============================================================
function loadPetPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY_PET_PREFS) || 'null');
    if (raw && typeof raw === 'object') {
      state.petSpecies = raw.species === 'dog' ? 'dog' : 'cat';
      const validGoals = Array.isArray(raw.goals)
        ? raw.goals.filter((g) => PET_GOALS.some((pg) => pg.id === g))
        : [];
      if (validGoals.length > 0) state.petGoals = validGoals;
    }
  } catch {
    // 使用默认值
  }
}

function savePetPrefs() {
  try {
    localStorage.setItem(
      STORAGE_KEY_PET_PREFS,
      JSON.stringify({ species: state.petSpecies, goals: state.petGoals })
    );
  } catch {
    // 忽略配额异常
  }
}

function savePetHistory() {
  try {
    localStorage.setItem(STORAGE_KEY_PET_HISTORY, JSON.stringify(state.petHistory.slice(0, 30)));
  } catch {
    // 忽略配额异常
  }
}

function renderPetControls() {
  if (!els.petSpeciesGroup || !els.petGoalGroup) return;
  const spMeta = PET_SPECIES.find((s) => s.id === state.petSpecies) || PET_SPECIES[0];
  if (els.petSpeciesHint) els.petSpeciesHint.textContent = spMeta.desc;

  els.petSpeciesGroup.querySelectorAll('.pet-species-pill').forEach((btn) => {
    const active = btn.dataset.species === state.petSpecies;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });

  if (els.petModeFoodBtn && els.petModeSafetyBtn) {
    const isFood = state.petMode === 'food';
    els.petModeFoodBtn.classList.toggle('is-active', isFood);
    els.petModeFoodBtn.setAttribute('aria-selected', String(isFood));
    els.petModeSafetyBtn.classList.toggle('is-active', !isFood);
    els.petModeSafetyBtn.setAttribute('aria-selected', String(!isFood));
    if (els.petFoodSubpanel) els.petFoodSubpanel.hidden = !isFood;
    if (els.petSafetySubpanel) els.petSafetySubpanel.hidden = isFood;
    if (els.petReportSection) els.petReportSection.hidden = !isFood || !state.currentPetReport;
    if (els.petHistorySection) els.petHistorySection.hidden = !isFood || state.petHistory.length === 0;
  }

  els.petGoalGroup.innerHTML = '';
  PET_GOALS.forEach((g) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const selected = state.petGoals.includes(g.id);
    btn.className = `pet-goal-chip${selected ? ' is-selected' : ''}`;
    btn.textContent = selected ? `✓ ${g.label}` : g.label;
    btn.setAttribute('aria-pressed', String(selected));
    btn.addEventListener('click', () => {
      if (state.petGoals.includes(g.id)) {
        if (state.petGoals.length <= 1) return;
        state.petGoals = state.petGoals.filter((x) => x !== g.id);
      } else {
        state.petGoals = [...state.petGoals, g.id];
      }
      savePetPrefs();
      renderPetControls();
      if (state.currentPetSource) {
        applyPetReport(state.currentPetSource, state.currentPetImageDataUrl, false);
      }
      syncTopStatusChip();
    });
    els.petGoalGroup.appendChild(btn);
  });
  syncTopStatusChip();
}

function renderPetIngredientDetail(tag) {
  if (!els.petIngredientDetailCard || !tag) return;
  const statusMap = { good: 'good', caution: 'warn', avoid: 'bad' };
  els.petIngredientDetailCard.dataset.status = statusMap[tag.level] || 'good';
  els.petIngDetailName.textContent = tag.name;
  els.petIngDetailCat.textContent = `${tag.category} · ${tag.levelLabel}`;
  els.petIngDetailNote.textContent = tag.plainExplain;
  els.petIngredientDetailCard.hidden = false;
}

function applyPetReport(rawSource, imageDataUrl, persistHistory) {
  state.currentPetSource = rawSource;
  state.currentPetImageDataUrl = imageDataUrl || '';
  const report = evaluatePetFood(rawSource, { species: state.petSpecies, goals: state.petGoals });
  state.currentPetReport = report;

  els.petReportSection.hidden = state.petMode !== 'food';
  els.petReportSheet.dataset.grade = report.grade;
  els.petReportScore.textContent = `${report.score}/100`;
  els.petReportVerdict.textContent = report.tierLabel;
  els.petReportName.textContent = report.productName;
  els.petReportMeta.textContent = `${report.speciesLabel} · ${report.formatLabel}${report.frontClaim ? ` · 宣称：${report.frontClaim}` : ''}`;

  if (imageDataUrl) {
    els.petPreviewImg.src = imageDataUrl;
    els.petPreviewImg.hidden = false;
    els.petThumbFallback.hidden = true;
  } else {
    els.petPreviewImg.hidden = true;
    els.petThumbFallback.hidden = false;
  }

  if (report.aiQuickTake) {
    els.petAiQuickTake.textContent = report.aiQuickTake;
    els.petAiQuickTake.hidden = false;
  } else {
    els.petAiQuickTake.hidden = true;
  }

  // 干物质营养网格
  const dm = report.dryMatter;
  els.petMoistureNote.textContent = `按水分 ${dm.moisturePct}%${dm.moistureEstimated ? '（估算）' : ''} 折算`;
  const tiles = [
    { label: '干物质粗蛋白', val: dm.proteinDm !== null ? `${dm.proteinDm}%` : '--', raw: dm.proteinAsFed !== null ? `原始 ${dm.proteinAsFed}%` : '未标出' },
    { label: '干物质估算碳水', val: dm.carbDm !== null ? `${dm.carbDm}%` : '--', raw: dm.carbDm !== null ? (dm.carbEstimated ? '含默认纤维/灰分估算' : `原始 ${dm.carbAsFed}%`) : '缺蛋白/脂肪' },
    { label: '干物质粗脂肪', val: dm.fatDm !== null ? `${dm.fatDm}%` : '--', raw: dm.fatAsFed !== null ? `原始 ${dm.fatAsFed}%` : '未标出' },
    { label: report.species === 'cat' ? '牛磺酸（猫必需）' : '钙 / 磷实测', val: report.species === 'cat' ? (dm.taurinePct !== null ? `${dm.taurinePct}%` : '未标注') : (dm.caPRatio !== null ? `${dm.caPRatio}:1` : '未标注'), raw: report.species === 'cat' ? '建议 ≥ 0.1%（理想 0.2%+）' : '理想区间 1:1–1.2:1' }
  ];
  els.petDmGrid.innerHTML = '';
  tiles.forEach((t) => {
    const div = document.createElement('div');
    div.className = 'pet-dm-tile';
    const l = document.createElement('span'); l.className = 'pet-dm-label'; l.textContent = t.label;
    const v = document.createElement('strong'); v.className = 'pet-dm-val'; v.textContent = t.val;
    const r = document.createElement('span'); r.className = 'pet-dm-raw'; r.textContent = t.raw;
    div.append(l, v, r);
    els.petDmGrid.appendChild(div);
  });

  els.petCapBox.dataset.status = dm.caPStatus;
  els.petCapBox.textContent = dm.caPNote;

  // 营销套路与豆类拆分预警（复用 Goodie 左彩边警示白卡样式）
  const alerts = [
    ...report.tricks.map((t) => ({ title: t.title, detail: t.detail })),
    ...report.risks.filter((r) => r.level === 'avoid').slice(0, 5).map((r) => ({ title: r.label, detail: r.explain }))
  ];
  els.petTricksList.innerHTML = '';
  if (alerts.length > 0) {
    els.petTricksBlock.hidden = false;
    alerts.forEach((a) => {
      const li = document.createElement('li');
      li.className = 'trick-item';
      const tEl = document.createElement('p'); tEl.className = 'trick-title'; tEl.textContent = a.title;
      const dEl = document.createElement('p'); dEl.className = 'trick-detail'; dEl.textContent = a.detail;
      li.append(tEl, dEl);
      els.petTricksList.appendChild(li);
    });
  } else {
    els.petTricksBlock.hidden = true;
  }

  // 多目标分项小圆环（100% 复用识食现有 .goal-breakdown-item / .goal-mini-ring 视觉体系）
  els.petGoalsCountLabel.textContent = `${report.goalBreakdowns.length} 项逐一评估`;
  els.petGoalBreakdownList.innerHTML = '';
  report.goalBreakdowns.forEach((g) => {
    const gTier = scoreToTier(g.score);
    const offset = (RING_CIRC_48 * (1 - Math.max(0.06, Math.min(1, g.score / 100)))).toFixed(2);
    const li = document.createElement('li');
    li.className = 'goal-breakdown-item';

    const ringBox = document.createElement('div');
    ringBox.className = 'goal-mini-ring';
    ringBox.dataset.tier = gTier.tier;
    ringBox.innerHTML = `
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle class="goal-mini-track" cx="24" cy="24" r="19"/>
        <circle class="goal-mini-arc" cx="24" cy="24" r="19" stroke-dasharray="${RING_CIRC_48}" stroke-dashoffset="${offset}"/>
      </svg>
      <span class="goal-mini-val">${g.score}</span>
    `;

    const copy = document.createElement('div');
    copy.className = 'goal-breakdown-copy';
    const title = document.createElement('p');
    title.className = 'goal-breakdown-title';
    title.textContent = `${g.label} · ${g.tierLabel}`;
    const reason = document.createElement('p');
    reason.className = 'goal-breakdown-reason';
    reason.textContent = g.reason;
    copy.append(title, reason);

    li.append(ringBox, copy);
    els.petGoalBreakdownList.appendChild(li);
  });

  // 配料月牙色标胶囊墙
  els.petIngredientStatsText.textContent = `避雷 ${report.ingredientStats.avoid} · 留意 ${report.ingredientStats.caution} · 安心 ${report.ingredientStats.good}`;
  els.petIngredientPillWall.innerHTML = '';
  const firstRisk = report.ingredientTags.findIndex((t) => t.level === 'avoid' || t.level === 'caution');
  state.selectedPetIngIndex = firstRisk >= 0 ? firstRisk : 0;
  const statusMap = { good: 'good', caution: 'warn', avoid: 'bad' };
  report.ingredientTags.forEach((tag, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ing-pill';
    btn.dataset.status = statusMap[tag.level] || 'good';
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-selected', String(idx === state.selectedPetIngIndex));
    btn.textContent = tag.name;
    btn.addEventListener('click', () => {
      state.selectedPetIngIndex = idx;
      els.petIngredientPillWall.querySelectorAll('.ing-pill').forEach((p, i) => {
        p.setAttribute('aria-selected', String(i === idx));
      });
      renderPetIngredientDetail(tag);
    });
    els.petIngredientPillWall.appendChild(btn);
  });
  if (report.ingredientTags[state.selectedPetIngIndex]) {
    renderPetIngredientDetail(report.ingredientTags[state.selectedPetIngIndex]);
  } else {
    els.petIngredientDetailCard.hidden = true;
  }

  // 建议与原文
  els.petSwapList.innerHTML = '';
  report.swapTips.forEach((tip) => {
    const li = document.createElement('li');
    li.textContent = tip;
    els.petSwapList.appendChild(li);
  });
  els.petRawIngredientsText.textContent = [report.rawIngredientsText, report.rawAdditivesText ? `【添加剂】${report.rawAdditivesText}` : ''].filter(Boolean).join('\n') || '未识别到文字原文';

  if (persistHistory) {
    state.petHistory = [
      {
        id: `p_${Date.now()}`,
        dateText: getTodayDateKey(),
        productName: report.productName,
        speciesLabel: report.speciesLabel,
        score: report.score,
        grade: report.grade,
        tierLabel: report.tierLabel,
        rawSource
      },
      ...state.petHistory
    ].slice(0, 30);
    savePetHistory();
    renderPetHistory();
  }
}

function renderPetHistory() {
  if (!els.petHistorySection || !els.petHistoryList) return;
  if (state.petHistory.length === 0 || state.petMode !== 'food') {
    els.petHistorySection.hidden = true;
    return;
  }
  els.petHistorySection.hidden = false;
  els.petHistoryList.innerHTML = '';
  state.petHistory.forEach((item) => {
    const tierInfo = scoreToTier(item.score);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'history-row';

    const thumb = document.createElement('div');
    thumb.className = 'history-thumb';
    thumb.dataset.tier = tierInfo.tier;
    thumb.textContent = String(item.score);

    const main = document.createElement('div');
    main.className = 'history-main';
    const scoreRow = document.createElement('div');
    scoreRow.className = 'history-score-row';
    const scoreNum = document.createElement('span');
    scoreNum.className = 'history-score-num';
    scoreNum.dataset.tier = tierInfo.tier;
    scoreNum.textContent = `${item.score}/100`;
    const tierTag = document.createElement('span');
    tierTag.className = 'history-tier-tag';
    tierTag.dataset.tier = tierInfo.tier;
    tierTag.textContent = item.tierLabel || tierInfo.label;
    scoreRow.append(scoreNum, tierTag);

    const name = document.createElement('p');
    name.className = 'sample-name';
    name.textContent = item.productName;
    const meta = document.createElement('p');
    meta.className = 'sample-desc';
    meta.textContent = `${item.dateText} · ${item.speciesLabel}`;
    main.append(scoreRow, name, meta);

    const arrow = document.createElement('span');
    arrow.className = 'history-chevron';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '›';

    btn.append(thumb, main, arrow);
    btn.addEventListener('click', () => {
      applyPetReport(item.rawSource, '', false);
      els.petReportSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    els.petHistoryList.appendChild(btn);
  });
}

function renderPetQuickChips() {
  if (!els.petQuickChipGroup) return;
  const toxicSet = new Set(['葡萄', '百合', '洋葱', '大蒜', '巧克力', '木糖醇', '牛油果', '夏威夷果', '布洛芬', '绿萝']);
  els.petQuickChipGroup.innerHTML = '';
  PET_QUICK_CHIPS.forEach((word) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pet-quick-chip${toxicSet.has(word) ? ' is-toxic' : ''}`;
    btn.textContent = word;
    btn.addEventListener('click', () => {
      if (els.petSafetySearchInput) els.petSafetySearchInput.value = word;
      renderPetSafetyList(word);
    });
    els.petQuickChipGroup.appendChild(btn);
  });
}

function renderPetSafetyList(query) {
  if (!els.petSafetyList) return;
  const q = String(query || '').trim();
  if (els.petSafetyClearBtn) els.petSafetyClearBtn.hidden = !q;
  const hits = checkPetSafetyText(q, { species: state.petSpecies, limit: q ? 16 : 10 });
  els.petSafetyList.innerHTML = '';
  if (hits.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'summary-sub';
    empty.style.textAlign = 'center';
    empty.textContent = '离线库未匹配到该词，建议换别名检索或直接点「拍食物/绿植查能否吃」。';
    els.petSafetyList.appendChild(empty);
    return;
  }
  hits.forEach((h) => {
    const card = document.createElement('div');
    card.className = 'pet-safety-card';
    card.dataset.grade = h.activeUi.grade;
    const head = document.createElement('div');
    head.className = 'pet-safety-card-head';
    const titleWrap = document.createElement('div');
    const nameEl = document.createElement('strong'); nameEl.className = 'pet-safety-name'; nameEl.textContent = h.name;
    const catEl = document.createElement('span'); catEl.className = 'pet-safety-cat'; catEl.textContent = h.category;
    titleWrap.append(nameEl, catEl);
    const pill = document.createElement('span');
    pill.className = `pet-species-badge is-${h.activeUi.grade}`;
    pill.textContent = h.activeUi.label;
    head.append(titleWrap, pill);

    const badges = document.createElement('div');
    badges.className = 'pet-safety-badges';
    const cb = document.createElement('span');
    cb.className = `pet-species-badge is-${h.catUi.grade}`;
    cb.textContent = `猫：${h.catUi.label}`;
    const db = document.createElement('span');
    db.className = `pet-species-badge is-${h.dogUi.grade}`;
    db.textContent = `狗：${h.dogUi.label}`;
    badges.append(cb, db);

    const reason = document.createElement('p');
    reason.className = 'pet-safety-reason';
    reason.textContent = h.reason;

    const aid = document.createElement('p');
    aid.className = 'pet-safety-aid';
    aid.textContent = `处理：${h.firstAid}`;

    card.append(head, badges, reason, aid);
    els.petSafetyList.appendChild(card);
  });
}

function renderPetSafetyAiCard(res) {
  if (!els.petSafetyAiCard) return;
  els.petSafetyAiCard.dataset.grade = res.activeUi.grade;
  els.petSafetyAiCard.innerHTML = '';

  const head = document.createElement('div');
  head.className = 'pet-safety-card-head';
  const nameEl = document.createElement('strong');
  nameEl.className = 'pet-safety-name';
  nameEl.textContent = `识别结果：${res.itemName}`;
  const pill = document.createElement('span');
  pill.className = `pet-species-badge is-${res.activeUi.grade}`;
  pill.textContent = res.activeUi.label;
  head.append(nameEl, pill);

  const badges = document.createElement('div');
  badges.className = 'pet-safety-badges';
  const cb = document.createElement('span');
  cb.className = `pet-species-badge is-${res.catUi.grade}`;
  cb.textContent = `猫：${res.catUi.label}`;
  const db = document.createElement('span');
  db.className = `pet-species-badge is-${res.dogUi.grade}`;
  db.textContent = `狗：${res.dogUi.label}`;
  badges.append(cb, db);

  if (res.interceptedByLocal) {
    const lockTag = document.createElement('span');
    lockTag.className = 'pet-species-badge is-red';
    lockTag.textContent = '毒物库硬拦截复核';
    badges.appendChild(lockTag);
  }

  const reason = document.createElement('p');
  reason.className = 'pet-safety-reason';
  reason.textContent = res.reason;

  const aid = document.createElement('p');
  aid.className = 'pet-safety-aid';
  aid.textContent = `应急建议：${res.feedingTip}`;

  els.petSafetyAiCard.append(head, badges, reason, aid);
  els.petSafetyAiCard.hidden = false;
}

async function handlePetFoodImagePicked(file) {
  if (!file) return;
  if (!requireProAccess('拍宠粮配料表')) return;
  showBanner(els.petFoodStatusBanner, '正在压缩并上传宠粮背面配料表至云端识别…');
  try {
    await waitForPageActive();
    const imageDataUrl = await compressImageFile(file);
    const cloudRes = await callShishiCloudGateway('/v1/pet/food', imageDataUrl);
    const ext = cloudRes.data || {};
    const q = cloudRes.quota;
    showBanner(els.petFoodStatusBanner, q ? `宠粮识别完成 · 今日云端剩余 ${q.remaining}/${q.limit} 次` : '宠粮识别完成！');
    applyPetReport(ext, imageDataUrl, true);
    els.petReportSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    showBanner(els.petFoodStatusBanner, err?.message || '宠粮识别失败，可先用「粘贴配料表查」免费分析。', true);
    if (err?.code === 'FREE_DAILY_LIMIT_REACHED') openPaywallModal(err.message);
  }
}

async function handlePetSafetyImagePicked(file) {
  if (!file) return;
  if (!requireProAccess('拍食物/绿植查毒物')) return;
  showBanner(els.petSafetyStatusBanner, '正在识别画面食物/绿植，并对照 111 项毒物库复核…');
  try {
    await waitForPageActive();
    const imageDataUrl = await compressImageFile(file);
    const cloudRes = await callShishiCloudGateway('/v1/pet/safety', imageDataUrl);
    const verified = evaluatePetSafetyResult(cloudRes.data || {}, { species: state.petSpecies });
    const q = cloudRes.quota;
    showBanner(els.petSafetyStatusBanner, q ? `核验完成 · 今日云端剩余 ${q.remaining}/${q.limit} 次` : '核验完成！');
    renderPetSafetyAiCard(verified);
  } catch (err) {
    showBanner(els.petSafetyStatusBanner, err?.message || '拍照识别失败，可直接在上方输入框免费离线检索。', true);
    if (err?.code === 'FREE_DAILY_LIMIT_REACHED') openPaywallModal(err.message);
  }
}

function initPetModule() {
  if (!els.panelPet) return;
  loadPetPrefs();
  renderPetControls();
  renderPetQuickChips();
  renderPetSafetyList('');
  renderPetHistory();

  els.petModeFoodBtn?.addEventListener('click', () => {
    state.petMode = 'food';
    renderPetControls();
    renderPetHistory();
  });
  els.petModeSafetyBtn?.addEventListener('click', () => {
    state.petMode = 'safety';
    renderPetControls();
  });

  els.petSpeciesGroup?.querySelectorAll('.pet-species-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.petSpecies = btn.dataset.species === 'dog' ? 'dog' : 'cat';
      savePetPrefs();
      renderPetControls();
      renderPetSafetyList(els.petSafetySearchInput?.value || '');
      if (state.currentPetSource) {
        applyPetReport(state.currentPetSource, state.currentPetImageDataUrl, false);
      }
    });
  });

  els.petFoodCameraCta?.addEventListener('click', interceptIfExpired('宠粮配料识别'));
  els.petFoodCameraInput?.addEventListener('click', interceptIfExpired('宠粮配料识别'));
  els.petFoodGalleryLabel?.addEventListener('click', interceptIfExpired('相册选图查宠粮'));
  els.petFoodGalleryInput?.addEventListener('click', interceptIfExpired('相册选图查宠粮'));
  els.petSafetyCameraCta?.addEventListener('click', interceptIfExpired('食物/绿植毒物查验'));
  els.petSafetyCameraInput?.addEventListener('click', interceptIfExpired('食物/绿植毒物查验'));
  els.petSafetyGalleryLabel?.addEventListener('click', interceptIfExpired('相册选图查毒物'));
  els.petSafetyGalleryInput?.addEventListener('click', interceptIfExpired('相册选图查毒物'));

  els.petTrialPillBtn?.addEventListener('click', () => openPaywallModal());

  els.petFoodCameraInput?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    handlePetFoodImagePicked(f);
  });
  els.petFoodGalleryInput?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    handlePetFoodImagePicked(f);
  });
  els.petSafetyCameraInput?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    handlePetSafetyImagePicked(f);
  });
  els.petSafetyGalleryInput?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    handlePetSafetyImagePicked(f);
  });

  els.togglePetPasteBtn?.addEventListener('click', () => {
    const willShow = els.petPasteForm.hidden;
    els.petPasteForm.hidden = !willShow;
    els.togglePetPasteBtn.setAttribute('aria-expanded', String(willShow));
  });

  els.petDemoSampleBtn?.addEventListener('click', () => {
    const sample = PET_FOOD_DEMO_SAMPLES[state.petDemoIndex % PET_FOOD_DEMO_SAMPLES.length];
    state.petDemoIndex += 1;
    state.petSpecies = sample.petSpecies === 'dog' ? 'dog' : 'cat';
    savePetPrefs();
    renderPetControls();
    showBanner(els.petFoodStatusBanner, `已加载示例对比：${sample.productName}`);
    applyPetReport(sample, '', false);
    els.petReportSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  els.petPasteForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const ing = els.petPasteIngredients.value.trim();
    if (!ing) {
      showBanner(els.petFoodStatusBanner, '请先粘贴宠粮配料表文字。', true);
      return;
    }
    const rawSource = {
      productName: els.petPasteName.value.trim() || '文字粘贴宠粮',
      petSpecies: state.petSpecies,
      foodFormat: 'dry_kibble',
      frontClaim: '',
      ingredientsText: ing,
      guaranteedAnalysis: {
        crudeProteinPct: els.petGaProtein.value || null,
        crudeFatPct: els.petGaFat.value || null,
        moisturePct: els.petGaMoisture.value || null,
        crudeFiberPct: els.petGaFiber.value || null,
        crudeAshPct: els.petGaAsh.value || null,
        calciumPct: els.petGaCa.value || null,
        phosphorusPct: els.petGaP.value || null,
        taurinePct: els.petGaTaurine.value || null
      }
    };
    els.petPasteForm.hidden = true;
    showBanner(els.petFoodStatusBanner, '已完成干物质折算与配料避雷分析（永久免费文字查）');
    applyPetReport(rawSource, '', true);
    els.petReportSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  els.petSafetySearchInput?.addEventListener('input', (e) => {
    renderPetSafetyList(e.target.value);
  });
  els.petSafetyClearBtn?.addEventListener('click', () => {
    els.petSafetySearchInput.value = '';
    renderPetSafetyList('');
    els.petSafetySearchInput.focus();
  });

  els.clearPetHistoryBtn?.addEventListener('click', () => {
    state.petHistory = [];
    savePetHistory();
    renderPetHistory();
  });
}

renderProfiles();
renderHistory();
renderDailyBudget();
renderWeightModule();
renderPaywallPlans();
renderTrialUi();
initPetModule();
switchTab('meal');
initConfig();
