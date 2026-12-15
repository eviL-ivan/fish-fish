"use client";

import React from "react";
import { BUILDING_DEFS, BuildingTypeId } from "@/game/types";

interface ReefBuilderBarProps {
  currency: number;
  builtCount: number;
  onBuild: (type: BuildingTypeId) => void;
  onClose: () => void;
}

export default function ReefBuilderBar({
  currency,
  builtCount,
  onBuild,
  onClose,
}: ReefBuilderBarProps) {
  return (
    <div className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-emerald-300/30 bg-slate-950/88 p-4 shadow-2xl backdrop-blur-xl">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xs font-extrabold tracking-widest text-emerald-300 uppercase">
            Строительство на дне
          </span>
          <span className="font-mono text-[11px] text-white/55">
            Построено: {builtCount}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs font-bold text-amber-200">
            Жемчуг: {currency}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-white/80 hover:bg-white/15"
          >
            Закрыть
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {BUILDING_DEFS.map((b) => {
          const canAfford = currency >= b.cost;
          return (
            <button
              key={b.id}
              type="button"
              disabled={!canAfford}
              onClick={() => onBuild(b.id)}
              className={`flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                canAfford
                  ? "cursor-pointer border-white/15 bg-white/[0.04] hover:border-emerald-300/60 hover:bg-emerald-500/15"
                  : "cursor-not-allowed border-white/8 bg-white/[0.02] opacity-40"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: b.accent }}
                    />
                    <span className="text-xs leading-tight font-extrabold text-white">
                      {b.name}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] font-bold text-amber-300">
                    {b.cost} ж.
                  </span>
                </div>
                <p className="mt-1.5 text-[10px] leading-snug text-white/60">
                  {b.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
