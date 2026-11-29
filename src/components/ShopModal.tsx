import { useState } from 'react';
import { Home, MapPin, PackageCheck, Search, Sparkles, TrendingUp, X } from 'lucide-react';
import {
  CAT_PRICE,
  CHICKEN_PRICE,
  COW_PRICE,
  CROPS,
  DOG_PRICE,
  EXPANSION_DEED_COSTS,
  HOUSE_UPGRADE_COSTS,
  ITEMS,
  MAX_CATS,
  MAX_CHICKENS,
  MAX_COWS,
  MAX_DOGS,
  MAX_SHEEP,
  SHEEP_PRICE,
  SHOP_CATALOG,
} from '../game/constants';
import { getFeatureText, getItemLabel, translateSeason, UI_TEXT, type Language } from '../game/i18n';
import type {
  CropType,
  DailyOrder,
  ExpansionZoneId,
  ItemId,
  Season,
  ToolType,
  ToolUpgrades,
  TravelingMerchantDeal,
} from '../game/types';
import { CatIcon, ChickenIcon, CoinIcon, CowIcon, DogIcon, ItemIcon, SheepIcon } from './PixelIcons';

interface ShopModalProps {
  lang: Language;
  gold: number;
  season: Season;
  inventory: Partial<Record<ItemId, number>>;
  upgrades: ToolUpgrades;
  chickensCount: number;
  cowsCount?: number;
  sheepCount?: number;
  hasDog?: boolean;
  hasCat?: boolean;
  marketSurgeCrop?: CropType;
  dailyOrder?: DailyOrder;
  unlockedExpansions?: ExpansionZoneId[];
  houseLevel?: 1 | 2 | 3;
  merchantDeals?: TravelingMerchantDeal[];
  onBuyMerchantDeal?: (dealIndex: number) => void;
  onUpgradeHouse?: () => void;
  onExpandLand?: (zone: ExpansionZoneId) => void;
  onFulfillOrder?: () => void;
  onBuyItem: (id: ItemId, qty: number) => void;
  onSellItem: (id: ItemId, qty: number) => void;
  onUpgradeTool: (tool: ToolType) => void;
  onBuyChicken: () => void;
  onBuyCow?: () => void;
  onBuySheep?: () => void;
  onBuyDog?: () => void;
  onBuyCat?: () => void;
  initialTab?: 'seeds' | 'sell' | 'upgrades';
  onClose: () => void;
}

export function ShopModal({
  lang,
  gold,
  season,
  inventory,
  upgrades,
  chickensCount,
  cowsCount = 0,
  sheepCount = 0,
  hasDog = false,
  hasCat = false,
  marketSurgeCrop,
  dailyOrder,
  unlockedExpansions = [],
  houseLevel = 1,
  merchantDeals = [],
  onBuyMerchantDeal,
  onUpgradeHouse,
  onExpandLand,
  onFulfillOrder,
  onBuyItem,
  onSellItem,
  onUpgradeTool,
  onBuyChicken,
  onBuyCow,
  onBuySheep,
  onBuyDog,
  onBuyCat,
  initialTab = 'seeds',
  onClose,
}: ShopModalProps) {
  const [tab, setTab] = useState<'seeds' | 'sell' | 'upgrades'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [seedFilter, setSeedFilter] = useState<'all' | 'in_season' | 'trees_care'>('all');
  const [decorFilter, setDecorFilter] = useState<'all' | 'artisan' | 'tech' | 'defense' | 'decor'>('all');
  const t = UI_TEXT[lang];
  const fx = getFeatureText(lang);
  const qNorm = searchQuery.trim().toLowerCase();

  const sellableItems = (Object.entries(inventory) as [ItemId, number][]).filter(
    ([id, count]) =>
      count > 0 &&
      (ITEMS[id]?.category === 'crop' || ITEMS[id]?.category === 'consumable') &&
      Boolean(ITEMS[id]?.sellPrice)
  );

  const TREE_CARE_IDS = new Set<ItemId>([
    'apple_sapling',
    'olive_sapling',
    'palm_sapling',
    'fertilizer',
    'bio_mulch',
    'pest_spray',
  ]);
  const ARTISAN_IDS = new Set<ItemId>([
    'cooking_stove',
    'community_chest',
    'grain_mill',
    'juice_press',
    'beehive',
    'cheese_press',
    'butter_churn',
    'jam_maker',
    'tea_kettle',
    'windmill',
    'wishing_fountain',
  ]);
  const TECH_IDS = new Set<ItemId>([
    'nasa_station',
    'greenhouse',
    'rain_tank',
    'shade_net',
    'drip_sprinkler',
    'sprinkler',
    'sensor',
    'compost',
  ]);
  const DEFENSE_IDS = new Set<ItemId>([
    'sonic_repeller',
    'thorn_hedge',
    'ladybug_house',
    'owl_box',
    'fence',
    'scarecrow',
  ]);

  const matchesSearch = (id: ItemId): boolean => {
    if (!qNorm) return true;
    const lbl = getItemLabel(id, lang);
    const enName = ITEMS[id]?.name ?? '';
    return (
      lbl.name.toLowerCase().includes(qNorm) ||
      lbl.description.toLowerCase().includes(qNorm) ||
      enName.toLowerCase().includes(qNorm)
    );
  };

  const seedItems = SHOP_CATALOG.filter((c) => {
    if (c.tab !== 'seeds' || !ITEMS[c.id]) return false;
    if (!matchesSearch(c.id)) return false;
    if (seedFilter === 'trees_care') return TREE_CARE_IDS.has(c.id);
    if (seedFilter === 'in_season') {
      const cropType = ITEMS[c.id].cropType;
      return Boolean(cropType && CROPS[cropType]?.favoriteSeasons.includes(season));
    }
    return true;
  });

  const decorItems = SHOP_CATALOG.filter((c) => {
    if (c.tab !== 'decor' || !ITEMS[c.id]) return false;
    if (!matchesSearch(c.id)) return false;
    if (decorFilter === 'artisan') return ARTISAN_IDS.has(c.id);
    if (decorFilter === 'tech') return TECH_IDS.has(c.id);
    if (decorFilter === 'defense') return DEFENSE_IDS.has(c.id);
    if (decorFilter === 'decor') {
      return !ARTISAN_IDS.has(c.id) && !TECH_IDS.has(c.id) && !DEFENSE_IDS.has(c.id);
    }
    return true;
  });

  const toolRows: { tool: ToolType; name: string; level: number; benefit: string }[] = [
    { tool: 'hoe', name: t.hoeName, level: upgrades.hoeLevel, benefit: t.hoeBenefit },
    { tool: 'watering_can', name: t.canName, level: upgrades.canLevel, benefit: t.canBenefit },
    { tool: 'axe', name: t.axeName, level: upgrades.axeLevel, benefit: t.axeBenefit },
  ];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center safe-area-modal bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-label={t.shopTitle}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      <div className="parchment-panel rounded-xl w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 sm:py-3.5 border-b-2 border-[#c9b086] bg-[#ebd8b5] shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2c1e14] truncate">{t.shopTitle}</h2>
            <p className="text-xs text-[#694d36] truncate">
              {t.shopSub.replace('{season}', translateSeason(season, lang))}
            </p>
          </div>
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="flex items-center gap-1.5 font-mono-tabular font-bold text-base sm:text-lg text-[#7d5207]">
              <CoinIcon className="w-5 h-5" />
              <span>{Math.round(gold)}g</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'ar' ? 'إغلاق سوق القرية' : 'Close Village Shop'}
              className="wood-button p-1.5 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 px-4 sm:px-5 pt-2.5 sm:pt-3 pb-2 border-b border-[#d9c39c] overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setTab('seeds')}
            className={`px-3.5 py-1.5 rounded-md text-sm font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'seeds' ? 'bg-[#3d7a47] text-white' : 'bg-[#e5d2af] text-[#4a3322] hover:bg-[#dbc39a]'
            }`}
          >
            {t.seedsTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('sell')}
            className={`px-3.5 py-1.5 rounded-md text-sm font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'sell' ? 'bg-[#3d7a47] text-white' : 'bg-[#e5d2af] text-[#4a3322] hover:bg-[#dbc39a]'
            }`}
          >
            {t.sellTab} ({sellableItems.reduce((acc, [, q]) => acc + q, 0)})
          </button>
          <button
            type="button"
            onClick={() => setTab('upgrades')}
            className={`px-3.5 py-1.5 rounded-md text-sm font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'upgrades' ? 'bg-[#3d7a47] text-white' : 'bg-[#e5d2af] text-[#4a3322] hover:bg-[#dbc39a]'
            }`}
          >
            {t.upgradesTab}
          </button>
        </div>

        {/* Daily Village Order Banner */}
        {dailyOrder && (
          <div
            data-testid="daily-order-card"
            className={`mx-5 mt-3 p-3 rounded-lg border flex flex-wrap items-center justify-between gap-3 ${
              dailyOrder.completed
                ? 'bg-[#e6f4ea] border-[#7bbd8c]'
                : 'bg-[#fef6dc] border-[#cfa859]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <ItemIcon id={dailyOrder.cropId} className="w-8 h-8 shrink-0" />
              <div className="min-w-0">
                <div className="font-bold text-xs sm:text-sm text-[#2c1e14] flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1">
                    <PackageCheck className="w-4 h-4 text-[#8c5a14]" />
                    {t.dailyOrderTitle}:
                  </span>
                  <span>
                    {getItemLabel(dailyOrder.cropId, lang).name}{' '}
                    <span className="font-mono-tabular">
                      ({Math.min(inventory[dailyOrder.cropId] ?? 0, dailyOrder.requiredQty)}/
                      {dailyOrder.requiredQty})
                    </span>
                  </span>
                </div>
                <div className="text-[11px] text-[#694d36] flex flex-wrap items-center gap-1.5">
                  <span>{t.dailyOrderSub}</span>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="font-mono-tabular font-bold text-[#7d5207]">
                    +{dailyOrder.rewardGold}g
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular font-bold text-[#2f6e3a]">
                    {t.staminaBonus.replace('{n}', String(dailyOrder.rewardStamina))}
                  </span>
                </div>
              </div>
            </div>
            {dailyOrder.completed ? (
              <span className="px-3 py-1 rounded bg-[#3d7a47] text-white text-xs font-bold whitespace-nowrap">
                {t.orderDoneLabel}
              </span>
            ) : (
              <button
                type="button"
                disabled={(inventory[dailyOrder.cropId] ?? 0) < dailyOrder.requiredQty}
                onClick={onFulfillOrder}
                className="wood-button-primary px-3 py-1.5 rounded text-xs font-bold disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                {t.deliverOrderBtn} (+{dailyOrder.rewardGold}g)
              </button>
            )}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto modal-scroll p-4 sm:p-5 space-y-3">
          {tab === 'seeds' && merchantDeals.length > 0 && onBuyMerchantDeal && (
            <div
              data-testid="traveling-merchant-card"
              className="p-3 rounded-lg bg-[#f3e8ff] border-2 border-[#a855f7] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-[#4c1d95]">
                  <Sparkles className="w-4 h-4 text-[#9333ea]" />
                  <span>{fx.merchantHeader}</span>
                </div>
                <span className="text-[10px] font-semibold text-[#6b21a8]">{fx.merchantSub}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {merchantDeals.map((deal, idx) => {
                  const lbl = getItemLabel(deal.itemId, lang);
                  const discountPct =
                    deal.originalPrice > deal.price
                      ? Math.round(((deal.originalPrice - deal.price) / deal.originalPrice) * 100)
                      : 0;
                  return (
                    <div
                      key={`${deal.itemId}-${idx}`}
                      className="flex items-center justify-between gap-2 p-2 rounded bg-[#faf5ff] border border-[#d8b4fe]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ItemIcon id={deal.itemId} className="w-7 h-7 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#2c1e14] truncate">
                            {lbl.name} <span className="font-mono-tabular">x{deal.qty}</span>
                          </div>
                          {discountPct > 0 && (
                            <div className="flex items-center gap-1 text-[10px] font-mono-tabular">
                              <span className="line-through text-[#7c6a8d]">{deal.originalPrice}g</span>
                              <span className="px-1 rounded bg-[#dcfce7] text-[#15803d] font-bold">
                                {fx.merchantSaveBadge.replace('{pct}', String(discountPct))}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={deal.bought || gold < deal.price}
                        onClick={() => onBuyMerchantDeal(idx)}
                        className="wood-button-primary px-2 py-1 rounded text-[11px] font-bold disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {deal.bought ? fx.merchantSoldOut : `${deal.price}g`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'seeds' && (
            <div className="flex flex-wrap items-center gap-2 pb-1">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3.5 h-3.5 text-[#7a5a3a] absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={fx.searchPlaceholder}
                  className="w-full ps-8 pe-2.5 py-1.5 rounded-lg bg-[#fbf2e1] border border-[#c9b086] text-xs text-[#2c1e14] focus:outline-none focus:border-[#3d7a47]"
                />
              </div>
              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    ['all', fx.filterAll],
                    ['in_season', fx.filterInSeason],
                    ['trees_care', fx.filterTreesCare],
                  ] as const
                ).map(([fId, fLabel]) => (
                  <button
                    key={fId}
                    type="button"
                    onClick={() => setSeedFilter(fId)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      seedFilter === fId
                        ? 'bg-[#3d7a47] text-white'
                        : 'bg-[#e5d2af] text-[#4a3322] hover:bg-[#dbc39a]'
                    }`}
                  >
                    {fLabel}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'seeds' && seedItems.length === 0 && (
            <div className="text-center py-6 text-xs text-[#694d36]">{fx.noFilterResults}</div>
          )}

          {tab === 'seeds' &&
            seedItems.map(({ id }) => {
              const def = ITEMS[id];
              const label = getItemLabel(id, lang);
              const crop = def.cropType ? CROPS[def.cropType] : null;
              const inSeason = crop ? crop.favoriteSeasons.includes(season) : false;
              const owned = inventory[id] ?? 0;
              const price = def.buyPrice ?? 0;

              return (
                <div
                  key={id}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3 rounded-lg bg-[#fbf2e1] border border-[#d6be96]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ItemIcon id={id} className="w-9 h-9 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#2c1e14] flex flex-wrap items-center gap-2">
                        <span>{label.name}</span>
                        {inSeason && (
                          <span className="text-xs font-medium text-[#2f6e3a]">{t.inSeason}</span>
                        )}
                        {owned > 0 && (
                          <span className="text-xs font-mono-tabular text-[#6b4f35]">
                            ({t.owned}: {owned})
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#694d36]">{label.description}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={gold < price}
                      onClick={() => onBuyItem(id, 1)}
                      className="wood-button-primary px-3 py-1.5 rounded text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap"
                    >
                      {t.buy1} ({price}g)
                    </button>
                    <button
                      type="button"
                      disabled={gold < price * 5}
                      onClick={() => onBuyItem(id, 5)}
                      className="wood-button px-3 py-1.5 rounded text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap"
                    >
                      x5 ({price * 5}g)
                    </button>
                  </div>
                </div>
              );
            })}

          {tab === 'sell' &&
            (sellableItems.length === 0 ? (
              <div className="text-center py-10 text-sm text-[#694d36]">{t.emptyBasket}</div>
            ) : (
              sellableItems.map(([id, count]) => {
                const def = ITEMS[id];
                const label = getItemLabel(id, lang);
                let unitPrice = def.sellPrice ?? 0;
                const inSeason = def.cropType
                  ? CROPS[def.cropType].favoriteSeasons.includes(season)
                  : false;
                if (inSeason) unitPrice = Math.round(unitPrice * 1.25);
                const isSurge = Boolean(def.cropType && marketSurgeCrop === def.cropType);
                if (isSurge) unitPrice = Math.round(unitPrice * 1.5);

                return (
                  <div
                    key={id}
                    className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3 rounded-lg border ${
                      isSurge
                        ? 'bg-[#fef6dc] border-[#d97706]'
                        : 'bg-[#fbf2e1] border-[#d6be96]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <ItemIcon id={id} className="w-9 h-9 shrink-0" />
                      <div>
                        <div className="font-semibold text-sm text-[#2c1e14] flex flex-wrap items-center gap-2">
                          <span>
                            {label.name} <span className="font-mono-tabular">x{count}</span>
                          </span>
                          {inSeason && (
                            <span className="text-xs text-[#2f6e3a]">{t.seasonBonus}</span>
                          )}
                          {isSurge && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#b45309]">
                              <TrendingUp className="w-3 h-3" />
                              {t.marketSurgeBadge}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#694d36]">
                          {t.sellsFor} <span className="font-mono-tabular font-semibold">{unitPrice}g</span> {t.each}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSellItem(id, 1)}
                        className="wood-button px-3 py-1.5 rounded text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {t.sell1} (<span dir="ltr">+{unitPrice}g</span>)
                      </button>
                      {count > 1 && (
                        <button
                          type="button"
                          onClick={() => onSellItem(id, count)}
                          className="wood-button-primary px-3 py-1.5 rounded text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          {t.sellAll} (<span dir="ltr">+{unitPrice * count}g</span>)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            ))}

          {tab === 'upgrades' && (
            <>
              <div className="text-xs font-semibold text-[#5c4028] uppercase tracking-wider">
                {t.toolUpgrades}
              </div>
              {toolRows.map((row) => {
                const isMax = row.level >= 4;
                const cost = row.level === 1 ? 120 : row.level === 2 ? 260 : 450;
                const tierLabel =
                  row.level === 1
                    ? t.tierIron
                    : row.level === 2
                    ? t.tierCopper
                    : row.level === 3
                    ? t.tierMaster
                    : t.tierTitanium;
                return (
                  <div
                    key={row.tool}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 p-3 rounded-lg bg-[#fbf2e1] border border-[#d6be96]"
                  >
                    <div className="flex items-center gap-3">
                      <ItemIcon id={row.tool} className="w-9 h-9 shrink-0" />
                      <div>
                        <div className="font-semibold text-sm text-[#2c1e14] flex items-center gap-2">
                          <span>{row.name} · {tierLabel}</span>
                          <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-[#ebd8b5] text-[#5c4028]">
                            Lv.{row.level}/4
                          </span>
                        </div>
                        <div className="text-xs text-[#694d36]">{row.benefit}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isMax || gold < cost}
                      onClick={() => onUpgradeTool(row.tool)}
                      className="wood-button-primary px-3.5 py-1.5 rounded text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {isMax ? t.maxTier : `${t.upgrade} (${cost}g)`}
                    </button>
                  </div>
                );
              })}

              {onUpgradeHouse && (
                <>
                  <div className="text-xs font-semibold text-[#5c4028] uppercase tracking-wider pt-2">
                    {fx.houseUpgradeTitle}
                  </div>
                  {(() => {
                    const isHouseMax = houseLevel >= 3;
                    const nextLv: 2 | 3 = houseLevel === 1 ? 2 : 3;
                    const houseCost = HOUSE_UPGRADE_COSTS[nextLv];
                    return (
                      <div
                        data-testid="house-upgrade-card"
                        className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 p-3 rounded-lg bg-[#fef6dc] border border-[#cfa859]"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded bg-[#8c5a32] text-[#fde047] flex items-center justify-center shrink-0">
                            <Home className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-semibold text-sm text-[#2c1e14] flex items-center gap-2">
                              <span>{fx.houseUpgradeTitle}</span>
                              <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-[#ebd8b5] text-[#5c4028]">
                                {fx.houseLevelLabel.replace('{lv}', String(houseLevel))}
                              </span>
                            </div>
                            <div className="text-xs text-[#694d36]">
                              {houseLevel === 1 ? fx.houseLv2Benefit : fx.houseLv3Benefit}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isHouseMax || gold < houseCost}
                          onClick={onUpgradeHouse}
                          className="wood-button-primary px-3.5 py-1.5 rounded text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {isHouseMax ? fx.houseMaxed : `${fx.upgradeHouseBtn} (${houseCost}g)`}
                        </button>
                      </div>
                    );
                  })()}
                </>
              )}

              {onExpandLand && (
                <>
                  <div className="text-xs font-semibold text-[#5c4028] uppercase tracking-wider pt-2">
                    {fx.landExpansionTitle}
                  </div>
                  {(
                    [
                      { zone: 'east' as const, title: fx.landEastName, desc: fx.landEastDesc, cost: EXPANSION_DEED_COSTS.east },
                      { zone: 'south' as const, title: fx.landSouthName, desc: fx.landSouthDesc, cost: EXPANSION_DEED_COSTS.south },
                    ]
                  ).map((exp) => {
                    const unlocked = unlockedExpansions.includes(exp.zone);
                    return (
                      <div
                        key={exp.zone}
                        data-testid={`land-expansion-${exp.zone}`}
                        className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 p-3 rounded-lg bg-[#e6f4ea] border border-[#7bbd8c]"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded bg-[#2f6f4e] text-[#bbf7d0] flex items-center justify-center shrink-0">
                            <MapPin className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-semibold text-sm text-[#2c1e14]">{exp.title}</div>
                            <div className="text-xs text-[#3f5e48]">{exp.desc}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={unlocked || gold < exp.cost}
                          onClick={() => onExpandLand(exp.zone)}
                          className="wood-button-primary px-3.5 py-1.5 rounded text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {unlocked ? fx.landUnlockedBadge : `${fx.unlockLandBtn} (${exp.cost}g)`}
                        </button>
                      </div>
                    );
                  })}
                </>
              )}

              <div className="text-xs font-semibold text-[#5c4028] uppercase tracking-wider pt-2">
                {t.livestockHeader}
              </div>
              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 p-3 rounded-lg bg-[#fef6dc] border border-[#cfa859]">
                <div className="flex items-center gap-3">
                  <ChickenIcon className="w-9 h-9 shrink-0" />
                  <div>
                    <div className="font-semibold text-sm text-[#2c1e14] flex items-center gap-2">
                      <span>{t.chickenName}</span>
                      <span className="text-xs font-mono-tabular text-[#6b4f35]">
                        ({chickensCount}/{MAX_CHICKENS})
                      </span>
                    </div>
                    <div className="text-xs text-[#694d36]">{t.chickenDesc}</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={chickensCount >= MAX_CHICKENS || gold < CHICKEN_PRICE}
                  onClick={onBuyChicken}
                  className="wood-button-primary px-3.5 py-1.5 rounded text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {chickensCount >= MAX_CHICKENS ? t.coopFull : `${t.adoptChicken} (${CHICKEN_PRICE}g)`}
                </button>
              </div>

              {onBuyCow && (
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 p-3 rounded-lg bg-[#fef6dc] border border-[#cfa859]">
                  <div className="flex items-center gap-3">
                    <CowIcon className="w-9 h-9 shrink-0" />
                    <div>
                      <div className="font-semibold text-sm text-[#2c1e14] flex items-center gap-2">
                        <span>{t.cowName}</span>
                        <span className="text-xs font-mono-tabular text-[#6b4f35]">
                          ({cowsCount}/{MAX_COWS})
                        </span>
                      </div>
                      <div className="text-xs text-[#694d36]">{t.cowDesc}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={cowsCount >= MAX_COWS || gold < COW_PRICE}
                    onClick={onBuyCow}
                    className="wood-button-primary px-3.5 py-1.5 rounded text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {cowsCount >= MAX_COWS ? t.coopFull : `${t.adoptChicken} (${COW_PRICE}g)`}
                  </button>
                </div>
              )}

              {onBuySheep && (
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 p-3 rounded-lg bg-[#fef6dc] border border-[#cfa859]">
                  <div className="flex items-center gap-3">
                    <SheepIcon className="w-9 h-9 shrink-0" />
                    <div>
                      <div className="font-semibold text-sm text-[#2c1e14] flex items-center gap-2">
                        <span>{t.sheepName}</span>
                        <span className="text-xs font-mono-tabular text-[#6b4f35]">
                          ({sheepCount}/{MAX_SHEEP})
                        </span>
                      </div>
                      <div className="text-xs text-[#694d36]">{t.sheepDesc}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={sheepCount >= MAX_SHEEP || gold < SHEEP_PRICE}
                    onClick={onBuySheep}
                    className="wood-button-primary px-3.5 py-1.5 rounded text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {sheepCount >= MAX_SHEEP ? t.coopFull : `${t.adoptChicken} (${SHEEP_PRICE}g)`}
                  </button>
                </div>
              )}

              {onBuyDog && (
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 p-3 rounded-lg bg-[#fef6dc] border border-[#cfa859]">
                  <div className="flex items-center gap-3">
                    <DogIcon className="w-9 h-9 shrink-0" />
                    <div>
                      <div className="font-semibold text-sm text-[#2c1e14] flex items-center gap-2">
                        <span>{t.dogName}</span>
                        <span className="text-xs font-mono-tabular text-[#6b4f35]">
                          ({hasDog ? 1 : 0}/{MAX_DOGS})
                        </span>
                      </div>
                      <div className="text-xs text-[#694d36]">{t.dogDesc}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={hasDog || gold < DOG_PRICE}
                    onClick={onBuyDog}
                    className="wood-button-primary px-3.5 py-1.5 rounded text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {hasDog ? t.coopFull : `${t.adoptChicken} (${DOG_PRICE}g)`}
                  </button>
                </div>
              )}

              {onBuyCat && (
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 p-3 rounded-lg bg-[#fef6dc] border border-[#cfa859]">
                  <div className="flex items-center gap-3">
                    <CatIcon className="w-9 h-9 shrink-0" />
                    <div>
                      <div className="font-semibold text-sm text-[#2c1e14] flex items-center gap-2">
                        <span>{t.catName}</span>
                        <span className="text-xs font-mono-tabular text-[#6b4f35]">
                          ({hasCat ? 1 : 0}/{MAX_CATS})
                        </span>
                      </div>
                      <div className="text-xs text-[#694d36]">{t.catDesc}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={hasCat || gold < CAT_PRICE}
                    onClick={onBuyCat}
                    className="wood-button-primary px-3.5 py-1.5 rounded text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {hasCat ? t.coopFull : `${t.adoptChicken} (${CAT_PRICE}g)`}
                  </button>
                </div>
              )}

              <div className="text-xs font-semibold text-[#5c4028] uppercase tracking-wider pt-2">
                {t.defensesDecor}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[150px]">
                  <Search className="w-3.5 h-3.5 text-[#7a5a3a] absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={fx.searchPlaceholder}
                    className="w-full ps-8 pe-2.5 py-1.5 rounded-lg bg-[#fbf2e1] border border-[#c9b086] text-xs text-[#2c1e14] focus:outline-none focus:border-[#3d7a47]"
                  />
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {(
                    [
                      ['all', fx.filterAll],
                      ['artisan', fx.filterArtisan],
                      ['tech', fx.filterTech],
                      ['defense', fx.filterDefense],
                      ['decor', fx.filterDecor],
                    ] as const
                  ).map(([fId, fLabel]) => (
                    <button
                      key={fId}
                      type="button"
                      onClick={() => setDecorFilter(fId)}
                      className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        decorFilter === fId
                          ? 'bg-[#3d7a47] text-white'
                          : 'bg-[#e5d2af] text-[#4a3322] hover:bg-[#dbc39a]'
                      }`}
                    >
                      {fLabel}
                    </button>
                  ))}
                </div>
              </div>
              {decorItems.length === 0 && (
                <div className="text-center py-6 text-xs text-[#694d36]">{fx.noFilterResults}</div>
              )}
              {decorItems.map(({ id }) => {
                const def = ITEMS[id];
                if (!def) return null;
                const label = getItemLabel(id, lang);
                const price = def.buyPrice ?? 0;
                const owned = inventory[id] ?? 0;
                return (
                  <div
                    key={id}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 p-3 rounded-lg bg-[#fbf2e1] border border-[#d6be96]"
                  >
                    <div className="flex items-center gap-3">
                      <ItemIcon id={id} className="w-9 h-9 shrink-0" />
                      <div>
                        <div className="font-semibold text-sm text-[#2c1e14] flex flex-wrap items-center gap-2">
                          <span>{label.name}</span>
                          {owned > 0 && (
                            <span className="text-xs font-mono-tabular text-[#6b4f35]">
                              ({t.owned}: {owned})
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#694d36]">{label.description}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={gold < price}
                      aria-label={lang === 'ar' ? `شراء ${label.name}` : `Buy ${label.name}`}
                      onClick={() => onBuyItem(id, 1)}
                      className="wood-button-primary px-3.5 py-1.5 rounded text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {t.buy} ({price}g)
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
