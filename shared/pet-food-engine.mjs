// 识宠粮 · 前后端与微信小程序双端 100% 同源纯算法引擎（零外部依赖）
// 涵盖：干物质营养折算、钙磷比与牛磺酸审查、谷物/豆类拆分合并预警、
// BHA/BHT/模糊肉粉/强诱食剂红黑榜硬拦截、88+ 常见食物/绿植/药品离线极速毒物急救库

export const PET_SPECIES = [
  { id: 'cat', label: '猫 · 纯肉食', shortLabel: '猫咪', desc: '必须动物蛋白为主，严格控碳水与牛磺酸' },
  { id: 'dog', label: '狗 · 杂食偏肉', shortLabel: '狗狗', desc: '均衡优质肉源，严查致敏谷物与人工防腐' }
];

export const PET_GOALS = [
  { id: 'kitten_puppy', label: '幼年' },
  { id: 'adult', label: '成年' },
  { id: 'sensitive', label: '玻璃胃' },
  { id: 'weight_control', label: '控重' },
  { id: 'coat', label: '美毛' }
];

export const PET_FOOD_FORMATS = {
  dry_kibble: { id: 'dry_kibble', label: '膨化/烘焙干粮', defaultMoisture: 10 },
  wet_can: { id: 'wet_can', label: '主食罐/湿粮', defaultMoisture: 78 },
  freeze_dried: { id: 'freeze_dried', label: '冻干/生骨肉', defaultMoisture: 5 },
  treat: { id: 'treat', label: '宠物零食', defaultMoisture: 12 }
};

// 高风险防腐剂、模糊动物原料、强诱食剂与低端填充物词典
export const PET_RISK_RULES = [
  // 红灯：高危人工抗氧化剂/防腐剂/人工色素/强风险添加剂
  {
    key: 'bha',
    pattern: /BHA|丁基羟基茴香醚|丁羟茴醚/i,
    level: 'avoid',
    category: '人工防腐剂',
    deduct: 24,
    label: 'BHA 人工抗氧化剂',
    explain: '被多国评估具潜在致癌风险的人工合成抗氧化剂，优质宠粮通常改用天然维生素 E（生育酚）或迷迭香提取物替代。'
  },
  {
    key: 'bht',
    pattern: /BHT|二丁基羟基甲苯|丁基羟基甲苯/i,
    level: 'avoid',
    category: '人工防腐剂',
    deduct: 24,
    label: 'BHT 人工抗氧化剂',
    explain: '具争议的合成抗氧化剂，长期蓄积可能增加肝肾代谢负担，建议优先选择不含 BHA/BHT 的天然保鲜配方。'
  },
  {
    key: 'ethoxyquin',
    pattern: /乙氧基喹啉|ethoxyquin/i,
    level: 'avoid',
    category: '人工防腐剂',
    deduct: 26,
    label: '乙氧基喹啉',
    explain: '曾作为农药与橡胶稳定剂使用的强效合成抗氧化剂，对猫狗肝肾及免疫系统风险较高，欧盟已收紧限制。'
  },
  {
    key: 'tbhq',
    pattern: /TBHQ|特丁基对苯二酚/i,
    level: 'avoid',
    category: '人工防腐剂',
    deduct: 20,
    label: 'TBHQ 合成抗氧化剂',
    explain: '高剂量下存在潜在毒性争议的石油化工衍生抗氧化剂，天然保鲜粮不应添加。'
  },
  {
    key: 'propylene_glycol',
    pattern: /丙二醇|propylene\s*glycol/i,
    level: 'avoid',
    category: '危险保湿剂',
    deduct: 22,
    catExtra: 10,
    label: '丙二醇',
    explain: '常见于廉价半湿粮用于保湿，猫咪长期摄入易引发海因茨小体溶血性贫血，美国 FDA 已禁止用于猫粮。'
  },
  {
    key: 'menadione',
    pattern: /甲萘醌|亚硫酸氢钠甲萘醌|维生素K3/i,
    level: 'avoid',
    category: '争议营养剂',
    deduct: 16,
    label: '甲萘醌（合成维K3）',
    explain: '合成维生素 K3 衍生物，较高剂量下具有肝毒性与溶血争议，高端粮多靠天然肝脏/蔬果提供维生素 K。'
  },
  {
    key: 'artificial_color',
    pattern: /诱惑红|日落黄|柠檬黄|胭脂红|亮蓝|靛蓝|赤藓红|焦糖色|二氧化钛|食用色素|合成色素|人工色素/i,
    level: 'avoid',
    category: '人工色素',
    deduct: 14,
    label: '人工色素/着色剂',
    explain: '猫狗挑粮主要靠嗅觉而非花哨颜色，人工色素纯属迎合主人视觉，反而增加过敏与肠胃刺激风险。'
  },
  {
    key: 'nitrite',
    pattern: /亚硝酸钠|亚硝酸盐/i,
    level: 'avoid',
    category: '高风险护色剂',
    deduct: 24,
    label: '亚硝酸钠',
    explain: '肉制品护色防腐剂，具有较高毒性与致癌风险，日常主食粮严禁依赖。'
  },

  // 红灯/橙灯：模糊肉粉、副产品与不明动物油脂
  {
    key: 'vague_meat_meal',
    pattern: /(?:^|[^鸡鸭牛羊鱼鹿鹅兔火猪驴三文鳕鲭鲱金枪])(?:肉粉|肉骨粉|动物蛋白粉|禽肉粉|家禽粉|杂肉粉|骨肉粉|肉类及肉类副产品|动物副产品|肉类副产品|家禽副产品|禽副产品|内脏粉)/,
    level: 'avoid',
    category: '模糊肉源',
    deduct: 20,
    label: '模糊肉粉 / 动物副产品',
    explain: '未指明具体动物品种的“肉粉/肉骨粉/副产品”，无法追溯来源与品质（可能混杂低值边角料），优质粮会写清如“鲜鸡肉、鸡肉粉”。'
  },
  {
    key: 'vague_fat',
    pattern: /动物油脂|动物脂肪|禽脂(?!（鸡|鸭|鹅)|混合脂肪|精炼动物油/,
    level: 'caution',
    category: '不明油脂',
    deduct: 10,
    label: '未标明来源的动物油脂',
    explain: '只写“动物油脂”未说明具体是鸡油、鱼油还是牛油，来源透明度较低，容易混杂氧化风险高的劣质废油。'
  },
  {
    key: 'feather_meal',
    pattern: /羽毛粉|水解羽毛粉|血粉|蹄角粉/i,
    level: 'avoid',
    category: '低值假蛋白',
    deduct: 24,
    label: '羽毛粉 / 血粉',
    explain: '典型用于恶意拉高粗蛋白账面数值的廉价角蛋白原料，猫狗实际消化吸收率极低，属于避雷重灾区。'
  },

  // 橙灯：强诱食剂、盐分与争议胶类
  {
    key: 'flavor_enhancer',
    pattern: /宠物饲料复合调味料|动物水解蛋白(?!\(鸡|\(鸭|\(三文|\(鱼)|宠物诱食剂|风味增强剂|食用香精|肉味香精|焦磷酸钠|呈味核苷酸二钠|谷氨酸钠|味精/i,
    level: 'caution',
    category: '强诱食剂',
    deduct: 10,
    sensitiveExtra: 5,
    label: '强诱食剂 / 复合调味料',
    explain: '用来大幅提升适口性、掩盖劣质原料味道的增香成分，容易导致挑食成瘾并掩盖宠粮本身新鲜度不足的问题。'
  },
  {
    key: 'added_sugar',
    pattern: /白砂糖|蔗糖|葡萄糖浆|麦芽糊精|果葡糖浆|红糖|焦糖/i,
    level: 'avoid',
    category: '添加糖',
    deduct: 14,
    catExtra: 6,
    label: '添加糖分',
    explain: '猫咪几乎尝不到甜味，添加糖毫无营养益处，只会升高肥胖、蛀牙及糖尿病风险。'
  },
  {
    key: 'carrageenan',
    pattern: /卡拉胶|角叉菜胶/i,
    level: 'caution',
    category: '争议增稠胶',
    deduct: 7,
    sensitiveExtra: 6,
    label: '卡拉胶（罐头胶质）',
    explain: '湿粮常用增稠胶体，部分玻璃胃猫狗摄入后可能出现软便或轻微肠道炎症反应，首选无胶主食罐。'
  },
  {
    key: 'soy_gluten',
    pattern: /大豆蛋白|豆粕|小麦谷朊粉|玉米谷朊粉|谷朊粉|植物蛋白粉/i,
    level: 'caution',
    category: '植物蛋白凑数',
    deduct: 11,
    catExtra: 5,
    label: '植物蛋白浓缩凑数',
    explain: '常用廉价植物蛋白虚标“高粗蛋白”，但其必需氨基酸谱（尤其牛磺酸）远不如动物肉类，对纯肉食猫尤为不友好。'
  },
  {
    key: 'heavy_grain',
    pattern: /玉米|小麦|大米|碎米|高粱|大麦|燕麦|麸皮/,
    level: 'caution',
    category: '谷物碳水',
    deduct: 6,
    catExtra: 5,
    sensitiveExtra: 4,
    label: '谷物原料',
    explain: '适量燕麦或糙米对部分狗狗友好，但大量玉米/小麦/碎米容易升高碳水并触发部分玻璃胃或皮肤敏感宠物的过敏反应。'
  },
  {
    key: 'legume_filler',
    pattern: /豌豆|鹰嘴豆|扁豆|蚕豆|红豆|绿豆|芸豆|马铃薯|土豆|木薯|红薯|甘薯|山药粉/,
    level: 'caution',
    category: '豆类/薯类淀粉',
    deduct: 4,
    catExtra: 3,
    label: '豆类 / 薯类淀粉',
    explain: '“无谷粮”常用豌豆、马铃薯、木薯作为膨化黏合淀粉；若多层拆分堆叠，实际碳水占比可能偏高且影响牛磺酸吸收。'
  },
  {
    key: 'preservative_mild',
    pattern: /山梨酸钾|苯甲酸钠/,
    level: 'caution',
    category: '常规防腐剂',
    deduct: 8,
    catExtra: 4,
    label: '化学防腐剂',
    explain: '虽在国标允许范围内，但长期食用的主食干粮更推荐依赖迷迭香提取物与天然维生素 E 物理/天然保鲜。'
  },
  {
    key: 'salt_excess',
    pattern: /氯化钠|食用盐|食盐/,
    level: 'info',
    category: '调味辅料',
    deduct: 0,
    label: '食用盐（辅料）',
    explain: '适量氯化钠有助于补充电解质与促进饮水，但在配料表排名过靠前则需警惕隐形高盐负担。'
  }
];

// 明确优质动物蛋白与天然护航成分
const GOOD_MEAT_PATTERN = /鲜鸡|冻鸡|鲜鸭|冻鸭|鲜牛|冻牛|鲜羊|冻羊|鲜三文鱼|三文鱼|鳕鱼|鲭鱼|鲱鱼|鹿肉|兔肉|鹅肉|火鸡|去骨鸡|去骨鸭|鸡胸肉|鸡肉粉|鸭肉粉|鱼粉|牛肉粉|羊肉粉|兔肉粉|鸡肝|鸡心|牛肝|蛋黄粉|全蛋|磷虾|绿唇贻贝/;
const GOOD_PRESERVATIVE_PATTERN = /迷迭香|天然维生素\s*E|生育酚|茶多酚|维E/;
const GOOD_COAT_PATTERN = /鱼油|磷虾油|深海鱼油|亚麻籽|卵磷脂|生物素|Omega|欧米茄|DHA|EPA/i;
const GOOD_GUT_PATTERN = /益生菌|益生元|低聚果糖|甘露寡糖|菊苣根|丝兰|车前子|南瓜|枯草芽孢杆菌|乳酸菌/;

// 豆类/谷物拆分合并检测正则库
const SPLIT_GROUPS = [
  {
    groupName: '豌豆系拆分',
    pattern: /豌豆蛋白|豌豆粉|豌豆淀粉|整颗豌豆|青豌豆|黄豌豆|豌豆纤维|豌豆/
  },
  {
    groupName: '豆类集群',
    pattern: /鹰嘴豆|扁豆|蚕豆|大豆|豆粕|芸豆|豆粉/
  },
  {
    groupName: '玉米系拆分',
    pattern: /玉米蛋白粉|玉米谷朊粉|玉米面|玉米淀粉|膨化玉米|黄玉米|玉米/
  },
  {
    groupName: '小麦系拆分',
    pattern: /小麦面粉|小麦谷朊粉|全麦粉|小麦胚芽|小麦麸|麸皮|小麦/
  },
  {
    groupName: '稻米系拆分',
    pattern: /碎米|大米粉|糙米|白米|米粉|大米/
  },
  {
    groupName: '薯类/木薯淀粉拆分',
    pattern: /马铃薯蛋白|马铃薯粉|马铃薯淀粉|土豆粉|木薯淀粉|木薯粉|木薯|甘薯粉|红薯粉|马铃薯|土豆|红薯|甘薯/
  }
];

// 内置 88+ 常见水果 / 蔬菜 / 人食 / 坚果 / 饮品 / 绿植 / 家庭药品 离线极速毒物急救库
// 安全等级：safe（可少量喂食）/ caution（慎喂/有条件）/ toxic（严禁/中毒急诊）
export const PET_TOXIN_LIBRARY = [
  // ========== 一、高危致命毒物（水果/食材/甜味剂/人食） ==========
  {
    id: 'grape',
    name: '葡萄 / 提子 / 葡萄干',
    aliases: ['葡萄', '提子', '阳光玫瑰', '巨峰', '红提', '青提', '葡萄干', '葡提', '葡萄汁', '葡萄酒'],
    category: '水果',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极高危',
    reason: '含酒石酸及未知致毒物质，极少量即可引发猫狗急性肾衰竭，且无安全剂量。',
    firstAid: '立即禁食并核实误食颗数与宠物重量，2 小时内火速送往宠物医院催吐洗胃及输液护肾！'
  },
  {
    id: 'lily',
    name: '百合花（含花粉与花瓶水）',
    aliases: ['百合', '香水百合', '铁炮百合', '亚洲百合', '东方百合', '野百合', '百合花', '百合花粉', '花瓶水'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'caution',
    severity: '对猫极致命',
    reason: '猫咪哪怕舔到一粒花粉、啃咬叶片或喝了泡百合的水，都可能在 24–72 小时内引发不可逆急性肾衰竭。',
    firstAid: '立刻隔离花束，若毛发沾到花粉先用湿纸巾擦净避免舔舐，马上送医紧急输液排毒（切勿观望等待症状）！'
  },
  {
    id: 'daylily',
    name: '黄花菜 / 萱草 / 金针菜',
    aliases: ['黄花菜', '萱草', '金针菜', '忘忧草'],
    category: '蔬菜/绿植',
    catSafety: 'toxic',
    dogSafety: 'caution',
    severity: '对猫极致命',
    reason: '与百合属同科高危植物，对猫咪具有同样剧烈的肾毒性，干鲜均不可接触。',
    firstAid: '立即移除并火速送医，明确告知兽医宠物接触的是萱草属植物。'
  },
  {
    id: 'onion',
    name: '洋葱 / 红葱 / 洋葱粉',
    aliases: ['洋葱', '红葱', '紫洋葱', '白洋葱', '洋葱粉', '洋葱圈', '葱头'],
    category: '蔬菜/调味',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极高危',
    reason: '葱属硫化物会破坏猫狗红细胞，引发溶血性贫血（尿色变深褐、乏力喘气），生熟或粉剂都剧毒！',
    firstAid: '切记人类菜肴汤汁里的洋葱粉同样致命！立即送医监测血细胞压积与溶血指标。'
  },
  {
    id: 'scallion',
    name: '大葱 / 香葱 / 韭菜 / 蒜苗',
    aliases: ['大葱', '香葱', '小葱', '青葱', '葱花', '韭菜', '韭黄', '蒜苗', '蒜薹', '蒜苔', '韭菜花'],
    category: '蔬菜/调味',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '均属葱属植物，猫比狗更敏感，微量即可氧化血红蛋白导致贫血和肠胃炎。',
    firstAid: '立刻停止接触，保留残渣拍照记录误食量，尽快联系宠物医院评估是否需要催吐与活性炭吸附。'
  },
  {
    id: 'garlic',
    name: '大蒜 / 蒜泥 / 蒜粉',
    aliases: ['大蒜', '蒜泥', '蒜蓉', '蒜粉', '蒜瓣', '糖蒜', '腊八蒜'],
    category: '蔬菜/调味',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极高危',
    reason: '毒性比洋葱更浓缩（约 3–5 倍），严禁用于任何自制饭或“偏方驱虫”。',
    firstAid: '出现呕吐、流口水、黏膜苍白或红褐色尿液立即急诊；即使暂无症状也需尽快咨询兽医。'
  },
  {
    id: 'chocolate',
    name: '巧克力 / 可可制品',
    aliases: ['巧克力', '黑巧', '黑巧克力', '牛奶巧克力', '白巧克力', '可可', '可可粉', '布朗尼', '巧克力蛋糕', '可可碱'],
    category: '人食甜品',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极高危',
    reason: '含可可碱与咖啡因，可可浓度越高越致命（烘焙黑巧最危险），会引起心率过速、抽搐甚至休克。',
    firstAid: '立刻拍下包装可可含量与剩余重量，按体重火速送医催吐及心电监护（切勿自行喂盐水催吐）。'
  },
  {
    id: 'xylitol',
    name: '木糖醇 / 无糖口香糖 / 代糖烘焙',
    aliases: ['木糖醇', '无糖口香糖', '口香糖', '代糖', '无糖花生酱', '薄荷糖', '益达'],
    category: '甜味剂/人食',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '对狗极致命',
    reason: '对狗狗会触发胰岛素狂飙，10–60 分钟内引发致命低血糖、抽搐和急性肝坏死；猫也应严防误食。',
    firstAid: '属于分秒必争急症！立刻送医，途中在兽医指导下警惕低血糖昏迷。'
  },
  {
    id: 'avocado',
    name: '牛油果 / 鳄梨',
    aliases: ['牛油果', '鳄梨', '酪梨'],
    category: '水果',
    catSafety: 'toxic',
    dogSafety: 'caution',
    severity: '中高危',
    reason: '果皮、果核与叶片含 Persin（酪梨素），且高脂肪易诱发急性胰腺炎，大果核还有窒息与肠梗阻风险。',
    firstAid: '误食果皮果核或大量果肉后立即观察呕吐与呼吸困难表现，及时联系兽医排查。'
  },
  {
    id: 'macadamia',
    name: '夏威夷果 / 澳洲坚果',
    aliases: ['夏威夷果', '澳洲坚果', '夏威夷豆'],
    category: '坚果',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '对狗狗含明确神经肌肉毒性，误食后 12 小时内可现后肢无力、颤抖、高热和呕吐。',
    firstAid: '核实误食粒数并送医对症支持治疗，严禁自行灌药。'
  },
  {
    id: 'caffeine',
    name: '咖啡 / 浓茶 / 奶茶 / 功能饮料',
    aliases: ['咖啡', '美式', '拿铁', '茶', '绿茶', '红茶', '奶茶', '红牛', '咖啡因', '能量饮料', '咖啡豆', '茶包'],
    category: '饮品',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '咖啡因刺激中枢神经与心脏，造成亢奋、呕吐、心律失常与癫痫发作。',
    firstAid: '立刻隔离咖啡渣/茶包，记录饮入量并尽快就医。'
  },
  {
    id: 'alcohol',
    name: '酒精 / 酒类 / 醉虾 / 酒心糖',
    aliases: ['酒精', '啤酒', '白酒', '红酒', '洋酒', '黄酒', '料酒', '米酒', '醉虾', '醉蟹', '酒心巧克力'],
    category: '饮品/人食',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极高危',
    reason: '乙醇对猫狗神经与肝脏极度敏感，少量即可引起低体温、低血糖、共济失调及呼吸抑制。',
    firstAid: '切勿等待“酒醒”，立即送医保温和输液解毒。'
  },
  {
    id: 'raw_dough',
    name: '发酵生面团 / 酵母面团',
    aliases: ['生面团', '酵母面团', '发酵面团', '面包面团', '活酵母'],
    category: '人食/烘焙',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '胃内温暖环境会让酵母继续产气引发胃扩张/扭转，并同时发酵产生乙醇导致酒精中毒。',
    firstAid: '立即送往医院，切勿喂热水加速发酵。'
  },
  {
    id: 'cooked_bone',
    name: '煮熟的鸡鸭鹅猪牛骨头',
    aliases: ['熟骨头', '鸡骨头', '鸭骨头', '鹅骨头', '鱼刺', '猪骨头', '排骨骨头', '脆骨渣'],
    category: '人食',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '加热后的禽骨极易断裂成锋利碎针，极易划伤口腔、刺穿食道或肠胃引发致命腹膜炎。',
    firstAid: '禁止喂韭菜或强行吞咽，如出现干呕、吐血、拒食立即拍 X 光排查！'
  },
  {
    id: 'stone_fruit_pit',
    name: '樱桃 / 桃核 / 李子核 / 杏仁核',
    aliases: ['樱桃', '车厘子', '樱桃核', '桃核', '李子核', '杏核', '苦杏仁', '苹果籽', '枇杷核'],
    category: '水果果核',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '果核/种子含氰苷（可转化为氢氰酸），咬碎可能中毒，整吞易造成肠道梗阻。',
    firstAid: '去核果肉仅极少部分安全（见苹果/桃），一旦咬碎果核或出现呼吸急促立刻送医！'
  },
  {
    id: 'starfruit',
    name: '杨桃',
    aliases: ['杨桃'],
    category: '水果',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '高草酸与神经毒素会加重肾脏负担，肾衰或敏感体质宠物误食可致抽搐休克。',
    firstAid: '立即停止喂食并联系宠物医院检查肾功能。'
  },
  {
    id: 'citrus',
    name: '柑橘 / 柠檬 / 柚子 / 橘皮',
    aliases: ['柠檬', '橙子', '橘子', '柚子', '西柚', '青柠', '柑橘', '陈皮', '橘子皮'],
    category: '水果',
    catSafety: 'toxic',
    dogSafety: 'caution',
    severity: '对猫高危',
    reason: '果皮与精油含柠檬烯、补骨脂素和柠檬酸，刺激胃肠并对猫咪造成神经与肝脏毒性。',
    firstAid: '若误食果皮或舔到柑橘精油，立刻擦拭口周并就医观察。'
  },
  {
    id: 'raw_potato_green',
    name: '发芽土豆 / 生土豆皮 / 番茄青茎叶',
    aliases: ['发芽土豆', '生土豆', '土豆皮', '生西红柿', '番茄茎', '番茄叶', '青番茄', '龙葵碱'],
    category: '蔬菜',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '含茄碱/龙葵碱，破坏胃肠黏膜并干扰神经系统，导致剧烈呕吐、腹泻、嗜睡和心跳异常。',
    firstAid: '立即移除并记录摄入部位与数量，尽快送医。'
  },
  {
    id: 'salty_spicy_food',
    name: '火腿肠 / 培根 / 腊肉 / 辣条 / 外卖重油菜',
    aliases: ['火腿肠', '培根', '腊肉', '香肠', '午餐肉', '辣条', '咸菜', '泡面', '麻辣烫', '火锅', '烤串', '炸鸡', '重油外卖'],
    category: '人食',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '高盐、高脂及隐形葱蒜/辣椒/花椒/亚硝酸盐，极易诱发急性胰腺炎、严重肾负担或溶血中毒。',
    firstAid: '马上断食观察是否剧烈呕吐或腹痛拱背，若伴葱蒜调料建议立即就医。'
  },
  {
    id: 'raw_pork',
    name: '生猪肉 / 未煮熟野生肉',
    aliases: ['生猪肉', '生肉糜', '生野猪肉'],
    category: '肉类',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '存在伪狂犬病病毒（奥耶茨基氏病）及旋毛虫/寄生虫风险，伪狂犬病对猫狗几乎致命。',
    firstAid: '如误食未经检疫或生猪肉，立即咨询兽医记录来源并密切监测神经症状。'
  },
  {
    id: 'raw_egg_white',
    name: '生蛋白（生蛋清）',
    aliases: ['生鸡蛋', '生蛋白', '生蛋清', '溏心蛋清'],
    category: '蛋奶',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '中风险',
    reason: '含抗生物素蛋白（妨碍维生素 B7 吸收）及沙门氏菌风险，长期生喂会造成皮肤脱毛。',
    firstAid: '偶误食少量先观察排便与呕吐；日常喂蛋务必彻底煮熟。'
  },
  {
    id: 'milk',
    name: '牛奶 / 全脂奶粉 / 冰淇淋',
    aliases: ['牛奶', '纯牛奶', '鲜奶', '全脂奶', '冰淇淋', '雪糕', '奶油', '蛋糕奶油', '奶盖'],
    category: '饮品/蛋奶',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '易腹泻',
    reason: '大多数成年猫狗缺乏乳糖酶，易腹泻胀气；冰淇淋还含高糖及可能的木糖醇/巧克力。',
    firstAid: '若拉稀停奶补水；如含代糖或可可则立即按高危毒物急诊！'
  },

  // ========== 二、高危室内外绿植与花卉 ==========
  {
    id: 'pothos',
    name: '绿萝',
    aliases: ['绿萝', '黄金葛'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '中高危',
    reason: '汁液含不溶性草酸钙针晶，啃咬后瞬间引发口腔灼痛、红肿、狂流口水、吞咽困难与呕吐。',
    firstAid: '立即用凉清水轻柔冲洗口腔周围（勿强灌），观察是否呼吸水肿并及时就医。'
  },
  {
    id: 'alocasia',
    name: '滴水观音 / 海芋',
    aliases: ['滴水观音', '海芋', '姑婆芋', '黑叶观音莲'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极高危',
    reason: '全株剧毒，汁液含草酸钙与皂毒素，啃咬或舔到叶尖滴水可引发严重喉头水肿与窒息风险！',
    firstAid: '立即擦净口鼻汁液，避免皮肤粘膜再接触，火速送往宠物医院急诊！'
  },
  {
    id: 'monstera',
    name: '龟背竹 / 春羽',
    aliases: ['龟背竹', '春羽', '蓬莱蕉'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '中高危',
    reason: '同样含不溶性草酸钙针晶，刺激口腔黏膜、咽喉肿胀及呕吐流涎。',
    firstAid: '清理口腔残渣，避免进食硬物，症状持续立即送医。'
  },
  {
    id: 'diffenbachia',
    name: '花叶万年青 / 黛粉叶',
    aliases: ['花叶万年青', '黛粉叶', '哑巴草', '广东万年青'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '汁液毒性极强，可造成口腔重度水肿、失声、剧痛甚至窒息。',
    firstAid: '即刻送医进行抗过敏消肿及护胃治疗，并把植物置于宠物完全够不到处。'
  },
  {
    id: 'tulip',
    name: '郁金香（尤其球茎）',
    aliases: ['郁金香', '郁金香球根'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '含郁金香素（球茎浓度最高），导致严重胃肠出血、流涎、心律失常与呼吸抑制。',
    firstAid: '立即带上植物照片/球茎碎片急诊就医。'
  },
  {
    id: 'narcissus',
    name: '水仙花',
    aliases: ['水仙', '水仙花', '洋水仙', '风信子'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '含石蒜碱等生物碱（鳞茎最毒），误食引起剧烈呕吐腹泻、血压骤降与抽搐。',
    firstAid: '立即送往宠物医院催吐和静脉补液支持。'
  },
  {
    id: 'azalea',
    name: '杜鹃花 / 映山红',
    aliases: ['杜鹃花', '映山红', '满山红'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极高危',
    reason: '含梫木毒素（木藜芦毒素），极少量叶片即可导致呕吐、心律紊乱、昏迷和死亡。',
    firstAid: '属于急症！立即送医做心电监测与解毒处置。'
  },
  {
    id: 'oleander',
    name: '夹竹桃',
    aliases: ['夹竹桃'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极致命',
    reason: '含强心苷类剧毒物质，哪怕喝了插夹竹桃的水也足以致命。',
    firstAid: '零延迟送急诊！告知兽医为夹竹桃强心苷中毒。'
  },
  {
    id: 'lily_of_valley',
    name: '铃兰',
    aliases: ['铃兰', '君影草'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极致命',
    reason: '含强心苷，引起剧烈呕吐、心动过缓、心律失常和癫痫发作。',
    firstAid: '立即送医抢救。'
  },
  {
    id: 'poinsettia',
    name: '一品红 / 圣诞花',
    aliases: ['一品红', '圣诞花', '猩猩木'],
    category: '绿植花卉',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '中风险',
    reason: '白色乳汁刺激口腔与肠胃黏膜，引起流口水、轻中度呕吐或皮肤红疹。',
    firstAid: '擦除乳汁，多数为局部刺激，但症状明显仍需联系兽医。'
  },
  {
    id: 'lucky_bamboo',
    name: '富贵竹 / 巴西铁 / 千年木',
    aliases: ['富贵竹', '巴西铁', '巴西木', '龙血树', '虎皮兰', '千年木'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '中高危',
    reason: '含皂苷类毒素，对猫咪尤其容易引发呕吐（可带血）、瞳孔放大、嗜睡与厌食。',
    firstAid: '移走植物并保留咬碎叶片，持续呕吐立即送医。'
  },
  {
    id: 'ivy',
    name: '常春藤 / 洋常春藤',
    aliases: ['常春藤', '洋常春藤'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '中高危',
    reason: '含三萜皂苷，误食导致呕吐、腹痛、腹泻与大量流口水。',
    firstAid: '立即隔离植物，观察精神状态并联系宠物医院。'
  },
  {
    id: 'aloe',
    name: '芦荟',
    aliases: ['芦荟', '库拉索芦荟'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '中高危',
    reason: '皮下黄色乳汁含芦荟大黄素苷，会导致严重腹泻、脱水、震颤与尿液变色。',
    firstAid: '禁止再舔咬，及时补液并联系兽医评估。'
  },
  {
    id: 'peace_lily',
    name: '白掌 / 一帆风顺',
    aliases: ['白掌', '一帆风顺', '和平芋'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '中高危',
    reason: '虽不如真百合致死性高，但含不溶性草酸钙晶体，会强烈刺痛口腔并引发呕吐流涎。',
    firstAid: '清洁口腔周围汁液，观察吞咽与呼吸，必要时送医。'
  },
  {
    id: 'sago_palm',
    name: '铁树 / 苏铁（尤其种子）',
    aliases: ['铁树', '苏铁', '凤尾蕉'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极致命',
    reason: '全株剧毒（种子毒性最高），含苏铁苷，极少量即可引发急性肝坏死与高死亡率！',
    firstAid: '火速送医催吐洗胃与强力保肝治疗！'
  },
  {
    id: 'datura',
    name: '曼陀罗 / 夹竹桃花',
    aliases: ['曼陀罗', '洋金花'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极致命',
    reason: '含东莨菪碱等致命生物碱，引发瞳孔散大、抽搐、昏迷及呼吸衰竭。',
    firstAid: '即刻急诊抢救！'
  },
  {
    id: 'snake_plant',
    name: '虎尾兰 / 虎皮兰',
    aliases: ['虎尾兰'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '中风险',
    reason: '含皂苷，啃咬后会引起恶心、呕吐、腹泻和口角不适。',
    firstAid: '挪高放置，症状持续超过数小时请咨询兽医。'
  },
  {
    id: 'money_tree',
    name: '发财树 / 马拉巴栗',
    aliases: ['发财树', '马拉巴栗'],
    category: '绿植花卉',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '低风险',
    reason: '对猫狗无明确系统性毒性，但啃食纤维可能引发轻度肠胃吐毛/软便。',
    firstAid: '无需恐慌，留意是否吞下土壤肥料或导致轻微呕吐。'
  },
  {
    id: 'spider_plant',
    name: '吊兰',
    aliases: ['吊兰'],
    category: '绿植花卉',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '低风险',
    reason: '对猫狗基本无毒（但猫咪爱啃咬易引起轻微胃部刺激或呕吐）。',
    firstAid: '如非喷洒农药，偶舔啃无需紧张，建议改种正规猫草替代。'
  },
  {
    id: 'asparagus_fern',
    name: '文竹 / 天冬草',
    aliases: ['文竹', '天冬草'],
    category: '绿植花卉',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '中风险',
    reason: '浆果与茎叶含皂苷，接触或误食易引发呕吐、腹泻及轻微皮肤炎。',
    firstAid: '及时隔离并清理口腔，有持续症状请就诊。'
  },

  // ========== 三、极高危家庭药品与日化品 ==========
  {
    id: 'acetaminophen',
    name: '对乙酰氨基酚 / 扑热息痛 / 感冒药',
    aliases: ['对乙酰氨基酚', '扑热息痛', '泰诺', '必理通', '感康', '白加黑', '快克', '感冒药', '999感冒灵'],
    category: '药品/日化',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '对猫一粒致命',
    reason: '猫咪完全缺乏葡萄糖醛酸转移酶，半粒感冒药即可引发致命高铁血红蛋白症、面部水肿与肝衰竭！',
    firstAid: '绝对分秒必争急症！立刻带药盒送医注射特异解毒剂 N-乙酰半胱氨酸！'
  },
  {
    id: 'ibuprofen',
    name: '布洛芬 / 退烧止痛药 / 阿司匹林',
    aliases: ['布洛芬', '芬必得', '美林', '退烧药', '止痛药', '阿司匹林', '萘普生'],
    category: '药品/日化',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极致命',
    reason: '人类 NSAIDs 退烧止痛药会导致猫狗严重胃穿孔、消化道大出血及不可逆急性肾衰。',
    firstAid: '严禁自行给宠物吃人用退烧止痛药！误食立即送医催吐及胃黏膜保护、输液护肾！'
  },
  {
    id: 'essential_oil',
    name: '茶树精油 / 薄荷精油 / 香薰精油',
    aliases: ['精油', '茶树精油', '薄荷精油', '尤加利精油', '薰衣草精油', '香薰', '风油精', '清凉油', '樟脑丸'],
    category: '药品/日化',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '对猫极致命',
    reason: '高浓度酚类与萜烯极易经皮肤与呼吸道吸收，猫咪无法代谢，可导致震颤、流涎、肝损伤与昏迷。',
    firstAid: '立刻关闭扩香机并通风；若沾到皮毛立即用温和宠物浴液洗净并带往医院！'
  },
  {
    id: 'antifreeze',
    name: '防冻液（乙二醇）',
    aliases: ['防冻液', '乙二醇', '玻璃水'],
    category: '药品/日化',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极致命',
    reason: '带甜味易被舔舐，极少量即可造成致命草酸钙结晶性肾衰竭，抢救窗口仅数小时。',
    firstAid: '零延迟送宠物急诊！'
  },
  {
    id: 'rat_poison',
    name: '老鼠药 / 灭蟑药 / 蜗牛药',
    aliases: ['老鼠药', '灭鼠药', '蟑螂药', '蚂蚁药', '蜗牛药', '百草枯', '杀虫剂', '蚊香液'],
    category: '药品/日化',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极致命',
    reason: '含抗凝血剂、拟除虫菊酯或磷化物，导致内出血、神经震颤或多脏器衰竭。',
    firstAid: '立刻携带包装袋/成分表狂奔急诊，切勿自行灌牛奶或催吐！'
  },
  {
    id: 'permethrin',
    name: '狗用驱虫药（菊酯类误用于猫）',
    aliases: ['氯菊酯', '溴氰菊酯', '菊酯', '狗用驱虫药'],
    category: '药品/日化',
    catSafety: 'toxic',
    dogSafety: 'caution',
    severity: '对猫极致命',
    reason: '氯菊酯常用于狗狗外驱，但猫咪严重缺乏代谢能力，误滴或舔舐会引发剧烈抽搐与死亡。',
    firstAid: '马上用温和洗洁精/宠物浴液彻底清洗滴药部位并立即送医抗惊厥！'
  },

  // ========== 四、常见慎喂 / 有条件（黄灯 caution） ==========
  {
    id: 'peanut_butter',
    name: '花生酱（需无糖无木糖醇无盐）',
    aliases: ['花生酱'],
    category: '坚果/人食',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '看配料',
    reason: '纯花生酱狗狗可极少量舔食，但市售花生酱常含木糖醇（对狗致命）或高盐高糖。',
    firstAid: '务必先核查配料表无木糖醇；高脂不建议猫或胰腺炎宠食用。'
  },
  {
    id: 'walnut',
    name: '核桃 / 黑核桃 / 山核桃',
    aliases: ['核桃', '山核桃', '碧根果', '黑核桃'],
    category: '坚果',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '中风险',
    reason: '脂肪极高且发霉核桃易生神经毒素，坚硬壳体还会卡喉或划伤肠胃。',
    firstAid: '误食少量去壳仁先观察呕吐腹泻；发霉核桃必须立即就医。'
  },
  {
    id: 'cashew',
    name: '腰果 / 杏仁（甜杏仁）',
    aliases: ['腰果', '杏仁', '巴旦木', '扁桃仁'],
    category: '坚果',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '高脂慎喂',
    reason: '虽不如夏威夷果剧毒，但油脂高、颗粒易噎喉且市售常裹重盐调味。',
    firstAid: '观察有无卡噎与软便；多量调味坚果建议联系兽医。'
  },
  {
    id: 'pineapple',
    name: '菠萝 / 凤梨',
    aliases: ['菠萝', '凤梨'],
    category: '水果',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '高糖慎喂',
    reason: '糖分和酸度较高，菠萝蛋白酶可能刺激口腔或肠胃，猫也无需摄入果糖。',
    firstAid: '去皮去硬芯极少量尝味即可，若吐酸水停止喂食。'
  },
  {
    id: 'mango',
    name: '芒果',
    aliases: ['芒果'],
    category: '水果',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '去皮去核',
    reason: '含糖量高且果皮含致敏漆酚，大果核有窒息与肠梗阻危险。',
    firstAid: '仅限极少量熟透去皮果肉；误吞芒果核需就医拍片。'
  },
  {
    id: 'durian',
    name: '榴莲',
    aliases: ['榴莲'],
    category: '水果',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '高糖高脂',
    reason: '热量与糖分爆炸，易致肥胖、腹泻或胰腺负担，绝不可当常吃零食。',
    firstAid: '偶舔一口无需惊慌，控量即可。'
  },
  {
    id: 'lychee_longan',
    name: '荔枝 / 桂圆 / 龙眼',
    aliases: ['荔枝', '桂圆', '龙眼'],
    category: '水果',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '高糖慎喂',
    reason: '糖分极高且果核圆滑极易卡喉窒息，过量可能刺激消化道。',
    firstAid: '若连核吞下或出现呛咳需立即送医。'
  },
  {
    id: 'red_date',
    name: '红枣 / 冬枣（核极尖）',
    aliases: ['红枣', '冬枣', '大枣', '蜜枣'],
    category: '水果',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '核极尖危险',
    reason: '果核两头尖利，极易刺破食道与肠壁；含糖较高。',
    firstAid: '误吞枣核密切观察便血/呕吐/拒食，尽快拍片排查。'
  },
  {
    id: 'pitaya',
    name: '火龙果 / 猕猴桃',
    aliases: ['火龙果', '红心火龙果', '白心火龙果', '猕猴桃', '奇异果'],
    category: '水果',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '易软便',
    reason: '粗纤维与籽丰富，过量易引起软便腹泻；红心火龙果可能把尿液或便便染红。',
    firstAid: '极少量可尝鲜，注意与真便血区分。'
  },
  {
    id: 'fig',
    name: '无花果 / 石榴 / 百香果',
    aliases: ['无花果', '石榴', '百香果'],
    category: '水果',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '中风险',
    reason: '无花果乳汁与果酸、石榴单宁籽易引起口腔刺激、呕吐与肠胃不适。',
    firstAid: '一般不建议喂食；出现反复呕吐请就诊。'
  },
  {
    id: 'spinach',
    name: '菠菜 / 韭菜以外高草酸菜',
    aliases: ['菠菜'],
    category: '蔬菜',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '高草酸',
    reason: '含较多草酸，泌尿结石体质及猫狗不宜经常吃或大量生吃。',
    firstAid: '焯水极少量偶吃无碍，泌尿处方期严格禁喂。'
  },
  {
    id: 'mushroom_wild',
    name: '野生蘑菇 / 不明菌类',
    aliases: ['野蘑菇', '毒蘑菇', '野生菌', '不明蘑菇'],
    category: '蔬菜/菌类',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '极致命',
    reason: '许多野生菌对猫狗含致命鹅膏毒素或神经毒素，无法靠肉眼安全分辨。',
    firstAid: '保留蘑菇样本照片或残渣，立刻送医抢救！'
  },
  {
    id: 'mushroom_cooked',
    name: '市售常见熟蘑菇（香菇/金针菇）',
    aliases: ['香菇', '平菇', '口蘑', '金针菇', '杏鲍菇', '蘑菇'],
    category: '蔬菜/菌类',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '不好消化',
    reason: '市售无毒但真菌纤维难消化，金针菇整条易呛卡或原样排出；需清水煮熟不加盐蒜。',
    firstAid: '切碎水煮少量偶尝，有呕吐立即停止。'
  },
  {
    id: 'shrimp_crab_raw',
    name: '生虾蟹 / 生海鲜 / 鱼刺',
    aliases: ['生虾', '生螃蟹', '三文鱼刺', '生海鲜', '生贝壳', '生鱼片', '鱿鱼'],
    category: '海鲜',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '寄生虫与硫胺素酶',
    reason: '生鱼虾含硫胺素酶（破坏维 B1）及寄生虫、尖壳风险；必须彻底煮熟去壳去刺。',
    firstAid: '观察有无呕吐及卡壳干呕，若带尖虾壳需拍片核实。'
  },
  {
    id: 'ginger_spice',
    name: '生姜 / 辣椒 / 花椒 / 八角 / 酱油 / 醋',
    aliases: ['生姜', '姜', '辣椒', '小米辣', '花椒', '八角', '桂皮', '胡椒', '酱油', '生抽', '老抽', '蚝油', '醋', '味精', '鸡精', '盐'],
    category: '调味料',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '刺激伤肾',
    reason: '重盐高钠与辛辣香料刺激消化道黏膜、损伤肝肾，绝不可加进宠物饮食。',
    firstAid: '清水漱口/补水，观察腹泻呕吐；误食大量食盐可能盐中毒需即刻就医。'
  },
  {
    id: 'honey',
    name: '蜂蜜',
    aliases: ['蜂蜜'],
    category: '甜味剂',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '高糖慎喂',
    reason: '游离糖极高且幼年宠物（<1 岁）有肉毒杆菌孢子风险。',
    firstAid: '幼猫幼犬禁喂，糖尿病/肥胖宠物禁喂。'
  },
  {
    id: 'cheese_yogurt',
    name: '无糖原味酸奶 / 干酪奶酪',
    aliases: ['酸奶', '无糖酸奶', '原味酸奶', '奶酪', '芝士', '干酪'],
    category: '蛋奶',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '确认无木糖醇',
    reason: '低乳糖且无添加糖/木糖醇的纯酸奶偶可舔一口，但奶酪脂肪与盐分偏高。',
    firstAid: '务必排查配料表严禁含木糖醇；腹泻即停。'
  },
  {
    id: 'coconut',
    name: '椰子肉 / 椰子水',
    aliases: ['椰子', '椰肉', '椰子水', '椰奶'],
    category: '水果',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '适量',
    reason: '不含烈性毒素但中链脂肪较高、椰子水钾高，过量易引起软便腹泻。',
    firstAid: '少量清淡椰肉偶尝无碍，勿喂含糖椰奶饮料。'
  },
  {
    id: 'corn_beans',
    name: '熟玉米粒 / 豌豆 / 毛豆 / 四季豆',
    aliases: ['玉米', '甜玉米', '玉米棒', '豌豆', '毛豆', '四季豆', '豆角'],
    category: '蔬菜',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '防梗阻/生豆毒',
    reason: '生豆角含植物凝集素有毒必须彻底煮熟；狗狗啃整根玉米棒极易卡死肠管引发致命梗阻！',
    firstAid: '务必去棒切碎熟喂；吞下玉米芯立刻就医！'
  },
  {
    id: 'oat_rice',
    name: '白米饭 / 燕麦 / 馒头 / 白吐司',
    aliases: ['米饭', '白米饭', '燕麦', '燕麦片', '馒头', '白面包', '吐司', '粥'],
    category: '主食碳水',
    catSafety: 'caution',
    dogSafety: 'safe',
    severity: '猫少吃',
    reason: '无油盐白米饭/熟燕麦对肠胃不适的狗狗可临时过渡；猫咪是纯肉食动物，长期喂碳水有害无益。',
    firstAid: '确认无葡萄干、无木糖醇、无黄油葱花后再极少量喂狗狗。'
  },
  {
    id: 'cola_soda',
    name: '可乐 / 汽水 / 碳酸饮料',
    aliases: ['可乐', '雪碧', '汽水', '芬达', '苏打水', '碳酸饮料', '元气森林'],
    category: '饮品',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高危',
    reason: '含咖啡因、高糖、磷酸甚至代糖木糖醇，导致胀气、亢奋、高糖或中毒。',
    firstAid: '确认是否含木糖醇/咖啡因，如有立即送医！'
  },
  {
    id: 'celery_lettuce',
    name: '芹菜 / 生菜 / 大白菜 / 包菜 / 卷心菜',
    aliases: ['芹菜', '生菜', '白菜', '大白菜', '娃娃菜', '包菜', '卷心菜', '甘蓝'],
    category: '蔬菜',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '低风险',
    reason: '含水量高、热低纤维清淡，洗净清烫/切碎后狗狗可少量作零食，猫一般不爱吃也无毒。',
    firstAid: '避免生大块噎住及生包菜过多导致胀气。'
  },

  // ========== 五、常见相对安全（绿灯 safe，清水煮熟无调味、去核去刺前提） ==========
  {
    id: 'chicken_breast',
    name: '清水煮熟鸡胸肉 / 去皮鸡肉',
    aliases: ['鸡胸肉', '鸡肉', '水煮鸡胸', '白切鸡肉', '冻干鸡肉'],
    category: '肉类',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '优质推荐',
    reason: '优质低脂高蛋白来源，猫狗通用加餐神器（必须清水煮熟、不加盐、不带熟骨头）。',
    firstAid: '若误食的是带骨炸鸡或卤鸡，按熟骨头/重盐调料风险处置！'
  },
  {
    id: 'boiled_egg',
    name: '彻底煮熟的鸡蛋 / 蛋黄',
    aliases: ['煮鸡蛋', '熟鸡蛋', '水煮蛋', '蛋黄', '熟蛋黄', '鹌鹑蛋'],
    category: '蛋奶',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '美毛佳品',
    reason: '富含卵磷脂、优质蛋白与生物素，有助于毛发顺滑亮泽（切记全熟、每周 1–3 个蛋黄为宜）。',
    firstAid: '请勿生喂蛋白，且蛋黄热量偏高注意控重宠物份量。'
  },
  {
    id: 'salmon_cooked',
    name: '彻底煮熟三文鱼 / 鳕鱼（去刺）',
    aliases: ['三文鱼', '鳕鱼', '熟三文鱼', '鱼肉', '鲭鱼', '鲱鱼'],
    category: '肉类/海鲜',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '富含 Omega-3',
    reason: '富含 EPA/DHA 美毛护肤脂肪酸，必须剔净鱼刺并彻底加热煮熟无盐无葱姜。',
    firstAid: '如误食生鱼片或带刺鱼排，重点排查卡刺与寄生虫。'
  },
  {
    id: 'beef_duck_cooked',
    name: '清水煮熟瘦牛肉 / 瘦羊肉 / 瘦鸭肉',
    aliases: ['牛肉', '瘦牛肉', '羊肉', '鸭肉', '火鸡肉', '鹿肉', '兔肉'],
    category: '肉类',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '优质蛋白',
    reason: '动物氨基酸与铁锌丰富，鸭肉/兔肉/鹿肉尤其适合部分皮肤/玻璃胃过敏体质宠物。',
    firstAid: '切记去油去筋膜、零调味、无碎骨头。'
  },
  {
    id: 'shrimp_cooked',
    name: '清水煮熟去壳虾仁',
    aliases: ['熟虾', '虾仁', '白灼虾', '水煮虾仁'],
    category: '海鲜',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '低脂高蛋白',
    reason: '去壳去头尾去虾线后清水煮熟，是低脂高蛋白优质小零食（甲壳类过敏宠物慎喂）。',
    firstAid: '首次尝试仅给半只观察有无呕吐或起疹过敏。'
  },
  {
    id: 'pumpkin',
    name: '蒸熟南瓜（无糖无皮籽）',
    aliases: ['南瓜', '蒸南瓜', '南瓜泥', '贝贝南瓜'],
    category: '蔬菜',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '玻璃胃友好',
    reason: '富含可溶性膳食纤维与 β-胡萝卜素，温和调理便秘或轻度软便，猫狗均可少量拌粮。',
    firstAid: '单次只需 1 小勺，勿加糖或炼乳。'
  },
  {
    id: 'carrot',
    name: '煮熟/蒸熟胡萝卜',
    aliases: ['胡萝卜', '红萝卜'],
    category: '蔬菜',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '低卡磨牙',
    reason: '富含维生素 A 原与膳食纤维，狗狗啃熟切块或极薄片友好；猫咪吸收植物维 A 能力有限仅可极少量。',
    firstAid: '切小丁防卡喉，生硬大块易消化不良。'
  },
  {
    id: 'broccoli',
    name: '清烫西兰花（花蕾少量）',
    aliases: ['西兰花', '花椰菜', '菜花'],
    category: '蔬菜',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '适量',
    reason: '低卡含维 C 与膳食纤维，清烫无油盐少量喂狗狗安全，过量茎部易产气腹泻。',
    firstAid: '控制不超过每日总热量 10%。'
  },
  {
    id: 'cucumber',
    name: '黄瓜 / 青瓜（去皮去大籽）',
    aliases: ['黄瓜', '青瓜', '小黄瓜'],
    category: '蔬菜',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '控重补水',
    reason: '95% 以上是水分，低卡清脆，非常适合减脂控重期狗狗当作奖励小零食。',
    firstAid: '切薄片避免大块吞咽卡喉。'
  },
  {
    id: 'sweet_potato',
    name: '蒸熟红薯 / 紫薯 / 山药（去皮少量）',
    aliases: ['红薯', '地瓜', '甘薯', '紫薯', '山药', '铁棍山药'],
    category: '蔬菜',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '适量',
    reason: '富含膳食纤维，狗狗可少量蒸熟去皮解馋；生山药粘液刺激皮肤与口腔，务必蒸透。',
    firstAid: '猫咪纯肉食不建议喂食过多淀粉类。'
  },
  {
    id: 'winter_melon',
    name: '冬瓜 / 西葫芦（清烫熟）',
    aliases: ['冬瓜', '西葫芦', '南瓜藤'],
    category: '蔬菜',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '清淡补水',
    reason: '含水量高、低热量、去皮去籽清烫后对控重狗狗友好。',
    firstAid: '零调味、适量喂食。'
  },
  {
    id: 'blueberry',
    name: '蓝莓',
    aliases: ['蓝莓'],
    category: '水果',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '抗氧化佳品',
    reason: '富含花青素与抗氧化物质，低糖低卡，是公认最安全的猫狗偶发果蔬小奖励之一。',
    firstAid: '洗净压扁喂 1–3 颗防圆果呛噎。'
  },
  {
    id: 'strawberry',
    name: '草莓 / 覆盆子 / 桑葚',
    aliases: ['草莓', '树莓', '覆盆子', '黑莓', '桑葚'],
    category: '水果',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '少量可食',
    reason: '洗净去蒂后极少量安全（富含维 C 与抗氧化物），但糖分仍在，控重宠减量。',
    firstAid: '桑葚色素重可能会让便便暂时偏黑。'
  },
  {
    id: 'apple',
    name: '苹果（务必去核去籽）',
    aliases: ['苹果', '红富士', '青苹果'],
    category: '水果',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '去核去籽',
    reason: '果肉爽脆低卡且含果胶；但苹果籽含微量氰苷，务必彻底挖净果芯与籽后喂食！',
    firstAid: '误食 1–2 粒完整苹果籽一般风险不大，若咬碎大量果籽请咨询兽医。'
  },
  {
    id: 'pear',
    name: '梨子（去皮去核）',
    aliases: ['梨', '雪梨', '皇冠梨', '鸭梨', '香梨'],
    category: '水果',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '去核少量',
    reason: '水分充足但同样含微量氰苷种子，削皮去核切小丁少量给狗狗润口。',
    firstAid: '过多易致软便。'
  },
  {
    id: 'watermelon',
    name: '西瓜（去籽去绿皮）',
    aliases: ['西瓜', '麒麟瓜'],
    category: '水果',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '解暑少量',
    reason: '红瓤去籽水分极足，但硬绿皮和大量黑籽易引起肠梗阻或拉肚子，猫也别吃多。',
    firstAid: '去籽去皮仅给一小块红瓤。'
  },
  {
    id: 'cantaloupe',
    name: '哈密瓜 / 香瓜 / 甜瓜（去皮去籽）',
    aliases: ['哈密瓜', '香瓜', '甜瓜', '网纹瓜'],
    category: '水果',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '高糖少量',
    reason: '去皮去籽少量无毒，含糖偏高，糖尿病或肥胖宠物禁喂。',
    firstAid: '控制单次一两小丁即可。'
  },
  {
    id: 'banana',
    name: '香蕉（去皮极少量）',
    aliases: ['香蕉', '芭蕉'],
    category: '水果',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '高糖高钾',
    reason: '无毒含钾与纤维，但糖分和热量高，狗狗每天 1–2 薄片足够，肾病宠物慎喂。',
    firstAid: '严防误食香蕉皮引起肠梗阻。'
  },
  {
    id: 'peach_plum_flesh',
    name: '桃子果肉（绝不可带核）',
    aliases: ['桃子', '水蜜桃', '黄桃', '油桃'],
    category: '水果',
    catSafety: 'caution',
    dogSafety: 'safe',
    severity: '严禁带核',
    reason: '极少量去皮果肉对狗相对安全；桃核含氰苷且极易梗阻窒息，罐头桃糖高禁喂！',
    firstAid: '一旦误吞桃核或咬碎果仁必须火速就医！'
  },
  {
    id: 'cat_grass',
    name: '猫草（小麦苗/大麦苗） / 燕麦草',
    aliases: ['猫草', '小麦草', '大麦苗', '燕麦草'],
    category: '绿植花卉',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '化毛推荐',
    reason: '专为猫狗种植的安全纤维植物，帮助促进排毛球与肠胃蠕动。',
    firstAid: '若频繁呕吐不止仍需排查非猫草原因。'
  },
  {
    id: 'catnip',
    name: '猫薄荷 / 木天蓼 / 银藤',
    aliases: ['猫薄荷', '木天蓼', '银藤', '荆芥'],
    category: '绿植花卉',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '舒压安全',
    reason: '对猫咪产生短暂愉悦放松反应，无成瘾性；勿让小猫一次性吞食大量干碎末。',
    firstAid: '反应一般持续 10–15 分钟自动消退。'
  },
  {
    id: 'okra',
    name: '秋葵（清烫切碎少量）',
    aliases: ['秋葵'],
    category: '蔬菜',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '低风险',
    reason: '无毒含黏液多糖与纤维，狗狗极少量清烫安全，太多易引起软便。',
    firstAid: '无需紧张。'
  },
  {
    id: 'sesame',
    name: '熟白芝麻 / 黑芝麻（极少量）',
    aliases: ['芝麻', '黑芝麻', '白芝麻'],
    category: '谷物坚果',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '极少量',
    reason: '无毒且含一定不饱和脂肪酸，但油脂高不易消化，撒一丢丢即可。',
    firstAid: '不要喂含糖黑芝麻糊。'
  },
  {
    id: 'water_safe',
    name: '白开水 / 凉白开 / 宠物羊奶粉',
    aliases: ['白开水', '凉白开', '纯净水', '饮用水', '宠物羊奶粉', '羊奶'],
    category: '饮品',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '安全',
    reason: '充足干净饮水对预防猫狗泌尿结晶和肾病至关重要，羊奶请认准正规宠物配方。',
    firstAid: '避免直接喝人用含糖或含乳糖调味奶饮。'
  },
  {
    id: 'tofu_plain',
    name: '嫩豆腐 / 水煮清淡豆腐（极少量）',
    aliases: ['豆腐', '嫩豆腐', '内酯豆腐'],
    category: '豆制品',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '易胀气',
    reason: '无毒但大豆蛋白对猫利用率低且易胀气，含卤汁辣油豆腐严禁。',
    firstAid: '零调味极少量尝鲜无大碍。'
  },
  {
    id: 'olive_oil',
    name: '纯净橄榄油 / 深海鱼油（微量）',
    aliases: ['鱼油', '深海鱼油', '橄榄油'],
    category: '营养补充',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '美毛护肤',
    reason: '规范剂量深海鱼油是顶级美毛抗炎 Omega-3 来源（大剂量可致腹泻或凝血变慢）。',
    firstAid: '注意密封冷藏防氧化变质。'
  },
  {
    id: 'parsley_coriander',
    name: '香菜 / 少量欧芹',
    aliases: ['香菜', '芫荽', '欧芹'],
    category: '蔬菜/香料',
    catSafety: 'caution',
    dogSafety: 'safe',
    severity: '少量无毒',
    reason: '普通香菜对猫狗基本无剧毒，但味道刺激、大量吃可能轻微肠胃不适；严防春芹/大欧芹光敏刺激。',
    firstAid: '日常饮食无需刻意添加。'
  },
  {
    id: 'rice_porridge_seafood',
    name: '海鲜粥 / 外卖汤粉 / 馄饨饺子',
    aliases: ['海鲜粥', '饺子', '馄饨', '包子', '烧烤', '螺蛳粉', '酸辣粉', '外卖'],
    category: '人食',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '隐形葱蒜高盐',
    reason: '中式面点与外卖几乎普遍暗藏葱花、蒜粉、姜末、高盐与味精，极易触发溶血或胰腺炎！',
    firstAid: '仔细回想馅料是否含韭菜、洋葱或大葱，若含请尽快联系宠物医院！'
  },
  {
    id: 'tomato_ripe',
    name: '完全红熟的西红柿果肉（无绿蒂）',
    aliases: ['熟西红柿', '熟番茄', '圣女果', '小番茄'],
    category: '蔬菜/水果',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '去绿叶茎',
    reason: '彻底红熟果肉龙葵碱极低，但青未熟部分与绿蒂叶茎有毒！猫咪敏感度更高不建议喂。',
    firstAid: '如误食青番茄或叶子请立即联系兽医。'
  },
  {
    id: 'persimmon',
    name: '柿子（尤其柿子核与皮）',
    aliases: ['柿子', '柿饼'],
    category: '水果',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '易结石梗阻',
    reason: '含鞣酸与果胶，易在胃酸下与蛋白凝结成胃柿石，核与皮会导致肠炎及梗阻。',
    firstAid: '观察呕吐腹痛或排便停止症状，及时就诊。'
  },
  {
    id: 'green_bean',
    name: '熟豇豆 / 熟刀豆（无盐）',
    aliases: ['豇豆', '刀豆', '扁豆角'],
    category: '蔬菜',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '必须全熟',
    reason: '彻底煮熟的豆荚低卡饱腹，狗狗控重可少量加餐；生豆含毒素严禁生喂！',
    firstAid: '误食生豆角密切观察剧烈呕吐腹泻。'
  },
  {
    id: 'lotus_root',
    name: '莲藕（清煮熟去皮）',
    aliases: ['莲藕', '藕片', '藕'],
    category: '蔬菜',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '少量清淡',
    reason: '无毒清脆但淀粉较高，无油盐煮熟极少量给狗狗安全。',
    firstAid: '避免辣卤藕片与重油炒藕。'
  },
  {
    id: 'radish',
    name: '白萝卜（清煮熟）',
    aliases: ['白萝卜', '萝卜'],
    category: '蔬菜',
    catSafety: 'safe',
    dogSafety: 'safe',
    severity: '低卡',
    reason: '水分多低热量，煮熟少量无碍，但过量生萝卜易胀气放屁。',
    firstAid: '零调味少量喂食。'
  },
  {
    id: 'pistachio',
    name: '开心果',
    aliases: ['开心果'],
    category: '坚果',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '高脂且防壳',
    reason: '脂肪过高易致胰腺炎，壳体锋利易划伤或梗阻肠道，且易受黄曲霉污染。',
    firstAid: '如连壳吞入或出现频繁干呕立即送医。'
  },
  {
    id: 'rose',
    name: '玫瑰花 / 月季 / 满天星（辨别）',
    aliases: ['玫瑰', '玫瑰花', '月季', '康乃馨'],
    category: '绿植花卉',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '防刺与农药',
    reason: '真玫瑰花瓣毒性较低但带尖刺易划伤口腔，且花店鲜切花常喷保鲜剂农药！康乃馨微毒需防。',
    firstAid: '若误食花店鲜切花或喝花瓶营养液，请观察呕吐与口腔外伤。'
  },
  {
    id: 'gypsophila',
    name: '满天星（鲜切花）',
    aliases: ['满天星'],
    category: '绿植花卉',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '中高危',
    reason: '含皂苷刺激成分，误食后会导致呕吐、腹泻、皮肤过敏及流口水。',
    firstAid: '立刻隔离，如误食较多花枝及营养水请就诊。'
  },
  {
    id: 'eggplant',
    name: '茄子（尤其生茄子及茎叶）',
    aliases: ['茄子', '生茄子'],
    category: '蔬菜',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '含微量茄碱',
    reason: '茄科植物，生吃或大量吃可能引发胃肠不适或过敏，清蒸熟透极少量通常无大碍。',
    firstAid: '避免油焖/烧烤大蒜茄子！'
  },
  {
    id: 'popcorn',
    name: '黄油焦糖爆米花',
    aliases: ['爆米花'],
    category: '人食',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '高油高糖卡喉',
    reason: '未爆开的硬玉米粒极易硌碎牙齿或窒息，焦糖黄油易诱发胃肠炎或胰腺炎。',
    firstAid: '注意是否呛咳卡牙。'
  },
  {
    id: 'ice_cream_soda_bread',
    name: '月饼 / 蛋黄酥 / 蛋糕',
    aliases: ['月饼', '蛋黄酥', '蛋糕', '甜点', '奶油蛋糕', '提拉米苏', '曲奇', '饼干'],
    category: '人食甜品',
    catSafety: 'toxic',
    dogSafety: 'toxic',
    severity: '高油高糖隐患',
    reason: '普遍高油高糖，且极易隐藏葡萄干、可可粉、夏威夷果或木糖醇等致命成分！',
    firstAid: '第一时间查配料表确认有无巧克力/木糖醇/葡萄干/坚果，命中任一项立刻急诊！'
  },
  {
    id: 'raw_flour',
    name: '生鸡肝/动物肝脏（过量）',
    aliases: ['鸡肝', '猪肝', '鸭肝', '动物肝脏'],
    category: '内脏',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '过量中毒',
    reason: '熟肝脏适量补铁维 A，但长期当主食会引发维生素 A 过量中毒、骨骼畸形及钙磷失衡。',
    firstAid: '控制内脏不超过每周饮食总量 5%–10%。'
  },
  {
    id: 'cat_canned_tuna_human',
    name: '人吃金枪鱼罐头 / 咸肉罐头',
    aliases: ['金枪鱼罐头', '午餐肉罐头', '鱼罐头', '豆豉鲮鱼', '油浸金枪鱼'],
    category: '人食',
    catSafety: 'caution',
    dogSafety: 'caution',
    severity: '高盐/缺牛磺酸',
    reason: '人食罐头盐分油分高且缺乏猫必需的牛磺酸，长期替代主食会致心肌病与肾损伤。',
    firstAid: '偶舔少量水浸清淡鱼肉无大碍，切勿长期替代正规主食。'
  }
];

// 3 组典型宠粮内置样张（便于单测与离线示例）
export const PET_FOOD_DEMO_SAMPLES = [
  {
    productName: '高肉鲜鸡无谷全价猫粮（示例）',
    petSpecies: 'cat',
    foodFormat: 'dry_kibble',
    frontClaim: '鲜肉无谷 · 动物蛋白高透明',
    ingredientsText: '鲜鸡肉（42%）、冻鸡胸肉（18%）、鸡肉粉（16%）、鲜鸭肉（8%）、鸡肝、鸡心、鸡油、深海鱼油、马铃薯粉、蛋黄粉、菊苣根、车前子、丝兰提取物、迷迭香提取物、牛磺酸、天然维生素E',
    guaranteedAnalysis: {
      crudeProteinPct: 40,
      crudeFatPct: 18,
      crudeFiberPct: 3.5,
      crudeAshPct: 8.5,
      moisturePct: 9,
      calciumPct: 1.2,
      phosphorusPct: 1.0,
      taurinePct: 0.25
    }
  },
  {
    productName: '伪无谷豆类拆分猫粮（示例）',
    petSpecies: 'cat',
    foodFormat: 'dry_kibble',
    frontClaim: '高蛋白无谷配方',
    ingredientsText: '鸡肉粉（22%）、豌豆、豌豆蛋白、豌豆粉、豌豆淀粉、马铃薯粉、木薯淀粉、鸡油、大豆蛋白、谷朊粉、风味增强剂、食盐、山梨酸钾',
    guaranteedAnalysis: {
      crudeProteinPct: 32,
      crudeFatPct: 13,
      crudeFiberPct: 4.5,
      crudeAshPct: 9.0,
      moisturePct: 10,
      calciumPct: 1.5,
      phosphorusPct: 0.9,
      taurinePct: 0.1
    }
  },
  {
    productName: '低端谷物模糊肉粉粮（示例）',
    petSpecies: 'dog',
    foodFormat: 'dry_kibble',
    frontClaim: '营养均衡美味',
    ingredientsText: '玉米、小麦、肉骨粉、动物副产品、碎米、豆粕、动物油脂、羽毛粉、宠物饲料复合调味料、白砂糖、诱惑红、BHA、BHT、乙氧基喹啉',
    guaranteedAnalysis: {
      crudeProteinPct: 18,
      crudeFatPct: 9,
      crudeFiberPct: 5,
      crudeAshPct: 10,
      moisturePct: 10,
      calciumPct: 1.8,
      phosphorusPct: 0.9,
      taurinePct: null
    }
  }
];

function toNum(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(String(v).replace(/[%％]/g, '').trim());
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function scoreToGrade(score) {
  if (score >= 80) return { grade: 'green', tierLabel: '安心选' };
  if (score >= 60) return { grade: 'yellow', tierLabel: '慎挑' };
  return { grade: 'red', tierLabel: '避雷' };
}

/**
 * 拆分宠粮配料文本（兼容括号内说明与中文顿号/逗号/分号）
 */
export function splitPetIngredients(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s) return [];
  const items = [];
  let buf = '';
  let depth = 0;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (ch === '(' || ch === '（' || ch === '[') depth += 1;
    else if ((ch === ')' || ch === '）' || ch === ']') && depth > 0) depth -= 1;

    if (depth === 0 && (ch === '、' || ch === ',' || ch === '，' || ch === ';' || ch === '；' || ch === '\n')) {
      const cleaned = buf.trim().replace(/^[•·\-*\d.]+/, '').trim();
      if (cleaned) items.push(cleaned);
      buf = '';
    } else {
      buf += ch;
    }
  }
  const tail = buf.trim().replace(/^[•·\-*\d.]+/, '').trim();
  if (tail) items.push(tail);
  return items.slice(0, 80);
}

/**
 * 按水分折算干物质蛋白、脂肪、纤维、灰分与碳水（NFE）
 */
export function computeDryMatterNutrition(ga = {}, foodFormat = 'dry_kibble') {
  const fmt = PET_FOOD_FORMATS[foodFormat] || PET_FOOD_FORMATS.dry_kibble;
  const rawProtein = toNum(ga.crudeProteinPct);
  const rawFat = toNum(ga.crudeFatPct);
  const rawFiber = toNum(ga.crudeFiberPct);
  const rawAsh = toNum(ga.crudeAshPct);
  const rawMoisture = toNum(ga.moisturePct);
  const calciumPct = toNum(ga.calciumPct);
  const phosphorusPct = toNum(ga.phosphorusPct);
  const taurinePct = toNum(ga.taurinePct);

  const moistureEstimated = rawMoisture === null;
  const moisture = rawMoisture !== null ? clamp(rawMoisture, 0, 95) : fmt.defaultMoisture;
  const dryFraction = Math.max(0.05, (100 - moisture) / 100);

  const toDm = (val) => (val === null ? null : Number((val / dryFraction).toFixed(1)));

  const proteinDm = toDm(rawProtein);
  const fatDm = toDm(rawFat);
  const fiberDm = toDm(rawFiber);
  const ashDm = toDm(rawAsh);

  // 若至少给出蛋白与脂肪，则计算干物质估算碳水（缺省纤维/灰分时给保守参考值并标明“估算”）
  let carbAsFed = null;
  let carbDm = null;
  let carbEstimated = false;
  if (rawProtein !== null && rawFat !== null) {
    const useFiber = rawFiber !== null ? rawFiber : (foodFormat === 'wet_can' ? 1.0 : 3.5);
    const useAsh = rawAsh !== null ? rawAsh : (foodFormat === 'wet_can' ? 2.5 : 8.0);
    carbEstimated = rawFiber === null || rawAsh === null || moistureEstimated;
    carbAsFed = Number(Math.max(0, 100 - rawProtein - rawFat - useFiber - useAsh - moisture).toFixed(1));
    carbDm = Number((carbAsFed / dryFraction).toFixed(1));
  }

  // 钙磷比计算（理想区间 1:1–1.2:1，可放宽参考 1.0–1.4）
  let caPRatio = null;
  let caPStatus = 'unknown';
  let caPNote = '包装未识别出钙或磷数值，建议核对背面保证值。';
  if (calciumPct !== null && phosphorusPct !== null && phosphorusPct > 0) {
    caPRatio = Number((calciumPct / phosphorusPct).toFixed(2));
    if (caPRatio >= 1.0 && caPRatio <= 1.2) {
      caPStatus = 'ideal';
      caPNote = `钙磷比 ${caPRatio}:1，稳居黄金区间（1:1–1.2:1），利于骨骼与泌尿健康。`;
    } else if (caPRatio > 1.2 && caPRatio <= 1.5) {
      caPStatus = 'ok';
      caPNote = `钙磷比 ${caPRatio}:1，略高于理想区间（1:1–1.2:1），总体仍处于 AAFCO 可接受范围。`;
    } else if (caPRatio < 1.0) {
      caPStatus = 'bad';
      caPNote = `钙磷比倒挂（${caPRatio}:1 < 1:1），磷偏高钙偏低，长期易引起骨骼脱钙或肾脏负担！`;
    } else {
      caPStatus = 'warn';
      caPNote = `钙磷比偏高（${caPRatio}:1 > 1.5:1），钙相对过剩可能干扰矿物质吸收并增加结石风险。`;
    }
  }

  return {
    moisturePct: moisture,
    moistureEstimated,
    proteinAsFed: rawProtein,
    fatAsFed: rawFat,
    fiberAsFed: rawFiber,
    ashAsFed: rawAsh,
    proteinDm,
    fatDm,
    fiberDm,
    ashDm,
    carbAsFed,
    carbDm,
    carbEstimated,
    calciumPct,
    phosphorusPct,
    taurinePct,
    caPRatio,
    caPStatus,
    caPNote
  };
}

/**
 * 检测谷物 / 豆类 / 淀粉拆分合并占比预警
 */
export function detectIngredientSplitting(ingredients = []) {
  const matchedItems = [];
  const groupHits = [];

  for (const g of SPLIT_GROUPS) {
    const hits = [];
    ingredients.forEach((ing, idx) => {
      if (g.pattern.test(ing)) {
        hits.push({ index: idx, name: ing });
        if (!matchedItems.some((m) => m.index === idx)) {
          matchedItems.push({ index: idx, name: ing, group: g.groupName });
        }
      }
    });
    if (hits.length >= 2) {
      groupHits.push({ groupName: g.groupName, count: hits.length, items: hits.map((h) => h.name) });
    }
  }

  const top5 = ingredients.slice(0, 5);
  const top5Carbs = top5.filter((ing) => SPLIT_GROUPS.some((g) => g.pattern.test(ing)));
  const top5SharePct = top5.length > 0 ? Math.round((top5Carbs.length / top5.length) * 100) : 0;

  // 若出现显式百分比则累计
  let explicitCarbPct = 0;
  let hasExplicit = false;
  matchedItems.forEach((m) => {
    const pm = m.name.match(/(\d+(?:\.\d+)?)\s*[%％]/);
    if (pm) {
      explicitCarbPct += Number(pm[1]);
      hasExplicit = true;
    }
  });

  const isSplitting = groupHits.length > 0 || matchedItems.length >= 3 || top5Carbs.length >= 2;
  const severity =
    groupHits.some((g) => g.count >= 3) || top5Carbs.length >= 3
      ? 'high'
      : isSplitting
        ? 'medium'
        : 'low';

  let message = '未发现明显的谷物/豆类拆分凑数现象。';
  if (isSplitting) {
    const grpText = groupHits.map((g) => `${g.groupName}(${g.count}项)`).join('、');
    message = `警惕植物淀粉拆分：共检出 ${matchedItems.length} 项谷物/豆类/薯类${grpText ? `（${grpText}）` : ''}，前 5 位占比约 ${top5SharePct}%${hasExplicit ? `（显式合计 ${explicitCarbPct.toFixed(1)}%）` : ''}。厂商常把同源豆类拆成豌豆/豌豆蛋白/豌豆粉分排后面，实际合计含量可能超过首位肉源！`;
  }

  return {
    isSplitting,
    severity,
    matchedCount: matchedItems.length,
    top5CarbCount: top5Carbs.length,
    top5SharePct,
    explicitCarbPct: hasExplicit ? Number(explicitCarbPct.toFixed(1)) : null,
    groupHits,
    matchedItems,
    message
  };
}

/**
 * 综合评估宠粮（猫/狗切换 + 幼年/成年/玻璃胃/控重/美毛多目标）
 */
export function evaluatePetFood(rawInput = {}, options = {}) {
  const species = options.species === 'dog' || rawInput.petSpecies === 'dog' ? 'dog' : (options.species === 'cat' ? 'cat' : (rawInput.petSpecies === 'cat' ? 'cat' : 'cat'));
  const activeGoals = Array.isArray(options.goals) && options.goals.length > 0
    ? options.goals.filter((g) => PET_GOALS.some((pg) => pg.id === g))
    : ['adult'];
  const foodFormat = PET_FOOD_FORMATS[rawInput.foodFormat] ? rawInput.foodFormat : 'dry_kibble';

  const productName = String(rawInput.productName || '拍照识别宠粮').trim();
  const frontClaim = String(rawInput.frontClaim || '').trim();
  const ingredientsText = String(rawInput.ingredientsText || '').trim();
  const additivesText = String(rawInput.additivesText || '').trim();
  const combinedRaw = [ingredientsText, additivesText].filter(Boolean).join('、');
  const ingredients = splitPetIngredients(combinedRaw);
  const bodyIngredients = splitPetIngredients(ingredientsText);

  const dryMatter = computeDryMatterNutrition(rawInput.guaranteedAnalysis || {}, foodFormat);
  const splitting = detectIngredientSplitting(bodyIngredients.length > 0 ? bodyIngredients : ingredients);

  let score = 92;
  const risks = [];
  const tricks = [];
  const ingredientTags = [];
  const hitRuleKeys = new Set();

  // 1. 逐项扫描配料与添加剂，生成月牙胶囊墙
  ingredients.forEach((ing, idx) => {
    let worstLevel = 'good';
    let bestExplain = '常规透明原料或功能辅料，未命中高风险避雷项。';
    let bestCat = '常规原料';

    if (GOOD_MEAT_PATTERN.test(ing)) {
      bestCat = '优质动物蛋白';
      bestExplain = '来源清晰的动物肉类/内脏原料，符合猫狗食肉天性，是优质宠粮的核心加分项。';
    } else if (GOOD_PRESERVATIVE_PATTERN.test(ing)) {
      bestCat = '天然保鲜';
      bestExplain = '采用天然抗氧化剂保鲜，替代 BHA/BHT 等人工防腐剂，更令人安心。';
    } else if (GOOD_COAT_PATTERN.test(ing)) {
      bestCat = '美毛护肤';
      bestExplain = '富含 Omega-3/6 脂肪酸或卵磷脂，有助于滋养皮肤屏障与毛发光泽。';
    } else if (GOOD_GUT_PATTERN.test(ing)) {
      bestCat = '肠胃友好';
      bestExplain = '益生元/益生菌/膳食纤维有助维持肠道菌群稳定，对玻璃胃友好。';
    }

    for (const rule of PET_RISK_RULES) {
      if (rule.pattern.test(ing)) {
        if (!hitRuleKeys.has(rule.key)) {
          hitRuleKeys.add(rule.key);
          let deduct = rule.deduct;
          if (species === 'cat' && rule.catExtra) deduct += rule.catExtra;
          if (activeGoals.includes('sensitive') && rule.sensitiveExtra) deduct += rule.sensitiveExtra;
          score -= deduct;
          if (deduct > 0) {
            risks.push({
              key: rule.key,
              level: rule.level,
              category: rule.category,
              label: rule.label,
              hit: ing,
              explain: rule.explain
            });
          }
        }
        if (rule.level === 'avoid') {
          worstLevel = 'avoid';
          bestCat = rule.category;
          bestExplain = rule.explain;
        } else if (rule.level === 'caution' && worstLevel !== 'avoid') {
          worstLevel = 'caution';
          bestCat = rule.category;
          bestExplain = rule.explain;
        }
      }
    }

    // 第一位肉源判断：若首位是植物/淀粉/模糊粉，额外提示
    if (idx === 0 && worstLevel === 'good' && !GOOD_MEAT_PATTERN.test(ing) && bodyIngredients.length > 0) {
      if (/谷|米|麦|豆|薯|淀粉|粉/.test(ing)) {
        worstLevel = 'caution';
        bestCat = '首位非鲜肉';
        bestExplain = '配料表第一位并非明确动物肉源，肉类占比可能不足，建议对比高肉配方。';
      }
    }

    ingredientTags.push({
      name: ing,
      level: worstLevel,
      levelLabel: worstLevel === 'avoid' ? '避雷' : worstLevel === 'caution' ? '留意' : '安心',
      category: bestCat,
      plainExplain: bestExplain
    });
  });

  // 2. 第一配料与高肉加分/扣分审查
  const firstIng = bodyIngredients[0] || '';
  if (firstIng) {
    if (GOOD_MEAT_PATTERN.test(firstIng)) {
      score += 4;
    } else if (/玉米|小麦|碎米|大米|豌豆|马铃薯|木薯/.test(firstIng)) {
      score -= species === 'cat' ? 14 : 8;
      tricks.push({
        title: '首位非肉源（淀粉当家）',
        detail: `配料表第一位是「${firstIng}」而非明确动物肉类，主食粮应优先选鲜肉/明确肉粉排在第一位的配方。`
      });
    }
  }

  // 3. 谷物/豆类拆分合并扣分与营销抓包
  if (splitting.isSplitting) {
    score -= splitting.severity === 'high' ? 16 : 9;
    tricks.push({
      title: '豆类/谷物拆分凑数预警',
      detail: splitting.message
    });
  }

  // 正面宣传语抓包（宣传无谷却豆类拆分 / 宣传鲜肉却含模糊肉粉或BHA）
  if (/无谷/i.test(frontClaim) && splitting.matchedCount >= 2) {
    tricks.push({
      title: '“无谷”不等于低碳水',
      detail: '包装宣传无谷，但配料表仍堆叠多款豆类/薯类淀粉，干物质碳水同样可能偏高。'
    });
  }
  if (/鲜肉|高肉/i.test(frontClaim) && (hitRuleKeys.has('vague_meat_meal') || hitRuleKeys.has('soy_gluten') || hitRuleKeys.has('feather_meal'))) {
    tricks.push({
      title: '高肉宣称存水分',
      detail: '正面强调鲜肉/高肉，但配料中检出模糊肉粉或植物蛋白凑数，蛋白来源不够纯粹。'
    });
  }

  // 4. 干物质蛋白 / 碳水硬审查（区分猫纯肉食 / 狗杂食偏肉）
  if (dryMatter.proteinDm !== null) {
    const minProtein = species === 'cat' ? (activeGoals.includes('kitten_puppy') ? 38 : 34) : (activeGoals.includes('kitten_puppy') ? 28 : 22);
    if (dryMatter.proteinDm < minProtein) {
      score -= 12;
      risks.push({
        key: 'low_protein_dm',
        level: 'avoid',
        category: '营养不足',
        label: `干物质蛋白偏低（${dryMatter.proteinDm}%）`,
        hit: `折算干物质蛋白 ${dryMatter.proteinDm}%`,
        explain: `${species === 'cat' ? '猫咪' : '狗狗'}当前目标建议干物质蛋白不低于 ${minProtein}%，本品偏低，长期食用易掉肌肉。`
      });
    } else if (species === 'cat' && dryMatter.proteinDm >= 40) {
      score += 4;
    }
  }

  if (dryMatter.carbDm !== null) {
    const highCarbLimit = species === 'cat' ? 28 : 42;
    const midCarbLimit = species === 'cat' ? 20 : 35;
    if (dryMatter.carbDm > highCarbLimit) {
      score -= species === 'cat' ? 14 : 7;
      risks.push({
        key: 'high_carb_dm',
        level: 'avoid',
        category: '高碳水预警',
        label: `干物质碳水偏高（${dryMatter.carbDm}%）`,
        hit: `折算碳水 ${dryMatter.carbDm}%`,
        explain: `${species === 'cat' ? '猫咪是纯肉食动物，建议干物质碳水控制在 20% 以内，偏高易发胖与血糖波动。' : '本品碳水偏高，可能使用了较多淀粉膨化黏合，控重狗狗慎选。'}`
      });
    } else if (dryMatter.carbDm > midCarbLimit && species === 'cat') {
      score -= 6;
    }
  }

  // 5. 钙磷比审查（理想 1:1–1.2:1）
  if (dryMatter.caPStatus === 'bad') {
    score -= 15;
    risks.push({
      key: 'cap_inverted',
      level: 'avoid',
      category: '钙磷比倒挂',
      label: `钙磷比异常（${dryMatter.caPRatio}:1）`,
      hit: `钙 ${dryMatter.calciumPct}% / 磷 ${dryMatter.phosphorusPct}%`,
      explain: dryMatter.caPNote
    });
  } else if (dryMatter.caPStatus === 'warn') {
    score -= 7;
    risks.push({
      key: 'cap_high',
      level: 'caution',
      category: '钙磷比偏高',
      label: `钙磷比偏高（${dryMatter.caPRatio}:1）`,
      hit: `钙 ${dryMatter.calciumPct}% / 磷 ${dryMatter.phosphorusPct}%`,
      explain: dryMatter.caPNote
    });
  }

  // 6. 猫咪牛磺酸审查
  if (species === 'cat' && dryMatter.taurinePct !== null && dryMatter.taurinePct < 0.1) {
    score -= 10;
    risks.push({
      key: 'low_taurine',
      level: 'avoid',
      category: '关键营养缺失',
      label: `牛磺酸偏低（${dryMatter.taurinePct}%）`,
      hit: `牛磺酸 ${dryMatter.taurinePct}%`,
      explain: '猫咪自身无法合成足量牛磺酸，干粮建议 ≥0.1%（理想 0.2%+），缺乏可引起视网膜退化与心肌病。'
    });
  }

  score = clamp(Math.round(score), 5, 100);
  const { grade, tierLabel } = scoreToGrade(score);

  // 7. 多目标分项打分（幼年/成年/玻璃胃/控重/美毛）
  const hasGoodGut = GOOD_GUT_PATTERN.test(combinedRaw);
  const hasGoodCoat = GOOD_COAT_PATTERN.test(combinedRaw);
  const goalBreakdowns = activeGoals.map((gid) => {
    let gs = score;
    let reason = '配料透明度与基础营养均衡。';
    if (gid === 'kitten_puppy') {
      if (dryMatter.proteinDm !== null && dryMatter.proteinDm < (species === 'cat' ? 38 : 28)) {
        gs -= 12;
        reason = '成长期对蛋白与钙磷要求高，本品折算蛋白偏紧。';
      } else if (dryMatter.caPStatus === 'bad' || dryMatter.caPStatus === 'warn') {
        gs -= 10;
        reason = '幼年骨骼发育期对钙磷比（1:1–1.2:1）极度敏感，需留意。';
      } else {
        gs += 3;
        reason = '蛋白与矿物质配比对幼年期较为友好。';
      }
    } else if (gid === 'sensitive') {
      if (hitRuleKeys.has('carrageenan') || hitRuleKeys.has('heavy_grain') || hitRuleKeys.has('flavor_enhancer')) {
        gs -= 10;
        reason = '检出谷物、胶质或强诱食剂，玻璃胃易软便或过敏。';
      } else if (hasGoodGut) {
        gs += 5;
        reason = '含益生元/车前子/南瓜等护胃成分且少刺激，适合玻璃胃。';
      } else {
        reason = '配方刺激物较少，建议换粮采用 7 天过渡法。';
      }
    } else if (gid === 'weight_control') {
      if (dryMatter.fatDm !== null && dryMatter.fatDm > 22) {
        gs -= 10;
        reason = `干物质脂肪偏高（${dryMatter.fatDm}%），控重期易发胖。`;
      } else if (dryMatter.carbDm !== null && dryMatter.carbDm > (species === 'cat' ? 25 : 38)) {
        gs -= 10;
        reason = `折算碳水偏高（${dryMatter.carbDm}%），不利于控重。`;
      } else {
        gs += 4;
        reason = '蛋白与脂肪/碳水结构相对克制，适合控制体重。';
      }
    } else if (gid === 'coat') {
      if (hasGoodCoat) {
        gs += 6;
        reason = '添加了鱼油/卵磷脂/Omega 等美毛脂肪酸，护毛表现加分。';
      } else {
        gs -= 6;
        reason = '未见显著鱼油/磷虾油等美毛油脂，可按需搭配鱼油。';
      }
    } else if (gid === 'adult') {
      reason = score >= 80 ? '无高危防腐与模糊肉粉，适合成年日常主食。' : '存在需避雷或权衡项，建议对比更高分配方。';
    }
    gs = clamp(Math.round(gs), 5, 100);
    const gg = scoreToGrade(gs);
    const meta = PET_GOALS.find((g) => g.id === gid);
    return { id: gid, label: meta ? meta.label : gid, score: gs, grade: gg.grade, tierLabel: gg.tierLabel, reason };
  });

  // 8. 换粮/避雷实操建议
  const swapTips = [];
  if (hitRuleKeys.has('bha') || hitRuleKeys.has('bht') || hitRuleKeys.has('ethoxyquin')) {
    swapTips.push('优先改选使用“迷迭香提取物 + 天然维生素 E（生育酚）”保鲜的宠粮。');
  }
  if (hitRuleKeys.has('vague_meat_meal') || hitRuleKeys.has('feather_meal')) {
    swapTips.push('认准配料表前两位明确写出具体肉源（如鲜鸡肉、冻鸭肉、鸡肉粉）的品牌。');
  }
  if (splitting.isSplitting) {
    swapTips.push('对比背面保证值自己算干物质碳水，警惕把豌豆拆成豌豆蛋白+豌豆粉的“伪无谷”。');
  }
  if (species === 'cat' && foodFormat === 'dry_kibble') {
    swapTips.push('猫咪天生口渴感弱，建议搭配无胶主食罐头或日常增加流动饮水保护泌尿。');
  }
  if (swapTips.length === 0) {
    swapTips.push('配方底子很干净，换粮仍建议用 7 日渐进过渡法观察粪便软硬度。');
  }

  return {
    productName,
    species,
    speciesLabel: species === 'cat' ? '猫咪' : '狗狗',
    foodFormat,
    formatLabel: (PET_FOOD_FORMATS[foodFormat] || PET_FOOD_FORMATS.dry_kibble).label,
    frontClaim,
    score,
    grade,
    tierLabel,
    dryMatter,
    splitting,
    risks,
    tricks,
    ingredientTags,
    goalBreakdowns,
    swapTips,
    rawIngredientsText: ingredientsText,
    rawAdditivesText: additivesText,
    aiQuickTake: String(rawInput.aiQuickTake || '').trim(),
    ingredientStats: {
      total: ingredientTags.length,
      avoid: ingredientTags.filter((t) => t.level === 'avoid').length,
      caution: ingredientTags.filter((t) => t.level === 'caution').length,
      good: ingredientTags.filter((t) => t.level === 'good').length
    }
  };
}

function safetyLevelRank(level) {
  if (level === 'toxic') return 3;
  if (level === 'caution') return 2;
  return 1;
}

function safetyToUi(level) {
  if (level === 'toxic') return { level: 'toxic', grade: 'red', label: '严禁 · 毒物' };
  if (level === 'caution') return { level: 'caution', grade: 'yellow', label: '慎喂 · 留意' };
  return { level: 'safe', grade: 'green', label: '相对安全' };
}

/**
 * 离线极速检索 88+ 宠物毒物急救库（支持关键词、别名模糊匹配与多词拆分）
 */
export function checkPetSafetyText(queryText = '', options = {}) {
  const species = options.species === 'dog' ? 'dog' : 'cat';
  const limit = Number(options.limit) > 0 ? Number(options.limit) : 12;
  const raw = String(queryText || '').trim().toLowerCase();

  const mapEntry = (entry) => {
    const catUi = safetyToUi(entry.catSafety);
    const dogUi = safetyToUi(entry.dogSafety);
    const activeUi = species === 'dog' ? dogUi : catUi;
    return {
      ...entry,
      catUi,
      dogUi,
      activeUi
    };
  };

  if (!raw) {
    // 默认按高危毒物优先返回常用速查条目
    return PET_TOXIN_LIBRARY.slice(0, limit).map(mapEntry);
  }

  const tokens = raw.split(/[、,，\s+＋/；;]+/).filter(Boolean);
  const scored = [];
  for (const entry of PET_TOXIN_LIBRARY) {
    const haystack = [entry.name, ...(entry.aliases || []), entry.category].join(' ').toLowerCase();
    let hitScore = 0;
    for (const tk of tokens) {
      if (entry.name.toLowerCase() === tk || (entry.aliases || []).some((a) => a.toLowerCase() === tk)) {
        hitScore += 100;
      } else if ((entry.aliases || []).some((a) => a.toLowerCase().includes(tk) || tk.includes(a.toLowerCase()))) {
        hitScore += 45;
      } else if (haystack.includes(tk)) {
        hitScore += 20;
      }
    }
    if (hitScore > 0) {
      scored.push({ entry, hitScore });
    }
  }

  scored.sort((a, b) => {
    if (b.hitScore !== a.hitScore) return b.hitScore - a.hitScore;
    const ra = safetyLevelRank(species === 'dog' ? a.entry.dogSafety : a.entry.catSafety);
    const rb = safetyLevelRank(species === 'dog' ? b.entry.dogSafety : b.entry.catSafety);
    return rb - ra;
  });

  return scored.slice(0, limit).map((s) => mapEntry(s.entry));
}

/**
 * 对云端 /v1/pet/safety 视觉识别结果做本地毒物库强制硬拦截复核
 * 绝不盲信大模型“safe”判断：一旦识别名或成分命中本地 toxic/caution 条目，一律强制升级警报！
 */
export function evaluatePetSafetyResult(aiResult = {}, options = {}) {
  const species = options.species === 'dog' ? 'dog' : 'cat';
  const itemName = String(aiResult.itemName || '识别物品').trim();
  const detectedIngredients = Array.isArray(aiResult.detectedIngredients)
    ? aiResult.detectedIngredients.map((x) => String(x || '').trim()).filter(Boolean)
    : [];
  const normalizeHint = (h) => (h === 'toxic' || h === 'caution' || h === 'safe' ? h : 'caution');

  let catSafety = normalizeHint(aiResult.catSafetyHint);
  let dogSafety = normalizeHint(aiResult.dogSafetyHint);

  const probeText = [itemName, ...detectedIngredients].join('、');
  const localHits = checkPetSafetyText(probeText, { species, limit: 6 }).filter((hit) => {
    const terms = [hit.name, ...(hit.aliases || [])];
    return terms.some((t) => t.length >= 1 && probeText.toLowerCase().includes(t.toLowerCase()));
  });

  // 硬拦截升级：取云端与本地规则库中“最严格/最危险”等级
  for (const hit of localHits) {
    if (safetyLevelRank(hit.catSafety) > safetyLevelRank(catSafety)) catSafety = hit.catSafety;
    if (safetyLevelRank(hit.dogSafety) > safetyLevelRank(dogSafety)) dogSafety = hit.dogSafety;
  }

  const catUi = safetyToUi(catSafety);
  const dogUi = safetyToUi(dogSafety);
  const activeUi = species === 'dog' ? dogUi : catUi;
  const primaryHit = localHits.sort((a, b) => {
    const ra = safetyLevelRank(species === 'dog' ? a.dogSafety : a.catSafety);
    const rb = safetyLevelRank(species === 'dog' ? b.dogSafety : b.catSafety);
    return rb - ra;
  })[0] || null;

  const interceptedByLocal = Boolean(
    primaryHit && (primaryHit.catSafety === 'toxic' || primaryHit.dogSafety === 'toxic')
  );

  return {
    itemName,
    category: String(aiResult.category || (primaryHit ? primaryHit.category : '食物/植物')),
    detectedIngredients,
    catSafety,
    dogSafety,
    catUi,
    dogUi,
    activeUi,
    reason: primaryHit ? `${primaryHit.reason}${aiResult.reason ? `（视觉初筛：${aiResult.reason}）` : ''}` : String(aiResult.reason || '暂未命中已知高危毒物，但仍请确认零盐零调料零果核。'),
    feedingTip: primaryHit ? primaryHit.firstAid : String(aiResult.feedingTip || '若宠物误食后出现呕吐、流涎、萎靡或异常喘气，请立即带往宠物医院。'),
    interceptedByLocal,
    matchedRules: localHits.map((h) => ({ id: h.id, name: h.name, severity: h.severity, catUi: h.catUi, dogUi: h.dogUi }))
  };
}
