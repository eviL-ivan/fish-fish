"use client";

import React from "react";
import { getUpgradeCost } from "@/game/progression";
import {
  HudState,
  MerchantItemId,
  UPGRADE_DEFS,
  UpgradeId,
  WorldNpcInfo,
} from "@/game/types";

interface NpcDialogModalProps {
  npc: WorldNpcInfo;
  hud: HudState;
  onClose: () => void;
  onBuyItem: (item: MerchantItemId) => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onStartRace: () => void;
}

const MERCHANT_WARES: {
  id: MerchantItemId;
  name: string;
  cost: number;
  desc: string;
}[] = [
  {
    id: "treasure_map",
    name: "Свиток Карты сокровищ",
    cost: 5,
    desc: "На 45 сек подсвечивает все ненайденные затонувшие реликвии лучами и на мини-карте.",
  },
  {
    id: "turbo_elixir",
    name: "Эликсир Турбо-течения",
    cost: 4,
    desc: "30 сек бесконечного рывка и +30% к скорости — лучший выбор перед гонкой.",
  },
  {
    id: "flock_horn",
    name: "Горн Океанской стаи",
    cost: 3,
    desc: "Сразу созывает большую стаю рыбок со всего ближайшего региона.",
  },
];

export default function NpcDialogModal({
  npc,
  hud,
  onClose,
  onBuyItem,
  onBuyUpgrade,
  onStartRace,
}: NpcDialogModalProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-950/92 shadow-[0_24px_80px_rgba(0,0,0,0.7)]">
        {/* Clean Typographic NPC Header */}
        <div className="border-b border-white/10 p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: npc.color }}
                />
                <span className="text-[11px] font-extrabold tracking-[0.18em] text-cyan-200/75 uppercase">
                  {npc.speciesLabel} • {npc.title}
                </span>
              </div>
              <h2 className="mt-1 text-2xl font-black text-white">
                {npc.name}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="rounded-xl border border-amber-300/30 bg-amber-400/10 px-3 py-1.5 text-xs font-extrabold text-amber-200">
                Жемчуг: {hud.currency}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-white/80 hover:bg-white/15"
              >
                Закрыть
              </button>
            </div>
          </div>

          <p className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm leading-relaxed text-cyan-50/95">
            «{npc.greeting}»
          </p>
          <p className="mt-2.5 text-xs leading-relaxed text-cyan-200/70">
            Совет: {npc.loreTip}
          </p>
        </div>

        {/* Role-specific Interactive Section */}
        <div className="flex-1 touch-pan-y space-y-5 overflow-y-auto p-5 sm:p-6">
          {npc.role === "racer" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-amber-300/30 bg-amber-400/10 p-4">
                <div className="text-xs font-extrabold tracking-widest text-amber-200 uppercase">
                  Большая Гонка Коралловой Лагуны
                </div>
                <p className="mt-1.5 text-sm text-white/85">
                  12 светящихся колец, 5 быстрейших соперников и награда до 14
                  жемчужин за победу.
                  {hud.bestRaceTime !== null && (
                    <span className="ml-2 font-mono text-amber-300">
                      Твой рекорд: {hud.bestRaceTime.toFixed(1)} с
                    </span>
                  )}
                </p>
                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={onStartRace}
                    className="cursor-pointer rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-6 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110"
                  >
                    Начать заплыв
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-white/80 hover:bg-white/15"
                  >
                    Позже
                  </button>
                </div>
              </div>
            </div>
          )}

          {npc.role === "sage" && (
            <div className="flex items-center justify-between rounded-2xl border border-emerald-300/25 bg-emerald-500/10 p-4">
              <div className="text-xs leading-relaxed text-emerald-100/90">
                Мудрецы океана хранят предания о древних тайниках, расщелинах и
                редких крабах. Исследуй карту, чтобы открыть все секреты!
              </div>
              <button
                type="button"
                onClick={onClose}
                className="ml-4 shrink-0 cursor-pointer rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-black text-slate-950 transition hover:brightness-110"
              >
                Продолжить путь
              </button>
            </div>
          )}

          {npc.role === "merchant" && (
            <>
              <div>
                <h3 className="mb-2.5 text-[11px] font-extrabold tracking-[0.18em] text-cyan-200/70 uppercase">
                  Редкие товары лавки
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {MERCHANT_WARES.map((w) => {
                    const canBuy = hud.currency >= w.cost;
                    return (
                      <div
                        key={w.id}
                        className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                      >
                        <div>
                          <div className="text-sm font-extrabold text-white">
                            {w.name}
                          </div>
                          <p className="mt-1.5 text-xs leading-snug text-cyan-100/70">
                            {w.desc}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onBuyItem(w.id)}
                          className={`mt-3 w-full rounded-xl py-2 text-xs font-black transition ${
                            canBuy
                              ? "cursor-pointer bg-cyan-400 text-slate-950 hover:brightness-110"
                              : "cursor-not-allowed bg-white/10 text-white/35"
                          }`}
                        >
                          Купить • {w.cost} ж.
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-2.5 text-[11px] font-extrabold tracking-[0.18em] text-cyan-200/70 uppercase">
                  Улучшения плавников
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {UPGRADE_DEFS.map((u) => {
                    const lvl = hud.upgrades[u.id];
                    const isMax = lvl >= u.maxLevel;
                    const cost = getUpgradeCost(u.id, lvl);
                    const canAfford = !isMax && hud.currency >= cost;
                    return (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white">
                            {u.name}{" "}
                            <span className="text-cyan-300">
                              {lvl}/{u.maxLevel}
                            </span>
                          </div>
                          <div className="truncate text-[11px] text-cyan-100/60">
                            {u.description}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyUpgrade(u.id)}
                          className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-black transition ${
                            isMax
                              ? "bg-emerald-500/20 text-emerald-300"
                              : canAfford
                                ? "cursor-pointer bg-amber-400 text-slate-950 hover:brightness-110"
                                : "cursor-not-allowed bg-white/10 text-white/35"
                          }`}
                        >
                          {isMax ? "МАКС" : `${cost} ж.`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
