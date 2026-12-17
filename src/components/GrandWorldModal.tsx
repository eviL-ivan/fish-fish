/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useEffect, useState } from "react";
import {
  ARMOR_DEFS,
  ArmorId,
  CLAN_CHALLENGES,
  COMPANION_DEFS,
  CompanionId,
  EmpireHudState,
  FORGE_RECIPES,
  ForgeRecipeId,
  GROCERY_ITEMS,
  GroceryItemId,
  GROWTH_STAGES,
  GUILD_DEFS,
  GuildId,
  HOTEL_PACKAGES,
  HotelPackageId,
  NOTICE_CONTRACTS,
  REAL_ESTATE_DEFS,
  RealEstateId,
  RESOURCE_META,
  TAVERN_DRINKS,
  TavernDrinkId,
  TOURNAMENT_DEFS,
  TournamentId,
  VEHICLE_DEFS,
  VehicleId,
  WorldResourceId,
} from "@/game/types";

export type EmpireTab =
  | "city"
  | "realestate"
  | "armor_growth"
  | "guilds"
  | "vehicles"
  | "companions"
  | "kingdom"
  | "tournaments"
  | "tavern";

interface GrandWorldModalProps {
  currency: number;
  maxFlockEver?: number;
  empire: EmpireHudState;
  initialTab?: EmpireTab;
  onSetNickname: (nick: string) => void;
  onBuyOrEquipArmor: (id: ArmorId) => void;
  onEvolveGrowth: () => void;
  onJoinGuild: (id: Exclude<GuildId, "none">) => void;
  onStartGuildWar: () => void;
  onStartTournament: (id: TournamentId) => void;
  onBuyTavernDrink: (id: TavernDrinkId) => void;
  onSpinTavernBarrel: () => void;
  onClaimContract: (id: string) => void;
  onClaimKingdom: () => void;
  onCollectTaxes: () => void;
  onStartKingdomSiege: () => void;
  onBuyOrToggleVehicle: (id: Exclude<VehicleId, "none">) => void;
  onBuyOrEquipCompanion: (id: Exclude<CompanionId, "none">) => void;
  onBuyGrocery: (id: GroceryItemId) => void;
  onSellResource: (id: WorldResourceId) => void;
  onSellAllResources: () => void;
  onCraftForge: (id: ForgeRecipeId) => void;
  onBookHotel: (id: HotelPackageId) => void;
  onBuyRealEstate: (id: RealEstateId) => void;
  onCollectRealEstate: () => void;
  onTeleportRealEstate: (id: RealEstateId) => void;
  onClaimClanChallenge: (id: string) => void;
  onClose: () => void;
}

export default function GrandWorldModal({
  currency,
  maxFlockEver = 0,
  empire,
  initialTab = "city",
  onSetNickname,
  onBuyOrEquipArmor,
  onEvolveGrowth,
  onJoinGuild,
  onStartGuildWar,
  onStartTournament,
  onBuyTavernDrink,
  onSpinTavernBarrel,
  onClaimContract,
  onClaimKingdom,
  onCollectTaxes,
  onStartKingdomSiege,
  onBuyOrToggleVehicle,
  onBuyOrEquipCompanion,
  onBuyGrocery,
  onSellResource,
  onSellAllResources,
  onCraftForge,
  onBookHotel,
  onBuyRealEstate,
  onCollectRealEstate,
  onTeleportRealEstate,
  onClaimClanChallenge,
  onClose,
}: GrandWorldModalProps) {
  const [tab, setTab] = useState<EmpireTab>(initialTab);
  const [nickInput, setNickInput] = useState(empire.nickname);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);

  const currentGrowth = GROWTH_STAGES[empire.growthStage] ?? GROWTH_STAGES[0];
  const nextGrowth = GROWTH_STAGES[empire.growthStage + 1] ?? null;

  const tabs: { id: EmpireTab; label: string; shortLabel: string }[] = [
    { id: "city", label: "Город и Заведения", shortLabel: "Город" },
    { id: "realestate", label: `Недвижимость (${empire.ownedRealEstate.length})`, shortLabel: `Дома (${empire.ownedRealEstate.length})` },
    { id: "armor_growth", label: "Эволюция и Броня", shortLabel: "Эволюция" },
    { id: "guilds", label: "Кланы и Испытания", shortLabel: "Кланы" },
    { id: "vehicles", label: `Автопарк (${VEHICLE_DEFS.length})`, shortLabel: `Авто (${VEHICLE_DEFS.length})` },
    { id: "companions", label: "Питомцы (4)", shortLabel: "Питомцы" },
    {
      id: "kingdom",
      label: empire.kingdomUnderSiege ? "Королевство • ОСАДА!" : "Королевство",
      shortLabel: empire.kingdomUnderSiege ? "ОСАДА!" : "Замок",
    },
    { id: "tournaments", label: "Турниры", shortLabel: "Турниры" },
    { id: "tavern", label: "Таверны и Доска", shortLabel: "Таверны" },
  ];

  const getClanMetricProgress = (metric: string): number => {
    switch (metric) {
      case "ores":
        return empire.oresMinedEver;
      case "herbs":
        return empire.herbsGatheredEver;
      case "depth":
        return empire.maxDepthReached;
      case "rareSales":
        return empire.rareSalesEver;
      case "forge":
        return empire.forgeCraftsEver;
      case "flock":
        return maxFlockEver;
      case "realEstate":
        return empire.ownedRealEstate.length;
      case "guildWins":
        return empire.guildWins;
      default:
        return 0;
    }
  };

  const leaderboard = [
    { name: empire.nickname, score: 120 + empire.guildRating + empire.tournamentWins * 45, isMe: true },
    { name: "Акула_Макс", score: 215, isMe: false },
    { name: "Король_Фугу77", score: 175, isMe: false },
    { name: "Неон_Скатик", score: 140, isMe: false },
    { name: "Гусь_Пират", score: 95, isMe: false },
  ].sort((a, b) => b.score - a.score);

  return (
    <div
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/78 p-2.5 backdrop-blur-md sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-amber-300/35 bg-slate-950/96 shadow-[0_24px_90px_rgba(0,0,0,0.85)]"
      >
        {/* Illustrated Tavern & Kingdom Header Banner (always pinned & visible!) */}
        <div className="relative flex shrink-0 items-center justify-between gap-2 overflow-hidden border-b border-white/10 px-4 py-3 sm:px-5 sm:py-4">
          <img
            src="/art/tavern-banner.jpg"
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/85" />
          <div className="relative z-10 min-w-0 flex-1">
            <div className="truncate text-[10px] font-black tracking-[0.18em] text-amber-300 uppercase">
              Fish Fish Live • {empire.nickname} • {currentGrowth.scaleMult}× • {empire.maxDepthReached}м
            </div>
            <h2 className="mt-0.5 truncate text-sm font-black text-white sm:text-2xl">
              {empire.kingdomOwned && !empire.kingdomLost
                ? `Король ${empire.nickname}`
                : "Город и Империя"}
            </h2>
          </div>
          <div className="relative z-10 flex shrink-0 items-center gap-2">
            <span className="rounded-xl border border-amber-300/35 bg-amber-400/15 px-2.5 py-1.5 text-[11px] font-black text-amber-200 sm:px-3 sm:text-xs">
              {currency} ж.
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть окно"
              className="cursor-pointer rounded-xl border border-rose-300/60 bg-rose-500 px-3.5 py-1.5 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:scale-95"
            >
              ✕ Выйти
            </button>
          </div>
        </div>

        {/* Mobile 3x3 Grid Tabs (ALL 9 tabs fit & work effortlessly on phone!) / Desktop Wrap */}
        <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-white/10 px-2.5 py-2 sm:flex sm:flex-wrap sm:gap-1.5 sm:px-5 sm:py-2.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`cursor-pointer truncate rounded-xl px-2 py-1.5 text-[11px] font-black transition sm:px-3 sm:text-xs ${
                tab === t.id
                  ? "bg-amber-400 text-slate-950"
                  : t.id === "kingdom" && empire.kingdomUnderSiege
                    ? "bg-rose-500/30 text-rose-100 ring-1 ring-rose-400"
                    : "bg-white/6 text-white/80 hover:bg-white/12"
              }`}
            >
              <span className="sm:hidden">{t.shortLabel}</span>
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 touch-pan-y overflow-y-auto p-4 sm:p-5">
          {/* 0. CITY VENUES: GROCERIES, RARE BUYER, FORGE & HOTELS */}
          {tab === "city" && (
            <div className="space-y-5">
              {/* Rare Item Buyer & Resource Inventory */}
              <div className="rounded-2xl border border-violet-300/35 bg-violet-500/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-black tracking-widest text-violet-300 uppercase">
                      Скупщик Редких Вещей • Продано: {empire.rareSalesEver}
                    </div>
                    <h3 className="text-base font-black text-white">
                      Твой Рюкзак Шахтёра и Травника
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={onSellAllResources}
                    className="cursor-pointer rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-4 py-2 text-xs font-black text-slate-950 hover:brightness-110"
                  >
                    Продать всё Скупщику
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {RESOURCE_META.map((meta) => {
                    const qty = empire.resources[meta.id] ?? 0;
                    return (
                      <div
                        key={meta.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/65 p-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-black text-white">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: meta.color }}
                            />
                            <span className="truncate">{meta.name}</span>
                          </div>
                          <div className="mt-0.5 text-[10px] text-cyan-200/75">
                            В наличии: <b>{qty}</b> • {meta.sellPrice} ж./шт
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={qty <= 0}
                          onClick={() => onSellResource(meta.id)}
                          className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-black ${
                            qty > 0
                              ? "cursor-pointer bg-amber-400 text-slate-950 hover:brightness-110"
                              : "cursor-not-allowed bg-white/10 text-white/30"
                          }`}
                        >
                          Продать
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Forge */}
              <div>
                <div className="mb-2 text-[11px] font-black tracking-widest text-amber-300 uppercase">
                  Кузница «Молот Рифа» и «Золотая Жила» (Кирка ур.{empire.forgeMiningLevel} • Оружие +{empire.forgeWeaponLevel * 12})
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {FORGE_RECIPES.map((rec) => {
                    const hasPearls = currency >= rec.pearlCost;
                    const hasRes = (
                      Object.entries(rec.resCost) as [WorldResourceId, number][]
                    ).every(([rid, req]) => (empire.resources[rid] ?? 0) >= req);
                    const canCraft = hasPearls && hasRes;
                    return (
                      <div
                        key={rec.id}
                        className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                            <span className="text-sm font-black text-white">{rec.name}</span>
                          </div>
                          <p className="mt-1 text-[11px] text-cyan-100/75">{rec.desc}</p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] font-bold text-amber-200">
                            {rec.pearlCost > 0 && <span>{rec.pearlCost} ж.</span>}
                            {(
                              Object.entries(rec.resCost) as [WorldResourceId, number][]
                            ).map(([rid, req]) => {
                              const rName = RESOURCE_META.find((r) => r.id === rid)?.name ?? rid;
                              return (
                                <span key={rid} className="rounded bg-white/10 px-1.5 py-0.5">
                                  {rName}: {empire.resources[rid] ?? 0}/{req}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canCraft}
                          onClick={() => onCraftForge(rec.id)}
                          className={`mt-3 w-full rounded-xl py-2 text-xs font-black ${
                            canCraft
                              ? "cursor-pointer bg-gradient-to-r from-orange-400 to-amber-300 text-slate-950 hover:brightness-110"
                              : "cursor-not-allowed bg-white/10 text-white/35"
                          }`}
                        >
                          Выковать
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Grocery Shop */}
              <div>
                <div className="mb-2 text-[11px] font-black tracking-widest text-emerald-300 uppercase">
                  Продуктовый «Свежий Планктон» {empire.groceryBuffTimer > 0 ? `• Сытость ${empire.groceryBuffTimer}с` : ""}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {GROCERY_ITEMS.map((g) => (
                    <div
                      key={g.id}
                      className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-3"
                    >
                      <div>
                        <div className="text-xs font-black text-white">{g.name}</div>
                        <p className="mt-1 text-[11px] text-cyan-100/70">{g.desc}</p>
                      </div>
                      <button
                        type="button"
                        disabled={currency < g.cost}
                        onClick={() => onBuyGrocery(g.id)}
                        className={`mt-3 w-full rounded-xl py-2 text-xs font-black ${
                          currency >= g.cost
                            ? "cursor-pointer bg-emerald-400 text-slate-950 hover:brightness-110"
                            : "cursor-not-allowed bg-white/10 text-white/35"
                        }`}
                      >
                        Купить • {g.cost} ж.
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hotels */}
              <div>
                <div className="mb-2 text-[11px] font-black tracking-widest text-pink-300 uppercase">
                  Подводные Отели и Курорты {empire.hotelBuffTimer > 0 ? `• Отдых ${empire.hotelBuffTimer}с` : ""}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {HOTEL_PACKAGES.map((h) => (
                    <div
                      key={h.id}
                      className="flex flex-col justify-between rounded-2xl border border-pink-300/25 bg-pink-500/8 p-3.5"
                    >
                      <div>
                        <div className="text-sm font-black text-white">{h.name}</div>
                        <p className="mt-1 text-[11px] text-pink-100/80">{h.desc}</p>
                      </div>
                      <button
                        type="button"
                        disabled={currency < h.cost}
                        onClick={() => onBookHotel(h.id)}
                        className={`mt-3 w-full rounded-xl py-2 text-xs font-black ${
                          currency >= h.cost
                            ? "cursor-pointer bg-gradient-to-r from-pink-400 to-rose-400 text-slate-950 hover:brightness-110"
                            : "cursor-not-allowed bg-white/10 text-white/35"
                        }`}
                      >
                        Заселиться • {h.cost} ж.
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 0.5. FISH REAL ESTATE */}
          {tab === "realestate" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300/40 bg-emerald-500/12 p-4">
                <div>
                  <div className="text-[10px] font-black tracking-widest text-emerald-300 uppercase">
                    Агентство Рыбьей Недвижимости • Владений: {empire.ownedRealEstate.length}/{REAL_ESTATE_DEFS.length}
                  </div>
                  <div className="mt-0.5 text-lg font-black text-white">
                    Накопленная аренда: {empire.realEstateIncomeVault} ж.
                  </div>
                  <p className="text-xs text-emerald-100/80">
                    Каждый объект приносит пассивный жемчуг каждые 15 секунд и открывает быстрый телепорт!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCollectRealEstate}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 py-2.5 text-xs font-black text-slate-950 hover:brightness-110"
                >
                  Собрать доход ({empire.realEstateIncomeVault} ж.)
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {REAL_ESTATE_DEFS.map((prop) => {
                  const owned = empire.ownedRealEstate.includes(prop.id);
                  const canAfford = currency >= prop.cost;
                  return (
                    <div
                      key={prop.id}
                      className={`flex flex-col justify-between rounded-2xl border p-4 ${
                        owned
                          ? "border-emerald-300/50 bg-emerald-500/12"
                          : "border-white/10 bg-white/[0.04]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-sm font-black text-white">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: prop.color }}
                            />
                            {prop.name}
                          </span>
                          <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-200">
                            +{prop.incomePerCycle} ж./15с
                          </span>
                        </div>
                        <div className="mt-1 text-[10px] font-bold text-cyan-300">
                          Район: {prop.locationName}
                        </div>
                        <p className="mt-1 text-xs text-cyan-50/75">{prop.desc}</p>
                      </div>
                      <div className="mt-3 flex gap-2">
                        {owned ? (
                          <button
                            type="button"
                            onClick={() => {
                              onTeleportRealEstate(prop.id);
                              onClose();
                            }}
                            className="w-full cursor-pointer rounded-xl bg-cyan-400 py-2 text-xs font-black text-slate-950 hover:brightness-110"
                          >
                            Телепорт к объекту
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyRealEstate(prop.id)}
                            className={`w-full rounded-xl py-2 text-xs font-black ${
                              canAfford
                                ? "cursor-pointer bg-amber-400 text-slate-950 hover:brightness-110"
                                : "cursor-not-allowed bg-white/10 text-white/35"
                            }`}
                          >
                            Купить недвижимость • {prop.cost} ж.
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 1. VEHICLES */}
          {tab === "vehicles" && (
            <div className="space-y-3">
              <p className="text-xs text-cyan-100/80">
                Покупай и садись в 3D-транспорт прямо посреди океана! На <b>Рыбосамолёте</b> и <b>Гидро-Байке</b> можно вылетать из воды и свободно <b>летать над облаками</b>, а <b>Танк и Самолёт</b> стреляют по врагам клавишей <b>[F / клик]</b>!
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {VEHICLE_DEFS.map((v) => {
                  const owned = empire.ownedVehicles.includes(v.id);
                  const active = empire.activeVehicle === v.id;
                  const canAfford = currency >= v.cost;
                  return (
                    <div
                      key={v.id}
                      className={`flex flex-col justify-between rounded-2xl border p-4 ${
                        active
                          ? "border-amber-300 bg-amber-400/15"
                          : owned
                            ? "border-cyan-300/35 bg-cyan-500/10"
                            : "border-white/10 bg-white/[0.04]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-sm font-black text-white">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: v.color }}
                            />
                            {v.name}
                          </span>
                          <span className="font-mono text-[10px] font-black text-cyan-200">
                            ×{v.speedMult} скор.
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-cyan-50/75">
                          {v.desc}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold">
                          {v.canFlySky && (
                            <span className="rounded-md bg-sky-500/20 px-2 py-0.5 text-sky-200">
                              Полёт в небе
                            </span>
                          )}
                          {v.hasWeapons && (
                            <span className="rounded-md bg-rose-500/20 px-2 py-0.5 text-rose-200">
                              Пушки [F]
                            </span>
                          )}
                          {v.miningBonus && (
                            <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-amber-200">
                              +{v.miningBonus} руды
                            </span>
                          )}
                          {v.armorBonus && (
                            <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-emerald-200">
                              Броня +{Math.round(v.armorBonus * 100)}%
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!owned && !canAfford}
                        onClick={() => {
                          onBuyOrToggleVehicle(v.id);
                          if (owned || canAfford) onClose();
                        }}
                        className={`mt-4 w-full rounded-xl py-2.5 text-xs font-black transition ${
                          active
                            ? "cursor-pointer bg-rose-500 text-white hover:brightness-110"
                            : owned
                              ? "cursor-pointer bg-cyan-400 text-slate-950 hover:brightness-110"
                              : canAfford
                                ? "cursor-pointer bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 hover:brightness-110"
                                : "cursor-not-allowed bg-white/10 text-white/35"
                        }`}
                      >
                        {active
                          ? "Выйти из транспорта"
                          : owned
                            ? "Сесть за руль!"
                            : `Купить • ${v.cost} ж.`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 1.5. 3D COMPANION PETS */}
          {tab === "companions" && (
            <div className="space-y-3">
              <p className="text-xs text-cyan-100/80">
                Приручи живого 3D-спутника — он будет плыть и летать рядом с тобой везде (даже в Рыбосамолёте!) и помогать своими бонусами!
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {COMPANION_DEFS.map((pet) => {
                  const owned = empire.ownedCompanions.includes(pet.id);
                  const active = empire.activeCompanion === pet.id;
                  const canAfford = currency >= pet.cost;
                  return (
                    <div
                      key={pet.id}
                      className={`flex flex-col justify-between rounded-2xl border p-4 ${
                        active
                          ? "border-emerald-300 bg-emerald-500/15"
                          : owned
                            ? "border-cyan-300/35 bg-cyan-500/10"
                            : "border-white/10 bg-white/[0.04]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-sm font-black text-white">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: pet.color }}
                            />
                            {pet.name}
                          </span>
                          <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-black text-amber-200">
                            {pet.perk}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-cyan-50/75">
                          {pet.desc}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!owned && !canAfford}
                        onClick={() => onBuyOrEquipCompanion(pet.id)}
                        className={`mt-4 w-full rounded-xl py-2.5 text-xs font-black transition ${
                          active
                            ? "cursor-pointer bg-rose-500/85 text-white hover:brightness-110"
                            : owned
                              ? "cursor-pointer bg-emerald-400 text-slate-950 hover:brightness-110"
                              : canAfford
                                ? "cursor-pointer bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 hover:brightness-110"
                                : "cursor-not-allowed bg-white/10 text-white/35"
                        }`}
                      >
                        {active
                          ? "Отпустить отдыхать"
                          : owned
                            ? "Призвать спутника!"
                            : `Приручить • ${pet.cost} ж.`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. ARMOR, GROWTH EVOLUTION & NICKNAME */}
          {tab === "armor_growth" && (
            <div className="space-y-4">
              {/* Nickname Editor */}
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/12 bg-white/[0.04] p-3.5">
                <span className="text-xs font-black text-cyan-200">Твой Ник:</span>
                <input
                  type="text"
                  maxLength={20}
                  value={nickInput}
                  onChange={(e) => setNickInput(e.target.value)}
                  className="flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-cyan-300"
                  placeholder="Введи свой ник..."
                />
                <button
                  type="button"
                  onClick={() => onSetNickname(nickInput)}
                  className="cursor-pointer rounded-xl bg-cyan-400 px-4 py-1.5 text-xs font-black text-slate-950 hover:brightness-110"
                >
                  Сохранить
                </button>
              </div>

              {/* Growth Evolution Card */}
              <div className="rounded-2xl border border-amber-300/40 bg-gradient-to-r from-amber-500/12 to-orange-500/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-black tracking-widest text-amber-300 uppercase">
                      Эволюция Роста • Стадия {empire.growthStage + 1}/{GROWTH_STAGES.length}
                    </div>
                    <h3 className="mt-0.5 text-lg font-black text-white">
                      {currentGrowth.name} ({currentGrowth.scaleMult}× размер)
                    </h3>
                    <p className="text-xs text-amber-100/80">{currentGrowth.desc}</p>
                  </div>
                  {nextGrowth ? (
                    <button
                      type="button"
                      disabled={currency < nextGrowth.cost}
                      onClick={onEvolveGrowth}
                      className={`rounded-xl px-4 py-2.5 text-xs font-black transition ${
                        currency >= nextGrowth.cost
                          ? "cursor-pointer bg-amber-400 text-slate-950 hover:brightness-110"
                          : "cursor-not-allowed bg-white/10 text-white/35"
                      }`}
                    >
                      Вырасти до {nextGrowth.scaleMult}× • {nextGrowth.cost} ж.
                    </button>
                  ) : (
                    <span className="rounded-xl bg-emerald-400/20 px-3 py-1.5 text-xs font-black text-emerald-200">
                      МАКСИМАЛЬНЫЙ ГИГАНТ!
                    </span>
                  )}
                </div>
              </div>

              {/* 6 3D Armor Tiers */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {ARMOR_DEFS.map((a) => {
                  const owned = empire.ownedArmors.includes(a.id);
                  const equipped = empire.armorId === a.id;
                  const canAfford = currency >= a.cost;
                  return (
                    <div
                      key={a.id}
                      className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                        equipped
                          ? "border-cyan-300 bg-cyan-400/15"
                          : "border-white/10 bg-white/[0.04]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: a.color }}
                          />
                          <div className="text-sm font-black text-white">{a.name}</div>
                        </div>
                        <p className="mt-1 text-[11px] text-cyan-100/75">{a.desc}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!owned && !canAfford}
                        onClick={() => onBuyOrEquipArmor(a.id)}
                        className={`mt-3 w-full rounded-xl py-2 text-xs font-black transition ${
                          equipped
                            ? "bg-emerald-500/25 text-emerald-200"
                            : owned
                              ? "cursor-pointer bg-white/15 text-white hover:bg-cyan-400 hover:text-slate-950"
                              : canAfford
                                ? "cursor-pointer bg-amber-400 text-slate-950 hover:brightness-110"
                                : "cursor-not-allowed bg-white/10 text-white/35"
                        }`}
                      >
                        {equipped ? "Надето" : owned ? "Надеть" : `Купить • ${a.cost} ж.`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. KINGDOM & SIEGES */}
          {tab === "kingdom" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-amber-300/40 bg-slate-900/80 p-5">
                <div className="text-[10px] font-black tracking-widest text-amber-300 uppercase">
                  Трон Океана • Золотой Замок (680, 620)
                </div>
                <h3 className="mt-1 text-2xl font-black text-white">
                  {!empire.kingdomOwned
                    ? "Основать своё 3D-Королевство"
                    : empire.kingdomLost
                      ? "ВНИМАНИЕ: Замок захвачен пиратами!"
                      : empire.kingdomUnderSiege
                        ? "ОСАДА КОРОЛЕВСТВА ИДЁТ ПРЯМО СЕЙЧАС!"
                        : `Королевство «Цитадель ${empire.nickname}»`}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-cyan-100/80">
                  {!empire.kingdomOwned
                    ? "Выкупи и возведи Золотой Замок (80 ж.): он будет приносить пассивные налоги, а время от времени на твой трон будут нападать армии захватчиков!"
                    : empire.kingdomLost
                      ? "Пиратский флот захватил твои башни! Надень броню, садись в Танк/Самолёт и начни Штурм Отвоевания!"
                      : `Отбито осад: ${empire.siegesDefended} • В королевской казне накоплено: ${empire.kingdomTreasury} ж.`}
                </p>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  {!empire.kingdomOwned ? (
                    <button
                      type="button"
                      disabled={currency < 80}
                      onClick={() => {
                        onClaimKingdom();
                        onClose();
                      }}
                      className={`rounded-xl px-5 py-3 text-xs font-black transition ${
                        currency >= 80
                          ? "cursor-pointer bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 hover:brightness-110"
                          : "cursor-not-allowed bg-white/10 text-white/35"
                      }`}
                    >
                      Основать Королевство • 80 ж.
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onClaimKingdom();
                          onClose();
                        }}
                        className="cursor-pointer rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-black text-slate-950 hover:brightness-110"
                      >
                        Телепорт в Замок
                      </button>
                      {!empire.kingdomLost && (
                        <button
                          type="button"
                          onClick={onCollectTaxes}
                          className="cursor-pointer rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-slate-950 hover:brightness-110"
                        >
                          Собрать казну ({empire.kingdomTreasury} ж.)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onStartKingdomSiege();
                          onClose();
                        }}
                        className="cursor-pointer rounded-xl bg-gradient-to-r from-rose-500 to-fuchsia-500 px-4 py-2.5 text-xs font-black text-white hover:brightness-110"
                      >
                        {empire.kingdomLost
                          ? "Штурм Отвоевания (+65 ж.)"
                          : "Отразить Осаду Замка (+65 ж.)"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. GUILDS & GUILD WARS */}
          {tab === "guilds" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/40 bg-rose-500/12 p-4">
                <div>
                  <div className="text-xs font-black text-rose-200">
                    Битва Гильдий в открытом океане
                  </div>
                  <p className="text-[11px] text-white/75">
                    Побед: {empire.guildWins} • Рейтинг гильдии: {empire.guildRating}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onStartGuildWar();
                    onClose();
                  }}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-rose-500 to-amber-400 px-5 py-2.5 text-xs font-black text-slate-950 hover:brightness-110"
                >
                  Начать Битву Гильдий (+45 ж.)
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {GUILD_DEFS.map((g) => {
                  const joined = empire.guildId === g.id;
                  return (
                    <div
                      key={g.id}
                      className={`flex flex-col justify-between rounded-2xl border p-4 ${
                        joined
                          ? "border-amber-300 bg-amber-400/12"
                          : "border-white/10 bg-white/[0.04]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: g.color }}
                          />
                          <h4 className="text-sm font-black text-white">{g.name}</h4>
                        </div>
                        <p className="mt-1 text-xs text-white/70">{g.motto}</p>
                        <div className="mt-1.5 text-[11px] font-bold text-cyan-200">
                          Бонус: {g.bonusText}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinGuild(g.id)}
                        className={`mt-3 w-full cursor-pointer rounded-xl py-2 text-xs font-black transition ${
                          joined
                            ? "bg-emerald-500/25 text-emerald-200"
                            : "bg-white/12 text-white hover:bg-amber-400 hover:text-slate-950"
                        }`}
                      >
                        {joined ? "Твоя гильдия" : "Вступить в гильдию"}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* 8 CLAN CHALLENGES */}
              <div>
                <div className="mb-2 text-[11px] font-black tracking-widest text-amber-300 uppercase">
                  Клановые Испытания ({empire.claimedClanChallenges.length}/{CLAN_CHALLENGES.length})
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {CLAN_CHALLENGES.map((ch) => {
                    const claimed = empire.claimedClanChallenges.includes(ch.id);
                    const prog = getClanMetricProgress(ch.metric);
                    const pct = Math.min(100, Math.round((prog / ch.target) * 100));
                    const ready = !claimed && prog >= ch.target;
                    return (
                      <div
                        key={ch.id}
                        className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                          claimed
                            ? "border-emerald-400/40 bg-emerald-500/10"
                            : "border-white/10 bg-white/[0.04]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-black text-white">{ch.title}</div>
                          <p className="mt-0.5 text-[11px] text-white/70">{ch.desc}</p>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-400"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="mt-1 font-mono text-[10px] text-cyan-200">
                            {Math.min(ch.target, prog)}/{ch.target} • +{ch.rewardRating} славы
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimClanChallenge(ch.id)}
                          className={`shrink-0 rounded-xl px-3 py-2 text-xs font-black ${
                            claimed
                              ? "bg-emerald-500/20 text-emerald-200"
                              : ready
                                ? "cursor-pointer bg-amber-400 text-slate-950 hover:brightness-110"
                                : "cursor-not-allowed bg-white/10 text-white/35"
                          }`}
                        >
                          {claimed ? "Пройдено" : `+${ch.rewardPearls} ж.`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 5. TOURNAMENTS & LEADERBOARD */}
          {tab === "tournaments" && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="space-y-2.5 lg:col-span-2">
                {TOURNAMENT_DEFS.map((tr) => (
                  <div
                    key={tr.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.04] p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: tr.accent }}
                        />
                        <h4 className="text-sm font-black text-white">{tr.name}</h4>
                      </div>
                      <p className="mt-1 text-xs text-cyan-100/75">{tr.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onStartTournament(tr.id);
                        onClose();
                      }}
                      className="cursor-pointer rounded-xl bg-cyan-400 px-4 py-2 text-xs font-black text-slate-950 hover:brightness-110"
                    >
                      Участвовать (+{tr.reward} ж.)
                    </button>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-amber-300/25 bg-white/[0.03] p-4">
                <div className="text-[10px] font-black tracking-widest text-amber-300 uppercase">
                  Рейтинг Чемпионов
                </div>
                <div className="mt-2.5 space-y-1.5">
                  {leaderboard.map((row, idx) => (
                    <div
                      key={row.name}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold ${
                        row.isMe
                          ? "bg-amber-400/20 text-amber-100 ring-1 ring-amber-300/50"
                          : "bg-white/5 text-white/80"
                      }`}
                    >
                      <span>
                        #{idx + 1} {row.name}
                      </span>
                      <span className="font-mono text-cyan-200">{row.score}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. TAVERN DRINKS, FORTUNE BARREL & NOTICE BOARD */}
          {tab === "tavern" && (
            <div className="space-y-4">
              {/* Tavern Fortune Barrel Mini-Game! */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/45 bg-gradient-to-r from-amber-500/15 to-rose-500/12 p-4">
                <div>
                  <div className="text-[10px] font-black tracking-widest text-amber-300 uppercase">
                    Мини-игра Таверны
                  </div>
                  <div className="text-sm font-black text-white">
                    Бочка Удачи «Пьяного Омара»
                  </div>
                  <p className="text-xs text-cyan-100/80">
                    Испытай удачу за 10 ж.: выиграй Джекпот +50 ж., +24 ж., Турбо-Ром 120с или Золотое Яйцо Гуська!
                  </p>
                </div>
                <button
                  type="button"
                  disabled={currency < 10}
                  onClick={onSpinTavernBarrel}
                  className={`rounded-xl px-5 py-2.5 text-xs font-black transition ${
                    currency >= 10
                      ? "cursor-pointer bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 hover:brightness-110"
                      : "cursor-not-allowed bg-white/10 text-white/35"
                  }`}
                >
                  Крутануть • 10 ж.
                </button>
              </div>

              <div>
                <div className="mb-2 text-[11px] font-black tracking-widest text-amber-300 uppercase">
                  Таверны «Пьяный Омар», «Северный Кальмар» и «Чёрная Жемчужина»
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {TAVERN_DRINKS.map((d) => (
                    <div
                      key={d.id}
                      className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                    >
                      <div>
                        <div className="text-sm font-black text-white">{d.name}</div>
                        <p className="mt-1 text-[11px] text-cyan-100/75">{d.desc}</p>
                      </div>
                      <button
                        type="button"
                        disabled={currency < d.cost}
                        onClick={() => onBuyTavernDrink(d.id)}
                        className={`mt-3 w-full rounded-xl py-2 text-xs font-black ${
                          currency >= d.cost
                            ? "cursor-pointer bg-amber-400 text-slate-950 hover:brightness-110"
                            : "cursor-not-allowed bg-white/10 text-white/35"
                        }`}
                      >
                        Заказать • {d.cost} ж.
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-[11px] font-black tracking-widest text-cyan-300 uppercase">
                  Доска Объявлений и Контрактов (Яиц Гуськов: {empire.geeseEggsFound})
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {NOTICE_CONTRACTS.map((c) => {
                    const claimed = empire.claimedContracts.includes(c.id);
                    const prog =
                      c.id === "bounty_geese"
                        ? empire.geeseEggsFound
                        : c.id === "bounty_guild"
                          ? empire.guildWins
                          : c.id === "bounty_tourney"
                            ? empire.tournamentWins
                            : empire.siegesDefended;
                    const ready = !claimed && prog >= c.target;
                    return (
                      <div
                        key={c.id}
                        className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                          claimed
                            ? "border-emerald-400/35 bg-emerald-500/10"
                            : "border-white/10 bg-white/[0.04]"
                        }`}
                      >
                        <div>
                          <div className="text-xs font-black text-white">{c.title}</div>
                          <p className="mt-0.5 text-[11px] text-white/70">{c.desc}</p>
                          <div className="mt-1 font-mono text-[10px] text-cyan-200">
                            Прогресс: {Math.min(c.target, prog)}/{c.target}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimContract(c.id)}
                          className={`shrink-0 rounded-xl px-3 py-2 text-xs font-black ${
                            claimed
                              ? "bg-emerald-500/20 text-emerald-200"
                              : ready
                                ? "cursor-pointer bg-amber-400 text-slate-950 hover:brightness-110"
                                : "cursor-not-allowed bg-white/10 text-white/35"
                          }`}
                        >
                          {claimed ? "Получено" : `+${c.reward} ж.`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Guaranteed Sticky Bottom Exit Bar (mobile + desktop!) */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-slate-950/95 px-4 py-2.5 sm:px-5">
          <span className="text-[11px] font-bold text-white/55">
            Нажми Esc или кнопку справа, чтобы вернуться в океан
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-white px-5 py-2 text-xs font-black text-slate-950 transition hover:bg-cyan-100 active:scale-95"
          >
            Вернуться в игру
          </button>
        </div>
      </div>
    </div>
  );
}
