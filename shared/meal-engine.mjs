// 清配料 · 中餐/正餐热量与三大营养素拆解引擎（支持烹调油量与份量实时微调）
// 前后端共用 ESM 模块，确保 AI 识别复核、离线文本拆菜与滑块重算完全一致

export const OIL_LEVELS = [
  { id: 'light', label: '清淡少油', fatMultiplier: 0.72, extraOilG: 0, note: '水煮、清蒸或少油轻食' },
  { id: 'normal', label: '正常家常', fatMultiplier: 1.0, extraOilG: 0, note: '普通家常炒菜标准' },
  { id: 'heavy', label: '外卖重油', fatMultiplier: 1.28, extraOilG: 10, note: '外卖盖饭、红油汤底或重酱炒菜' }
];

export const PORTION_RATIOS = [
  { id: '0.5', label: '吃了半份', ratio: 0.5 },
  { id: '0.75', label: '约七成', ratio: 0.75 },
  { id: '1', label: '吃光一整份', ratio: 1 },
  { id: '1.5', label: '1.5 倍大份', ratio: 1.5 }
];

// 常见中餐、外卖与轻食单品基准库（每份常规外卖/堂食份量）
export const DISH_CATALOG = [
  { keys: ['白米饭', '米饭', '大米饭'], name: '白米饭（1标准碗）', grams: 180, kcal: 209, proteinG: 4.7, fatG: 0.5, carbG: 46.6, oily: false },
  { keys: ['糙米饭', '杂粮饭', '紫米饭'], name: '杂粮糙米饭', grams: 160, kcal: 185, proteinG: 4.8, fatG: 1.4, carbG: 38.5, oily: false },
  { keys: ['荞麦面'], name: '熟荞麦面', grams: 180, kcal: 198, proteinG: 7.4, fatG: 0.9, carbG: 40.2, oily: false },
  { keys: ['牛肉面', '拉面', '拌面', '炸酱面'], name: '中式汤/拌面（1碗）', grams: 380, kcal: 540, proteinG: 21.0, fatG: 16.5, carbG: 74.0, oily: true },
  { keys: ['酸辣粉', '螺蛳粉', '米线'], name: '重口汤粉/米线（1碗）', grams: 420, kcal: 610, proteinG: 14.0, fatG: 23.0, carbG: 86.0, oily: true },
  { keys: ['黄焖鸡'], name: '黄焖鸡带汤汁（中份）', grams: 280, kcal: 475, proteinG: 31.0, fatG: 28.5, carbG: 21.0, oily: true },
  { keys: ['鱼香肉丝'], name: '鱼香肉丝', grams: 220, kcal: 420, proteinG: 17.5, fatG: 27.0, carbG: 26.5, oily: true },
  { keys: ['青椒肉丝', '小炒肉', '辣椒炒肉'], name: '青椒/辣椒炒肉', grams: 220, kcal: 390, proteinG: 20.0, fatG: 27.5, carbG: 14.0, oily: true },
  { keys: ['宫保鸡丁'], name: '宫保鸡丁', grams: 220, kcal: 410, proteinG: 24.0, fatG: 24.5, carbG: 22.0, oily: true },
  { keys: ['红烧肉', '梅菜扣肉', '回锅肉'], name: '红烧肉 / 回锅肉', grams: 180, kcal: 560, proteinG: 16.5, fatG: 48.0, carbG: 15.0, oily: true },
  { keys: ['猪脚饭', '隆江猪脚饭'], name: '隆江猪脚饭（含卤肉与米饭）', grams: 420, kcal: 820, proteinG: 30.0, fatG: 39.0, carbG: 84.0, oily: true },
  { keys: ['番茄炒蛋', '西红柿炒鸡蛋'], name: '番茄炒蛋', grams: 200, kcal: 245, proteinG: 12.2, fatG: 16.5, carbG: 11.8, oily: true },
  { keys: ['鸡胸肉'], name: '香煎/水煮鸡胸肉', grams: 150, kcal: 195, proteinG: 34.5, fatG: 4.5, carbG: 1.8, oily: false },
  { keys: ['鸡腿', '卤鸡腿', '炸鸡腿'], name: '去骨/卤鸡腿肉', grams: 140, kcal: 275, proteinG: 24.0, fatG: 18.0, carbG: 3.5, oily: true },
  { keys: ['炸鸡', '鸡排', '汉堡'], name: '炸鸡 / 汉堡主食', grams: 200, kcal: 520, proteinG: 23.0, fatG: 28.0, carbG: 43.0, oily: true },
  { keys: ['水煮蛋', '白煮蛋', '溏心蛋'], name: '水煮鸡蛋（1颗）', grams: 55, kcal: 78, proteinG: 6.8, fatG: 5.2, carbG: 0.8, oily: false },
  { keys: ['煎蛋', '荷包蛋'], name: '煎蛋（1颗）', grams: 60, kcal: 122, proteinG: 6.8, fatG: 9.8, carbG: 1.0, oily: true },
  { keys: ['西兰花', '白灼生菜', '水煮青菜', '沙拉'], name: '清烫蔬菜 / 轻食沙拉', grams: 150, kcal: 58, proteinG: 3.8, fatG: 1.2, carbG: 8.6, oily: false },
  { keys: ['炒青菜', '炒时蔬', '油麦菜', '空心菜', '手撕包菜'], name: '蒜蓉炒时蔬', grams: 180, kcal: 145, proteinG: 3.6, fatG: 10.5, carbG: 9.4, oily: true },
  { keys: ['麻辣烫'], name: '自选麻辣烫（含麻酱/丸子/面）', grams: 520, kcal: 760, proteinG: 26.0, fatG: 36.0, carbG: 82.0, oily: true },
  { keys: ['饺子', '水饺', '小笼包'], name: '鲜肉水饺/小笼包（约10个）', grams: 240, kcal: 510, proteinG: 19.5, fatG: 20.5, carbG: 61.0, oily: false },
  { keys: ['煎饼果子', '手抓饼', '肉夹馍'], name: '煎饼果子 / 手抓饼 / 肉夹馍', grams: 220, kcal: 485, proteinG: 14.5, fatG: 21.5, carbG: 58.0, oily: true },
  { keys: ['紫菜蛋花汤', '番茄蛋汤', '例汤'], name: '家常清汤（1碗）', grams: 240, kcal: 52, proteinG: 3.4, fatG: 2.4, carbG: 4.2, oily: false },
  { keys: ['奶茶', '珍珠奶茶', '果茶'], name: '中杯常规奶茶/果茶', grams: 450, kcal: 330, proteinG: 4.2, fatG: 12.0, carbG: 51.0, oily: false },
  { keys: ['美式', '冰美式', '黑咖啡'], name: '无糖美式 / 黑咖啡（1杯）', grams: 350, kcal: 15, proteinG: 0.5, fatG: 0.1, carbG: 2.5, oily: false },
  { keys: ['拿铁', '咖啡'], name: '无糖冰拿铁（1杯）', grams: 350, kcal: 128, proteinG: 6.4, fatG: 6.8, carbG: 10.2, oily: false },
  { keys: ['豆浆', '牛奶'], name: '纯牛奶 / 无糖豆浆（1杯）', grams: 250, kcal: 135, proteinG: 8.0, fatG: 6.2, carbG: 11.5, oily: false },
  { keys: ['烤红薯', '玉米', '紫薯'], name: '蒸玉米 / 烤红薯（1根）', grams: 180, kcal: 186, proteinG: 4.4, fatG: 1.4, carbG: 40.5, oily: false }
];

// 3 组高频中餐真实样张（供用户零成本立刻实测油量与份量微调）
export const MEAL_DEMO_SAMPLES = [
  {
    id: 'huangmenji-set',
    name: '外卖黄焖鸡米饭（配青菜）',
    tag: '典型外卖重油高碳水',
    defaultOil: 'heavy',
    items: [
      { name: '黄焖鸡块与浓郁酱汁', grams: 260, kcal: 445, proteinG: 29.5, fatG: 26.0, carbG: 21.5, oily: true },
      { name: '外卖大盒白米饭', grams: 240, kcal: 278, proteinG: 6.2, fatG: 0.7, carbG: 62.1, oily: false },
      { name: '汤汁浸煮土豆与青椒', grams: 90, kcal: 88, proteinG: 1.9, fatG: 2.5, carbG: 14.8, oily: true }
    ],
    tips: [
      '黄焖鸡真正的热量刺客是鸡皮与底部红油拌饭，少舀两勺拌饭汤汁能直接省下约 150 大卡。',
      '下一餐建议减少主食米面，补足一份清烫绿叶菜（200g）和清淡低脂蛋白。'
    ]
  },
  {
    id: 'fitness-bowl',
    name: '轻食鸡胸肉荞麦面能量碗',
    tag: '减脂高蛋白标杆',
    defaultOil: 'light',
    items: [
      { name: '黑椒香煎鸡胸肉', grams: 150, kcal: 195, proteinG: 34.5, fatG: 4.5, carbG: 1.8, oily: false },
      { name: '熟荞麦面', grams: 160, kcal: 176, proteinG: 6.6, fatG: 0.8, carbG: 35.8, oily: false },
      { name: '白灼西兰花、圣女果与生菜', grams: 160, kcal: 62, proteinG: 4.0, fatG: 1.0, carbG: 9.2, oily: false },
      { name: '溏心水煮蛋（1颗）', grams: 55, kcal: 78, proteinG: 6.8, fatG: 5.2, carbG: 0.8, oily: false }
    ],
    tips: [
      '高蛋白、低饱和脂肪且优质慢碳占比均衡，非常适合减脂期或健身后食用。',
      '留意配套沙拉酱：尽量选油醋汁或焙煎芝麻酱减半，避免一整包沙拉酱偷加 160 大卡。'
    ]
  },
  {
    id: 'malatang-heavy',
    name: '重口麻酱自选麻辣烫（含丸子与泡面）',
    tag: '隐形油脂与高钠重灾区',
    defaultOil: 'heavy',
    items: [
      { name: '方便面饼（1块）', grams: 85, kcal: 398, proteinG: 8.2, fatG: 17.5, carbG: 52.0, oily: true },
      { name: '淀粉鱼丸/撒尿牛丸/午餐肉', grams: 130, kcal: 268, proteinG: 14.5, fatG: 16.0, carbG: 16.5, oily: true },
      { name: '厚麻酱与牛油红汤挂油', grams: 45, kcal: 215, proteinG: 5.5, fatG: 19.5, carbG: 4.5, oily: true },
      { name: '生菜、金针菇与豆腐皮', grams: 180, kcal: 125, proteinG: 9.2, fatG: 5.2, carbG: 10.6, oily: false }
    ],
    tips: [
      '麻辣烫本身不胖，真正炸热量的是「油炸方便面饼 + 加工淀粉丸子 + 厚麻酱/牛油汤」。',
      '下次点麻辣烫把面饼换成玉米/土豆片，丸子换成鲜牛肉/虾滑/鸡蛋，热量直接砍半且蛋白质翻倍。'
    ]
  }
];

/**
 * 离线文本拆菜引擎（无 API Key 也能输入菜名立刻估算热量与三大营养素）
 */
export function parseMealFromText(rawText = '') {
  const cleaned = String(rawText || '').trim();
  if (!cleaned) {
    return { name: '自定义餐食', defaultOil: 'normal', items: [] };
  }

  const parts = cleaned
    .split(/[+＋、,，;；\n和与配]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const items = [];
  let hasHeavyHint = /重油|外卖|麻辣|红烧|油炸|麻酱|干锅|盖饭/.test(cleaned);
  let hasLightHint = /轻食|水煮|清蒸|少油|沙拉|减脂/.test(cleaned);

  for (const part of parts) {
    // 提取可选份数（如 "2个水煮蛋" 或 "半碗米饭"）
    let qty = 1;
    if (/半份|半碗|一半/.test(part)) qty = 0.5;
    else {
      const m = part.match(/(\d+(?:\.\d+)?)\s*(?:个|颗|碗|份|杯|块|片|根)/);
      if (m) qty = Math.min(4, Math.max(0.25, Number(m[1])));
    }

    // 针对复合盖饭自动拆成菜+米饭
    if (part.includes('盖饭') || part.includes('盖浇饭')) {
      const dishPart = part.replace(/盖浇?饭/g, '').trim();
      const matchedDish = DISH_CATALOG.find((d) => d.keys.some((k) => dishPart.includes(k)));
      if (matchedDish) {
        items.push({
          name: matchedDish.name,
          grams: Math.round(matchedDish.grams * qty),
          kcal: Math.round(matchedDish.kcal * qty),
          proteinG: Number((matchedDish.proteinG * qty).toFixed(1)),
          fatG: Number((matchedDish.fatG * qty).toFixed(1)),
          carbG: Number((matchedDish.carbG * qty).toFixed(1)),
          oily: matchedDish.oily
        });
      } else if (dishPart) {
        items.push({
          name: `${dishPart}（外卖盖饭浇头估测）`,
          grams: Math.round(200 * qty),
          kcal: Math.round(360 * qty),
          proteinG: Number((16 * qty).toFixed(1)),
          fatG: Number((24 * qty).toFixed(1)),
          carbG: Number((18 * qty).toFixed(1)),
          oily: true
        });
      }
      items.push({
        name: '盖饭底米饭',
        grams: Math.round(220 * qty),
        kcal: Math.round(255 * qty),
        proteinG: Number((5.7 * qty).toFixed(1)),
        fatG: Number((0.6 * qty).toFixed(1)),
        carbG: Number((56.9 * qty).toFixed(1)),
        oily: false
      });
      continue;
    }

    // 普通单品匹配：同时命中多个独立菜品（如“黄焖鸡米饭”同时含“黄焖鸡”和“米饭”）时一并拆出
    const matchedList = DISH_CATALOG.filter((d) => d.keys.some((k) => part.includes(k)));
    if (matchedList.length > 0) {
      // 防止复合菜如“隆江猪脚饭”重复再加一份纯白米饭
      const hasComboRice = matchedList.some((d) => d.name.includes('米饭') && d.name !== '白米饭（1标准碗）');
      const deduped = matchedList.filter((d) => !(hasComboRice && d.name === '白米饭（1标准碗）'));
      for (const matched of deduped) {
        items.push({
          name: qty === 1 ? matched.name : `${matched.name} ×${qty}`,
          grams: Math.round(matched.grams * qty),
          kcal: Math.round(matched.kcal * qty),
          proteinG: Number((matched.proteinG * qty).toFixed(1)),
          fatG: Number((matched.fatG * qty).toFixed(1)),
          carbG: Number((matched.carbG * qty).toFixed(1)),
          oily: matched.oily
        });
      }
    } else {
      // 未命中常见词典时的稳健中餐单菜兜底估算
      const looksOily = /炒|炸|煎|烧|焖|烤|卤|辣|酱/.test(part);
      items.push({
        name: `${part}（通用估测）`,
        grams: Math.round(180 * qty),
        kcal: Math.round((looksOily ? 290 : 175) * qty),
        proteinG: Number(((looksOily ? 13 : 9) * qty).toFixed(1)),
        fatG: Number(((looksOily ? 18 : 6) * qty).toFixed(1)),
        carbG: Number(((looksOily ? 18 : 20) * qty).toFixed(1)),
        oily: looksOily
      });
    }
  }

  return {
    name: cleaned.length > 22 ? `${cleaned.slice(0, 22)}...` : cleaned,
    defaultOil: hasLightHint ? 'light' : hasHeavyHint ? 'heavy' : 'normal',
    items
  };
}

/**
 * 综合计算一顿餐食的热量、三大营养素、宏量占比与红绿灯评价
 */
export function evaluateMeal(mealInput, { oilLevel = 'normal', portionRatio = 1, profileId = 'general' } = {}) {
  const oilCfg = OIL_LEVELS.find((o) => o.id === oilLevel) || OIL_LEVELS[1];
  const ratio = Number(portionRatio) > 0 ? Number(portionRatio) : 1;
  const rawItems = Array.isArray(mealInput?.items) ? mealInput.items : [];

  const adjustedItems = rawItems.map((item) => {
    const baseGrams = Number(item.grams) || 150;
    const baseProtein = Number(item.proteinG) || 0;
    const baseFat = Number(item.fatG) || 0;
    const baseCarb = Number(item.carbG) || 0;
    const baseKcal = Number(item.kcal) || Math.round(baseProtein * 4 + baseCarb * 4 + baseFat * 9);

    // 仅对烹调油敏感菜品应用油量系数（米饭、白煮蛋、无糖饮品不受炒菜油影响）
    const isOilyDish = item.oily !== false;
    const nextFatBase = isOilyDish ? baseFat * oilCfg.fatMultiplier : baseFat;
    const fatDeltaG = nextFatBase - baseFat;
    const nextKcalBase = Math.max(10, baseKcal + fatDeltaG * 9);

    return {
      name: item.name || '未命名菜品',
      grams: Math.round(baseGrams * ratio),
      kcal: Math.round(nextKcalBase * ratio),
      proteinG: Number((baseProtein * ratio).toFixed(1)),
      fatG: Number((nextFatBase * ratio).toFixed(1)),
      carbG: Number((baseCarb * ratio).toFixed(1)),
      oily: isOilyDish
    };
  });

  // 外卖重油模式下，如果包含炒菜/重口汤汁，单独显式列出「外卖隐形挂油」让用户一目了然
  const hasOilyDish = adjustedItems.some((i) => i.oily);
  if (oilCfg.extraOilG > 0 && hasOilyDish) {
    const extraFat = Number((oilCfg.extraOilG * ratio).toFixed(1));
    const extraKcal = Math.round(extraFat * 9);
    adjustedItems.push({
      name: '外卖隐形烹调油/挂汁估测',
      grams: Math.round(extraFat),
      kcal: extraKcal,
      proteinG: 0,
      fatG: extraFat,
      carbG: 0,
      oily: true,
      isHiddenOil: true
    });
  }

  const totalGrams = adjustedItems.reduce((s, i) => s + i.grams, 0);
  const totalKcal = adjustedItems.reduce((s, i) => s + i.kcal, 0);
  const totalProteinG = Number(adjustedItems.reduce((s, i) => s + i.proteinG, 0).toFixed(1));
  const totalFatG = Number(adjustedItems.reduce((s, i) => s + i.fatG, 0).toFixed(1));
  const totalCarbG = Number(adjustedItems.reduce((s, i) => s + i.carbG, 0).toFixed(1));

  // 三大营养素热量占比（蛋白质 4 / 碳水 4 / 脂肪 9）
  const pCal = totalProteinG * 4;
  const cCal = totalCarbG * 4;
  const fCal = totalFatG * 9;
  const macroCalSum = Math.max(1, pCal + cCal + fCal);
  const proteinPct = Math.round((pCal / macroCalSum) * 100);
  const fatPct = Math.round((fCal / macroCalSum) * 100);
  const carbPct = Math.max(0, 100 - proteinPct - fatPct);

  // 慢跑与米饭直观换算
  const riceBowls = Number((totalKcal / 174).toFixed(1));
  const jogMinutes = Math.max(1, Math.round(totalKcal / 8.5));

  // 均衡度红绿灯评分（结合目标人群）
  const kcalLimit = profileId === 'diet' ? 580 : 750;
  let score = 88;
  const alerts = [];

  if (totalKcal > kcalLimit + 180) {
    score -= 26;
    alerts.push(`单餐热量高达 ${totalKcal} 大卡，已明显超出单餐建议线（${kcalLimit} 大卡）。`);
  } else if (totalKcal > kcalLimit) {
    score -= 13;
    alerts.push(`单餐热量略偏高（${totalKcal} 大卡），建议适当少吃两口主食。`);
  }

  if (fatPct >= 42) {
    score -= 22;
    alerts.push(`脂肪供能占比高达 ${fatPct}%（建议控制在 25%-35%），属于偏油腻的一餐。`);
  } else if (fatPct >= 36) {
    score -= 10;
    alerts.push(`油脂占比略高（${fatPct}%），吃菜前可稍微控掉表面浮油。`);
  }

  if (carbPct >= 62 && profileId === 'diet') {
    score -= 14;
    alerts.push(`碳水供能占比 ${carbPct}% 偏高，餐后容易犯困升糖。`);
  }

  if (totalProteinG < 18 && totalKcal >= 300) {
    score -= 12;
    alerts.push(`本餐蛋白质仅 ${totalProteinG}g，优质蛋白不足，容易不到晚饭就饿。`);
  } else if (totalProteinG >= 28 && fatPct <= 32) {
    score += 6;
  }

  score = Math.max(22, Math.min(96, Math.round(score)));

  let grade = 'green';
  let verdict = '结构均衡，放心开吃';
  let summary = '三大营养素比例合理，既有饱腹感又不至于热量爆表。';

  if (score < 58) {
    grade = 'red';
    verdict = '热量或油脂偏爆表，建议控量';
    summary = '这顿饭热量或隐形油脂明显超标，建议吃七分饱或下一餐清淡补救。';
  } else if (score < 78) {
    grade = 'yellow';
    verdict = '结构一般，注意控油或补蛋白';
    summary = '作为日常一餐可以接受，但略偏向碳水或油脂，微调吃法会更轻盈。';
  }

  const tips =
    mealInput?.tips && mealInput.tips.length > 0
      ? [...mealInput.tips]
      : [
          totalProteinG < 22
            ? '这顿蛋白质偏少，加餐或下一餐建议补一颗水煮蛋、一杯无糖豆浆或巴掌大瘦肉。'
            : '优质蛋白质摄入不错，继续保持先吃蔬菜和肉、最后吃主食的进餐顺序。',
          fatPct >= 36
            ? '本餐偏油，下一餐优先选清蒸、白灼或凉拌菜，给肠胃减减负。'
            : '整体油脂控制得不错，餐后散步 15 分钟更利于稳血糖。'
        ];

  return {
    mealName: mealInput?.name || '今日正餐识别',
    oilLevel: oilCfg,
    portionRatio: ratio,
    score,
    grade,
    verdict,
    summary,
    totalGrams,
    totalKcal,
    riceBowls,
    jogMinutes,
    macros: {
      proteinG: totalProteinG,
      fatG: totalFatG,
      carbG: totalCarbG,
      proteinPct,
      fatPct,
      carbPct
    },
    items: adjustedItems,
    alerts,
    tips
  };
}
