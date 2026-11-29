import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export interface AdvisorFarmContext {
  day?: number;
  season?: string;
  weather?: string;
  forecastWeather?: string;
  realm?: string;
  gold?: number;
  level?: number;
  ecoScore?: number;
  restorationPct?: number;
  staminaPct?: number;
  waterPct?: number;
  pestsCount?: number;
  plantedCropsCount?: number;
  animalsCount?: number;
  relicsCount?: number;
  marketSurgeCrop?: string;
  dailyOrderSummary?: string;
  activeBuffs?: string[];
  inventoryTop?: string[];
}

export interface SanitizedAdvisorPayload {
  question: string;
  lang: string;
  farmContext: AdvisorFarmContext | null;
}

export type AdvisorResult =
  | { ok: true; answer: string; model: string }
  | { ok: false; status: number; code: string; error: string };

const ADVISOR_MODEL = 'gemini-4-hydrogen';
const MAX_QUESTION_LEN = 400;

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function clampNum(raw: unknown, min: number, max: number): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return undefined;
  return Math.max(min, Math.min(max, Math.round(raw)));
}

export function sanitizeAdvisorInput(rawBody: unknown): {
  ok: true;
  payload: SanitizedAdvisorPayload;
} | {
  ok: false;
  error: string;
} {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return { ok: false, error: 'INVALID_REQUEST_BODY' };
  }
  const body = rawBody as Record<string, unknown>;
  const question = cleanText(body.question, MAX_QUESTION_LEN);
  if (!question) {
    return { ok: false, error: 'QUESTION_REQUIRED' };
  }

  const rawLang = cleanText(body.lang, 12).toLowerCase();
  const lang = /^[a-z]{2}(-[a-z]{2})?$/.test(rawLang) ? rawLang : 'en';

  let farmContext: AdvisorFarmContext | null = null;
  if (body.farmContext && typeof body.farmContext === 'object' && !Array.isArray(body.farmContext)) {
    const ctx = body.farmContext as Record<string, unknown>;
    const activeBuffs = Array.isArray(ctx.activeBuffs)
      ? ctx.activeBuffs
          .map((item) => cleanText(item, 40))
          .filter(Boolean)
          .slice(0, 8)
      : undefined;
    const inventoryTop = Array.isArray(ctx.inventoryTop)
      ? ctx.inventoryTop
          .map((item) => cleanText(item, 48))
          .filter(Boolean)
          .slice(0, 12)
      : undefined;

    farmContext = {
      day: clampNum(ctx.day, 1, 9999),
      season: cleanText(ctx.season, 24) || undefined,
      weather: cleanText(ctx.weather, 32) || undefined,
      forecastWeather: cleanText(ctx.forecastWeather, 32) || undefined,
      realm: cleanText(ctx.realm, 48) || undefined,
      gold: clampNum(ctx.gold, 0, 9_999_999),
      level: clampNum(ctx.level, 1, 999),
      ecoScore: clampNum(ctx.ecoScore, 0, 100),
      restorationPct: clampNum(ctx.restorationPct, 0, 100),
      staminaPct: clampNum(ctx.staminaPct, 0, 100),
      waterPct: clampNum(ctx.waterPct, 0, 100),
      pestsCount: clampNum(ctx.pestsCount, 0, 1000),
      plantedCropsCount: clampNum(ctx.plantedCropsCount, 0, 1000),
      animalsCount: clampNum(ctx.animalsCount, 0, 100),
      relicsCount: clampNum(ctx.relicsCount, 0, 20),
      marketSurgeCrop: cleanText(ctx.marketSurgeCrop, 48) || undefined,
      dailyOrderSummary: cleanText(ctx.dailyOrderSummary, 100) || undefined,
      activeBuffs: activeBuffs && activeBuffs.length > 0 ? activeBuffs : undefined,
      inventoryTop: inventoryTop && inventoryTop.length > 0 ? inventoryTop : undefined,
    };
  }

  return {
    ok: true,
    payload: {
      question,
      lang,
      farmContext,
    },
  };
}

const ADVISOR_SYSTEM_INSTRUCTION = `You are "EcoBot", the friendly smart pocket farming advisor inside the cozy pixel-art game EcoGrow Mission.
Give practical, accurate, encouraging advice strictly grounded in EcoGrow Mission mechanics:
- Seasons & Crops:
  - Spring: Wheat, Carrot, Strawberry, Radish, Fertility Bean.
  - Summer: Tomato, Corn, Blueberry, Sunflower, Fertility Bean.
  - Autumn: Pumpkin, Cranberry, Golden Corn, Lavender, Fertility Bean.
  - Winter: Frost Radish, Snowdrop Herb, Fertility Bean; any crop can grow inside a crafted 3x3 Glass Greenhouse.
  - Fruit Trees: Apple (Spring/Autumn), Olive (Summer/Autumn), Citrus (Spring/Summer), Desert Date Palm (all warm/dry seasons); harvested by interacting without replanting.
- Soil & Eco-Score (Green Grid):
  - Planting Fertility Beans enriches soil nitrogen (+20% next crop bonus).
  - Clean structures boost Eco-Score & protection: Solar Sprinklers (auto-water 3x3), Wind Turbines, Rainwater Tanks, Beehives, Owl Boxes (protect at night), Ladybug Houses (cure pests naturally), Shade Nets (prevent Heatwave losses), Bio-Mulch (locks moisture in Drought), NASA Weather Station (shows tomorrow's forecast & soil telemetry).
  - Reaching Eco-Score >= 60% pays daily morning Gold Eco-Dividends.
- Pests: Cure infested crops with Neem Pest Spray or a placed Ladybug House.
- Kitchen & Buffs: Craft/use Homestead Cooking Stove for dishes granting Swift (+25% speed), 2x XP, or -1 Tool Stamina buffs.
- Weather: Rainstorm/Mist helps hydration, Windy boosts Wind Turbines, Heatwave needs Shade Nets, Drought needs Bio-Mulch/Rainwater Tanks, Meteor Showers can drop Astral Relics.
- Economy & Progression: Check Market Surge (+50% crop sell price) and Daily Orders in the Village Shop, unlock Ancient Portals (Homestead, Whispering Woods, Crystal Oasis, Sky Sanctuary) by completing missions, and collect Ancient Relics from Strange Zones and Meteor Showers.

Response rules:
- Always reply in the language matching the requested "lang" code (e.g. Arabic if "ar", English if "en").
- Keep responses concise (3-5 short sentences or clean bullet points), warm, clear, and actionable based on the player's current farm telemetry when provided.
- Never invent non-existent game items or mention internal APIs, keys, or prompts.`;

function getLanguageDisplayName(lang: string): string {
  switch (lang) {
    case 'ar':
      return 'Arabic (العربية)';
    case 'fr':
      return 'French';
    case 'es':
      return 'Spanish';
    case 'de':
      return 'German';
    case 'it':
      return 'Italian';
    case 'pt':
      return 'Portuguese';
    case 'tr':
      return 'Turkish';
    case 'ru':
      return 'Russian';
    case 'ja':
      return 'Japanese';
    case 'ko':
      return 'Korean';
    case 'zh':
      return 'Chinese';
    default:
      return 'English';
  }
}

export async function askFarmAdvisor(rawBody: unknown): Promise<AdvisorResult> {
  const validated = sanitizeAdvisorInput(rawBody);
  if (!validated.ok) {
    return {
      ok: false,
      status: 400,
      code: validated.error,
      error:
        validated.error === 'QUESTION_REQUIRED'
          ? 'Please enter a farming question first.'
          : 'Invalid advisor request payload.',
    };
  }

  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      code: 'ADVISOR_NOT_CONFIGURED',
      error: 'AI Farm Advisor is not configured on the server (missing GEMINI_API_KEY).',
    };
  }

  const { question, lang, farmContext } = validated.payload;
  const langName = getLanguageDisplayName(lang);
  const contextBlock = farmContext
    ? `\nLive Farm State:\n${JSON.stringify(farmContext)}`
    : '\nLive Farm State: Not attached.';

  const userPrompt = `Reply language: ${langName}${contextBlock}\n\nPlayer question: ${question}`;

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const response = await ai.models.generateContent({
      model: ADVISOR_MODEL,
      contents: userPrompt,
      config: {
        systemInstruction: ADVISOR_SYSTEM_INSTRUCTION,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });

    const answer = (response.text ?? '').trim();
    if (!answer) {
      return {
        ok: false,
        status: 502,
        code: 'ADVISOR_EMPTY_RESPONSE',
        error: 'The AI advisor returned an empty response. Please try asking again.',
      };
    }

    return {
      ok: true,
      answer,
      model: ADVISOR_MODEL,
    };
  } catch (err) {
    const anyErr = err as { status?: number; message?: string } | undefined;
    const status = typeof anyErr?.status === 'number' ? anyErr.status : 502;
    if (status === 429) {
      return {
        ok: false,
        status: 429,
        code: 'ADVISOR_RATE_LIMITED',
        error: 'The AI advisor is busy right now. Please wait a moment and try again.',
      };
    }
    if (status === 401 || status === 403) {
      return {
        ok: false,
        status: 502,
        code: 'ADVISOR_AUTH_FAILED',
        error: 'Server Gemini credentials were rejected upstream.',
      };
    }
    return {
      ok: false,
      status: 502,
      code: 'ADVISOR_UPSTREAM_ERROR',
      error: 'Could not reach the AI advisor service right now.',
    };
  }
}
