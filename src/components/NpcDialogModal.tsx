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
  onAcceptHobo: () => void;
  onDeclineHobo: () => void;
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

const VILLAGE_SHOP_WARES: {
  id: MerchantItemId;
  name: string;
  cost: number;
  desc: string;
}[] = [
  {
    id: "soap_breeze",
    name: "Мыльная Жемчужина",
    cost: 3,
    desc: "Смывает зелёный дымок вони Бродяги и дарит ему чистое одеяло, чтобы он вернулся к бочке!",
  },
  {
    id: "heal_shell",
    name: "Ракушка-Аптечка",
    cost: 3,
    desc: "Мгновенно восстанавливает 100% здоровья перед походом в Подземелье.",
  },
  {
    id: "turbo_elixir",
    name: "Эликсир Турбо-течения",
    cost: 4,
    desc: "30 сек бесконечного рывка и +30% к скорости.",
  },
  {
    id: "treasure_map",
    name: "Карта сокровищ",
    cost: 5,
    desc: "Подсвечивает все ненайденные затонувшие реликвии на карте.",
  },
];

export default function NpcDialogModal({
  npc,
  hud,
  onClose,
  onBuyItem,
  onBuyUpgrade,
  onStartRace,
  onAcceptHobo,
  onDeclineHobo,
}: NpcDialogModalProps) {
  const weaponCost = 4 + hud.dungeon.weaponLevel * 3;
  const armorCost = 4 + hud.dungeon.armorLevel * 4;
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
            «
            {hud.hoboFollowing && npc.role !== "hobo"
              ? "Ой-ой, чем это таким зелёным пахнет?! Ты что, пустил Бродягу к себе переночевать?! Беги в лавку Булька за Мыльной Жемчужиной — или выпрыгни из воды 3 раза!"
              : npc.greeting}
            »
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

          {npc.role === "hobo" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-lime-400/35 bg-lime-500/10 p-4">
                <div className="text-xs font-extrabold tracking-widest text-lime-300 uppercase">
                  Просьба о ночлеге
                </div>
                <p className="mt-1.5 text-sm text-white/90">
                  Бродяга-Рваный Плавник смотрит на тебя умоляющими глазами, а
                  вокруг него уже вьётся подозрительный зелёный дымок...
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={onAcceptHobo}
                    className="cursor-pointer rounded-xl bg-gradient-to-r from-lime-400 to-emerald-400 px-5 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110"
                  >
                    Пустить переночевать
                  </button>
                  <button
                    type="button"
                    onClick={onDeclineHobo}
                    className="cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-bold text-white/85 hover:bg-white/15"
                  >
                    Вежливо отказать
                  </button>
                </div>
              </div>
            </div>
          )}

          {npc.role === "village_shop" && (
            <div>
              <h3 className="mb-2.5 text-[11px] font-extrabold tracking-[0.18em] text-orange-200/80 uppercase">
                Товары весёлой лавки
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {VILLAGE_SHOP_WARES.map((w) => {
                  const canBuy = hud.currency >= w.cost;
                  const highlightSoap =
                    w.id === "soap_breeze" && hud.hoboFollowing;
                  return (
                    <div
                      key={w.id}
                      className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                        highlightSoap
                          ? "border-lime-400/60 bg-lime-400/12"
                          : "border-white/10 bg-white/[0.04]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-sm font-extrabold text-white">
                            {w.name}
                          </div>
                          {highlightSoap && (
                            <span className="rounded-full bg-lime-400/25 px-2 py-0.5 text-[10px] font-black text-lime-200">
                              Срочно!
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs leading-snug text-cyan-100/75">
                          {w.desc}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onBuyItem(w.id)}
                        className={`mt-3 w-full rounded-xl py-2 text-xs font-black transition ${
                          canBuy
                            ? "cursor-pointer bg-orange-400 text-slate-950 hover:brightness-110"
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
          )}

          {npc.role === "village_smith" && (
            <div className="space-y-3">
              <h3 className="text-[11px] font-extrabold tracking-[0.18em] text-amber-200/80 uppercase">
                Боевое снаряжение для Подземелья
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col justify-between rounded-2xl border border-amber-300/25 bg-amber-400/8 p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black text-white">
                        Боевая Гидро-Волна
                      </span>
                      <span className="font-mono text-xs font-bold text-amber-300">
                        Ур. {hud.dungeon.weaponLevel}/4
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-snug text-white/75">
                      Усиливает урон и радиус атаки против боевых жаб и
                      ныряющих птиц в Подземелье.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={
                      hud.dungeon.weaponLevel >= 4 || hud.currency < weaponCost
                    }
                    onClick={() => onBuyItem("weapon_upgrade")}
                    className={`mt-3 w-full rounded-xl py-2.5 text-xs font-black transition ${
                      hud.dungeon.weaponLevel >= 4
                        ? "bg-emerald-500/20 text-emerald-200"
                        : hud.currency >= weaponCost
                          ? "cursor-pointer bg-amber-400 text-slate-950 hover:brightness-110"
                          : "cursor-not-allowed bg-white/10 text-white/35"
                    }`}
                  >
                    {hud.dungeon.weaponLevel >= 4
                      ? "Максимум"
                      : `Выковать • ${weaponCost} ж.`}
                  </button>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-cyan-300/25 bg-cyan-400/8 p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black text-white">
                        Коралловый Щит
                      </span>
                      <span className="font-mono text-xs font-bold text-cyan-300">
                        Ур. {hud.dungeon.armorLevel}/3
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-snug text-white/75">
                      Увеличивает запас здоровья ({hud.dungeon.playerMaxHp} HP)
                      и снижает урон от ударов врагов.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={
                      hud.dungeon.armorLevel >= 3 || hud.currency < armorCost
                    }
                    onClick={() => onBuyItem("armor_upgrade")}
                    className={`mt-3 w-full rounded-xl py-2.5 text-xs font-black transition ${
                      hud.dungeon.armorLevel >= 3
                        ? "bg-emerald-500/20 text-emerald-200"
                        : hud.currency >= armorCost
                          ? "cursor-pointer bg-cyan-400 text-slate-950 hover:brightness-110"
                          : "cursor-not-allowed bg-white/10 text-white/35"
                    }`}
                  >
                    {hud.dungeon.armorLevel >= 3
                      ? "Максимум"
                      : `Усилить • ${armorCost} ж.`}
                  </button>
                </div>
              </div>
            </div>
          )}

          {npc.role === "fair_wheel" && (
            <div className="rounded-2xl border border-fuchsia-300/35 bg-fuchsia-500/12 p-4">
              <div className="text-xs font-extrabold tracking-widest text-fuchsia-200 uppercase">
                Колесо Фортуны Большой Ярмарки
              </div>
              <p className="mt-1.5 text-sm text-white/85">
                Крутани Колесо за 3 жемчужины — гарантированный приз: Джекпот
                +12 жемчуга, +6 жемчуга, Эликсир Турбо или редкие ресурсы для
                стройки дома!
              </p>
              <button
                type="button"
                disabled={hud.currency < 3}
                onClick={() => onBuyItem("fair_spin")}
                className={`mt-4 w-full rounded-xl py-3 text-sm font-black transition ${
                  hud.currency >= 3
                    ? "cursor-pointer bg-gradient-to-r from-fuchsia-400 to-amber-300 text-slate-950 shadow-lg hover:brightness-110"
                    : "cursor-not-allowed bg-white/10 text-white/35"
                }`}
              >
                Крутить Колесо Фортуны • 3 ж.
              </button>
            </div>
          )}

          {npc.role === "fair_chef" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-2xl border border-rose-300/30 bg-rose-500/10 p-4">
                <div>
                  <div className="text-sm font-black text-white">
                    Ярмарочный Пирожок с ламинарией
                  </div>
                  <p className="mt-1.5 text-xs text-white/75">
                    45 сек супер-скорости + мгновенно восстанавливает 100% HP и
                    выносливости!
                  </p>
                </div>
                <button
                  type="button"
                  disabled={hud.currency < 2}
                  onClick={() => onBuyItem("fair_pie")}
                  className={`mt-3 w-full rounded-xl py-2.5 text-xs font-black transition ${
                    hud.currency >= 2
                      ? "cursor-pointer bg-rose-400 text-slate-950 hover:brightness-110"
                      : "cursor-not-allowed bg-white/10 text-white/35"
                  }`}
                >
                  Купить • 2 ж.
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-emerald-300/30 bg-emerald-500/10 p-4">
                <div>
                  <div className="text-sm font-black text-white">
                    Набор Строителя Дома
                  </div>
                  <p className="mt-1.5 text-xs text-white/75">
                    Сразу даёт +2 Коралловых блока, +2 Ракушки и +1 Кристалл для
                    квеста на постройку дома!
                  </p>
                </div>
                <button
                  type="button"
                  disabled={hud.currency < 5}
                  onClick={() => onBuyItem("builder_pack")}
                  className={`mt-3 w-full rounded-xl py-2.5 text-xs font-black transition ${
                    hud.currency >= 5
                      ? "cursor-pointer bg-emerald-400 text-slate-950 hover:brightness-110"
                      : "cursor-not-allowed bg-white/10 text-white/35"
                  }`}
                >
                  Купить • 5 ж.
                </button>
              </div>
            </div>
          )}

          {npc.role === "fair_fortune" && (
            <div className="rounded-2xl border border-cyan-300/35 bg-cyan-500/12 p-4">
              <div className="text-xs font-extrabold tracking-widest text-cyan-200 uppercase">
                Пророчество Фонаря Бездны
              </div>
              <p className="mt-1.5 text-sm text-white/85">
                Узнай своё предсказание и подсвети все спрятанные затонувшие
                реликвии в океане на 60 секунд!
              </p>
              <button
                type="button"
                disabled={hud.currency < 3}
                onClick={() => onBuyItem("fortune_reveal")}
                className={`mt-4 w-full rounded-xl py-3 text-sm font-black transition ${
                  hud.currency >= 3
                    ? "cursor-pointer bg-gradient-to-r from-cyan-400 to-violet-400 text-slate-950 shadow-lg hover:brightness-110"
                    : "cursor-not-allowed bg-white/10 text-white/35"
                }`}
              >
                Узнать предсказание • 3 ж.
              </button>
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
