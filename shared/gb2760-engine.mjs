// 清配料 · 中国国标 GB 2760 常见配料风险库 + 商家文字游戏检测 + 5类人群评分引擎
// 前后端共用 ESM 模块，确保离线规则分析、AI 识别复核与人群切换结果完全一致

export const PROFILES = [
  { id: 'general', label: '通用', focus: '关注反式脂肪、高糖高钠与冗余添加剂' },
  { id: 'child', label: '儿童', focus: '严查人工色素、防腐剂、代糖、咖啡因与高钠' },
  { id: 'diet', label: '轻糖控', focus: '严查隐形糖、高热量密度、精炼油脂与高碳水' },
  { id: 'skin', label: '润肤选', focus: '抗糖抗痘：严查游离糖/糖浆、反式脂肪、精炼油与高钠' },
  { id: 'pregnant', label: '孕妇', focus: '严查咖啡因、酒精、高钠与争议防腐剂' },
  { id: 'low_sodium', label: '低钠去肿', focus: '严查高钠盐分、味精呈味核苷酸与重口调味' }
];

// 常见高关注配料与添加剂词典（结合 GB 2760 常见预包装零食成分）
export const INGREDIENT_RULES = [
  {
    id: 'trans_fat_mask',
    category: '反式脂肪马甲',
    keywords: ['植脂末', '氢化植物油', '部分氢化', '人造奶油', '起酥油', '代可可脂', '麦淇淋', '植物奶油', '精炼植物油'],
    basePenalty: 12,
    profileMultipliers: { child: 1.4, diet: 1.35, skin: 1.45, pregnant: 1.35 },
    severity: 'high',
    plainNote: '常见反式脂肪或高饱和脂肪来源，即使营养表标注 0 反式脂肪（国标低于 0.3g/100g 可标 0），多吃仍加重心血管负担。'
  },
  {
    id: 'hidden_sugar',
    category: '游离糖 / 隐形升糖',
    keywords: ['果葡糖浆', '高果糖玉米糖浆', '麦芽糖浆', '白砂糖', '绵白糖', '葡萄糖浆', '麦芽糊精', '结晶果糖', '焦糖糖浆', '海藻糖', '浓缩果汁'],
    basePenalty: 6,
    profileMultipliers: { child: 1.35, diet: 1.8, skin: 1.9, pregnant: 1.3 },
    severity: 'medium',
    plainNote: '快速拉高血糖的游离糖或高升糖碳水；若排在配料表前三位，说明这包零食含糖量偏高。'
  },
  {
    id: 'artificial_sweetener',
    category: '人工代糖 / 甜味剂',
    keywords: ['阿斯巴甜', '安赛蜜', '三氯蔗糖', '糖精钠', '甜蜜素', '纽甜', '爱德万甜'],
    basePenalty: 5,
    profileMultipliers: { child: 2.0, pregnant: 1.7, diet: 0.7 },
    severity: 'medium',
    plainNote: '虽几乎不提供热量，但长期高频摄入容易拉高甜味阈值，儿童和孕妇人群建议尽量避开。'
  },
  {
    id: 'synthetic_color',
    category: '人工合成色素',
    keywords: ['柠檬黄', '日落黄', '胭脂红', '诱惑红', '亮蓝', '靛蓝', '赤藓红', '焦糖色'],
    basePenalty: 10,
    profileMultipliers: { child: 2.0, skin: 1.4, pregnant: 1.5 },
    severity: 'high',
    plainNote: '纯为卖相服务的人工色素，无任何营养价值，3 岁以下及学龄儿童零食建议优先避雷。'
  },
  {
    id: 'preservative',
    category: '防腐剂 / 抗氧化剂',
    keywords: ['苯甲酸钠', '山梨酸钾', '脱氢乙酸钠', '丙酸钙', '亚硝酸钠', '特丁基对苯二酚', 'TBHQ', '丁基羟基茴香醚', 'BHA', 'BHT'],
    basePenalty: 9,
    profileMultipliers: { child: 1.7, skin: 1.35, pregnant: 1.6 },
    severity: 'high',
    plainNote: '延长货架期的化学防腐或抗氧化剂（如脱氢乙酸钠新国标已大幅收紧烘焙使用），尽量选短保清洁配料。'
  },
  {
    id: 'flavor_enhancer',
    category: '重口增鲜 / 隐形钠',
    keywords: ['谷氨酸钠', '呈味核苷酸二钠', '酵母抽提物', '食用香精', '食品用香精', '食用盐', '酸水解植物蛋白'],
    basePenalty: 4,
    profileMultipliers: { child: 1.5, skin: 1.3, low_sodium: 2.2 },
    severity: 'medium',
    plainNote: '重口调味组合，容易不知不觉摄入过多钠离子，控钠、痛风和儿童人群需特别留心。'
  },
  {
    id: 'caffeine_alcohol',
    category: '刺激性成分',
    keywords: ['咖啡因', '速溶咖啡', '茶多酚', '绿茶粉', '食用酒精', '朗姆酒', '白酒', '瓜拉纳'],
    basePenalty: 3,
    profileMultipliers: { child: 3.5, pregnant: 3.2 },
    severity: 'high',
    plainNote: '含咖啡因或酒精类成分，普通成人可适量，但儿童与孕妇人群属于明确红灯警示项。'
  },
  {
    id: 'emulsifier_thickener',
    category: '乳化增稠 / 口感改良',
    keywords: ['卡拉胶', '黄原胶', '羧甲基纤维素钠', '单双甘油脂肪酸酯', '磷脂', '聚甘油脂肪酸酯', '羟丙基二淀粉磷酸酯', '磷酸盐', '焦磷酸钠'],
    basePenalty: 2,
    profileMultipliers: { child: 1.3 },
    severity: 'low',
    plainNote: '常见工业食品口感改良剂，合规少量一般安全，但若一包零食里同时堆叠 4 种以上说明超加工度过高。'
  }
];

// 3 组内置真实典型零食样张（供用户零成本立刻真机体验与单测回归）
export const DEMO_SAMPLES = [
  {
    id: 'fake-zero-tea',
    name: '某网红「0蔗糖」白桃风味乳茶',
    tag: '典型文字游戏',
    frontClaim: '0蔗糖 · 轻负担 · 控糖优选',
    servingSizeG: 450,
    ingredientsText: '水、全脂乳粉、麦芽糊精、结晶果糖、植脂末（葡萄糖浆、精炼植物油、酪蛋白酸钠、单双甘油脂肪酸酯）、速溶红茶粉、赤藓糖醇、三氯蔗糖、安赛蜜、食用香精、焦磷酸钠、羧甲基纤维素钠',
    nutritionPer100: {
      energyKj: 238,
      proteinG: 1.2,
      fatG: 1.6,
      saturatedFatG: 0.9,
      transFatG: 0,
      carbG: 9.8,
      sugarG: 5.6,
      sodiumMg: 68
    },
    swapSuggestions: [
      '纯茶类（配料仅含：水、茶叶、维生素C、碳酸氢钠）',
      '自制鲜奶泡原叶红茶（无植脂末、无代糖叠叠乐）'
    ]
  },
  {
    id: 'kids-cookie',
    name: '某热销「高钙奶香」夹心小饼干',
    tag: '宝妈高频踩雷',
    frontClaim: '营养高钙 · 孩子爱吃 · 0反式脂肪',
    servingSizeG: 100,
    ingredientsText: '小麦粉、白砂糖、起酥油、精炼植物油、全脂乳粉、麦芽糖浆、碳酸钙、食用盐、碳酸氢铵、碳酸氢钠、脱氢乙酸钠、柠檬黄、日落黄、食用香精、特丁基对苯二酚（TBHQ）',
    nutritionPer100: {
      energyKj: 2135,
      proteinG: 6.2,
      fatG: 24.8,
      saturatedFatG: 11.4,
      transFatG: 0,
      carbG: 65.4,
      sugarG: 22.0,
      sodiumMg: 540
    },
    swapSuggestions: [
      '配料仅含「小麦粉、鲜鸡蛋、黄油/牛油果油、少量牛奶」的短保无添加饼干',
      '原味烤馒头干或无添加冻干水果脆片'
    ]
  },
  {
    id: 'clean-nuts',
    name: '原味低温烘焙混合坚果仁',
    tag: '清洁配料标杆',
    frontClaim: '原味无添加 · 非油炸低温烘焙',
    servingSizeG: 25,
    ingredientsText: '核桃仁、巴旦木仁、腰果仁、榛子仁、南瓜籽仁',
    nutritionPer100: {
      energyKj: 2540,
      proteinG: 19.5,
      fatG: 52.0,
      saturatedFatG: 5.8,
      transFatG: 0,
      carbG: 16.2,
      sugarG: 3.4,
      sodiumMg: 12
    },
    swapSuggestions: [
      '本身已属优质清洁配料零食，建议每天控制在 1 小袋（约 25g）以内防热量超标'
    ]
  }
];

/**
 * 将千焦 (kJ) 精准换算为大卡 (kcal)，并折算成直观米饭碗数与慢跑分钟数
 */
export function convertEnergy(energyKj, servingSizeG = 100) {
  const kjPer100 = Number(energyKj) || 0;
  const kcalPer100 = Math.round(kjPer100 / 4.184);
  const servingG = Number(servingSizeG) > 0 ? Number(servingSizeG) : 100;
  const totalKcal = Math.round((kcalPer100 * servingG) / 100);
  // 一小碗标准米饭约 116 kcal (100g熟米饭)，一标准碗(150g)约 174 kcal
  const riceBowls = Number((totalKcal / 174).toFixed(1));
  // 体重 60kg 慢跑 1 分钟约消耗 8.5 kcal
  const jogMinutes = Math.max(1, Math.round(totalKcal / 8.5));
  return {
    kjPer100: Math.round(kjPer100),
    kcalPer100,
    servingSizeG: servingG,
    totalKcal,
    riceBowls,
    jogMinutes
  };
}

/**
 * 解析配料字符串为有序数组
 */
export function splitIngredients(rawText = '') {
  if (!rawText) return [];
  return rawText
    .replace(/^配料表?[:：\s]*/i, '')
    .split(/[、,，;；\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * 检测商家常见“文字游戏 / 营销套路”
 */
export function detectMarketingTricks({ frontClaim = '', ingredientsText = '', nutritionPer100 = {}, energy }) {
  const tricks = [];
  const claim = String(frontClaim || '');
  const ing = String(ingredientsText || '');

  // 套路 1：0蔗糖却暗藏升糖元凶
  if (/0\s*蔗糖|无蔗糖|控糖|轻负担/.test(claim) || /0蔗糖/.test(ing)) {
    const sneakySugars = ['果葡糖浆', '麦芽糊精', '结晶果糖', '麦芽糖浆', '葡萄糖浆', '浓缩果汁'].filter((k) =>
      ing.includes(k)
    );
    if (sneakySugars.length > 0) {
      tricks.push({
        title: '抓包「伪 0 蔗糖」套路',
        detail: `包装宣传“0蔗糖”，但配料表里藏着【${sneakySugars.join('、')}】，升糖速度和热量一点不比白糖低。`
      });
    }
  }

  // 套路 2：标称 0 反式脂肪却含氢化油/植脂末
  const transMasks = ['植脂末', '起酥油', '氢化植物油', '代可可脂', '人造奶油', '植物奶油', '精炼植物油'].filter((k) =>
    ing.includes(k)
  );
  if ((Number(nutritionPer100.transFatG) === 0 || /0\s*反式/.test(claim)) && transMasks.length > 0) {
    tricks.push({
      title: '抓包「0 反式脂肪」数字游戏',
      detail: `国标允许每 100g 低于 0.3g 就标为 0，但配料表含【${transMasks.join('、')}】，多吃依然会吃进反式脂肪或高饱和脂肪。`
    });
  }

  // 套路 3：千焦单位视觉麻痹（每 100g 超过 1600kJ 属于高热量零食）
  if (energy && energy.kjPer100 >= 1600) {
    tricks.push({
      title: '「千焦」单位障眼法换算',
      detail: `营养表写 ${energy.kjPer100} kJ/100g，实际高达 ${energy.kcalPer100} 大卡/100g；吃一整份（${energy.servingSizeG}g）约 ${energy.totalKcal} 大卡，等于 ${energy.riceBowls} 碗米饭。`
    });
  }

  // 套路 4：高钠陷阱
  if (Number(nutritionPer100.sodiumMg) >= 400) {
    tricks.push({
      title: '隐形高钠警报',
      detail: `每 100g 含钠 ${nutritionPer100.sodiumMg}mg（超过 400mg 警戒线），吃起来不觉得咸，其实盐分已明显偏高。`
    });
  }

  // 套路 5：配料表前三名出现糖或精炼油
  const items = splitIngredients(ing);
  const top3 = items.slice(0, 3).join(' ');
  const topBad = ['白砂糖', '果葡糖浆', '起酥油', '植脂末', '麦芽糖浆', '麦芽糊精'].filter((k) => top3.includes(k));
  if (topBad.length > 0) {
    tricks.push({
      title: '主料排行暴露真相',
      detail: `配料表按含量从高到低排，前三位就出现【${topBad.join('、')}】，说明它的主要成分就是糖或油。`
    });
  }

  return tricks;
}

/**
 * 综合评估引擎：根据配料表、营养成分表和当前目标人群，计算客观稳定的 0-100 健康分
 */
export function evaluateSnack(input, profileId = 'general') {
  const profile = PROFILES.find((p) => p.id === profileId) || PROFILES[0];
  const ingredientsText = String(input.ingredientsText || '').trim();
  const items = splitIngredients(ingredientsText);
  const nutrition = input.nutritionPer100 || {};
  const energy = convertEnergy(nutrition.energyKj, input.servingSizeG || 100);

  let score = 96;
  const matchedRisks = [];
  const seenCategories = new Set();

  for (const rule of INGREDIENT_RULES) {
    const hits = rule.keywords.filter((kw) => ingredientsText.includes(kw));
    if (hits.length > 0) {
      const mult = (rule.profileMultipliers && rule.profileMultipliers[profile.id]) || 1;
      // 同类成分多命中按轻递减叠加，保留清晰梯度不轻易撞底
      const extraCount = Math.min(hits.length - 1, 3);
      const penalty = Math.round((rule.basePenalty + extraCount * 1) * mult);
      score -= penalty;
      seenCategories.add(rule.category);
      matchedRisks.push({
        category: rule.category,
        hits,
        severity: penalty >= 13 ? 'high' : penalty >= 6 ? 'medium' : 'low',
        penalty,
        note: rule.plainNote
      });
    }
  }

  // 超加工长度惩罚：配料超过 12 种说明工业加工程度较高
  if (items.length >= 12) {
    score -= profile.id === 'child' ? 8 : 5;
  } else if (items.length >= 8) {
    score -= 3;
  }

  // 营养成分表硬指标扣分
  const sodiumMg = Number(nutrition.sodiumMg) || 0;
  const sugarG = Number(nutrition.sugarG) || 0;
  const carbG = Number(nutrition.carbG) || 0;
  const proteinG = Number(nutrition.proteinG) || 0;
  const fatG = Number(nutrition.fatG) || 0;

  if (sodiumMg >= 600) {
    score -= profile.id === 'low_sodium' || profile.id === 'child' ? 16 : profile.id === 'skin' ? 11 : 9;
  } else if (sodiumMg >= 400) {
    score -= profile.id === 'low_sodium' || profile.id === 'child' ? 9 : profile.id === 'skin' ? 7 : 5;
  }

  if (sugarG >= 15) {
    score -= profile.id === 'diet' || profile.id === 'child' || profile.id === 'skin' ? 12 : 7;
  } else if (sugarG >= 8) {
    score -= profile.id === 'diet' || profile.id === 'skin' ? 8 : 3;
  }

  // 减脂人群额外关注高热量密度且高碳水/高油
  if (profile.id === 'diet' && energy.totalKcal >= 350 && proteinG < 10) {
    score -= 10;
  }

  // 清洁配料加分（<= 5 种天然配料且零风险命中）
  if (items.length > 0 && items.length <= 6 && matchedRisks.length === 0) {
    score = Math.min(98, score + 2);
  }

  score = Math.max(12, Math.min(98, Math.round(score)));

  // 红绿灯等级与一句人话结论
  let grade = 'green';
  let verdict = '放心放进购物车';
  let summary = `在「${profile.label}」标准下配料干净，没有踩中关键高危成分。`;

  if (score < 55) {
    grade = 'red';
    verdict = '建议直接放回货架';
    summary = `在「${profile.label}」标准下踩中多项高风险成分或套路，不建议日常吃。`;
  } else if (score < 78) {
    grade = 'yellow';
    verdict = '偶尔解馋，别当日常吃';
    summary = `在「${profile.label}」标准下有一定糖油或添加剂负担，注意控制单次份量。`;
  }

  const tricks = detectMarketingTricks({
    frontClaim: input.frontClaim,
    ingredientsText,
    nutritionPer100: nutrition,
    energy
  });

  // 风险按严重度与扣分降序排列
  matchedRisks.sort((a, b) => b.penalty - a.penalty);

  const toNullableNum = (val, digits = 1) => {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    if (!Number.isFinite(n)) return null;
    return digits === 0 ? Math.round(n) : Number(n.toFixed(digits));
  };

  // 为每一种配料逐项定级（供 Goodie 同款绿/橙/红左月牙胶囊墙点击展开解读）
  const ingredientTags = items.map((name) => {
    let bestRule = null;
    let bestSeverityRank = 0;
    const rankMap = { low: 1, medium: 2, high: 3 };
    for (const rule of INGREDIENT_RULES) {
      if (rule.keywords.some((kw) => name.includes(kw))) {
        const mult = (rule.profileMultipliers && rule.profileMultipliers[profile.id]) || 1;
        const estPenalty = Math.round(rule.basePenalty * mult);
        const rRank = estPenalty >= 13 ? 3 : estPenalty >= 6 ? 2 : rankMap[rule.severity] || 1;
        if (rRank > bestSeverityRank) {
          bestSeverityRank = rRank;
          bestRule = { rule, estPenalty };
        }
      }
    }
    if (!bestRule) {
      return {
        name,
        status: 'good',
        category: '基础 / 天然配料',
        note: '未命中高危添加剂、隐形糖或反式脂肪马甲警示库，日常适量食用较安心。'
      };
    }
    const status = bestSeverityRank >= 3 ? 'bad' : 'warn';
    return {
      name,
      status,
      category: bestRule.rule.category,
      penalty: bestRule.estPenalty,
      note: bestRule.rule.plainNote
    };
  });

  // 按 Goodie AI 4 档语义细分标签（保持底层 grade 为 green/yellow/red 兼容旧逻辑）
  let tierLabel = '安心选';
  if (score >= 85) tierLabel = '非常安心';
  else if (score >= 70) tierLabel = '还不错';
  else if (score >= 48) tierLabel = '需留意';
  else tierLabel = '建议避雷';

  return {
    productName: input.name || input.productName || '未命名零食扫描',
    frontClaim: input.frontClaim || '',
    profile,
    score,
    grade,
    tierLabel,
    verdict,
    summary,
    ingredientCount: items.length,
    ingredientsList: items,
    ingredientTags,
    energy,
    macros: {
      proteinG: toNullableNum(nutrition.proteinG, 1),
      fatG: toNullableNum(nutrition.fatG, 1),
      carbG: toNullableNum(nutrition.carbG, 1),
      sodiumMg: toNullableNum(nutrition.sodiumMg, 0)
    },
    tricks,
    matchedRisks,
    swapSuggestions:
      input.swapSuggestions && input.swapSuggestions.length > 0
        ? input.swapSuggestions
        : score < 78
          ? ['优先选配料表不超过 5 行、前三位无白砂糖/糖浆/植脂末的同类产品', '尽量避开人工色素与多余防腐剂，认准短保原味款']
          : ['配料表整体干净，按包装建议份量适量食用即可']
  };
}

/**
 * Goodie AI 同款多目标分项评分引擎：对用户同时勾选的多个目标分别产出 0-100 圆环分与针对性结论
 */
export function evaluateSnackMultiGoals(input, goalIds = ['diet']) {
  const validIds = Array.isArray(goalIds) && goalIds.length > 0 ? goalIds : ['diet'];
  const uniqueIds = [...new Set(validIds)].filter((id) => PROFILES.some((p) => p.id === id));
  const targetIds = uniqueIds.length > 0 ? uniqueIds : ['diet'];

  // 不同健康目标最核心关注的成分优先级（确保多目标逐项解读各说重点、不重复）
  const GOAL_PRIORITY_CATEGORIES = {
    diet: ['游离糖 / 隐形升糖', '反式脂肪马甲', '人工代糖 / 甜味剂'],
    skin: ['游离糖 / 隐形升糖', '反式脂肪马甲', '人工合成色素', '防腐剂 / 抗氧化剂'],
    low_sodium: ['重口增鲜 / 隐形钠', '乳化增稠 / 口感改良', '防腐剂 / 抗氧化剂'],
    child: ['人工合成色素', '人工代糖 / 甜味剂', '防腐剂 / 抗氧化剂', '刺激性成分'],
    general: ['反式脂肪马甲', '防腐剂 / 抗氧化剂', '人工合成色素', '游离糖 / 隐形升糖']
  };

  const perGoal = targetIds.map((id) => {
    const r = evaluateSnack(input, id);
    const prio = GOAL_PRIORITY_CATEGORIES[id] || [];
    const pickRisk =
      prio.map((cat) => r.matchedRisks.find((m) => m.category === cat)).find(Boolean) || r.matchedRisks[0];
    const extraRisks = r.matchedRisks.filter((m) => m !== pickRisk);

    let headline = '';
    let reason = '';
    if (r.score >= 85) {
      headline = `契合「${r.profile.label}」目标`;
      reason = r.ingredientCount <= 6
        ? `仅含 ${r.ingredientCount} 种配料，干净无负担，可放心纳入日常清单。`
        : '未踩中该目标的核心高危成分，整体表现优秀。';
    } else if (r.score >= 70) {
      headline = `基本符合「${r.profile.label}」`;
      reason = pickRisk
        ? `轻度含${pickRisk.category}（${pickRisk.hits.slice(0, 2).join('、')}），注意控制单次食用量。`
        : '整体尚可，偶尔解馋无妨。';
    } else {
      headline = `不太适合「${r.profile.label}」`;
      if (id === 'diet' && pickRisk?.category === '游离糖 / 隐形升糖') {
        reason = `含${pickRisk.hits.slice(0, 2).join('、')}等快速升糖成分，容易拉高血糖波动与热量。`;
      } else if (id === 'skin' && pickRisk) {
        const second = extraRisks[0];
        reason = second
          ? `同时含${pickRisk.hits.slice(0, 2).join('、')}与${second.hits.slice(0, 2).join('、')}，易加重糖化暗沉与出油。`
          : `命中${pickRisk.category}（${pickRisk.hits.slice(0, 2).join('、')}），皮肤管理期建议少吃。`;
      } else if (id === 'low_sodium' && pickRisk?.category === '重口增鲜 / 隐形钠') {
        reason = `含${pickRisk.hits.slice(0, 2).join('、')}等调味/隐形钠来源，睡前或水肿期建议避开。`;
      } else if (id === 'low_sodium' && (r.macros?.sodiumMg || 0) >= 400) {
        reason = `每 100g 含钠 ${r.macros.sodiumMg}mg 偏高，容易引起口渴与次日水肿。`;
      } else if (pickRisk) {
        reason = `命中${pickRisk.category}（${pickRisk.hits.slice(0, 2).join('、')}），对该目标负担较明显。`;
      } else {
        reason = r.summary;
      }
    }
    return {
      profileId: id,
      label: r.profile.label,
      score: r.score,
      grade: r.grade,
      tierLabel: r.tierLabel,
      headline,
      reason,
      report: r
    };
  });

  // 综合基准报告以最严/最低分目标为主导，均分略向短板倾斜，真实反映“木桶效应”
  const sortedByStrict = [...perGoal].sort((a, b) => a.score - b.score);
  const avgScore = perGoal.reduce((s, g) => s + g.score, 0) / perGoal.length;
  const minScore = sortedByStrict[0].score;
  const combinedScore = Math.max(12, Math.min(98, Math.round(avgScore * 0.65 + minScore * 0.35)));

  const base = sortedByStrict[0].report;
  let grade = 'green';
  let tierLabel = '非常安心';
  let verdict = '放心放进购物车';
  if (combinedScore < 48) {
    grade = 'red';
    tierLabel = '建议避雷';
    verdict = '建议直接放回货架';
  } else if (combinedScore < 70) {
    grade = 'yellow';
    tierLabel = '需留意';
    verdict = '偶尔解馋，别当日常吃';
  } else if (combinedScore < 85) {
    grade = 'green';
    tierLabel = '还不错';
    verdict = '整体不错，注意控制份量';
  }

  return {
    ...base,
    score: combinedScore,
    grade,
    tierLabel,
    verdict,
    goalBreakdowns: perGoal.map(({ report: _r, ...rest }) => rest)
  };
}
