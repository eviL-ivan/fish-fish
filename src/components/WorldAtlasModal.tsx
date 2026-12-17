"use client";

import React, { useState } from "react";
import {
  EscapeScenarioId,
  EXPEDITION_MAPS,
  ExpeditionMapId,
  OCEAN_REGIONS,
  RegionId,
} from "@/game/types";

interface WorldAtlasModalProps {
  activeMap: ExpeditionMapId;
  currentRegionId: RegionId;
  storyTargetMap?: ExpeditionMapId;
  storyTargetRegionId?: RegionId;
  bottlesFound: number;
  totalBottles: number;
  escapesCompleted: EscapeScenarioId[];
  onTravelMap: (mapId: ExpeditionMapId) => void;
  onTravelRegion: (regionId: RegionId) => void;
  onTriggerTrapScenario: (scenario: EscapeScenarioId) => void;
  onClose: () => void;
}

const ESCAPE_CARDS: {
  id: EscapeScenarioId;
  title: string;
  badge: string;
  desc: string;
  reward: string;
  accent: string;
}[] = [
  {
    id: "atac_market",
    title: "Супермаркет «АТАК»",
    badge: "Исход 1 • Рыбный отдел",
    desc: "Сломай 3 защёлки фильтра, уклонись от зелёного сачка продавца и вырвись в водосток!",
    reward: "+20 ж.",
    accent: "#22c55e",
  },
  {
    id: "pet_shop",
    title: "Зоомагазин «Мокрый Нос»",
    badge: "Исход 2 • Витрина",
    desc: "Выполни 3 саботажа с розовым замком и соседями-рыбками, чтобы открыть побег в окно!",
    reward: "+25 ж.",
    accent: "#f472b6",
  },
  {
    id: "human_home",
    title: "Квартира людей",
    badge: "Исход 3 • Домашний аквариум",
    desc: "Уклоняйся от лапы огромного рыжего Кота, сорви 4 зажима и уплыви по сифонной трубе!",
    reward: "+30 ж.",
    accent: "#f97316",
  },
];

export default function WorldAtlasModal({
  activeMap,
  currentRegionId,
  storyTargetMap,
  storyTargetRegionId,
  bottlesFound,
  totalBottles,
  escapesCompleted,
  onTravelMap,
  onTravelRegion,
  onTriggerTrapScenario,
  onClose,
}: WorldAtlasModalProps) {
  const [tab, setTab] = useState<"maps" | "regions" | "escapes">("maps");

  return (
    <div
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-2.5 backdrop-blur-md sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-cyan-300/30 bg-slate-950/96 shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4 py-3.5 sm:p-5">
          <div className="min-w-0">
            <div className="truncate text-[10px] font-extrabold tracking-[0.18em] text-cyan-300 uppercase">
              Атлас • 3 карты • {OCEAN_REGIONS.length} локаций • Бутылки: {bottlesFound}/{totalBottles}
            </div>
            <h2 className="mt-0.5 truncate text-lg font-black text-white sm:text-2xl">
              Куда отправимся?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 cursor-pointer rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-black text-white hover:brightness-110"
          >
            ✕ Закрыть
          </button>
        </div>

        {/* Mobile 3-Col Grid Tabs */}
        <div className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-white/10 px-3 py-2 sm:flex sm:gap-2 sm:px-5 sm:py-3">
          <button
            type="button"
            onClick={() => setTab("maps")}
            className={`cursor-pointer truncate rounded-xl px-2 py-2 text-[11px] font-black transition sm:px-4 sm:text-xs ${
              tab === "maps"
                ? "bg-cyan-400 text-slate-950"
                : "bg-white/6 text-white/80 hover:bg-white/12"
            }`}
          >
            <span className="sm:hidden">Карты (3)</span>
            <span className="hidden sm:inline">Карты и Экспедиции (3)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("regions")}
            className={`cursor-pointer truncate rounded-xl px-2 py-2 text-[11px] font-black transition sm:px-4 sm:text-xs ${
              tab === "regions"
                ? "bg-cyan-400 text-slate-950"
                : "bg-white/6 text-white/80 hover:bg-white/12"
            }`}
          >
            <span className="sm:hidden">Локации ({OCEAN_REGIONS.length})</span>
            <span className="hidden sm:inline">Локации Океана ({OCEAN_REGIONS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("escapes")}
            className={`cursor-pointer truncate rounded-xl px-2 py-2 text-[11px] font-black transition sm:px-4 sm:text-xs ${
              tab === "escapes"
                ? "bg-rose-400 text-slate-950"
                : "bg-white/6 text-rose-200/85 hover:bg-rose-500/20"
            }`}
          >
            <span className="sm:hidden">Побеги ({escapesCompleted.length}/3)</span>
            <span className="hidden sm:inline">Ловушки и Побеги ({escapesCompleted.length}/3)</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 touch-pan-y overflow-y-auto p-5">
          {tab === "maps" ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {EXPEDITION_MAPS.map((m) => {
                const isCurrent = activeMap === m.id;
                const isStoryTarget =
                  storyTargetMap === m.id && m.id !== "main_ocean";
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                      isCurrent
                        ? "border-cyan-300 bg-cyan-400/12"
                        : isStoryTarget
                          ? "border-amber-300/60 bg-amber-500/10"
                          : "border-white/12 bg-white/[0.04]"
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: m.accent }}
                        />
                        <span className="text-[10px] font-extrabold tracking-widest text-white/65 uppercase">
                          {m.badge}
                        </span>
                        {isStoryTarget && (
                          <span className="rounded-md bg-amber-400/25 px-1.5 py-0.5 text-[9px] font-black text-amber-200 uppercase">
                            Сюжет
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-base font-black text-white">
                        {m.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-cyan-50/75">
                        {m.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onTravelMap(m.id);
                        onClose();
                      }}
                      className={`mt-4 w-full cursor-pointer rounded-xl py-2.5 text-xs font-black transition ${
                        isCurrent
                          ? "border border-cyan-300/50 bg-cyan-400/20 text-cyan-100"
                          : "bg-gradient-to-r from-cyan-400 to-teal-300 text-slate-950 hover:brightness-110"
                      }`}
                    >
                      {isCurrent ? "Ты здесь (переместить)" : "Отправиться"}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : tab === "regions" ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {OCEAN_REGIONS.map((r) => {
                const isHere =
                  activeMap === "main_ocean" && currentRegionId === r.id;
                const isStoryReg =
                  storyTargetMap === "main_ocean" && storyTargetRegionId === r.id;
                return (
                  <div
                    key={r.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                      isHere
                        ? "border-cyan-300 bg-cyan-400/12"
                        : isStoryReg
                          ? "border-amber-300/55 bg-amber-500/10"
                          : "border-white/10 bg-white/[0.04]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: r.color }}
                        />
                        <div className="text-sm leading-tight font-black text-white">
                          {r.name}
                        </div>
                        {isStoryReg && (
                          <span className="rounded-md bg-amber-400/25 px-1.5 py-0.5 text-[9px] font-black text-amber-200 uppercase">
                            Сюжет
                          </span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] text-cyan-100/70">
                        {r.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onTravelRegion(r.id);
                        onClose();
                      }}
                      className="shrink-0 cursor-pointer rounded-xl bg-white/12 px-3.5 py-2 text-xs font-black text-white transition hover:bg-cyan-400 hover:text-slate-950"
                    >
                      Плыть
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-cyan-100/75">
                В океане спрятаны 4 подводные ловушки (красные ромбы на миникарте) с золотой приманкой. Попадись в любую — или проверь любой из 3 исходов побега прямо сейчас:
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {ESCAPE_CARDS.map((ec) => {
                  const done = escapesCompleted.includes(ec.id);
                  return (
                    <div
                      key={ec.id}
                      className={`flex flex-col justify-between rounded-2xl border p-4 ${
                        done
                          ? "border-emerald-400/45 bg-emerald-500/10"
                          : "border-white/12 bg-white/[0.04]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="text-[10px] font-black tracking-wider uppercase"
                            style={{ color: ec.accent }}
                          >
                            {ec.badge}
                          </span>
                          <span className="font-mono text-[10px] font-bold text-amber-200">
                            {done ? "Пройдено" : ec.reward}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-sm font-black text-white">
                          {ec.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-cyan-50/75">
                          {ec.desc}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onTriggerTrapScenario(ec.id);
                          onClose();
                        }}
                        className="mt-4 w-full cursor-pointer rounded-xl bg-gradient-to-r from-rose-500 to-amber-400 py-2.5 text-xs font-black text-slate-950 transition hover:brightness-110"
                      >
                        Попасть в ловушку!
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
