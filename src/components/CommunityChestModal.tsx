import { Archive, ArrowDownToLine, ArrowUpFromLine, X } from 'lucide-react';
import { ITEMS } from '../game/constants';
import { getFeatureText, getItemLabel, UI_TEXT, type Language } from '../game/i18n';
import type { ItemId } from '../game/types';
import { ItemIcon } from './PixelIcons';

interface CommunityChestModalProps {
  lang: Language;
  inventory: Partial<Record<ItemId, number>>;
  sharedChest: Partial<Record<ItemId, number>>;
  onDeposit: (itemId: ItemId, qty: number) => void;
  onWithdraw: (itemId: ItemId, qty: number) => void;
  onClose: () => void;
}

export function CommunityChestModal({
  lang,
  inventory,
  sharedChest,
  onDeposit,
  onWithdraw,
  onClose,
}: CommunityChestModalProps) {
  const t = UI_TEXT[lang];
  const fx = getFeatureText(lang);

  const backpackItems = (Object.entries(inventory) as [ItemId, number][]).filter(
    ([id, qty]) => qty > 0 && ITEMS[id] && ITEMS[id].category !== 'tool'
  );
  const chestItems = (Object.entries(sharedChest) as [ItemId, number][]).filter(
    ([id, qty]) => qty > 0 && ITEMS[id] && ITEMS[id].category !== 'tool'
  );

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center safe-area-modal bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-label={fx.chestTitle}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      <div
        data-testid="community-chest-modal"
        className="parchment-panel rounded-xl w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 sm:py-3.5 border-b-2 border-[#c9b086] bg-[#ebd8b5] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Archive className="w-6 h-6 text-[#8c5a14] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#2c1e14] truncate">
                {fx.chestTitle}
              </h2>
              <p className="text-xs text-[#694d36] truncate">{fx.chestSub}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="wood-button p-1.5 rounded cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto modal-scroll p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Shared Vault */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#5c4028] uppercase tracking-wider">
              <ArrowUpFromLine className="w-3.5 h-3.5 text-[#3d7a47]" />
              <span>
                {fx.chestVaultHeader} ({chestItems.reduce((acc, [, q]) => acc + q, 0)})
              </span>
            </div>
            {chestItems.length === 0 ? (
              <div
                data-testid="community-chest-empty"
                className="p-4 rounded-lg bg-[#fbf2e1] border border-dashed border-[#cfa859] text-xs text-[#694d36] text-center"
              >
                {fx.chestEmpty}
              </div>
            ) : (
              <div className="space-y-2">
                {chestItems.map(([id, qty]) => {
                  const lbl = getItemLabel(id, lang);
                  return (
                    <div
                      key={id}
                      data-testid={`chest-vault-${id}`}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#fef6dc] border border-[#cfa859]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ItemIcon id={id} className="w-7 h-7 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#2c1e14] truncate">{lbl.name}</div>
                          <div className="text-[11px] font-mono-tabular text-[#6b4f35]">x{qty}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onWithdraw(id, 1)}
                          className="wood-button-primary px-2 py-1 rounded text-[11px] font-bold cursor-pointer"
                        >
                          {fx.withdrawOne}
                        </button>
                        <button
                          type="button"
                          disabled={qty < 5}
                          onClick={() => onWithdraw(id, 5)}
                          className="wood-button px-2 py-1 rounded text-[11px] font-bold disabled:opacity-45 cursor-pointer"
                        >
                          {fx.withdrawFive}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Player Backpack */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#5c4028] uppercase tracking-wider">
              <ArrowDownToLine className="w-3.5 h-3.5 text-[#8c5a14]" />
              <span>{fx.chestInventoryHeader}</span>
            </div>
            {backpackItems.length === 0 ? (
              <div className="p-4 rounded-lg bg-[#fbf2e1] border border-[#d6be96] text-xs text-[#694d36] text-center">
                {t.emptyBasket}
              </div>
            ) : (
              <div className="space-y-2">
                {backpackItems.map(([id, qty]) => {
                  const lbl = getItemLabel(id, lang);
                  return (
                    <div
                      key={id}
                      data-testid={`chest-bag-${id}`}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#fbf2e1] border border-[#d6be96]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ItemIcon id={id} className="w-7 h-7 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#2c1e14] truncate">{lbl.name}</div>
                          <div className="text-[11px] font-mono-tabular text-[#6b4f35]">x{qty}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onDeposit(id, 1)}
                          className="wood-button-primary px-2 py-1 rounded text-[11px] font-bold cursor-pointer"
                        >
                          {fx.depositOne}
                        </button>
                        <button
                          type="button"
                          disabled={qty < 5}
                          onClick={() => onDeposit(id, 5)}
                          className="wood-button px-2 py-1 rounded text-[11px] font-bold disabled:opacity-45 cursor-pointer"
                        >
                          {fx.depositFive}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
