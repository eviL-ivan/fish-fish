"use client";

import React, { useState } from "react";
import {
  DEFAULT_CUSTOM_STYLE,
  FISH_STUDIO_UNLOCK_COST,
  FishCustomStyle,
  STUDIO_AURAS,
  STUDIO_BACK_GEAR,
  STUDIO_COLOR_PRESETS,
  STUDIO_EYEWEAR,
  STUDIO_HATS,
  STUDIO_TATTOOS,
} from "@/game/types";

type StudioTab = "color" | "tattoo" | "aura" | "accessories";

interface FishStudioModalProps {
  unlocked: boolean;
  currency: number;
  style: FishCustomStyle;
  onUnlock: () => void;
  onChangeStyle: (next: FishCustomStyle) => void;
  onClose: () => void;
}

export default function FishStudioModal({
  unlocked,
  currency,
  style,
  onUnlock,
  onChangeStyle,
  onClose,
}: FishStudioModalProps) {
  const [tab, setTab] = useState<StudioTab>("color");
  const canUnlock = currency >= FISH_STUDIO_UNLOCK_COST;

  if (!unlocked) {
    return (
      <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md">
        <div className="w-full max-w-md rounded-3xl border border-cyan-300/35 bg-slate-950/94 p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
          <div className="text-[11px] font-extrabold tracking-[0.22em] text-cyan-300 uppercase">
            Ателье глубин
          </div>
          <h2 className="mt-1.5 text-2xl font-black text-white">
            Редактор Рыб
          </h2>
          <p className="mt-3 text-xs leading-relaxed text-cyan-50/80 sm:text-sm">
            Открой студию кастомизации, чтобы перекрашивать любую рыбку в 10
            цветов, наносить татуировки на бока, включать 3D-ауры и надевать
            короны, пиратские шляпы, очки, крылья феи и реактивный ранец!
          </p>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-amber-400/12 px-4 py-1.5 text-xs font-extrabold text-amber-200">
            <span>У тебя жемчуга: {currency}</span>
            <span>•</span>
            <span>Нужно: {FISH_STUDIO_UNLOCK_COST} ж.</span>
          </div>

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              disabled={!canUnlock}
              onClick={onUnlock}
              className={`flex-1 rounded-2xl py-3 text-sm font-black transition ${
                canUnlock
                  ? "cursor-pointer bg-gradient-to-r from-cyan-400 via-teal-300 to-amber-300 text-slate-950 shadow-lg hover:brightness-110"
                  : "cursor-not-allowed bg-white/10 text-white/35"
              }`}
            >
              {canUnlock
                ? `Открыть за ${FISH_STUDIO_UNLOCK_COST} ж.`
                : `Накопи ещё ${FISH_STUDIO_UNLOCK_COST - currency} ж.`}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-2xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-white/80 hover:bg-white/15"
            >
              Закрыть
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-end justify-center p-3 sm:items-center sm:justify-start sm:p-5">
      <div className="pointer-events-auto flex max-h-[54dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-cyan-300/35 bg-slate-950/90 shadow-[0_20px_70px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:max-h-[84dvh] sm:w-[375px]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
          <div>
            <div className="text-[10px] font-extrabold tracking-[0.2em] text-cyan-300 uppercase">
              Ателье рыбки • Живое 3D-превью
            </div>
            <h2 className="text-lg font-black text-white">Редактор Рыб</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeStyle({ ...DEFAULT_CUSTOM_STYLE })}
              className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-white/75 hover:bg-white/15"
            >
              Сброс
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl bg-cyan-400 px-3 py-1.5 text-xs font-black text-slate-950 hover:brightness-110"
            >
              Готово
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-4 gap-1 border-b border-white/10 p-2">
          {(
            [
              ["color", "Цвет"],
              ["tattoo", "Тату"],
              ["aura", "Аура"],
              ["accessories", "Шмотки"],
            ] as [StudioTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`cursor-pointer rounded-xl py-2 text-[11px] font-black transition ${
                tab === id
                  ? "bg-cyan-400 text-slate-950"
                  : "bg-white/5 text-white/75 hover:bg-white/12"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Active Tab Controls */}
        <div className="flex-1 touch-pan-y space-y-4 overflow-y-auto p-4">
          {tab === "color" && (
            <div className="grid grid-cols-2 gap-2">
              {STUDIO_COLOR_PRESETS.map((c) => {
                const active = style.colorHex === c.hex;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => onChangeStyle({ ...style, colorHex: c.hex })}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition ${
                      active
                        ? "border-cyan-300 bg-cyan-400/20 text-white"
                        : "border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/10"
                    }`}
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded-full border border-white/50"
                      style={{
                        background:
                          c.hex ??
                          "linear-gradient(135deg,#ff6b2b,#38bdf8,#34d399)",
                      }}
                    />
                    <span className="truncate text-xs font-bold">{c.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === "tattoo" && (
            <div className="grid grid-cols-2 gap-2">
              {STUDIO_TATTOOS.map((t) => {
                const active = style.tattoo === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChangeStyle({ ...style, tattoo: t.id })}
                    className={`cursor-pointer rounded-2xl border px-3 py-3 text-left text-xs font-extrabold transition ${
                      active
                        ? "border-cyan-300 bg-cyan-400/20 text-white"
                        : "border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/10"
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          )}

          {tab === "aura" && (
            <div className="grid grid-cols-2 gap-2">
              {STUDIO_AURAS.map((a) => {
                const active = style.aura === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onChangeStyle({ ...style, aura: a.id })}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3 py-3 text-left transition ${
                      active
                        ? "border-cyan-300 bg-cyan-400/20 text-white"
                        : "border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/10"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: a.color,
                        boxShadow:
                          a.id === "none" ? "none" : `0 0 10px ${a.color}`,
                      }}
                    />
                    <span className="truncate text-xs font-extrabold">
                      {a.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === "accessories" && (
            <div className="space-y-4">
              <div>
                <div className="mb-1.5 text-[10px] font-extrabold tracking-widest text-cyan-200/70 uppercase">
                  Головной убор
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {STUDIO_HATS.map((h) => {
                    const active = style.hat === h.id;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => onChangeStyle({ ...style, hat: h.id })}
                        className={`cursor-pointer rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition ${
                          active
                            ? "border-amber-300 bg-amber-400/20 text-amber-100"
                            : "border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/10"
                        }`}
                      >
                        {h.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[10px] font-extrabold tracking-widest text-cyan-200/70 uppercase">
                  Очки и лицо
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {STUDIO_EYEWEAR.map((e) => {
                    const active = style.eyewear === e.id;
                    return (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() =>
                          onChangeStyle({ ...style, eyewear: e.id })
                        }
                        className={`cursor-pointer rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition ${
                          active
                            ? "border-cyan-300 bg-cyan-400/20 text-cyan-100"
                            : "border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/10"
                        }`}
                      >
                        {e.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[10px] font-extrabold tracking-widest text-cyan-200/70 uppercase">
                  На спину
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {STUDIO_BACK_GEAR.map((b) => {
                    const active = style.backGear === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() =>
                          onChangeStyle({ ...style, backGear: b.id })
                        }
                        className={`cursor-pointer rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition ${
                          active
                            ? "border-pink-300 bg-pink-400/20 text-pink-100"
                            : "border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/10"
                        }`}
                      >
                        {b.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
