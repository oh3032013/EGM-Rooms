import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BatteryCharging,
  BookOpen,
  Camera,
  Check,
  ChevronLeft,
  CloudSun,
  Compass,
  Download,
  Hammer,
  Home,
  LayoutGrid,
  Leaf,
  Loader2,
  MessageCircle,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOff,
  Satellite,
  Send,
  ShoppingBag,
  Signal,
  Smartphone,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CROPS, ITEMS, RELIC_DEFS, RELIC_ORDER } from '../game/constants';
import {
  downloadScrapbookPhoto,
  getActiveRingingCall,
  VILLAGER_ORDER,
  VILLAGER_PROFILES,
  type ScrapbookPhoto,
  type VillagerCallEntry,
  type VillagerId,
} from '../game/funFeatures';
import {
  formatTimeLocalized,
  getEcoRankLabel,
  getFeatureText,
  getItemLabel,
  getPhoneText,
  getRealmLabel,
  getRelicLabel,
  translateSeason,
  translateWeather,
  type Language,
} from '../game/i18n';
import {
  computeEcoScore,
  computeFarmRestorationPercent,
  getSeason,
  hasNasaStation,
  isDoubleXpActive,
  isEcoBlessingActive,
  isSwiftBuffActive,
} from '../game/rules';
import type { GameWorldState, ItemId } from '../game/types';
import { WeatherIcon } from './PixelIcons';

export type PhoneAppId = 'home' | 'calls' | 'advisor' | 'album' | 'weather' | 'market' | 'eco' | 'shortcuts';

interface AdvisorChatEntry {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
}

interface EcoPhoneModalProps {
  world: GameWorldState;
  lang: Language;
  initialApp?: PhoneAppId;
  photos: ScrapbookPhoto[];
  calls?: VillagerCallEntry[];
  activeCallId?: string | null;
  unreadCallsCount?: number;
  muted: boolean;
  isMultiplayer: boolean;
  advisorApiBase?: string;
  onCapturePhoto: (caption?: string) => ScrapbookPhoto | null;
  onDeletePhoto: (id: string) => void;
  onUpdatePhotoCaption: (id: string, caption: string) => void;
  onFulfillOrder: () => void;
  onToggleMute: () => void;
  onAnswerCall?: (callId: string) => void;
  onDeclineCall?: (callId: string) => void;
  onEndCall?: (callId: string) => void;
  onReplyCall?: (callId: string) => void;
  onRequestVillagerCall?: (villagerId?: VillagerId) => void;
  onCallsAppOpened?: () => void;
  onNavigateModal: (
    modal: 'shop' | 'craft' | 'missions' | 'nasa' | 'almanac' | 'portals' | 'fun' | 'coop_hub'
  ) => void;
  onClose: () => void;
}

export function EcoPhoneModal({
  world,
  lang,
  initialApp = 'home',
  photos,
  calls = [],
  activeCallId = null,
  unreadCallsCount = 0,
  muted,
  isMultiplayer,
  advisorApiBase = '',
  onCapturePhoto,
  onDeletePhoto,
  onUpdatePhotoCaption,
  onFulfillOrder,
  onToggleMute,
  onAnswerCall,
  onDeclineCall,
  onEndCall,
  onReplyCall,
  onRequestVillagerCall,
  onCallsAppOpened,
  onNavigateModal,
  onClose,
}: EcoPhoneModalProps) {
  const isRtl = lang === 'ar';
  const callLang: 'ar' | 'en' = isRtl ? 'ar' : 'en';
  const pt = getPhoneText(lang);
  const fx = getFeatureText(lang);

  const [activeApp, setActiveApp] = useState<PhoneAppId>(initialApp);

  useEffect(() => {
    setActiveApp(initialApp);
  }, [initialApp]);

  useEffect(() => {
    if (activeApp === 'calls') {
      onCallsAppOpened?.();
    }
  }, [activeApp, onCallsAppOpened]);

  const ringingCall = useMemo(() => getActiveRingingCall(calls), [calls]);
  const liveCall = useMemo(
    () =>
      calls.find((c) => c.id === activeCallId && c.status === 'active') ??
      calls.find((c) => c.status === 'active') ??
      null,
    [calls, activeCallId]
  );
  const callBadgeCount = ringingCall ? 1 : unreadCallsCount;

  // AI Farm Advisor state
  const [messages, setMessages] = useState<AdvisorChatEntry[]>([
    { id: 'welcome', role: 'assistant', text: pt.advisorWelcome },
  ]);
  const [questionInput, setQuestionInput] = useState('');
  const [attachContext, setAttachContext] = useState(true);
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  // Scrapbook Album state
  const [snapCaptionDraft, setSnapCaptionDraft] = useState('');
  const [albumFeedback, setAlbumFeedback] = useState<string | null>(null);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [detailCaptionDraft, setDetailCaptionDraft] = useState('');

  const season = getSeason(world.seasonIndex);
  const eco = useMemo(() => computeEcoScore(world), [world]);
  const restorationPct = useMemo(() => computeFarmRestorationPercent(world), [world]);
  const nasaReady = hasNasaStation(world);
  const staminaPct = Math.max(
    0,
    Math.min(100, Math.round((world.player.stamina / Math.max(1, world.player.maxStamina)) * 100))
  );
  const waterPct = Math.max(
    0,
    Math.min(100, Math.round((world.player.waterLevel / Math.max(1, world.player.maxWaterLevel)) * 100))
  );
  const pestsCount = world.tiles.filter((tile) => Boolean(tile.crop?.pestInfested)).length;
  const plantedCropsCount = world.tiles.filter((tile) => Boolean(tile.crop && !tile.crop.withered)).length;
  const ripeCropsCount = world.tiles.filter(
    (tile) => Boolean(tile.crop && !tile.crop.withered && tile.crop.growthDays >= CROPS[tile.crop.type].daysToGrow)
  ).length;
  const needsWaterCount = world.tiles.filter(
    (tile) => Boolean(tile.crop && !tile.crop.withered && !tile.watered && tile.crop.growthDays < CROPS[tile.crop.type].daysToGrow)
  ).length;
  const merchantInTown = (world.merchantDeals?.length ?? 0) > 0;
  const animalsCount =
    (world.chickens?.length ?? 0) +
    (world.cows?.length ?? 0) +
    (world.sheep?.length ?? 0) +
    (world.dog ? 1 : 0) +
    (world.cat ? 1 : 0);

  const dailyOrder = world.dailyOrder;
  const orderOwnedQty = dailyOrder ? world.inventory[dailyOrder.cropId] ?? 0 : 0;
  const orderReady = Boolean(
    dailyOrder && !dailyOrder.completed && orderOwnedQty >= dailyOrder.requiredQty
  );

  const selectedPhoto = useMemo(
    () => photos.find((p) => p.id === selectedPhotoId) ?? null,
    [photos, selectedPhotoId]
  );

  const buildFarmContext = () => {
    const activeBuffs: string[] = [];
    if (isSwiftBuffActive(world)) activeBuffs.push('Swift +25%');
    if (isDoubleXpActive(world)) activeBuffs.push('2x XP');
    if (isEcoBlessingActive(world)) activeBuffs.push('-1 Tool Stamina');

    const inventoryTop = Object.entries(world.inventory)
      .filter(([id, qty]) => (qty ?? 0) > 0 && ITEMS[id as ItemId]?.category !== 'tool')
      .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
      .slice(0, 8)
      .map(([id, qty]) => `${getItemLabel(id as ItemId, lang).name}:${qty}`);

    return {
      day: world.day,
      season: translateSeason(season, lang),
      weather: translateWeather(world.weather, lang),
      forecastWeather: nasaReady && world.forecastWeather ? translateWeather(world.forecastWeather, lang) : undefined,
      realm: getRealmLabel(world.activeRealm ?? 'homestead', lang).name,
      gold: Math.round(world.player.gold),
      level: world.level ?? 1,
      ecoScore: eco.total,
      restorationPct: Math.round(restorationPct),
      staminaPct,
      waterPct,
      pestsCount,
      plantedCropsCount,
      animalsCount,
      relicsCount: world.collectedRelics?.length ?? 0,
      marketSurgeCrop: world.marketSurgeCrop ? getItemLabel(world.marketSurgeCrop, lang).name : undefined,
      dailyOrderSummary: dailyOrder
        ? `${getItemLabel(dailyOrder.cropId, lang).name} ${orderOwnedQty}/${dailyOrder.requiredQty} (${dailyOrder.completed ? 'done' : `+${dailyOrder.rewardGold}g`})`
        : undefined,
      activeBuffs,
      inventoryTop,
    };
  };

  const submitAdvisorQuestion = async (rawQuestion: string) => {
    const clean = rawQuestion.trim();
    if (!clean || advisorLoading) return;

    const userMsg: AdvisorChatEntry = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setQuestionInput('');
    setAdvisorLoading(true);

    window.setTimeout(() => {
      chatScrollRef.current?.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }, 30);

    try {
      const base = advisorApiBase.replace(/\/+$/, '');
      const res = await fetch(`${base}/api/advisor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: clean,
          lang,
          farmContext: attachContext ? buildFarmContext() : undefined,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; answer?: string; error?: string }
        | null;

      if (!res.ok || !data?.ok || !data.answer) {
        const errText =
          data?.error ||
          (isRtl
            ? 'تعذر الاتصال بالمستشار الذكي حالياً.'
            : 'Could not reach the AI advisor service right now.');
        setMessages((prev) => [
          ...prev,
          { id: `e_${Date.now()}`, role: 'error', text: errText },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        { id: `a_${Date.now()}`, role: 'assistant', text: data.answer! },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'error',
          text: isRtl
            ? 'تعذر الوصول للخادم لإحضار نصيحة الذكاء الاصطناعي.'
            : 'Network error reaching the AI advisor endpoint.',
        },
      ]);
    } finally {
      setAdvisorLoading(false);
      window.setTimeout(() => {
        chatScrollRef.current?.scrollTo({
          top: chatScrollRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }, 40);
    }
  };

  const handleSnapInPhone = () => {
    const created = onCapturePhoto(snapCaptionDraft);
    if (created) {
      setSnapCaptionDraft('');
      setAlbumFeedback(pt.albumSavedToast);
      window.setTimeout(() => setAlbumFeedback(null), 2200);
    }
  };

  const openPhotoDetail = (photo: ScrapbookPhoto) => {
    setSelectedPhotoId(photo.id);
    setDetailCaptionDraft(photo.caption);
  };

  const weatherDescription = (w: GameWorldState['weather']) => {
    if (isRtl) {
      switch (w) {
        case 'Rainstorm':
          return 'أمطار غزيرة تروي التربة تلقائياً وتملأ خزانات مياه المطر.';
        case 'Drought':
          return 'جفاف منتصف النهار قد يجفف المحاصيل غير المغطاة بالمهاد الحيوي.';
        case 'Heatwave':
          return 'حرارة قوية ظهراً؛ تحمي شبكات الظل المحاصيل وتضاعف المكافآت.';
        case 'Mist':
          return 'ضباب صباحي لطيف يحافظ على رطوبة الأوراق ويجعل الحديقة حالمة.';
        case 'Windy':
          return 'رياح نشطة تضاعف طاقة توربينات الرياح وتسرّع إنتاج السماد.';
        case 'Meteor':
          return 'زخات شهب نادرة! قد تمنح شظايا نجوم وآثاراً قديمة عند الصباح.';
        default:
          return 'شمس مشرقة مثالية لنمو البساتين والعمل الزراعي.';
      }
    }
    switch (w) {
      case 'Rainstorm':
        return 'Heavy rain auto-waters outdoor plots and refills Rainwater Tanks.';
      case 'Drought':
        return 'Midday drought dries bare plots faster; Bio-Mulch locks moisture in.';
      case 'Heatwave':
        return 'Intense midday heat; Shade Nets shield crops and earn safety bonuses.';
      case 'Mist':
        return 'Gentle morning mist softens evaporation across lush homestead fields.';
      case 'Windy':
        return 'Breezy gusts boost Wind Turbines and keep crops fresh.';
      case 'Meteor':
        return 'Rare Meteor Shower night! Grants starlight rewards and chance at Astral Relics.';
      default:
        return 'Clear golden sunshine — great day for planting, tending, and fishing.';
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center safe-area-modal bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-label={pt.phoneTitle}
      dir={isRtl ? 'rtl' : 'ltr'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Handheld EcoPhone Bezel */}
      <div
        data-testid="ecophone-modal"
        className="relative w-full max-w-[390px] h-[min(90dvh,700px)] rounded-[2.2rem] border-[5px] border-[#8b5e34] bg-[#221812] p-2.5 flex flex-col shadow-[0_24px_65px_rgba(0,0,0,0.75)] ring-2 ring-[#f7d87c]/30"
      >
        {/* Top Phone Speaker & Front Camera Notch */}
        <div className="flex items-center justify-center gap-2 pb-1.5 shrink-0">
          <span className="w-2 h-2 rounded-full bg-[#38bdf8]/60 border border-[#0284c7]" />
          <span className="w-16 h-1.5 rounded-full bg-[#4a3423]" />
          <span className="text-[10px] font-mono-tabular font-bold text-[#d6c2a3]/80">EcoPhone</span>
        </div>

        {/* Inner Phone Screen */}
        <div className="flex-1 min-h-0 rounded-[1.5rem] bg-gradient-to-b from-[#fcf4e1] via-[#f7ead0] to-[#efe0be] border-2 border-[#5c3d24] flex flex-col overflow-hidden">
          {/* Phone Status Bar */}
          <div
            dir="ltr"
            className="px-3.5 py-1.5 bg-[#2d1f15] text-[#fdf3dc] flex items-center justify-between text-[11px] font-mono-tabular shrink-0"
          >
            <div className="flex items-center gap-1.5">
              <Signal className="w-3 h-3 text-[#4ade80]" />
              <span className="font-bold">{formatTimeLocalized(world.timeMinutes, lang)}</span>
              <span className="text-[#d6c2a3]">· D{world.day}</span>
            </div>
            <div className="flex items-center gap-2">
              <WeatherIcon weather={world.weather} className="w-3.5 h-3.5" />
              <span className="text-[#f7d87c] font-bold">{Math.round(world.player.gold)}g</span>
              <span
                className="inline-flex items-center gap-0.5 text-[#86efac]"
                title={pt.staminaBatteryLabel}
              >
                <BatteryCharging className="w-3.5 h-3.5" />
                <span>{staminaPct}%</span>
              </span>
            </div>
          </div>

          {/* App Header Bar */}
          <div className="px-3.5 py-2 bg-[#ead6b2]/85 border-b border-[#b58d5e]/50 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              {activeApp !== 'home' ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPhotoId(null);
                    setActiveApp('home');
                  }}
                  aria-label={pt.backBtn}
                  data-testid="phone-back-btn"
                  className="p-1.5 rounded-lg bg-[#4d331f] text-[#fdf3dc] hover:bg-[#614229] cursor-pointer shrink-0"
                >
                  <ChevronLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
              ) : (
                <div className="w-7 h-7 rounded-lg bg-[#4d331f] text-[#fde047] flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0">
                <div className="font-display font-bold text-sm text-[#2c1e14] truncate">
                  {activeApp === 'home'
                    ? pt.phoneTitle
                    : activeApp === 'calls'
                    ? pt.appCalls
                    : activeApp === 'advisor'
                    ? pt.appAdvisor
                    : activeApp === 'album'
                    ? pt.appAlbum
                    : activeApp === 'weather'
                    ? pt.appWeather
                    : activeApp === 'market'
                    ? pt.appMarket
                    : activeApp === 'eco'
                    ? pt.appEco
                    : pt.appShortcuts}
                </div>
                <div className="text-[10px] text-[#694d36] truncate">
                  {getRealmLabel(world.activeRealm ?? 'homestead', lang).name} · {translateSeason(season, lang)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={pt.closeBtn}
              data-testid="phone-close-btn"
              className="p-1.5 rounded-lg bg-[#4d331f] text-[#fdf3dc] hover:bg-[#6b482e] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Screen Body */}
          <div className="flex-1 min-h-0 overflow-y-auto modal-scroll p-3 space-y-3">
            {/* 1. HOME SCREEN LAUNCHER */}
            {activeApp === 'home' && (
              <>
                {/* Mini Live Farm Widget + Daily Farm Radar */}
                <div className="rounded-2xl bg-gradient-to-br from-[#2d4d25] to-[#1a3317] text-[#fdf3dc] p-3 border-2 border-[#4ade80]/50 shadow-sm space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#bbf7d0] flex items-center gap-1.5">
                      <Leaf className="w-3.5 h-3.5 text-[#4ade80]" />
                      <span>{getEcoRankLabel(eco.rank, lang)}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-black/30 text-[10px] font-mono-tabular font-bold text-[#fde047]">
                      {eco.total}% Eco · {Math.round(restorationPct)}%
                    </span>
                  </div>
                  <div className="text-[11px] text-[#e2f5de]/90 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>🌱 {plantedCropsCount}</span>
                    <span>🐾 {animalsCount}</span>
                    <span>🏛️ {world.collectedRelics?.length ?? 0}/{RELIC_ORDER.length}</span>
                    {pestsCount > 0 && (
                      <span className="text-[#fca5a5] font-bold">🐛 {pestsCount} {fx.pestBadge}</span>
                    )}
                  </div>
                  <div className="pt-1.5 border-t border-white/15 text-[10px] space-y-1">
                    <div className="font-bold text-[#a7f3d0]">{pt.radarTitle}</div>
                    {ripeCropsCount === 0 && needsWaterCount === 0 && !merchantInTown && !orderReady ? (
                      <div className="text-[#d1fae5]/85">{pt.radarAllGood}</div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {ripeCropsCount > 0 && (
                          <span className="px-2 py-0.5 rounded bg-[#fde047]/20 text-[#fef08a] font-semibold">
                            🌾 {pt.radarRipe.replace('{n}', String(ripeCropsCount))}
                          </span>
                        )}
                        {needsWaterCount > 0 && (
                          <span className="px-2 py-0.5 rounded bg-[#38bdf8]/20 text-[#bae6fd] font-semibold">
                            💧 {pt.radarNeedsWater.replace('{n}', String(needsWaterCount))}
                          </span>
                        )}
                        {merchantInTown && (
                          <button
                            type="button"
                            onClick={() => onNavigateModal('shop')}
                            className="px-2 py-0.5 rounded bg-[#c084fc]/25 hover:bg-[#c084fc]/40 text-[#f3e8ff] font-semibold cursor-pointer"
                          >
                            🛒 {pt.radarMerchantInTown}
                          </button>
                        )}
                        {orderReady && (
                          <button
                            type="button"
                            onClick={() => setActiveApp('market')}
                            className="px-2 py-0.5 rounded bg-[#22c55e]/25 hover:bg-[#22c55e]/40 text-[#bbf7d0] font-semibold cursor-pointer"
                          >
                            📦 {pt.radarOrderReady}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* App Icons Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-testid="phone-app-calls"
                    onClick={() => setActiveApp('calls')}
                    className={`relative rounded-2xl bg-white/90 hover:bg-[#ecfdf5] border-2 p-3 text-start flex flex-col gap-1.5 shadow-sm cursor-pointer transition-colors ${
                      ringingCall
                        ? 'border-[#16a34a] ring-2 ring-[#4ade80]/70'
                        : 'border-[#10b981]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`w-9 h-9 rounded-xl bg-gradient-to-br from-[#10b981] to-[#047857] text-white flex items-center justify-center shadow ${
                          ringingCall ? 'animate-pulse' : ''
                        }`}
                      >
                        {ringingCall ? (
                          <PhoneIncoming className="w-5 h-5" />
                        ) : (
                          <Phone className="w-5 h-5" />
                        )}
                      </div>
                      {callBadgeCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#dc2626] text-white text-[10px] font-mono-tabular font-bold">
                          {ringingCall ? '!' : callBadgeCount}
                        </span>
                      )}
                    </div>
                    <div className="font-display font-bold text-xs text-[#064e3b]">{pt.appCalls}</div>
                    <div className="text-[10px] text-[#4d6b57] leading-tight">
                      {ringingCall
                        ? `${VILLAGER_PROFILES[ringingCall.villagerId].name[callLang]}`
                        : pt.appCallsSub}
                    </div>
                  </button>

                  <button
                    type="button"
                    data-testid="phone-app-advisor"
                    onClick={() => setActiveApp('advisor')}
                    className="rounded-2xl bg-white/90 hover:bg-[#ecfdf5] border-2 border-[#16a34a]/60 p-3 text-start flex flex-col gap-1.5 shadow-sm cursor-pointer transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#16a34a] to-[#0d9488] text-white flex items-center justify-center shadow">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="font-display font-bold text-xs text-[#14532d]">{pt.appAdvisor}</div>
                    <div className="text-[10px] text-[#4d6b57] leading-tight">{pt.appAdvisorSub}</div>
                  </button>

                  <button
                    type="button"
                    data-testid="phone-app-album"
                    onClick={() => setActiveApp('album')}
                    className="relative rounded-2xl bg-white/90 hover:bg-[#f0f9ff] border-2 border-[#0284c7]/60 p-3 text-start flex flex-col gap-1.5 shadow-sm cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0284c7] to-[#2563eb] text-white flex items-center justify-center shadow">
                        <Camera className="w-5 h-5" />
                      </div>
                      {photos.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#0284c7] text-white text-[10px] font-mono-tabular font-bold">
                          {photos.length}
                        </span>
                      )}
                    </div>
                    <div className="font-display font-bold text-xs text-[#0c4a6e]">{pt.appAlbum}</div>
                    <div className="text-[10px] text-[#475569] leading-tight">{pt.appAlbumSub}</div>
                  </button>

                  <button
                    type="button"
                    data-testid="phone-app-weather"
                    onClick={() => setActiveApp('weather')}
                    className="rounded-2xl bg-white/90 hover:bg-[#ecfeff] border-2 border-[#0891b2]/50 p-3 text-start flex flex-col gap-1.5 shadow-sm cursor-pointer transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0ea5e9] to-[#0369a1] text-white flex items-center justify-center shadow">
                      <CloudSun className="w-5 h-5" />
                    </div>
                    <div className="font-display font-bold text-xs text-[#164e63]">{pt.appWeather}</div>
                    <div className="text-[10px] text-[#475569] leading-tight">{pt.appWeatherSub}</div>
                  </button>

                  <button
                    type="button"
                    data-testid="phone-app-market"
                    onClick={() => setActiveApp('market')}
                    className="relative rounded-2xl bg-white/90 hover:bg-[#fffbeb] border-2 border-[#d97706]/60 p-3 text-start flex flex-col gap-1.5 shadow-sm cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#f59e0b] to-[#b45309] text-white flex items-center justify-center shadow">
                        <ShoppingBag className="w-5 h-5" />
                      </div>
                      {orderReady && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a] ring-2 ring-white" />
                      )}
                    </div>
                    <div className="font-display font-bold text-xs text-[#78350f]">{pt.appMarket}</div>
                    <div className="text-[10px] text-[#78350f]/80 leading-tight">{pt.appMarketSub}</div>
                  </button>

                  <button
                    type="button"
                    data-testid="phone-app-eco"
                    onClick={() => setActiveApp('eco')}
                    className="rounded-2xl bg-white/90 hover:bg-[#f0fdf4] border-2 border-[#65a30d]/60 p-3 text-start flex flex-col gap-1.5 shadow-sm cursor-pointer transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#65a30d] to-[#15803d] text-white flex items-center justify-center shadow">
                      <Award className="w-5 h-5" />
                    </div>
                    <div className="font-display font-bold text-xs text-[#365314]">{pt.appEco}</div>
                    <div className="text-[10px] text-[#4d7c0f] leading-tight">{pt.appEcoSub}</div>
                  </button>

                  <button
                    type="button"
                    data-testid="phone-app-shortcuts"
                    onClick={() => setActiveApp('shortcuts')}
                    className="col-span-2 rounded-2xl bg-white/90 hover:bg-[#faf5ff] border-2 border-[#9333ea]/50 p-3 text-start flex items-center gap-3 shadow-sm cursor-pointer transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#9333ea] to-[#6b21a8] text-white flex items-center justify-center shadow shrink-0">
                      <LayoutGrid className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-xs text-[#581c87]">{pt.appShortcuts}</div>
                      <div className="text-[10px] text-[#6b21a8]/80 leading-tight">{pt.appShortcutsSub}</div>
                    </div>
                  </button>
                </div>
              </>
            )}

            {/* 1B. CALLS APP (INCOMING VILLAGER CALLS & CONTACTS) */}
            {activeApp === 'calls' && (
              <div className="space-y-3" data-testid="phone-calls-view">
                {/* Active Ringing Screen */}
                {ringingCall && (
                  <div
                    data-testid="phone-ringing-card"
                    className="rounded-2xl border-2 border-[#22c55e] bg-gradient-to-b from-[#064e3b] to-[#022c22] text-[#ecfdf5] p-4 shadow-lg space-y-3 text-center"
                  >
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#16a34a]/40 border border-[#4ade80]/70 text-[10px] font-bold text-[#bbf7d0]">
                      <PhoneIncoming className="w-3 h-3 animate-bounce" />
                      <span>{pt.callingLabel}</span>
                    </div>
                    <div className="flex flex-col items-center gap-1.5">
                      <div
                        className="w-16 h-16 rounded-full flex items-center justify-center text-3xl border-4 animate-pulse shadow-md"
                        style={{
                          backgroundColor: VILLAGER_PROFILES[ringingCall.villagerId].colorHex,
                          borderColor: VILLAGER_PROFILES[ringingCall.villagerId].ringHex,
                        }}
                      >
                        {VILLAGER_PROFILES[ringingCall.villagerId].avatarEmoji}
                      </div>
                      <div className="font-display font-bold text-base text-white">
                        {VILLAGER_PROFILES[ringingCall.villagerId].name[callLang]}
                      </div>
                      <div className="text-[11px] text-[#a7f3d0]">
                        {VILLAGER_PROFILES[ringingCall.villagerId].role[callLang]}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        data-testid="phone-call-answer-btn"
                        onClick={() => onAnswerCall?.(ringingCall.id)}
                        className="min-h-[40px] rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-[#052e16] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow"
                      >
                        <PhoneCall className="w-4 h-4" />
                        <span>{pt.answerCallBtn}</span>
                      </button>
                      <button
                        type="button"
                        data-testid="phone-call-decline-btn"
                        onClick={() => onDeclineCall?.(ringingCall.id)}
                        className="min-h-[40px] rounded-xl bg-[#ef4444] hover:bg-[#dc2626] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow"
                      >
                        <PhoneOff className="w-4 h-4" />
                        <span>{pt.declineCallBtn}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Connected Live Call Dialogue */}
                {!ringingCall && liveCall && (
                  <div
                    data-testid="phone-live-call-card"
                    className="rounded-2xl border-2 border-[#16a34a] bg-gradient-to-b from-[#14532d] to-[#0f291e] text-[#f0fdf4] p-3.5 shadow-lg space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-11 h-11 rounded-full flex items-center justify-center text-xl border-2 shrink-0"
                          style={{
                            backgroundColor: VILLAGER_PROFILES[liveCall.villagerId].colorHex,
                            borderColor: VILLAGER_PROFILES[liveCall.villagerId].ringHex,
                          }}
                        >
                          {VILLAGER_PROFILES[liveCall.villagerId].avatarEmoji}
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-white truncate">
                            {VILLAGER_PROFILES[liveCall.villagerId].name[callLang]}
                          </div>
                          <div className="text-[10px] text-[#bbf7d0] truncate">
                            {VILLAGER_PROFILES[liveCall.villagerId].role[callLang]}
                          </div>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-[#22c55e]/30 border border-[#4ade80] text-[10px] font-bold text-[#bbf7d0] shrink-0">
                        ● {pt.callActiveStatus}
                      </span>
                    </div>

                    <div className="rounded-xl bg-black/25 border border-white/15 p-2.5 text-xs leading-relaxed text-[#f0fdf4]">
                      “{liveCall.message[callLang]}”
                    </div>

                    {liveCall.reward && liveCall.rewardClaimed && (
                      <div className="rounded-lg bg-[#fde047]/20 border border-[#fde047]/60 px-2.5 py-1.5 text-[11px] font-bold text-[#fef08a] text-center">
                        {liveCall.reward.kind === 'gold'
                          ? pt.giftGoldNote.replace('{n}', String(liveCall.reward.amount))
                          : pt.giftStaminaNote.replace('{n}', String(liveCall.reward.amount))}
                      </div>
                    )}

                    {!liveCall.replied ? (
                      <button
                        type="button"
                        data-testid="phone-call-reply-btn"
                        onClick={() => onReplyCall?.(liveCall.id)}
                        className="w-full min-h-[36px] rounded-xl bg-[#ecfdf5] hover:bg-white text-[#065f46] font-bold text-xs px-3 py-1.5 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{liveCall.replyOption[callLang]}</span>
                      </button>
                    ) : (
                      <div className="rounded-xl bg-[#16a34a]/30 border border-[#86efac]/50 px-2.5 py-1.5 text-[11px] text-[#dcfce7]">
                        ✓ {liveCall.replyAck[callLang]}
                      </div>
                    )}

                    <button
                      type="button"
                      data-testid="phone-call-end-btn"
                      onClick={() => onEndCall?.(liveCall.id)}
                      className="w-full min-h-[36px] rounded-xl bg-[#ef4444] hover:bg-[#dc2626] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <PhoneOff className="w-3.5 h-3.5" />
                      <span>{pt.endCallBtn}</span>
                    </button>
                  </div>
                )}

                {/* Request / Trigger Villager Check-in Call */}
                <button
                  type="button"
                  data-testid="phone-ring-villager-btn"
                  onClick={() => onRequestVillagerCall?.()}
                  className="w-full min-h-[38px] rounded-xl bg-gradient-to-r from-[#10b981] to-[#059669] hover:from-[#059669] hover:to-[#047857] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <PhoneIncoming className="w-4 h-4" />
                  <span>{pt.ringNewCallBtn}</span>
                </button>

                {/* Recent Calls History */}
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-[#4a321f] px-0.5">{pt.recentCallsHeader}</div>
                  {calls.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#b58d5e] bg-[#fdf7ea] p-4 text-center text-[11px] text-[#694d36] leading-relaxed">
                      {pt.noCallsYet}
                    </div>
                  ) : (
                    <div className="space-y-2" data-testid="phone-calls-log">
                      {calls.map((call) => {
                        const prof = VILLAGER_PROFILES[call.villagerId];
                        return (
                          <div
                            key={call.id}
                            className={`rounded-xl border p-2.5 space-y-1.5 ${
                              call.status === 'ringing'
                                ? 'bg-[#ecfdf5] border-[#16a34a]'
                                : call.status === 'missed'
                                ? 'bg-[#fef2f2] border-[#fca5a5]'
                                : 'bg-white/90 border-[#c9a574]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-8 h-8 rounded-full flex items-center justify-center text-base shrink-0 border"
                                  style={{ backgroundColor: prof.colorHex, borderColor: prof.ringHex }}
                                >
                                  {prof.avatarEmoji}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-[#2c1e14] truncate">
                                    {prof.name[callLang]}
                                  </div>
                                  <div className="text-[10px] text-[#694d36] font-mono-tabular">
                                    D{call.day} · {call.timeLabel}
                                  </div>
                                </div>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                  call.status === 'missed'
                                    ? 'bg-[#fee2e2] text-[#b91c1c]'
                                    : call.status === 'ringing'
                                    ? 'bg-[#bbf7d0] text-[#14532d]'
                                    : 'bg-[#dcfce7] text-[#166534]'
                                }`}
                              >
                                {call.status === 'missed' ? (
                                  <PhoneMissed className="w-3 h-3" />
                                ) : (
                                  <PhoneIncoming className="w-3 h-3" />
                                )}
                                <span>
                                  {call.status === 'missed'
                                    ? pt.callMissedStatus
                                    : call.status === 'ringing'
                                    ? pt.callingLabel
                                    : pt.callAnsweredStatus}
                                </span>
                              </span>
                            </div>
                            <p className="text-[11px] text-[#4a321f] leading-snug line-clamp-2">
                              {call.message[callLang]}
                            </p>
                            <div className="flex items-center justify-end gap-1.5">
                              {call.status === 'ringing' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onAnswerCall?.(call.id)}
                                    className="px-2.5 py-1 rounded-lg bg-[#16a34a] text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    {pt.answerCallBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeclineCall?.(call.id)}
                                    className="px-2.5 py-1 rounded-lg bg-[#ef4444] text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    {pt.declineCallBtn}
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onRequestVillagerCall?.(call.villagerId)}
                                  className="px-2.5 py-1 rounded-lg bg-[#f5e7c8] hover:bg-[#fde68a] border border-[#b58d5e] text-[#3b2514] text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <PhoneCall className="w-3 h-3" />
                                  <span>{pt.callBackBtn}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Village Contacts Directory */}
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-[#4a321f] px-0.5">{pt.contactsHeader}</div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {VILLAGER_ORDER.map((vid) => {
                      const prof = VILLAGER_PROFILES[vid];
                      const unlocked =
                        prof.unlockedRealm === 'homestead' ||
                        Boolean(world.unlockedRealms?.includes(prof.unlockedRealm));
                      return (
                        <div
                          key={vid}
                          className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 ${
                            unlocked
                              ? 'bg-white/85 border-[#c9a574]'
                              : 'bg-[#f5ead6]/60 border-[#d6c2a3] opacity-75'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-8 h-8 rounded-full flex items-center justify-center text-base shrink-0 border"
                              style={{ backgroundColor: prof.colorHex, borderColor: prof.ringHex }}
                            >
                              {prof.avatarEmoji}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#2c1e14] truncate">
                                {prof.name[callLang]}
                              </div>
                              <div className="text-[10px] text-[#694d36] truncate">
                                {unlocked ? prof.role[callLang] : pt.lockedRealmHint}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() => onRequestVillagerCall?.(vid)}
                            className="px-2.5 py-1 rounded-lg bg-[#16a34a] hover:bg-[#15803d] disabled:bg-[#9ca3af] text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed shrink-0"
                          >
                            <PhoneCall className="w-3 h-3" />
                            <span>{pt.callBackBtn}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 2. AI FARM ADVISOR APP */}
            {activeApp === 'advisor' && (
              <div className="flex flex-col h-full min-h-[380px] gap-2">
                <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#ecfdf5] border border-[#34d399]/60 text-[11px] font-semibold text-[#065f46] cursor-pointer shrink-0">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#16a34a]" />
                    <span>{pt.advisorContextToggle}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={attachContext}
                    onChange={(e) => setAttachContext(e.target.checked)}
                    className="accent-[#16a34a] w-4 h-4 cursor-pointer"
                  />
                </label>

                <div
                  ref={chatScrollRef}
                  data-testid="advisor-messages"
                  className="flex-1 min-h-0 overflow-y-auto modal-scroll space-y-2 rounded-xl bg-white/80 border border-[#c9a574]/70 p-2.5"
                >
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-line ${
                        m.role === 'user'
                          ? 'bg-[#4d331f] text-[#fdf3dc] ms-6 font-medium'
                          : m.role === 'error'
                          ? 'bg-[#fee2e2] border border-[#ef4444] text-[#991b1b] me-3 font-semibold'
                          : 'bg-[#ecfdf5] border border-[#86efac] text-[#14532d] me-3'
                      }`}
                    >
                      {m.text}
                    </div>
                  ))}
                  {advisorLoading && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ecfdf5] border border-[#86efac] text-xs font-semibold text-[#166534]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{pt.advisorThinking}</span>
                    </div>
                  )}
                </div>

                {/* Quick Question Chips */}
                <div className="flex flex-wrap gap-1.5 shrink-0">
                  {pt.advisorQuickPrompts.map((promptText) => (
                    <button
                      key={promptText}
                      type="button"
                      disabled={advisorLoading}
                      onClick={() => void submitAdvisorQuestion(promptText)}
                      className="px-2 py-1 rounded-lg bg-[#f5e7c8] hover:bg-[#fde68a] border border-[#b58d5e]/70 text-[10px] font-bold text-[#3b2514] cursor-pointer disabled:opacity-50 text-start"
                    >
                      {promptText}
                    </button>
                  ))}
                </div>

                {/* Input Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submitAdvisorQuestion(questionInput);
                  }}
                  className="flex gap-1.5 shrink-0"
                >
                  <input
                    type="text"
                    maxLength={350}
                    value={questionInput}
                    onChange={(e) => setQuestionInput(e.target.value)}
                    placeholder={pt.advisorPlaceholder}
                    data-testid="advisor-input"
                    className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-xl bg-white border-2 border-[#b58d5e] text-xs font-medium text-[#2c1e14] focus:outline-none focus:border-[#16a34a]"
                  />
                  <button
                    type="submit"
                    disabled={advisorLoading || !questionInput.trim()}
                    data-testid="advisor-send-btn"
                    className="wood-button-primary min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{pt.advisorSend}</span>
                  </button>
                </form>
              </div>
            )}

            {/* 3. SCRAPBOOK CAMERA & PHOTO ALBUM APP */}
            {activeApp === 'album' && !selectedPhoto && (
              <div className="space-y-3">
                {/* Camera Capture Panel */}
                <div className="rounded-xl border-2 border-[#0284c7]/50 bg-white/90 p-3 space-y-2 shadow-sm">
                  <input
                    type="text"
                    maxLength={72}
                    value={snapCaptionDraft}
                    onChange={(e) => setSnapCaptionDraft(e.target.value)}
                    placeholder={pt.albumCaptionPlaceholder}
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[#faf6ec] border border-[#c9a574] text-xs text-[#2c1e14] focus:outline-none focus:border-[#0284c7]"
                  />
                  <button
                    type="button"
                    data-testid="phone-snap-photo-btn"
                    onClick={handleSnapInPhone}
                    className="w-full min-h-[40px] rounded-xl bg-gradient-to-r from-[#0284c7] to-[#2563eb] hover:from-[#0369a1] hover:to-[#1d4ed8] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{pt.albumSnapBtn}</span>
                  </button>
                  {albumFeedback && (
                    <div className="text-[11px] font-bold text-[#15803d] text-center">
                      {albumFeedback}
                    </div>
                  )}
                </div>

                {/* Saved Gallery */}
                <div className="flex items-center justify-between text-xs font-bold text-[#4a321f] px-0.5">
                  <span>{pt.appAlbum}</span>
                  <span className="font-mono-tabular text-[#694d36]">
                    {pt.albumCountBadge.replace('{n}', String(photos.length))}
                  </span>
                </div>

                {photos.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#b58d5e] bg-[#fdf7ea] p-6 text-center text-xs text-[#694d36] leading-relaxed">
                    {pt.albumEmpty}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5" data-testid="phone-album-grid">
                    {photos.map((photo) => (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => openPhotoDetail(photo)}
                        className="rounded-xl border-2 border-[#b58d5e] bg-[#fdf5e2] p-1.5 text-start hover:border-[#0284c7] cursor-pointer shadow-sm transition-colors flex flex-col gap-1"
                      >
                        <img
                          src={photo.dataUrl}
                          alt={photo.caption || `Day ${photo.day}`}
                          className="w-full aspect-[4/3] object-cover rounded-lg border border-[#3d2817]/30 bg-[#1b1612]"
                        />
                        <div className="px-0.5">
                          <div className="text-[10px] font-bold text-[#2c1e14] truncate">
                            {photo.caption || `${photo.realmLabel} · D${photo.day}`}
                          </div>
                          <div className="text-[9px] text-[#694d36] truncate">
                            {photo.seasonLabel} · {photo.restorationPct}%
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 3B. ALBUM DETAIL VIEW */}
            {activeApp === 'album' && selectedPhoto && (
              <div className="space-y-3">
                <div className="rounded-xl border-2 border-[#8b5e34] bg-[#fdf5e2] p-2 shadow">
                  <img
                    src={selectedPhoto.dataUrl}
                    alt={selectedPhoto.caption || `Day ${selectedPhoto.day}`}
                    className="w-full rounded-lg border border-[#3d2817]/40 bg-[#1b1612]"
                  />
                  <div className="mt-2 px-1 space-y-1">
                    <div className="text-xs font-bold text-[#2c1e14]">
                      {selectedPhoto.realmLabel} · {isRtl ? `اليوم ${selectedPhoto.day}` : `Day ${selectedPhoto.day}`}
                    </div>
                    <div className="text-[11px] text-[#694d36]">
                      {selectedPhoto.seasonLabel} · {selectedPhoto.weatherLabel} · Eco {selectedPhoto.ecoScore}% · {selectedPhoto.restorationPct}%
                    </div>
                  </div>
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    maxLength={72}
                    value={detailCaptionDraft}
                    onChange={(e) => setDetailCaptionDraft(e.target.value)}
                    placeholder={pt.albumCaptionPlaceholder}
                    className="flex-1 min-w-0 min-h-[36px] px-2.5 py-1 rounded-lg bg-white border border-[#b58d5e] text-xs text-[#2c1e14]"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdatePhotoCaption(selectedPhoto.id, detailCaptionDraft)}
                    className="wood-button-primary min-h-[36px] px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{pt.albumSaveCaption}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => downloadScrapbookPhoto(selectedPhoto)}
                    className="wood-button min-h-[38px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-[#7dd3fc]" />
                    <span>{pt.albumDownloadBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = selectedPhoto.id;
                      setSelectedPhotoId(null);
                      onDeletePhoto(targetId);
                    }}
                    className="min-h-[38px] rounded-xl bg-[#fee2e2] hover:bg-[#fecaca] border border-[#ef4444] text-[#991b1b] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{pt.albumDeleteBtn}</span>
                  </button>
                </div>
              </div>
            )}

            {/* 4. WEATHER & NASA FORECAST APP */}
            {activeApp === 'weather' && (
              <div className="space-y-3">
                <div className="rounded-xl border-2 border-[#0ea5e9]/60 bg-gradient-to-br from-[#e0f2fe] to-[#bae6fd]/60 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0369a1]">{pt.weatherTodayLabel}</span>
                    <WeatherIcon weather={world.weather} className="w-6 h-6" />
                  </div>
                  <div className="font-display font-bold text-lg text-[#0c4a6e]">
                    {translateWeather(world.weather, lang)}
                  </div>
                  <p className="text-xs text-[#075985] leading-relaxed">
                    {weatherDescription(world.weather)}
                  </p>
                </div>

                <div className="rounded-xl border-2 border-[#b58d5e] bg-[#fdf5e2] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#4a321f]">{pt.weatherTomorrowLabel}</span>
                    <Satellite className="w-4 h-4 text-[#0284c7]" />
                  </div>
                  {nasaReady && world.forecastWeather ? (
                    <>
                      <div className="flex items-center gap-2 font-display font-bold text-base text-[#0c4a6e]">
                        <WeatherIcon weather={world.forecastWeather} className="w-5 h-5" />
                        <span>{translateWeather(world.forecastWeather, lang)}</span>
                      </div>
                      <p className="text-[11px] text-[#065f46]">{pt.weatherStationActive}</p>
                    </>
                  ) : (
                    <p className="text-xs text-[#694d36] leading-relaxed">{pt.weatherStationHint}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigateModal('nasa')}
                    className="wood-button w-full min-h-[38px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Satellite className="w-4 h-4 text-[#7dd3fc]" />
                    <span>{pt.shortcutNasa}</span>
                  </button>
                </div>
              </div>
            )}

            {/* 5. MARKET & DAILY ORDER APP */}
            {activeApp === 'market' && (
              <div className="space-y-3">
                {world.marketSurgeCrop && (
                  <div className="rounded-xl border-2 border-[#f59e0b] bg-gradient-to-br from-[#fef3c7] to-[#fde68a]/65 p-3.5 space-y-1">
                    <div className="text-xs font-bold text-[#92400e]">{pt.marketSurgeLabel}</div>
                    <div className="font-display font-bold text-base text-[#78350f]">
                      {getItemLabel(world.marketSurgeCrop, lang).name}
                    </div>
                    <div className="text-[11px] text-[#92400e]/90">
                      {CROPS[world.marketSurgeCrop as keyof typeof CROPS]
                        ? `${Math.round(CROPS[world.marketSurgeCrop as keyof typeof CROPS].sellPrice * 1.5)}g`
                        : '+50%'}
                    </div>
                  </div>
                )}

                {dailyOrder && (
                  <div className="rounded-xl border-2 border-[#b58d5e] bg-[#fdf5e2] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#4a321f]">{pt.marketOrderLabel}</span>
                      <span className="px-2 py-0.5 rounded bg-[#4d331f] text-[#fde047] text-[10px] font-mono-tabular font-bold">
                        +{dailyOrder.rewardGold}g · +{dailyOrder.rewardStamina}⚡
                      </span>
                    </div>
                    {dailyOrder.completed ? (
                      <div className="text-xs font-bold text-[#15803d]">{pt.marketOrderDone}</div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-xs font-bold text-[#2c1e14]">
                          <span>{getItemLabel(dailyOrder.cropId, lang).name}</span>
                          <span className="font-mono-tabular">
                            {orderOwnedQty}/{dailyOrder.requiredQty}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={!orderReady}
                          onClick={onFulfillOrder}
                          className="wood-button-primary w-full min-h-[38px] rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          {pt.marketFulfillBtn}
                        </button>
                      </>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onNavigateModal('shop')}
                  className="wood-button w-full min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-[#fde047]" />
                  <span>{pt.marketOpenShopBtn}</span>
                </button>
              </div>
            )}

            {/* 6. ECO-SCORE & RELICS APP */}
            {activeApp === 'eco' && (
              <div className="space-y-3">
                <div className="rounded-xl border-2 border-[#16a34a]/70 bg-[#ecfdf5] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#14532d]">{fx.ecoScoreLabel}</span>
                    <span className="font-mono-tabular font-bold text-base text-[#15803d]">
                      {eco.total}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#bbf7d0] overflow-hidden">
                    <div
                      className="h-full bg-[#16a34a] transition-[width] duration-300"
                      style={{ width: `${eco.total}%` }}
                    />
                  </div>
                  <div className="space-y-1 text-[11px] text-[#065f46]">
                    <div className="flex justify-between">
                      <span>{fx.ecoEnergyLabel}</span>
                      <span className="font-mono-tabular font-bold">{eco.energyScore}/35</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{fx.ecoWaterSoilLabel}</span>
                      <span className="font-mono-tabular font-bold">{eco.waterSoilScore}/35</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{fx.ecoBioLabel}</span>
                      <span className="font-mono-tabular font-bold">{eco.biodiversityScore}/30</span>
                    </div>
                    {eco.pestPenalty > 0 && (
                      <div className="flex justify-between text-[#dc2626] font-bold">
                        <span>{fx.ecoPestPenaltyLabel}</span>
                        <span className="font-mono-tabular">-{eco.pestPenalty}</span>
                      </div>
                    )}
                  </div>
                  <div className="rounded-lg bg-white/80 border border-[#86efac] px-2.5 py-1.5 text-[11px] font-bold text-[#14532d]">
                    {eco.dividendGold > 0
                      ? fx.ecoDividendActive.replace('{g}', String(eco.dividendGold))
                      : fx.ecoDividendHint}
                  </div>
                </div>

                <div className="rounded-xl border-2 border-[#b58d5e] bg-[#fdf5e2] p-3 space-y-2">
                  <div className="text-xs font-bold text-[#2c1e14]">{pt.ecoRelicsTitle}</div>
                  <div className="space-y-1.5">
                    {RELIC_ORDER.map((relicId) => {
                      const rel = RELIC_DEFS[relicId];
                      const owned = world.collectedRelics?.includes(rel.id);
                      const lbl = getRelicLabel(rel.id, lang);
                      return (
                        <div
                          key={rel.id}
                          className={`rounded-lg px-2.5 py-1.5 border text-[11px] flex items-center justify-between gap-2 ${
                            owned
                              ? 'bg-[#f3e8ff] border-[#a855f7] text-[#4c1d95] font-bold'
                              : 'bg-white/60 border-[#d6c2a3] text-[#8a7055] opacity-75'
                          }`}
                        >
                          <span className="truncate">{lbl.name}</span>
                          <span className="shrink-0">{owned ? '✦' : '🔒'}</span>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateModal('almanac')}
                    className="wood-button w-full min-h-[36px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#fde047]" />
                    <span>{pt.ecoOpenAlmanacBtn}</span>
                  </button>
                </div>
              </div>
            )}

            {/* 7. QUICK APPS & AUDIO SHORTCUTS */}
            {activeApp === 'shortcuts' && (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigateModal('craft')}
                  className="wood-button min-h-[54px] rounded-xl p-2.5 text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Hammer className="w-4 h-4 text-[#fde047] shrink-0" />
                  <span className="text-start">{pt.shortcutKitchen}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateModal('missions')}
                  className="wood-button min-h-[54px] rounded-xl p-2.5 text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Trophy className="w-4 h-4 text-[#fde047] shrink-0" />
                  <span className="text-start">{pt.shortcutMissions}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateModal('portals')}
                  className="wood-button min-h-[54px] rounded-xl p-2.5 text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-[#c084fc] shrink-0" />
                  <span className="text-start">{pt.shortcutPortals}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateModal('fun')}
                  className="wood-button min-h-[54px] rounded-xl p-2.5 text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#fde047] shrink-0" />
                  <span className="text-start">{pt.shortcutFun}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateModal('nasa')}
                  className="wood-button min-h-[54px] rounded-xl p-2.5 text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Satellite className="w-4 h-4 text-[#7dd3fc] shrink-0" />
                  <span className="text-start">{pt.shortcutNasa}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="wood-button min-h-[54px] rounded-xl p-2.5 text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4 text-[#fca5a5] shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#86efac] shrink-0" />
                  )}
                  <span className="text-start">
                    {muted ? pt.shortcutAudioOff : pt.shortcutAudioOn}
                  </span>
                </button>
                {isMultiplayer && (
                  <button
                    type="button"
                    onClick={() => onNavigateModal('coop_hub')}
                    className="col-span-2 wood-button-primary min-h-[48px] rounded-xl p-2.5 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-[#fde047]" />
                    <span>{pt.shortcutCoop}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Bottom Phone Dock Navigation */}
          <div className="px-2 py-2 bg-[#2d1f15] border-t border-[#593c26] flex items-center justify-around gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSelectedPhotoId(null);
                setActiveApp('home');
              }}
              aria-label={pt.homeBtn}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                activeApp === 'home' ? 'bg-[#634128] text-[#fde047]' : 'text-[#d6c2a3] hover:text-white'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>{pt.homeBtn}</span>
            </button>
            <button
              type="button"
              data-testid="phone-dock-calls"
              onClick={() => {
                setSelectedPhotoId(null);
                setActiveApp('calls');
              }}
              aria-label={pt.appCalls}
              className={`relative px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                activeApp === 'calls' ? 'bg-[#047857] text-[#ecfdf5]' : 'text-[#d6c2a3] hover:text-white'
              }`}
            >
              <Phone className={`w-3.5 h-3.5 ${ringingCall ? 'text-[#4ade80] animate-pulse' : ''}`} />
              <span>{pt.appCalls}</span>
              {callBadgeCount > 0 && (
                <span className="px-1 min-w-[14px] h-3.5 rounded-full bg-[#ef4444] text-white text-[9px] font-mono-tabular font-bold flex items-center justify-center">
                  {ringingCall ? '!' : callBadgeCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedPhotoId(null);
                setActiveApp('advisor');
              }}
              aria-label={pt.appAdvisor}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                activeApp === 'advisor' ? 'bg-[#166534] text-[#bbf7d0]' : 'text-[#d6c2a3] hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{pt.appAdvisor}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedPhotoId(null);
                setActiveApp('album');
              }}
              aria-label={pt.appAlbum}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                activeApp === 'album' ? 'bg-[#0369a1] text-[#e0f2fe]' : 'text-[#d6c2a3] hover:text-white'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{photos.length > 0 ? photos.length : pt.appAlbum}</span>
            </button>
          </div>
        </div>

        {/* Bottom Bezel Home Pill */}
        <div className="pt-1.5 flex justify-center shrink-0">
          <div className="w-20 h-1 rounded-full bg-[#6b482e]" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
