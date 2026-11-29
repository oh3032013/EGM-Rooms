import type { FarmerHatId, FarmerOutfitId, FarmerStyle, ItemId, RealmId, Season, WeatherType } from './types';

export interface FarmerOutfitDef {
  id: FarmerOutfitId;
  shirt: string;
  overalls: string;
  accent: string;
  label: { ar: string; en: string };
}

export const FARMER_OUTFITS: FarmerOutfitDef[] = [
  {
    id: 'emerald',
    shirt: '#4ea84f',
    overalls: '#3b648f',
    accent: '#86efac',
    label: { ar: 'حارس الطبيعة', en: 'Emerald Ranger' },
  },
  {
    id: 'berry',
    shirt: '#e11d48',
    overalls: '#4c1d95',
    accent: '#fda4af',
    label: { ar: 'توت الصيف', en: 'Summer Berry' },
  },
  {
    id: 'sky',
    shirt: '#0284c7',
    overalls: '#1e3a8a',
    accent: '#7dd3fc',
    label: { ar: 'مستكشف السماء', en: 'Sky Explorer' },
  },
  {
    id: 'gold',
    shirt: '#d97706',
    overalls: '#78350f',
    accent: '#fde047',
    label: { ar: 'حصاد الشمس', en: 'Solar Gold' },
  },
  {
    id: 'midnight',
    shirt: '#7c3aed',
    overalls: '#1e293b',
    accent: '#c4b5fd',
    label: { ar: 'نجم الليل', en: 'Starlight' },
  },
];

export interface FarmerHatDef {
  id: FarmerHatId;
  label: { ar: string; en: string };
}

export const FARMER_HATS: FarmerHatDef[] = [
  { id: 'straw', label: { ar: 'قبعة القش', en: 'Straw Hat' } },
  { id: 'cap', label: { ar: 'كاب رياضي', en: 'Explorer Cap' } },
  { id: 'wizard', label: { ar: 'قبعة النجوم', en: 'Star Wizard' } },
  { id: 'crown', label: { ar: 'تاج الحصاد', en: 'Harvest Crown' } },
  { id: 'none', label: { ar: 'بدون قبعة', en: 'No Hat' } },
];

export const DEFAULT_FARMER_STYLE: FarmerStyle = {
  outfit: 'emerald',
  hat: 'straw',
};

const FARMER_STYLE_STORAGE_KEY = 'ecogrow_farmer_style_v1';

export function isValidFarmerOutfit(val: unknown): val is FarmerOutfitId {
  return FARMER_OUTFITS.some((o) => o.id === val);
}

export function isValidFarmerHat(val: unknown): val is FarmerHatId {
  return FARMER_HATS.some((h) => h.id === val);
}

export function normalizeFarmerStyle(raw: unknown): FarmerStyle {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_FARMER_STYLE };
  const rec = raw as Record<string, unknown>;
  return {
    outfit: isValidFarmerOutfit(rec.outfit) ? rec.outfit : DEFAULT_FARMER_STYLE.outfit,
    hat: isValidFarmerHat(rec.hat) ? rec.hat : DEFAULT_FARMER_STYLE.hat,
  };
}

export function loadSavedFarmerStyle(): FarmerStyle {
  if (typeof window === 'undefined') return { ...DEFAULT_FARMER_STYLE };
  try {
    const raw = window.localStorage.getItem(FARMER_STYLE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_FARMER_STYLE };
    return normalizeFarmerStyle(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_FARMER_STYLE };
  }
}

export function saveFarmerStyle(style: FarmerStyle): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FARMER_STYLE_STORAGE_KEY, JSON.stringify(normalizeFarmerStyle(style)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getFarmerOutfitColors(style?: FarmerStyle): FarmerOutfitDef {
  const target = style?.outfit ?? DEFAULT_FARMER_STYLE.outfit;
  return FARMER_OUTFITS.find((o) => o.id === target) ?? FARMER_OUTFITS[0];
}

export function sanitizePetName(raw: string): string {
  const cleaned = String(raw ?? '')
    .replace(/[<>"'`\\/\x00-\x1F\x7F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.slice(0, 14);
}

export const PET_NAME_PRESETS: {
  dog: { ar: string[]; en: string[] };
  cat: { ar: string[]; en: string[] };
} = {
  dog: {
    ar: ['بندق', 'رعد', 'صديق', 'بسكويت'],
    en: ['Rocky', 'Buddy', 'Dash', 'Biscuit'],
  },
  cat: {
    ar: ['سمسم', 'قمر', 'مشمش', 'نجمة'],
    en: ['Pixel', 'Sunny', 'Mochi', 'Sprout'],
  },
};

export interface LuckyWheelRewardDef {
  id: string;
  color: string;
  gold?: number;
  stamina?: number;
  item?: { id: ItemId; qty: number };
  label: { ar: string; en: string };
}

export const LUCKY_WHEEL_REWARDS: LuckyWheelRewardDef[] = [
  {
    id: 'gold_45',
    color: '#eab308',
    gold: 45,
    label: { ar: '+45 ذهب', en: '+45 Gold' },
  },
  {
    id: 'fertilizer_2',
    color: '#22c55e',
    item: { id: 'fertilizer', qty: 2 },
    label: { ar: 'سماد فوري ×2', en: '2× Fertilizer' },
  },
  {
    id: 'lavender_2',
    color: '#a855f7',
    item: { id: 'lavender_seed', qty: 2 },
    label: { ar: 'بذور خزامى ×2', en: '2× Lavender' },
  },
  {
    id: 'tea_stamina',
    color: '#06b6d4',
    stamina: 40,
    item: { id: 'herbal_tea', qty: 1 },
    label: { ar: 'شاي + طاقة', en: 'Tea + Stamina' },
  },
  {
    id: 'gold_85',
    color: '#f97316',
    gold: 85,
    label: { ar: '+85 ذهب!', en: '+85 Gold!' },
  },
  {
    id: 'koi_jackpot',
    color: '#ec4899',
    item: { id: 'golden_koi', qty: 1 },
    label: { ar: 'كوي ذهبية!', en: 'Golden Koi!' },
  },
];

export interface EcoQuizQuestion {
  id: string;
  question: { ar: string; en: string };
  choices: { ar: string[]; en: string[] };
  correctIndex: number;
  fact: { ar: string; en: string };
}

export const ECO_QUIZ_QUESTIONS: EcoQuizQuestion[] = [
  {
    id: 'bees_pollination',
    question: {
      ar: 'لماذا يُعد النحل بطلاً خارقاً للمزارعين؟',
      en: 'Why are honeybees real-life farming superheroes?',
    },
    choices: {
      ar: ['يلقّح الأزهار ليزيد المحصول', 'يحفر الآبار العميقة', 'يجلب العواصف الرعدية'],
      en: ['They pollinate flowers to boost harvests', 'They dig deep stone wells', 'They summon rainstorms'],
    },
    correctIndex: 0,
    fact: {
      ar: 'النحل ينقل حبوب اللقاح بين الأزهار مما يضاعف جودة وكمية الثمار!',
      en: 'Bees carry pollen between blossoms, boosting fruit and crop yields!',
    },
  },
  {
    id: 'crop_rotation',
    question: {
      ar: 'ماذا تفعل بقوليات الخصوبة (مثل الفول) للتربة؟',
      en: 'How do nitrogen-fixing beans help farm soil?',
    },
    choices: {
      ar: ['تُغني التربة بالنيتروجين للزرعة التالية', 'تجفف التربة تماماً', 'تجذب الخنازير البرية'],
      en: ['Enrich soil nitrogen for the next crop', 'Dry out the soil completely', 'Attract wild boars'],
    },
    correctIndex: 0,
    fact: {
      ar: 'تدوير المحاصيل مع الفول يعيد خصوبة التربة بشكل طبيعي ويزيد المحصول التالي +20%!',
      en: 'Rotating beans restores soil nutrients naturally and boosts the next harvest by +20%!',
    },
  },
  {
    id: 'drip_irrigation',
    question: {
      ar: 'ما أفضل طريقة لريّ صف كامل مع توفير الماء في الأيام الحارة؟',
      en: 'What is the smartest way to water a whole crop row while saving water?',
    },
    choices: {
      ar: ['الري بالتنقيط عند الجذور', 'سكب دلو ضخم في الهواء', 'السقي وقت الظهر تحت الشمس الحارقة'],
      en: ['Drip irrigation right at the roots', 'Splashing buckets into the air', 'Watering at scorching noon'],
    },
    correctIndex: 0,
    fact: {
      ar: 'الري بالتنقيط يوصل الماء مباشرة لجذور النبات ويقلل التبخر لأكثر من النصف!',
      en: 'Drip irrigation delivers water straight to roots, cutting evaporation in half!',
    },
  },
  {
    id: 'nasa_smap',
    question: {
      ar: 'ماذا يقيس قمر ناسا SMAP لمساعدة المزارعين حول العالم؟',
      en: 'What does NASA’s SMAP satellite measure to help farmers?',
    },
    choices: {
      ar: ['رطوبة التربة من الفضاء', 'عدد الدجاج في الحظيرة', 'سرعة نمو الفطر السحري'],
      en: ['Soil moisture from space', 'Chickens inside barns', 'Magic mushroom speed'],
    },
    correctIndex: 0,
    fact: {
      ar: 'قمر SMAP يرصد رطوبة التربة عالمياً للتنبؤ بالجفاف وتنظيم الزراعة!',
      en: 'NASA’s SMAP tracks global topsoil moisture to predict droughts and guide farming!',
    },
  },
  {
    id: 'bio_mulch',
    question: {
      ar: 'كيف يحمي المهاد الحيوي (Mulch) التربة أثناء الجفاف؟',
      en: 'How does organic mulch protect soil during dry days?',
    },
    choices: {
      ar: ['يحفظ الرطوبة ويغطي التربة من الشمس', 'يجلب الثلوج في الصيف', 'يحوّل القمح إلى صخور'],
      en: ['Locks in moisture and shades the soil', 'Creates snowstorms in summer', 'Turns wheat into rocks'],
    },
    correctIndex: 0,
    fact: {
      ar: 'تغطية التربة بالقش والأوراق تحافظ على برودة الجذور ورطوبة التربة لأيام!',
      en: 'Mulch blankets the soil to keep roots cool and hold moisture for days!',
    },
  },
  {
    id: 'greenhouse',
    question: {
      ar: 'لماذا تنمو المحاصيل داخل الصوبة الزجاجية حتى في الشتاء؟',
      en: 'Why can crops still thrive inside a Glass Greenhouse in Winter?',
    },
    choices: {
      ar: ['تحبس دفء الشمس وتحمي من الصقيع', 'تطفئ الشمس نهائياً', 'تمنع دخول الهواء والضوء'],
      en: ['It traps solar warmth & blocks frost', 'It turns off sunlight', 'It blocks all light out'],
    },
    correctIndex: 0,
    fact: {
      ar: 'الصوبة الزجاجية تسمح بدخول ضوء الشمس وتحتفظ بالدفء داخلها طوال اليوم!',
      en: 'Greenhouses let sunlight in while trapping cozy warmth inside against frost!',
    },
  },
  {
    id: 'rainwater',
    question: {
      ar: 'ما الفائدة الكبرى من خزان حصاد مياه الأمطار أثناء العواصف؟',
      en: 'Why capture rainwater in a Rain Tank during storms?',
    },
    choices: {
      ar: ['تخزين مياه مجانية نظيفة لأيام الجفاف', 'إغراق المزرعة بالماء', 'تغيير لون الغيوم'],
      en: ['Saves free fresh water for dry days', 'Floods the whole farm', 'Changes cloud colors'],
    },
    correctIndex: 0,
    fact: {
      ar: 'مياه الأمطار المخزنة خالية من الأملاح الزائدة وتُنقذ المحاصيل وقت الجفاف!',
      en: 'Stored rainwater gives plants salt-free hydration whenever drought strikes!',
    },
  },
  {
    id: 'owl_guardian',
    question: {
      ar: 'كيف تساعد البومة المزرعة في الطبيعة الحقيقية؟',
      en: 'How do barn owls help real farms at night?',
    },
    choices: {
      ar: ['تحرس الحقول من القوارض والآفات ليلاً', 'تأكل كل المحاصيل صباحاً', 'تحفر السياج الخشبي'],
      en: ['They guard fields from night pests', 'They eat all ripe crops', 'They chew wooden fences'],
    },
    correctIndex: 0,
    fact: {
      ar: 'تركيب عش للبومة في المزارع طريقة صديقة للبيئة لحماية المحاصيل بدون مبيدات!',
      en: 'Owl boxes are an eco-friendly way farmers protect crops without harsh chemicals!',
    },
  },
];

export function getDailyQuizForDay(day: number): { index: number; question: EcoQuizQuestion } {
  const index = Math.abs(Math.floor(day) - 1) % ECO_QUIZ_QUESTIONS.length;
  return { index, question: ECO_QUIZ_QUESTIONS[index] };
}

export interface HowToPlayStep {
  num: string;
  emoji: string;
  title: { ar: string; en: string };
  desc: { ar: string; en: string };
}

export const HOW_TO_PLAY_CARDS: HowToPlayStep[] = [
  {
    num: '1',
    emoji: '🌱',
    title: { ar: 'احرث، ازرع واسقِ', en: 'Till, Plant & Water' },
    desc: {
      ar: 'استخدم المجرفة (1) لتجهيز الأرض، ثم ازرع البذور واسقِها بالمرش (2) كل يوم!',
      en: 'Use the Hoe (1) to till grass, plant seeds from your hotbar, and water daily with Can (2)!',
    },
  },
  {
    num: '2',
    emoji: '⚡',
    title: { ar: 'اندفاع سريع وكنوز ليلية', en: 'Wind-Dash & Night Glow' },
    desc: {
      ar: 'اضغط Y للاندفاع السريع، اصطد اليراعات المضيئة ليلاً، وافتح صندوق الكنز اليومي بـ [E]!',
      en: 'Press Y to Wind-Dash! Catch glowing night fireflies and crack open the daily Mystery Chest with [E].',
    },
  },
  {
    num: '3',
    emoji: '🐾',
    title: { ar: 'حيوانات وأجهزة ذكية', en: 'Pets & Smart Gear' },
    desc: {
      ar: 'اشترِ دجاجاً وبقرة وكلب حراسة وقطاً، وضع مرشات شمسية وخلايا نحل لمضاعفة أرباحك!',
      en: 'Adopt chickens, cows, sheep, dog & cat! Craft sprinklers and beehives to automate & double harvests.',
    },
  },
  {
    num: '4',
    emoji: '🌌',
    title: { ar: 'افتح العوالم الأربعة', en: 'Unlock All 4 Realms' },
    desc: {
      ar: 'أتمم المهام لفتح البوابات، زُر القرى وتحدث مع الحكماء، واكشف أسرار المناطق الغريبة!',
      en: 'Complete missions to unlock Ancient Portals, visit Village Elders, and solve Strange Zones!',
    },
  },
];

export function captureFarmSnapshot(
  sourceCanvas: HTMLCanvasElement | null,
  meta: {
    day: number;
    seasonLabel: string;
    realmLabel: string;
    restorationPct: number;
    lang: 'ar' | 'en';
  }
): boolean {
  if (!sourceCanvas || typeof document === 'undefined') return false;
  try {
    const pad = 20;
    const footerH = 62;
    const out = document.createElement('canvas');
    out.width = sourceCanvas.width + pad * 2;
    out.height = sourceCanvas.height + pad * 2 + footerH;
    const ctx = out.getContext('2d');
    if (!ctx) return false;

    // Warm Polaroid / wooden scrapbook frame
    ctx.fillStyle = '#fdf3dc';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.strokeStyle = '#8b5e34';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, out.width - 6, out.height - 6);

    ctx.drawImage(sourceCanvas, pad, pad);
    ctx.strokeStyle = '#3d2817';
    ctx.lineWidth = 3;
    ctx.strokeRect(pad, pad, sourceCanvas.width, sourceCanvas.height);

    ctx.fillStyle = '#2c1e14';
    ctx.font = 'bold 20px "Pixelify Sans", "Cairo", sans-serif';
    ctx.textBaseline = 'middle';
    const titleText =
      meta.lang === 'ar'
        ? `EcoGrow Mission · ${meta.realmLabel}`
        : `EcoGrow Mission · ${meta.realmLabel}`;
    const subText =
      meta.lang === 'ar'
        ? `اليوم ${meta.day} (${meta.seasonLabel}) · استصلاح ${Math.round(meta.restorationPct)}%`
        : `Day ${meta.day} (${meta.seasonLabel}) · ${Math.round(meta.restorationPct)}% Restored`;

    ctx.textAlign = 'left';
    ctx.fillText(titleText, pad + 6, sourceCanvas.height + pad + 24);
    ctx.fillStyle = '#694d36';
    ctx.font = '600 15px "Plus Jakarta Sans", "Cairo", sans-serif';
    ctx.fillText(subText, pad + 6, sourceCanvas.height + pad + 48);

    const dataUrl = out.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `ecogrow-day-${meta.day}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

export interface ScrapbookPhoto {
  id: string;
  createdAtMs: number;
  day: number;
  seasonLabel: string;
  weatherLabel: string;
  realmLabel: string;
  restorationPct: number;
  ecoScore: number;
  caption: string;
  dataUrl: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const SCRAPBOOK_STORAGE_KEY = 'ecogrow_scrapbook_photos_v1';
export const MAX_SCRAPBOOK_PHOTOS = 12;
const MAX_CAPTION_LEN = 72;
const MAX_DATA_URL_LEN = 320_000;

export function sanitizePhotoCaption(raw: string): string {
  return String(raw ?? '')
    .replace(/[<>"'`\\/\x00-\x1F\x7F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_CAPTION_LEN);
}

export function isSafeImageDataUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  if (url.length < 30 || url.length > MAX_DATA_URL_LEN) return false;
  return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(url);
}

function normalizeScrapbookEntry(raw: unknown): ScrapbookPhoto | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || !r.id || r.id.length > 64) return null;
  if (!isSafeImageDataUrl(r.dataUrl)) return null;
  const day = typeof r.day === 'number' && Number.isFinite(r.day) && r.day >= 1 ? Math.floor(r.day) : 1;
  const createdAtMs =
    typeof r.createdAtMs === 'number' && Number.isFinite(r.createdAtMs) && r.createdAtMs > 0
      ? Math.floor(r.createdAtMs)
      : Date.now();
  return {
    id: r.id,
    createdAtMs,
    day,
    seasonLabel: sanitizePhotoCaption(String(r.seasonLabel ?? 'Spring')).slice(0, 28) || 'Spring',
    weatherLabel: sanitizePhotoCaption(String(r.weatherLabel ?? 'Sunny')).slice(0, 28) || 'Sunny',
    realmLabel: sanitizePhotoCaption(String(r.realmLabel ?? 'Homestead')).slice(0, 40) || 'Homestead',
    restorationPct:
      typeof r.restorationPct === 'number' && Number.isFinite(r.restorationPct)
        ? Math.max(0, Math.min(100, Math.round(r.restorationPct)))
        : 0,
    ecoScore:
      typeof r.ecoScore === 'number' && Number.isFinite(r.ecoScore)
        ? Math.max(0, Math.min(100, Math.round(r.ecoScore)))
        : 0,
    caption: sanitizePhotoCaption(String(r.caption ?? '')),
    dataUrl: r.dataUrl,
  };
}

function resolveStorage(customStorage?: StorageLike | null): StorageLike | null {
  if (customStorage) return customStorage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadScrapbookPhotos(customStorage?: StorageLike | null): ScrapbookPhoto[] {
  const store = resolveStorage(customStorage);
  if (!store) return [];
  try {
    const raw = store.getItem(SCRAPBOOK_STORAGE_KEY);
    if (!raw || raw.length > 4_000_000) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const clean: ScrapbookPhoto[] = [];
    for (const entry of parsed) {
      const normalized = normalizeScrapbookEntry(entry);
      if (normalized) clean.push(normalized);
      if (clean.length >= MAX_SCRAPBOOK_PHOTOS) break;
    }
    return clean;
  } catch {
    return [];
  }
}

export function saveScrapbookPhotos(
  photos: ScrapbookPhoto[],
  customStorage?: StorageLike | null
): ScrapbookPhoto[] {
  const capped = photos
    .map((p) => normalizeScrapbookEntry(p))
    .filter((p): p is ScrapbookPhoto => Boolean(p))
    .slice(0, MAX_SCRAPBOOK_PHOTOS);

  const store = resolveStorage(customStorage);
  if (!store) return capped;

  let working = [...capped];
  while (working.length >= 0) {
    try {
      store.setItem(SCRAPBOOK_STORAGE_KEY, JSON.stringify(working));
      return working;
    } catch {
      if (working.length === 0) break;
      working = working.slice(0, working.length - 1);
    }
  }
  return working;
}

export function addScrapbookPhotoToAlbum(
  existing: ScrapbookPhoto[],
  photo: ScrapbookPhoto,
  customStorage?: StorageLike | null
): ScrapbookPhoto[] {
  const normalized = normalizeScrapbookEntry(photo);
  if (!normalized) return existing;
  const next = [normalized, ...existing.filter((p) => p.id !== normalized.id)].slice(
    0,
    MAX_SCRAPBOOK_PHOTOS
  );
  return saveScrapbookPhotos(next, customStorage);
}

export function deleteScrapbookPhotoFromAlbum(
  existing: ScrapbookPhoto[],
  id: string,
  customStorage?: StorageLike | null
): ScrapbookPhoto[] {
  const next = existing.filter((p) => p.id !== id);
  return saveScrapbookPhotos(next, customStorage);
}

export function updateScrapbookPhotoCaptionInAlbum(
  existing: ScrapbookPhoto[],
  id: string,
  caption: string,
  customStorage?: StorageLike | null
): ScrapbookPhoto[] {
  const cleanCaption = sanitizePhotoCaption(caption);
  const next = existing.map((p) => (p.id === id ? { ...p, caption: cleanCaption } : p));
  return saveScrapbookPhotos(next, customStorage);
}

export function captureScrapbookPhoto(
  sourceCanvas: HTMLCanvasElement | null,
  meta: {
    day: number;
    seasonLabel: string;
    weatherLabel: string;
    realmLabel: string;
    restorationPct: number;
    ecoScore: number;
    lang: 'ar' | 'en';
    caption?: string;
  }
): ScrapbookPhoto | null {
  if (!sourceCanvas || typeof document === 'undefined') return null;
  try {
    const srcW = Math.max(1, sourceCanvas.width);
    const srcH = Math.max(1, sourceCanvas.height);
    const targetInnerW = Math.min(540, srcW);
    const targetInnerH = Math.max(180, Math.round((targetInnerW * srcH) / srcW));
    const pad = 16;
    const footerH = 54;

    const out = document.createElement('canvas');
    out.width = targetInnerW + pad * 2;
    out.height = targetInnerH + pad * 2 + footerH;
    const ctx = out.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#fdf3dc';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.strokeStyle = '#8b5e34';
    ctx.lineWidth = 5;
    ctx.strokeRect(2.5, 2.5, out.width - 5, out.height - 5);

    ctx.drawImage(sourceCanvas, pad, pad, targetInnerW, targetInnerH);
    ctx.strokeStyle = '#3d2817';
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, targetInnerW, targetInnerH);

    ctx.fillStyle = '#2c1e14';
    ctx.font = 'bold 16px "Pixelify Sans", "Cairo", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const titleText = `EcoGrow · ${sanitizePhotoCaption(meta.realmLabel)}`;
    const subText =
      meta.lang === 'ar'
        ? `اليوم ${meta.day} (${meta.seasonLabel}) · ${meta.weatherLabel} · استصلاح ${Math.round(meta.restorationPct)}%`
        : `Day ${meta.day} (${meta.seasonLabel}) · ${meta.weatherLabel} · ${Math.round(meta.restorationPct)}% Restored`;

    ctx.fillText(titleText, pad + 4, targetInnerH + pad + 20);
    ctx.fillStyle = '#694d36';
    ctx.font = '600 12px "Plus Jakarta Sans", "Cairo", sans-serif';
    ctx.fillText(subText, pad + 4, targetInnerH + pad + 40);

    let dataUrl = out.toDataURL('image/jpeg', 0.84);
    if (!isSafeImageDataUrl(dataUrl)) {
      dataUrl = out.toDataURL('image/png');
    }
    if (!isSafeImageDataUrl(dataUrl)) {
      return null;
    }

    return {
      id: `snap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAtMs: Date.now(),
      day: Math.max(1, Math.floor(meta.day)),
      seasonLabel: sanitizePhotoCaption(meta.seasonLabel) || 'Spring',
      weatherLabel: sanitizePhotoCaption(meta.weatherLabel) || 'Sunny',
      realmLabel: sanitizePhotoCaption(meta.realmLabel) || 'Homestead',
      restorationPct: Math.max(0, Math.min(100, Math.round(meta.restorationPct))),
      ecoScore: Math.max(0, Math.min(100, Math.round(meta.ecoScore))),
      caption: sanitizePhotoCaption(meta.caption ?? ''),
      dataUrl,
    };
  } catch {
    return null;
  }
}

export function downloadScrapbookPhoto(photo: ScrapbookPhoto): boolean {
  if (typeof document === 'undefined' || !isSafeImageDataUrl(photo.dataUrl)) return false;
  try {
    const ext = photo.dataUrl.startsWith('data:image/jpeg') ? 'jpg' : 'png';
    const a = document.createElement('a');
    a.href = photo.dataUrl;
    a.download = `ecogrow-day-${photo.day}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

export type VillagerId = 'maya' | 'merchant' | 'omar' | 'lyra' | 'tariq' | 'orion';
export type VillagerCallStatus = 'ringing' | 'active' | 'answered' | 'missed';
export type VillagerCallTopic = 'welcome' | 'weather' | 'pests' | 'market' | 'elder' | 'eco';

export interface VillagerProfile {
  id: VillagerId;
  avatarEmoji: string;
  colorHex: string;
  ringHex: string;
  unlockedRealm: RealmId;
  name: { ar: string; en: string };
  role: { ar: string; en: string };
}

export interface VillagerCallReward {
  kind: 'gold' | 'stamina';
  amount: number;
}

export interface VillagerCallEntry {
  id: string;
  villagerId: VillagerId;
  status: VillagerCallStatus;
  day: number;
  timeLabel: string;
  createdAtMs: number;
  topic: VillagerCallTopic;
  message: { ar: string; en: string };
  replyOption: { ar: string; en: string };
  replyAck: { ar: string; en: string };
  replied?: boolean;
  reward?: VillagerCallReward;
  rewardClaimed?: boolean;
}

export const VILLAGER_ORDER: VillagerId[] = ['maya', 'merchant', 'omar', 'lyra', 'tariq', 'orion'];

export const VILLAGER_PROFILES: Record<VillagerId, VillagerProfile> = {
  maya: {
    id: 'maya',
    avatarEmoji: '🌿',
    colorHex: '#15803d',
    ringHex: '#4ade80',
    unlockedRealm: 'homestead',
    name: { ar: 'مايا البستانية', en: 'Maya the Botanist' },
    role: { ar: 'خبيرة البذور والبيئة · وادي الأمل', en: 'Seed Botanist · Willowvale' },
  },
  merchant: {
    id: 'merchant',
    avatarEmoji: '🛒',
    colorHex: '#b45309',
    ringHex: '#fbbf24',
    unlockedRealm: 'homestead',
    name: { ar: 'تاجر الوادي', en: 'Valley Merchant' },
    role: { ar: 'سوق القرية وطلبات الحصاد', en: 'Willowvale Market Outpost' },
  },
  omar: {
    id: 'omar',
    avatarEmoji: '🥖',
    colorHex: '#c2410c',
    ringHex: '#fdba74',
    unlockedRealm: 'homestead',
    name: { ar: 'الشيف عمر', en: 'Chef Omar' },
    role: { ar: 'مخبز ومطبخ القرية الدافئ', en: 'Village Hearth & Bakery' },
  },
  lyra: {
    id: 'lyra',
    avatarEmoji: '🦊',
    colorHex: '#047857',
    ringHex: '#6ee7b7',
    unlockedRealm: 'whispering_woods',
    name: { ar: 'الحكيمة ليرا', en: 'Elder Lyra' },
    role: { ar: 'حارسة جذور الغابة الهامسة', en: 'Keeper of Woodland Roots' },
  },
  tariq: {
    id: 'tariq',
    avatarEmoji: '💧',
    colorHex: '#0369a1',
    ringHex: '#7dd3fc',
    unlockedRealm: 'crystal_oasis',
    name: { ar: 'الحكيم طارق', en: 'Water-Sage Tariq' },
    role: { ar: 'مرشد واحة الكريستال', en: 'Oasis Caravan Sage' },
  },
  orion: {
    id: 'orion',
    avatarEmoji: '✨',
    colorHex: '#6d28d9',
    ringHex: '#c4b5fd',
    unlockedRealm: 'sky_sanctuary',
    name: { ar: 'حارس النجوم أوريون', en: 'Star-Keeper Orion' },
    role: { ar: 'قلعة السحاب الفلكية', en: 'Cloudweaver Citadel Keeper' },
  },
};

export interface CreateIncomingCallContext {
  day: number;
  season: Season;
  weather: WeatherType;
  activeRealm?: RealmId;
  unlockedRealms?: RealmId[];
  pestsCount?: number;
  restorationPct?: number;
  marketSurgeCropName?: { ar: string; en: string };
  timeLabel?: string;
  preferredVillagerId?: VillagerId;
  sequence?: number;
}

export const MAX_VILLAGER_CALLS = 14;

export function createIncomingVillagerCall(ctx: CreateIncomingCallContext): VillagerCallEntry {
  const day = Math.max(1, Math.floor(ctx.day || 1));
  const unlocked = new Set<RealmId>(ctx.unlockedRealms?.length ? ctx.unlockedRealms : ['homestead']);
  const pests = Math.max(0, Math.floor(ctx.pestsCount ?? 0));
  const restoration = Math.max(0, Math.min(100, Math.round(ctx.restorationPct ?? 0)));
  const seq = ctx.sequence ?? day;
  const timeLabel = ctx.timeLabel || `D${day}`;

  let villagerId: VillagerId = ctx.preferredVillagerId ?? 'maya';
  let topic: VillagerCallTopic = 'eco';

  if (!ctx.preferredVillagerId) {
    if (pests > 0) {
      villagerId = 'maya';
      topic = 'pests';
    } else if (ctx.weather === 'Drought' || ctx.weather === 'Heatwave' || ctx.weather === 'Meteor' || ctx.weather === 'Rainstorm') {
      villagerId = unlocked.has('crystal_oasis') && ctx.weather !== 'Meteor' ? 'tariq' : 'maya';
      topic = 'weather';
    } else if (day === 1 && seq <= 1) {
      villagerId = 'maya';
      topic = 'welcome';
    } else {
      const pool: { id: VillagerId; topic: VillagerCallTopic }[] = [
        { id: 'merchant', topic: 'market' },
        { id: 'omar', topic: 'eco' },
        { id: 'maya', topic: 'eco' },
      ];
      if (unlocked.has('whispering_woods')) pool.push({ id: 'lyra', topic: 'elder' });
      if (unlocked.has('crystal_oasis')) pool.push({ id: 'tariq', topic: 'elder' });
      if (unlocked.has('sky_sanctuary')) pool.push({ id: 'orion', topic: 'elder' });
      const picked = pool[Math.abs(seq + day) % pool.length];
      villagerId = picked.id;
      topic = picked.topic;
    }
  } else {
    if (villagerId === 'merchant') topic = 'market';
    else if (villagerId === 'lyra' || villagerId === 'tariq' || villagerId === 'orion') topic = 'elder';
    else if (pests > 0 && villagerId === 'maya') topic = 'pests';
    else if (ctx.weather === 'Drought' || ctx.weather === 'Heatwave' || ctx.weather === 'Meteor') topic = 'weather';
    else topic = 'eco';
  }

  let message: { ar: string; en: string };
  let replyOption: { ar: string; en: string };
  let replyAck: { ar: string; en: string };
  let reward: VillagerCallReward | undefined;

  if (topic === 'pests') {
    message = {
      ar: `أهلاً بك! لاحظنا وجود ${pests} من الآفات في حقولك. استخدم بخاخ النيم العضوي أو ابنِ بيت الدعسوقة لحماية المحاصيل ورفع نقاط البيئة!`,
      en: `Heads up neighbor! We spotted ${pests} pest patch(es) near your fields. Use Neem Pest Spray or craft a Ladybug House to save your yield!`,
    };
    replyOption = { ar: 'شكراً مايا! سأفحص الحقول فوراً', en: 'Thanks Maya! Checking the fields now' };
    replyAck = { ar: 'رائع! أرسلت لكِ دفعة نشاط لمساعدتك في التنظيف.', en: 'Awesome! Sent a quick energy boost for field patrol.' };
    reward = { kind: 'stamina', amount: 12 };
  } else if (topic === 'weather') {
    if (ctx.weather === 'Meteor') {
      message = {
        ar: 'السماء تشتعل بزخات الشهب الليلة! افتح مرصد ناسا أو انتظر الصباح للعثور على شظايا النجوم النادرة.',
        en: 'Meteor showers light up the sky! Check the NASA Observatory and watch your fields at dawn for rare astral shards.',
      };
      replyOption = { ar: 'مذهل! سأراقب السماء الليلة', en: 'Amazing! Keeping watch tonight' };
      replyAck = { ar: 'بالتوفيق أيها المستكشف، إليك مكافأة بحث صغيرة.', en: 'Clear skies ahead—sent a small stargazer bonus!' };
      reward = { kind: 'gold', amount: 18 };
    } else if (ctx.weather === 'Drought' || ctx.weather === 'Heatwave') {
      message = {
        ar: 'تنبيه طقس حار وجفاف اليوم! تذكّر تغطية التربة بالمهاد الحيوي أو تشغيل المرشات الشمسية للحفاظ على رطوبة الجذور.',
        en: 'Dry heatwave alert today! Spread Bio-Mulch or keep Solar Sprinklers stocked so your roots stay hydrated.',
      };
      replyOption = { ar: 'تم الاستلام، سأروي المحاصيل الآن', en: 'Copy that, watering crops now' };
      replyAck = { ar: 'أرسلت لك ماءً بارداً وعصير عشب لاستعادة طاقتك!', en: 'Sent chilled herbal water to keep your energy high!' };
      reward = { kind: 'stamina', amount: 15 };
    } else {
      message = {
        ar: 'أمطار الخير تهطل على الوادي! خزانات المطر تمتلئ والمحاصيل تُروى تلقائياً—فرصة رائعة للصيد أو الطهي.',
        en: 'Gentle rainstorms are watering your crops automatically! Great time to refill Rain Tanks, fish, or cook in the kitchen.',
      };
      replyOption = { ar: 'طقس جميل للمزرعة!', en: 'Lovely day for the homestead!' };
      replyAck = { ar: 'أرسلت لك مكافأة بسيطة ليوم ممطر دافئ.', en: 'Sending a cozy rainy-day pouch of coins!' };
      reward = { kind: 'gold', amount: 12 };
    }
  } else if (villagerId === 'merchant') {
    const surgeEn = ctx.marketSurgeCropName?.en ?? 'fresh seasonal crops';
    const surgeAr = ctx.marketSurgeCropName?.ar ?? 'المحاصيل الطازجة';
    message = {
      ar: `مرحباً من السوق! الطلب مرتفع اليوم على (${surgeAr}) بسعر +50% إضافي، ولا تنسَ طلب القرية اليومي لربح الذهب السريع!`,
      en: `Market bell ringing! Today's +50% surge is ${surgeEn}, and our Daily Village Order board is ready for quick gold!`,
    };
    replyOption = { ar: 'سأمر بالمتجر ومعي الحصاد!', en: 'Bringing a harvest basket soon!' };
    replyAck = { ar: 'أهلاً بك دائماً! تفضل عيّنة دعم للتوصيل السريع.', en: 'Always glad to trade—here is an advance courier tip!' };
    reward = { kind: 'gold', amount: 15 };
  } else if (villagerId === 'omar') {
    message = {
      ar: `صباح الخير يا بطل! رائحة الخبز والشاي العشبي تملأ المطبخ. جرب طهي وصفاتك لتجديد الطاقة ومضاعفة سرعتك في اليوم ${day}!`,
      en: `Morning neighbor! Fresh hearth dishes like Tomato Soup and Berry Pie restore huge stamina on Day ${day}. Come try the kitchen!`,
    };
    replyOption = { ar: 'شهية جداً! سأزور المطبخ', en: 'Sounds delicious, heading to craft!' };
    replyAck = { ar: 'تفضّل لقمة دافئة تمنحك نشاطاً فورياً!', en: 'Sent a warm hearth snack straight to you!' };
    reward = { kind: 'stamina', amount: 15 };
  } else if (villagerId === 'lyra') {
    message = {
      ar: 'أشجار الغابة الهامسة تهمس بالامتنان لجهودك! زُر قرية السنديان أو ضع خلايا نحل لمضاعفة التنوع البيئي.',
      en: 'The ancient oaks of Whispering Woods greet you! Keep planting blossoms and placing Beehives to lift your biodiversity.',
    };
    replyOption = { ar: 'سأحافظ على توازن الغابة', en: 'Honored to protect the woods!' };
    replyAck = { ar: 'بركة الغابة معكِ—طاقتكِ متجددة!', en: 'Woodland blessing renewed your vigor!' };
    reward = { kind: 'stamina', amount: 18 };
  } else if (villagerId === 'tariq') {
    message = {
      ar: 'قوافل الواحة تشيد بترشيدك للمياه! استخدام الري بالتنقيط وخزان المطر يحافظ على بريق واحة الكريستال.',
      en: 'Mirage Caravan praises your smart irrigation! Drip lines and Rain Tanks keep Crystal Oasis shimmering.',
    };
    replyOption = { ar: 'تحياتي لقافلة الواحة!', en: 'Warm greetings to Mirage Caravan!' };
    replyAck = { ar: 'هدية امتنان صغيرة من قافلة الكريستال.', en: 'A small crystal-coin gift from our caravan!' };
    reward = { kind: 'gold', amount: 20 };
  } else if (villagerId === 'orion') {
    message = {
      ar: `تحية من قلعة السحاب! نسبة إحياء أرضك بلغت ${restoration}%، وتوربينات الرياح تلتقط طاقة سماوية رائعة اليوم.`,
      en: `Greetings from Cloudweaver Citadel! Your restoration is at ${restoration}%—solar gear and wind turbines shine bright up here.`,
    };
    replyOption = { ar: 'سنصل بالوادي لقمة الازدهار!', en: 'We will bring every realm to bloom!' };
    replyAck = { ar: 'نثرت النجوم بعض الذهب في حقيبتك!', en: 'Starlight gifted a pouch of gold to your pack!' };
    reward = { kind: 'gold', amount: 25 };
  } else if (topic === 'welcome') {
    message = {
      ar: 'أهلاً بك في وادي الأمل! أنا جارتك مايا—سنتصل بك عبر EcoPhone لنشاركك أخبار السوق، تنبيهات الطقس، وهدايا القرية.',
      en: "Welcome to Willowvale, farmer! I'm Maya—villagers will call your EcoPhone with weather alerts, market surges, and cozy gifts.",
    };
    replyOption = { ar: 'سعيد جداً بالتواصل مع القرية!', en: 'Glad to stay connected with the village!' };
    replyAck = { ar: 'تفضّل هدية ترحيبية لبداية يومك الأول!', en: 'Here is a warm welcome gift to start Day 1!' };
    reward = { kind: 'gold', amount: 15 };
  } else {
    message = {
      ar: `يوم سعيد (${ctx.season})! استصلاح مزرعتك وصل إلى ${restoration}%—حافظ على سماد التربة والطاقة النظيفة لربح العائد البيئي كل صباح!`,
      en: `Happy ${ctx.season}, neighbor! Homestead restoration is at ${restoration}%—keep building clean energy & eco-beds for morning dividends!`,
    };
    replyOption = { ar: 'شكراً على التشجيع يا مايا!', en: 'Appreciate the encouragement, Maya!' };
    replyAck = { ar: 'معاً نجعل الوادي أكثر خضرة!', en: 'Together we make Willowvale greener—here is a boost!' };
    reward = { kind: 'stamina', amount: 12 };
  }

  return {
    id: `call_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    villagerId,
    status: 'ringing',
    day,
    timeLabel,
    createdAtMs: Date.now(),
    topic,
    message,
    replyOption,
    replyAck,
    replied: false,
    reward,
    rewardClaimed: false,
  };
}

export function upsertIncomingCall(
  calls: VillagerCallEntry[],
  newCall: VillagerCallEntry,
  max = MAX_VILLAGER_CALLS
): VillagerCallEntry[] {
  const closedPrev = calls.map((c) =>
    c.status === 'ringing' ? { ...c, status: 'missed' as const } : c.status === 'active' ? { ...c, status: 'answered' as const } : c
  );
  return [newCall, ...closedPrev].slice(0, max);
}

export function answerVillagerCall(
  calls: VillagerCallEntry[],
  callId: string
): {
  calls: VillagerCallEntry[];
  answeredCall: VillagerCallEntry | null;
  grantReward: VillagerCallReward | null;
} {
  let answeredCall: VillagerCallEntry | null = null;
  let grantReward: VillagerCallReward | null = null;
  const next = calls.map((c) => {
    if (c.id !== callId) {
      return c.status === 'active' ? { ...c, status: 'answered' as const } : c;
    }
    const shouldGrant = Boolean(c.reward && !c.rewardClaimed);
    if (shouldGrant && c.reward) {
      grantReward = c.reward;
    }
    const updated: VillagerCallEntry = {
      ...c,
      status: 'active',
      rewardClaimed: c.reward ? true : c.rewardClaimed,
    };
    answeredCall = updated;
    return updated;
  });
  return { calls: next, answeredCall, grantReward };
}

export function markCallReplied(calls: VillagerCallEntry[], callId: string): VillagerCallEntry[] {
  return calls.map((c) => (c.id === callId ? { ...c, replied: true } : c));
}

export function endVillagerCall(calls: VillagerCallEntry[], callId: string): VillagerCallEntry[] {
  return calls.map((c) =>
    c.id === callId && (c.status === 'active' || c.status === 'ringing')
      ? { ...c, status: 'answered' }
      : c
  );
}

export function missOrDeclineVillagerCall(calls: VillagerCallEntry[], callId: string): VillagerCallEntry[] {
  return calls.map((c) => (c.id === callId && c.status === 'ringing' ? { ...c, status: 'missed' } : c));
}

export function getActiveRingingCall(calls: VillagerCallEntry[]): VillagerCallEntry | null {
  return calls.find((c) => c.status === 'ringing') ?? null;
}

