// 识食 · 7 天免费试用（Reverse Trial）状态机与离线防伪激活码引擎
// 前后端及本地生码工具共用 ESM 模块，零外部依赖

export const TRIAL_DAYS = 7;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const MEMBERSHIP_PLANS = [
  {
    id: 'monthly',
    codePrefix: 'M',
    name: '月卡',
    priceText: '¥9.9',
    unitText: '/月',
    subText: '30天 · 轻尝鲜',
    days: 30,
    recommended: false
  },
  {
    id: 'yearly',
    codePrefix: 'Y',
    name: '年卡',
    priceText: '¥39',
    unitText: '/年',
    subText: '约 ¥3.25/月',
    badge: '最划算',
    days: 365,
    recommended: true
  },
  {
    id: 'lifetime',
    codePrefix: 'L',
    name: '永久',
    priceText: '¥69',
    unitText: '/终身',
    subText: '买断 · 后续全免',
    days: 0,
    recommended: false
  }
];

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const SIGN_SALT = 'SHISHI-PRO-2026-V1-MATCHA';

/**
 * 确定性 4 位离线校验签名（FNV-1a 双轮混淆）
 */
function computeChecksum4(prefix, serial) {
  const input = `${SIGN_SALT}:${prefix}:${serial}:CLEAN`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < input.length; i += 1) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= (c + i * 17) & 0xff;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const mixed = ((h1 ^ (h2 >>> 5)) >>> 0);
  let out = '';
  let val = mixed;
  for (let i = 0; i < 4; i += 1) {
    out += CODE_ALPHABET[val % CODE_ALPHABET.length];
    val = Math.floor(val / CODE_ALPHABET.length) + ((h2 >>> (i * 7)) & 31);
  }
  return out;
}

/**
 * 生成合法的识食 Pro 激活码（格式：SS-M/Y/L-XXXX-CCCC）
 */
export function generateActivationCode(planType = 'Y', serialRaw = '') {
  const prefix = String(planType || 'Y').trim().toUpperCase();
  if (!['M', 'Y', 'L'].includes(prefix)) {
    throw new Error('planType 仅支持 M（月卡）/ Y（年卡）/ L（永久）');
  }
  let serial = String(serialRaw || '').trim().toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (serial.length < 4) {
    while (serial.length < 4) {
      serial += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
  } else {
    serial = serial.slice(0, 4);
  }
  const check = computeChecksum4(prefix, serial);
  return `SS-${prefix}-${serial}-${check}`;
}

/**
 * 解析并离线验证激活码真伪
 */
export function verifyActivationCode(rawInput = '') {
  const normalized = String(rawInput || '')
    .trim()
    .toUpperCase()
    .replace(/[\s_—–]+/g, '-');
  const match = normalized.match(/^SS-([MYL])-([0-9A-Z]{4})-([0-9A-Z]{4})$/);
  if (!match) {
    return { valid: false, error: '激活码格式不对，应为 SS-Y-XXXX-XXXX（区分横杠或空格均可）' };
  }
  const [, prefix, serial, check] = match;
  const expected = computeChecksum4(prefix, serial);
  if (check !== expected) {
    return { valid: false, error: '激活码校验未通过，请核对是否输错字符。' };
  }
  const plan = MEMBERSHIP_PLANS.find((p) => p.codePrefix === prefix);
  return {
    valid: true,
    code: `SS-${prefix}-${serial}-${check}`,
    plan
  };
}

/**
 * 初始化首次打开用户的本地 7 天试用记录
 */
export function createInitialTrialRecord(nowMs = Date.now()) {
  return {
    trialStartedAt: nowMs,
    proPlanId: null, // 'monthly' | 'yearly' | 'lifetime'
    proExpiresAt: null, // number | null (null 且 proPlanId==='lifetime' 表示永久)
    usedCodes: [],
    previewOverride: 'none' // 仅供本地测试：'none' | 'trial_day1' | 'trial_last_day' | 'expired' | 'pro_yearly'
  };
}

function formatDateYmd(ts) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * 计算当前实时会员 / 7 天免费试用状态
 */
export function getMembershipStatus(record, nowMs = Date.now()) {
  const safe = record && typeof record === 'object' ? record : createInitialTrialRecord(nowMs);
  const override = safe.previewOverride || 'none';

  // 本地演示预览模式（不影响真实存储记录）
  if (override === 'trial_day1') {
    return {
      state: 'trial_active',
      canUsePro: true,
      remainingDays: 7,
      isEndingSoon: false,
      isLifetime: false,
      planName: '7 天免费试用',
      shortLabel: '免费试用 · 剩 7 天',
      pillLabel: '7 天免费试用中 · 剩余 7 天',
      expiresAtText: formatDateYmd(nowMs + 7 * DAY_MS),
      isPreview: true
    };
  }
  if (override === 'trial_last_day') {
    return {
      state: 'trial_active',
      canUsePro: true,
      remainingDays: 1,
      isEndingSoon: true,
      isLifetime: false,
      planName: '7 天免费试用',
      shortLabel: '试用仅剩 1 天',
      pillLabel: '免费试用仅剩 1 天 · 立即升级',
      expiresAtText: formatDateYmd(nowMs + DAY_MS),
      isPreview: true
    };
  }
  if (override === 'expired') {
    return {
      state: 'trial_expired',
      canUsePro: false,
      remainingDays: 0,
      isEndingSoon: false,
      isLifetime: false,
      planName: '试用已结束',
      shortLabel: '试用已到期',
      pillLabel: '7 天免费试用已结束 · 解锁识食 Pro',
      expiresAtText: formatDateYmd(nowMs - DAY_MS),
      isPreview: true
    };
  }
  if (override === 'pro_yearly') {
    return {
      state: 'active_pro',
      canUsePro: true,
      remainingDays: 365,
      isEndingSoon: false,
      isLifetime: false,
      planName: '识食 Pro 年卡',
      shortLabel: 'Pro 会员 · 剩 365 天',
      pillLabel: '识食 Pro 年卡 · 剩余 365 天',
      expiresAtText: formatDateYmd(nowMs + 365 * DAY_MS),
      isPreview: true
    };
  }

  // 1. 优先检查永久会员
  if (safe.proPlanId === 'lifetime') {
    return {
      state: 'active_pro',
      canUsePro: true,
      remainingDays: Infinity,
      isEndingSoon: false,
      isLifetime: true,
      planName: '识食 Pro 永久会员',
      shortLabel: 'Pro 永久会员',
      pillLabel: '识食 Pro 永久会员 · 全功能已解锁',
      expiresAtText: '永久有效',
      isPreview: false
    };
  }

  // 2. 检查有效期内的月卡 / 年卡
  if (safe.proPlanId && Number(safe.proExpiresAt) > nowMs) {
    const remainDays = Math.max(1, Math.ceil((Number(safe.proExpiresAt) - nowMs) / DAY_MS));
    const planObj = MEMBERSHIP_PLANS.find((p) => p.id === safe.proPlanId);
    const name = planObj ? `识食 Pro ${planObj.name}` : '识食 Pro 会员';
    return {
      state: 'active_pro',
      canUsePro: true,
      remainingDays: remainDays,
      isEndingSoon: remainDays <= 3,
      isLifetime: false,
      planName: name,
      shortLabel: `Pro 会员 · 剩 ${remainDays} 天`,
      pillLabel: `${name} · 剩余 ${remainDays} 天`,
      expiresAtText: formatDateYmd(Number(safe.proExpiresAt)),
      isPreview: false
    };
  }

  // 3. 检查 7 天免费试用期
  const startedAt = Number(safe.trialStartedAt) > 0 ? Number(safe.trialStartedAt) : nowMs;
  const trialEndsAt = startedAt + TRIAL_DAYS * DAY_MS;
  if (nowMs < trialEndsAt) {
    const remainDays = Math.max(1, Math.min(TRIAL_DAYS, Math.ceil((trialEndsAt - nowMs) / DAY_MS)));
    const isEndingSoon = remainDays <= 2;
    return {
      state: 'trial_active',
      canUsePro: true,
      remainingDays: remainDays,
      isEndingSoon,
      isLifetime: false,
      planName: '7 天免费试用',
      shortLabel: isEndingSoon ? `试用仅剩 ${remainDays} 天` : `免费试用 · 剩 ${remainDays} 天`,
      pillLabel: isEndingSoon
        ? `免费试用仅剩 ${remainDays} 天 · 提前解锁 Pro`
        : `7 天免费试用中 · 剩余 ${remainDays} 天`,
      expiresAtText: formatDateYmd(trialEndsAt),
      isPreview: false
    };
  }

  // 4. 已过试用期（或周期会员已到期）
  return {
    state: 'trial_expired',
    canUsePro: false,
    remainingDays: 0,
    isEndingSoon: false,
    isLifetime: false,
    planName: safe.proPlanId ? '会员已到期' : '试用已结束',
    shortLabel: safe.proPlanId ? '会员已到期' : '试用已到期',
    pillLabel: safe.proPlanId
      ? '识食 Pro 会员已到期 · 立即续费'
      : '7 天免费试用已结束 · 解锁识食 Pro',
    expiresAtText: formatDateYmd(safe.proExpiresAt || trialEndsAt),
    isPreview: false
  };
}

/**
 * 核销激活码并更新会员状态（防伪校验 + 防重复兑换）
 */
export function redeemActivationCode(record, rawCode, nowMs = Date.now()) {
  const safe = record && typeof record === 'object' ? { ...record } : createInitialTrialRecord(nowMs);
  const usedCodes = Array.isArray(safe.usedCodes) ? [...safe.usedCodes] : [];

  const check = verifyActivationCode(rawCode);
  if (!check.valid) {
    return { ok: false, error: check.error, record: safe };
  }
  if (usedCodes.includes(check.code)) {
    return { ok: false, error: '该激活码已在当前设备兑换过，请勿重复使用。', record: safe };
  }

  const plan = check.plan;
  usedCodes.push(check.code);
  safe.usedCodes = usedCodes;
  safe.previewOverride = 'none';

  if (plan.id === 'lifetime') {
    safe.proPlanId = 'lifetime';
    safe.proExpiresAt = null;
    return {
      ok: true,
      message: '激活成功！已解锁识食 Pro 永久会员，全功能终身畅享。',
      plan,
      record: safe
    };
  }

  // 若原已有未过期会员则在原到期时间上叠加天数，否则从当前时间起算
  const baseTs = Number(safe.proExpiresAt) > nowMs ? Number(safe.proExpiresAt) : nowMs;
  safe.proPlanId = plan.id;
  safe.proExpiresAt = baseTs + plan.days * DAY_MS;

  return {
    ok: true,
    message: `激活成功！已开通识食 Pro ${plan.name}（有效期至 ${formatDateYmd(safe.proExpiresAt)}）。`,
    plan,
    record: safe
  };
}
