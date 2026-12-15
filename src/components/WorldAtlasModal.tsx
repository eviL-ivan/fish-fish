"use client";

import React, { useState } from "react";
import {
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
  onTravelMap: (mapId: ExpeditionMapId) => void;
  onTravelRegion: (regionId: RegionId) => void;
  onClose: () => void;
}

export default function WorldAtlasModal({
  activeMap,
  currentRegionId,
  storyTargetMap,
  storyTargetRegionId,
  bottlesFound,
  totalBottles,
  onTravelMap,
  onTravelRegion,
  onClose,
}: WorldAtlasModalProps) {
  const [tab, setTab] = useState<"maps" | "regions">("maps");

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md">
      <div className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-cyan-300/30 bg-slate-950/94 shadow-[0_24px_80px_rgba(0,0,0,0.8)]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 p-5">
          <div>
            <div className="text-[10px] font-extrabold tracking-[0.22em] text-cyan-300 uppercase">
              Атлас Океана • 3 карты • 11 локаций • Бутылки: {bottlesFound}/
              {totalBottles}
            </div>
            <h2 className="mt-0.5 text-2xl font-black text-white">
              Куда отправимся?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-white/85 hover:bg-white/15"
          >
            Закрыть
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-white/10 px-5 py-3">
          <button
            type="button"
            onClick={() => setTab("maps")}
            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-black transition ${
              tab === "maps"
                ? "bg-cyan-400 text-slate-950"
                : "bg-white/5 text-white/75 hover:bg-white/12"
            }`}
          >
            Карты и Экспедиции (3)
          </button>
          <button
            type="button"
            onClick={() => setTab("regions")}
            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-black transition ${
              tab === "regions"
                ? "bg-cyan-400 text-slate-950"
                : "bg-white/5 text-white/75 hover:bg-white/12"
            }`}
          >
            Локации Океана ({OCEAN_REGIONS.length})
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
          ) : (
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
          )}
        </div>
      </div>
    </div>
  );
}
