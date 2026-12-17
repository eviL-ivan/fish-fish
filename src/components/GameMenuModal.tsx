"use client";

import React, { useState } from "react";
import { getUpgradeCost } from "@/game/progression";
import { STORY_CHAPTER_META } from "@/game/storySystem";
import {
  ACHIEVEMENT_DEFS,
  FishSkinId,
  HudState,
  PLAYER_SKINS,
  UPGRADE_DEFS,
  UpgradeId,
} from "@/game/types";

export type MenuTab = "story" | "quests" | "upgrades" | "atlas" | "achievements" | "fish";

interface GameMenuModalProps {
  hud: HudState;
  activeTab: MenuTab;
  onTabChange: (tab: MenuTab) => void;
  onClose: () => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onSelectSkin: (id: FishSkinId) => void;
  onReleaseFlock: () => void;
  onToggleTime: () => void;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onSetNickname: (nick: string) => void;
  onOpenStudio: () => void;
  onNavigateStory: () => void;
  onReturnToMenu: () => void;
  onRestartGame: () => void;
}

const LANDMARK_LIST = [
  {
    id: "shipwreck",
    name: "Затонувший галеон «Морская Звезда»",
    hint: "Восточная бухта океана",
  },
  {
    id: "temple",
    name: "Цитадель Посейдона",
    hint: "Западный древний храм",
  },
  {
    id: "abyssal_trench",
    name: "Бездонная Расщелина",
    hint: "Северный провал глубиной более 100 м",
  },
  {
    id: "colosseum",
    name: "Руины Затонувшего Амфитеатра",
    hint: "Юго-восточный затонувший город",
  },
  {
    id: "geyser_valley",
    name: "Долина Термальных Гейзеров",
    hint: "Южные восходящие потоки",
  },
];

export default function GameMenuModal({
  hud,
  activeTab,
  onTabChange,
  onClose,
  onBuyUpgrade,
  onSelectSkin,
  onReleaseFlock,
  onToggleTime,
  onToggleCamera,
  onToggleMute,
  onSetNickname,
  onOpenStudio,
  onNavigateStory,
  onReturnToMenu,
  onRestartGame,
}: GameMenuModalProps) {
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [nickDraft, setNickDraft] = useState(hud.empire.nickname);
  const xpPercent = Math.min(
    100,
    Math.round((hud.fishXp / Math.max(1, hud.fishXpNext)) * 100)
  );
  const completedQuests = hud.quests.filter((q) => q.completed).length;

  const tabs: { id: MenuTab; label: string; shortLabel: string; count?: string }[] = [
    {
      id: "story",
      label: "Сюжет",
      shortLabel: "Сюжет",
      count: `${Math.min(hud.story.chapterIndex, hud.story.totalChapters)}/${hud.story.totalChapters}`,
    },
    {
      id: "quests",
      label: "Задания",
      shortLabel: "Квесты",
      count: `${completedQuests}/${hud.quests.length}`,
    },
    { id: "upgrades", label: "Прокачка", shortLabel: "Прокачка" },
    {
      id: "atlas",
      label: "Атлас мира",
      shortLabel: "Находки",
      count: `${hud.relicsFound + hud.crabsFound + hud.secretsFound}`,
    },
    {
      id: "achievements",
      label: "Достижения",
      shortLabel: "Награды",
      count: `${hud.unlockedAchievements.length}/${ACHIEVEMENT_DEFS.length}`,
    },
    { id: "fish", label: "Рыбка и стая", shortLabel: "Рыбка" },
  ];

  return (
    <div
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/72 p-3 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-950/95 shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
      >
        {/* Clean Editorial Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3.5 py-3 sm:px-6 sm:py-4">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[10px] font-extrabold tracking-[0.15em] text-cyan-300/85 uppercase sm:text-[11px]">
              Слот #{hud.activeSaveSlot} • {hud.empire.nickname} • Ур.{hud.fishLevel}
            </div>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10 sm:w-36">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
              <span className="font-mono text-[10px] text-white/60 sm:text-xs">
                {hud.fishXp}/{hud.fishXpNext} XP
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="rounded-xl border border-amber-300/30 bg-amber-400/10 px-2.5 py-1.5 text-[11px] font-extrabold text-amber-200 sm:px-3 sm:text-xs">
              {hud.currency} ж.
            </div>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl bg-white px-3 py-1.5 text-xs font-black text-slate-950 transition hover:bg-cyan-100 sm:px-4 sm:py-2"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Mobile 3x2 Grid Tabs (ALL 6 tabs always visible & tappable on phone!) / Desktop Inline Row */}
        <div className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-white/10 px-3 py-2 sm:flex sm:gap-1 sm:px-5 sm:py-0 sm:pt-1.5">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onTabChange(t.id)}
                className={`relative flex cursor-pointer items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-extrabold transition sm:rounded-none sm:px-3.5 sm:py-3 sm:text-xs ${
                  active
                    ? "bg-cyan-400 text-slate-950 sm:bg-transparent sm:text-white"
                    : "bg-white/6 text-white/75 hover:bg-white/12 sm:bg-transparent sm:text-white/55 sm:hover:bg-transparent sm:hover:text-white/85"
                }`}
              >
                <span className="truncate sm:hidden">{t.shortLabel}</span>
                <span className="hidden whitespace-nowrap sm:inline">{t.label}</span>
                {t.count && (
                  <span
                    className={`font-mono text-[9px] sm:text-[11px] ${
                      active
                        ? "text-slate-900/80 sm:text-cyan-300"
                        : "text-cyan-300/80"
                    }`}
                  >
                    {t.count}
                  </span>
                )}
                {active && (
                  <span className="hidden sm:absolute sm:right-2 sm:bottom-0 sm:left-2 sm:block sm:h-0.5 sm:rounded-full sm:bg-cyan-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Body (explicit touch-pan-y so mobile scrolls smoothly despite body touch-action: none) */}
        <div className="flex-1 touch-pan-y overflow-y-auto p-4 sm:p-6">
          {/* STORY CHRONICLE (15 CHAPTERS WITH DIALOGUES!) */}
          {activeTab === "story" && (
            <div className="space-y-4">
              {/* Active Chapter Featured Briefing Card */}
              <div className="rounded-2xl border border-amber-300/45 bg-gradient-to-br from-amber-500/15 via-slate-900/90 to-cyan-500/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-black tracking-[0.2em] text-amber-300 uppercase">
                    {hud.story.completedCampaign
                      ? "Кампания завершена на 100%"
                      : `Текущая глава • ${hud.story.chapterRoman} из ${hud.story.totalChapters}`}
                  </span>
                  {!hud.story.completedCampaign && (
                    <span className="rounded-lg bg-amber-400/20 px-2.5 py-0.5 font-mono text-[11px] font-black text-amber-200">
                      Награда: +{hud.story.rewardPearls} ж. • +{hud.story.rewardXp} XP
                    </span>
                  )}
                </div>
                <h3 className="mt-1 text-lg font-black text-white">
                  {hud.story.title}
                </h3>

                {hud.story.speakerName && hud.story.dialogue && (
                  <div className="mt-2.5 rounded-xl border border-white/12 bg-slate-950/75 p-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: hud.story.speakerColor ?? "#fbbf24" }}
                      />
                      <span className="text-xs font-black text-white">
                        {hud.story.speakerName}
                      </span>
                      <span className="text-[10px] font-bold text-cyan-200/70">
                        • {hud.story.speakerRole}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed italic text-cyan-50/90">
                      {hud.story.dialogue}
                    </p>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-cyan-200">
                      Цель: {hud.story.objectiveText}
                    </div>
                    {!hud.story.completedCampaign && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/12">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-200"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round(
                                  (hud.story.progress / Math.max(1, hud.story.target)) * 100
                                )
                              )}%`,
                            }}
                          />
                        </div>
                        <span className="font-mono text-[11px] font-bold text-amber-200">
                          {hud.story.progress}/{hud.story.target}
                        </span>
                      </div>
                    )}
                  </div>
                  {hud.story.waypoint && (
                    <button
                      type="button"
                      onClick={onNavigateStory}
                      className="cursor-pointer rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 hover:brightness-110"
                    >
                      Отправиться к цели
                    </button>
                  )}
                </div>
              </div>

              {/* Full 15-Chapter Timeline */}
              <div className="space-y-2">
                {STORY_CHAPTER_META.map((ch, idx) => {
                  const done = idx < hud.story.chapterIndex;
                  const current = idx === hud.story.chapterIndex;
                  const locked = idx > hud.story.chapterIndex;
                  return (
                    <div
                      key={ch.roman}
                      className={`rounded-2xl border p-3.5 transition ${
                        current
                          ? "border-amber-300/60 bg-amber-400/12"
                          : done
                            ? "border-emerald-400/30 bg-emerald-500/[0.07]"
                            : "border-white/8 bg-white/[0.02] opacity-70"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-black"
                            style={{
                              backgroundColor: done
                                ? "rgba(52,211,153,0.22)"
                                : current
                                  ? "rgba(251,191,36,0.28)"
                                  : "rgba(255,255,255,0.08)",
                              color: done ? "#6ee7b7" : current ? "#fde68a" : "#94a3b8",
                            }}
                          >
                            {ch.roman}
                          </span>
                          <span className="text-xs font-black text-white">
                            {ch.title}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] font-black text-amber-200">
                          {done
                            ? "Пройдено"
                            : current
                              ? "Активна"
                              : `+${ch.rewardPearls} ж.`}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-white/65">
                        {locked ? ch.lore : `${ch.speakerName}: ${ch.dialogue}`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* QUESTS */}
          {activeTab === "quests" && (
            <div className="space-y-2.5">
              {hud.quests.map((q) => {
                const pct = Math.min(
                  100,
                  Math.round((q.progress / Math.max(1, q.target)) * 100)
                );
                return (
                  <div
                    key={q.id}
                    className={`rounded-2xl border p-4 transition ${
                      q.completed
                        ? "border-emerald-400/30 bg-emerald-500/[0.07]"
                        : "border-white/10 bg-white/[0.03]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="text-sm font-extrabold text-white">
                            {q.title}
                          </span>
                          {q.completed && (
                            <span className="rounded-md bg-emerald-400/20 px-2 py-0.5 text-[10px] font-black tracking-wider text-emerald-300 uppercase">
                              Выполнено
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-white/65">
                          {q.description}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-bold text-amber-300">
                        +{q.reward} ж.
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full rounded-full transition-all ${
                            q.completed
                              ? "bg-emerald-400"
                              : "bg-gradient-to-r from-cyan-400 to-teal-300"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-white/60">
                        {q.progress}/{q.target}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* UPGRADES */}
          {activeTab === "upgrades" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {UPGRADE_DEFS.map((u) => {
                const lvl = hud.upgrades[u.id];
                const isMax = lvl >= u.maxLevel;
                const cost = getUpgradeCost(u.id, lvl);
                const canAfford = !isMax && hud.currency >= cost;
                return (
                  <div
                    key={u.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-white">
                          {u.name}
                        </span>
                        <span className="font-mono text-xs text-cyan-300">
                          Ур. {lvl}/{u.maxLevel}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                        {u.description}
                      </p>
                      <div className="mt-3 flex gap-1.5">
                        {Array.from({ length: u.maxLevel }).map((_, i) => (
                          <div
                            key={i}
                            className={`h-1.5 flex-1 rounded-full ${
                              i < lvl ? "bg-cyan-400" : "bg-white/10"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(u.id)}
                      className={`mt-4 w-full rounded-xl py-2 text-xs font-black transition ${
                        isMax
                          ? "cursor-default bg-emerald-500/15 text-emerald-300"
                          : canAfford
                            ? "cursor-pointer bg-amber-400 text-slate-950 hover:brightness-110"
                            : "cursor-not-allowed bg-white/8 text-white/35"
                      }`}
                    >
                      {isMax ? "Максимальный уровень" : `Улучшить за ${cost} ж.`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* ATLAS: Relics + Rare Crabs + Secrets + Landmarks */}
          {activeTab === "atlas" && (
            <div className="space-y-6">
              {/* Relics */}
              <div>
                <h3 className="mb-2.5 text-[11px] font-extrabold tracking-[0.18em] text-cyan-200/75 uppercase">
                  Затонувшие реликвии ({hud.relicsFound}/{hud.totalRelics})
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {hud.relics.map((r) => (
                    <div
                      key={r.id}
                      className={`rounded-2xl border p-3.5 ${
                        r.found
                          ? "border-amber-300/30 bg-amber-400/[0.07]"
                          : "border-white/10 bg-white/[0.03]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-white">
                          {r.found ? r.name : "Неизвестная реликвия"}
                        </span>
                        <span className="font-mono text-[11px] text-amber-300">
                          {r.found ? "Найдено" : `+${r.reward} ж.`}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-cyan-200/70">
                        Регион: {r.zone}
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-white/60">
                        {r.found
                          ? r.lore
                          : "Используй сонар (F) или карту кальмара для поиска."}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Rare Crabs */}
              <div>
                <h3 className="mb-2.5 text-[11px] font-extrabold tracking-[0.18em] text-cyan-200/75 uppercase">
                  Редкие крабы океана ({hud.crabsFound}/{hud.totalCrabs})
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {hud.crabs.map((c) => (
                    <div
                      key={c.id}
                      className={`rounded-xl border p-3 ${
                        c.found
                          ? "border-white/20 bg-white/[0.06]"
                          : "border-white/8 bg-white/[0.02]"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: c.found ? c.color : "#475569",
                          }}
                        />
                        <span className="truncate text-xs font-bold text-white">
                          {c.found ? c.name : "Ненайденный краб"}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[10px]">
                        <span className="text-white/55 uppercase">
                          {c.rarity}
                        </span>
                        <span className="text-cyan-300/75">{c.zone}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Secret Caches */}
              <div>
                <h3 className="mb-2.5 text-[11px] font-extrabold tracking-[0.18em] text-fuchsia-200/75 uppercase">
                  Секретные тайники ({hud.secretsFound}/{hud.totalSecrets})
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {hud.secrets.map((s) => (
                    <div
                      key={s.id}
                      className={`rounded-xl border p-3 ${
                        s.found
                          ? "border-fuchsia-400/35 bg-fuchsia-500/10"
                          : "border-white/8 bg-white/[0.02]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-white">
                        <span>{s.found ? s.name : "Скрытый тайник"}</span>
                        <span className="font-mono text-[11px] text-fuchsia-300">
                          {s.found ? "Открыт" : s.zone}
                        </span>
                      </div>
                      {s.found && (
                        <p className="mt-1 text-[11px] text-white/65">
                          {s.lore}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Landmarks */}
              <div>
                <h3 className="mb-2.5 text-[11px] font-extrabold tracking-[0.18em] text-cyan-200/75 uppercase">
                  Ключевые локации ({hud.landmarksFound.length}/
                  {LANDMARK_LIST.length})
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {LANDMARK_LIST.map((lm) => {
                    const ok = hud.landmarksFound.includes(lm.id);
                    return (
                      <div
                        key={lm.id}
                        className={`rounded-xl border p-3 ${
                          ok
                            ? "border-cyan-400/35 bg-cyan-400/10"
                            : "border-white/8 bg-white/[0.02]"
                        }`}
                      >
                        <div className="text-xs font-extrabold text-white">
                          {ok ? lm.name : "Неизведанное место"}
                        </div>
                        <div className="mt-1 text-[11px] text-white/55">
                          {ok ? "Открыто" : lm.hint}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* FISH & FLOCK */}
          {activeTab === "fish" && (
            <div className="space-y-5">
              {/* Nickname + Fish Customization Quick Card */}
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-cyan-300/30 bg-cyan-500/10 p-3.5">
                <span className="text-xs font-black text-cyan-200">Твой ник:</span>
                <input
                  type="text"
                  maxLength={20}
                  value={nickDraft}
                  onChange={(e) => setNickDraft(e.target.value)}
                  onBlur={() => onSetNickname(nickDraft)}
                  className="min-w-[140px] flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-cyan-300"
                  placeholder="Введи ник..."
                />
                <button
                  type="button"
                  onClick={() => onSetNickname(nickDraft)}
                  className="cursor-pointer rounded-xl bg-cyan-400 px-3.5 py-1.5 text-xs font-black text-slate-950 hover:brightness-110"
                >
                  Сохранить
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenStudio();
                  }}
                  className="cursor-pointer rounded-xl bg-fuchsia-500/30 px-3.5 py-1.5 text-xs font-black text-fuchsia-100 ring-1 ring-fuchsia-300/50 hover:bg-fuchsia-500/45"
                >
                  Кастом рыбы
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div>
                  <div className="text-sm font-extrabold text-white">
                    Режим стаи: сейчас с тобой {hud.flockCount} рыбок
                  </div>
                  <div className="mt-0.5 text-xs text-white/60">
                    Принимай любопытных рыбок кнопкой [G] или отпусти их, чтобы
                    плыть одному.
                  </div>
                </div>
                {hud.flockCount > 0 && (
                  <button
                    type="button"
                    onClick={onReleaseFlock}
                    className="cursor-pointer rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
                  >
                    Отпустить стаю (соло)
                  </button>
                )}
              </div>

              <div>
                <h3 className="mb-2.5 text-[11px] font-extrabold tracking-[0.18em] text-cyan-200/75 uppercase">
                  Сменить облик рыбки
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PLAYER_SKINS.map((s) => {
                    const active = hud.skin === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onSelectSkin(s.id)}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border p-3 text-left transition ${
                          active
                            ? "border-cyan-300 bg-cyan-400/20"
                            : "border-white/10 bg-white/[0.03] hover:bg-white/10"
                        }`}
                      >
                        <div className="flex shrink-0 -space-x-1">
                          {s.swatch.map((hex, i) => (
                            <span
                              key={i}
                              className="h-3.5 w-3.5 rounded-full border border-white/40"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-extrabold text-white">
                            {s.name}
                          </div>
                          <div className="truncate text-[10px] text-white/55">
                            {s.title}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={onToggleTime}
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-white hover:bg-white/15"
                >
                  Время: {hud.timeMode === "day" ? "День" : "Ночь"}
                </button>
                <button
                  type="button"
                  onClick={onToggleCamera}
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-white hover:bg-white/15"
                >
                  Камера: {hud.cameraMode === "third" ? "3-е лицо" : "1-е лицо"}
                </button>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-white hover:bg-white/15"
                >
                  Звук: {hud.muted ? "Выкл" : "Вкл"}
                </button>
              </div>
            </div>
          )}

          {/* ACHIEVEMENTS TAB */}
          {activeTab === "achievements" && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ACHIEVEMENT_DEFS.map((ach) => {
                const done = hud.unlockedAchievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`flex items-start justify-between gap-3 rounded-2xl border p-3.5 transition ${
                      done
                        ? "border-amber-300/45 bg-amber-400/12"
                        : "border-white/10 bg-white/[0.03]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: done ? ach.accent : "#475569",
                            boxShadow: done ? `0 0 10px ${ach.accent}` : "none",
                          }}
                        />
                        <div className="text-sm font-black text-white">
                          {ach.title}
                        </div>
                      </div>
                      <p className="mt-1 text-xs leading-snug text-cyan-100/75">
                        {ach.desc}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2.5 py-1 font-mono text-[10px] font-black ${
                        done
                          ? "bg-amber-400/25 text-amber-200"
                          : "bg-white/10 text-white/55"
                      }`}
                    >
                      {done ? "Открыто" : `+${ach.reward} ж.`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer with Return to Start Screen (Slots) & Restart Game button! */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-slate-950/95 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onReturnToMenu}
              className="cursor-pointer rounded-xl border border-white/15 bg-white/8 px-3.5 py-2 text-xs font-extrabold text-white/90 transition hover:bg-white/15"
            >
              Главное меню (Слоты)
            </button>

            {!confirmRestart ? (
              <button
                type="button"
                onClick={() => setConfirmRestart(true)}
                className="cursor-pointer rounded-xl border border-rose-400/45 bg-rose-500/18 px-3.5 py-2 text-xs font-black text-rose-200 transition hover:bg-rose-500/35"
              >
                Начать заново
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-950/80 px-2.5 py-1.5">
                <span className="text-[11px] font-black text-rose-100">
                  Сбросить слот #{hud.activeSaveSlot}?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmRestart(false);
                    onRestartGame();
                  }}
                  className="cursor-pointer rounded-lg bg-rose-500 px-2.5 py-1 text-[11px] font-black text-white hover:brightness-110"
                >
                  Да, заново
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRestart(false)}
                  className="cursor-pointer rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white/80 hover:bg-white/20"
                >
                  Отмена
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-cyan-400 px-4 py-2 text-xs font-black text-slate-950 hover:brightness-110"
          >
            Продолжить игру
          </button>
        </div>
      </div>
    </div>
  );
}
