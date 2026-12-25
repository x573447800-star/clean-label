// 清配料 · 前后端共享视觉大模型协议客户端与文本营养提取器（零密钥、支持浏览器 CORS 直连）

export const PROVIDER_PRESETS = {
  siliconflow: {
    id: 'siliconflow',
    name: '硅基流动 SiliconFlow（国内 4G/5G 直连 · 注册送额度）',
    protocol: 'openai',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen2.5-VL-72B-Instruct',
    signupHint: '国内手机号注册 siliconflow.cn 即可领免费体验额度，超市 4G/5G 免梯子直连。'
  },
  dashscope: {
    id: 'dashscope',
    name: '阿里云百炼 · 通义千问 VL（国内直连 · 新人免费额度）',
    protocol: 'openai',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-vl-plus',
    signupHint: '登录阿里云百炼平台创建 API Key，中文配料表与中餐菜品识别极准，国内直连。'
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini（海外免费层额度高）',
    protocol: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
    signupHint: '前往 aistudio.google.com 免费生成 Key，识图速度快、结构化极稳。'
  },
  openai: {
    id: 'openai',
    name: '自定义 OpenAI 兼容接口（豆包/中转站/OpenAI）',
    protocol: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    signupHint: '支持任意兼容 OpenAI Chat Completions 视觉协议的接口地址与模型名。'
  }
};

export const VISION_EXTRACTION_PROMPT = `你是一位严谨的中国注册营养师与食品标签审查专家。请仔细阅读用户拍摄的零食/食品包装图片（可能包含配料表、营养成分表和正面卖点），严格按以下 JSON 格式提取客观信息，不要输出任何额外说明或 Markdown 代码块：
{
  "productName": "从包装识别出的商品名称，若看不清则根据配料猜测如'疑似夹心饼干'",
  "frontClaim": "包装正面可见的宣传卖点（如'0蔗糖'、'高钙'、'0反式脂肪'），没有则为空字符串",
  "servingSizeG": 100,
  "ingredientsText": "按原顺序完整逐字抄录配料表文字，用中文顿号分隔",
  "nutritionPer100": {
    "energyKj": 0,
    "proteinG": null,
    "fatG": null,
    "saturatedFatG": null,
    "transFatG": null,
    "carbG": null,
    "sugarG": null,
    "sodiumMg": null
  },
  "aiSummary": "一句直白犀利的大白话点评（不超过45字）",
  "swapSuggestions": ["具体的清洁配料替代建议1", "替代建议2"]
}
规则：
1. 若图片里能量单位是千卡/大卡(kcal)，请乘以 4.184 换算成千焦(energyKj)填入；若本身是千焦(kJ)则直接填数字。
2. 所有营养素按每 100g 或每 100mL 换算；若表头是每份(如每份30g)，请按比例折算到每100g，并把每份克数填入 servingSizeG。
3. 图中未出现或看不清的营养素填 null（明确印着 0 才填 0），严禁胡编配料。`;

export const MEAL_VISION_PROMPT = `你是一位资深中国注册营养师与热量估算专家。请仔细查看用户拍摄的一顿正餐/外卖照片，把盘中或桌上的每一道可见食物逐项拆开，严格按以下 JSON 格式返回，不要输出任何额外解释或 Markdown 代码块：
{
  "name": "这顿饭的简洁总称，如'外卖黄焖鸡米饭'或'鸡胸肉轻食沙拉碗'",
  "defaultOil": "light | normal | heavy（清淡少油/家常正常/外卖重油，按画面油光与做法诚实判断）",
  "items": [
    {
      "name": "具体菜品或主食名称",
      "grams": 180,
      "kcal": 210,
      "proteinG": 5.0,
      "fatG": 1.0,
      "carbG": 45.0,
      "oily": false
    }
  ],
  "tips": ["针对这顿饭最实用的一条控卡或吃法建议", "下一餐饮食补救建议"]
}
规则：
1. items 必须把主食、肉蛋蛋白、蔬菜配菜分开列出，不要全糊成一行。
2. 炒菜、煎炸、红烧、重酱浇头 oily 设为 true；米饭、水煮蛋、清烫蔬菜、无糖饮品 oily 设为 false。
3. 热量与克数按图片中真实可见份量客观估算，kcal 应与 proteinG*4 + carbG*4 + fatG*9 基本一致。`;

export function extractJsonObject(rawText) {
  const cleaned = String(rawText || '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error('视觉模型返回格式异常，未能解析为 JSON');
    }
    return JSON.parse(match[0]);
  }
}

export function parseNutritionFromText(rawText = '') {
  const text = String(rawText || '');
  const pick = (regex) => {
    const m = text.match(regex);
    return m ? Number(m[1]) : null;
  };
  const energyKj = pick(/能量[^\d]{0,8}(\d+(?:\.\d+)?)\s*(?:千焦|kJ)/i);
  const energyKcal = pick(/能量[^\d]{0,8}(\d+(?:\.\d+)?)\s*(?:大卡|千卡|kcal)/i);
  return {
    energyKj: energyKj !== null ? energyKj : (energyKcal !== null ? Math.round(energyKcal * 4.184) : 0),
    proteinG: pick(/蛋白质[^\d]{0,8}(\d+(?:\.\d+)?)\s*(?:克|g)/i),
    fatG: pick(/(?:^|[^\u4e00-\u9fa5])脂肪[^\d]{0,8}(\d+(?:\.\d+)?)\s*(?:克|g)/i),
    transFatG: pick(/反式脂肪(?:酸)?[^\d]{0,8}(\d+(?:\.\d+)?)\s*(?:克|g)/i),
    carbG: pick(/碳水化合物[^\d]{0,8}(\d+(?:\.\d+)?)\s*(?:克|g)/i),
    sugarG: pick(/(?:总糖|糖)[^\d]{0,8}(\d+(?:\.\d+)?)\s*(?:克|g)/i),
    sodiumMg: pick(/钠[^\d]{0,8}(\d+(?:\.\d+)?)\s*(?:毫克|mg)/i)
  };
}

/**
 * 统一视觉模型调用函数（同时支持 Node 后端代理与浏览器 CORS 直连）
 */
export async function callVisionModel({ imageDataUrl, providerId, apiKey, baseUrl, model, prompt = VISION_EXTRACTION_PROMPT }) {
  const preset = PROVIDER_PRESETS[providerId] || PROVIDER_PRESETS.siliconflow;
  const finalBaseUrl = (baseUrl || preset.baseUrl).replace(/\/+$/, '');
  const finalModel = model || preset.defaultModel;

  const dataMatch = String(imageDataUrl || '').match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!dataMatch) {
    throw new Error('无效的图片数据格式，请重新拍照或选择图片');
  }
  const mimeType = dataMatch[1];
  const base64Data = dataMatch[2];

  if (preset.protocol === 'gemini') {
    const endpoint = `${finalBaseUrl}/models/${encodeURIComponent(finalModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { inlineData: { mimeType, data: base64Data } }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Gemini 接口返回 ${response.status}：${errText.slice(0, 160)}`);
    }
    const json = await response.json();
    const content = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    return extractJsonObject(content);
  }

  // OpenAI 兼容多模态协议（硅基流动 / 通义千问 VL / 豆包 / OpenAI）
  const endpoint = `${finalBaseUrl}/chat/completions`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: finalModel,
      temperature: 0.1,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: imageDataUrl } }
          ]
        }
      ]
    })
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`视觉接口返回 ${response.status}：${errText.slice(0, 160)}`);
  }
  const json = await response.json();
  const content = json?.choices?.[0]?.message?.content;
  return extractJsonObject(content);
}
