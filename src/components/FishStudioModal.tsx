"use client";

import React, { useState } from "react";
import {
  DEFAULT_CUSTOM_STYLE,
  FishCustomStyle,
  STUDIO_AURAS,
  STUDIO_BACK_GEAR,
  STUDIO_COLOR_PRESETS,
  STUDIO_EYEWEAR,
  STUDIO_HATS,
  STUDIO_TATTOOS,
} from "@/game/types";

type StudioTab = "color" | "shape" | "tattoo" | "aura" | "accessories";

interface FishStudioModalProps {
  unlocked: boolean;
  currency: number;
  style: FishCustomStyle;
  onUnlock: () => void;
  onChangeStyle: (next: FishCustomStyle) => void;
  onClose: () => void;
}

export default function FishStudioModal({
  style,
  onChangeStyle,
  onClose,
}: FishStudioModalProps) {
  const [tab, setTab] = useState<StudioTab>("color");

  const finScale = style.finScale ?? 1.0;
  const bodyPlumpness = style.bodyPlumpness ?? 1.0;
  const glowBoost = Boolean(style.glowBoost);

  const randomizeStyle = () => {
    const pick = <T,>(arr: T[]): T =>
      arr[Math.floor(Math.random() * arr.length)];
    const c = pick(STUDIO_COLOR_PRESETS);
    const fc = pick(STUDIO_COLOR_PRESETS);
    onChangeStyle({
      colorHex: c.hex,
      finColorHex: fc.hex,
      finScale: Number((0.85 + Math.random() * 0.65).toFixed(2)),
      bodyPlumpness: Number((0.88 + Math.random() * 0.36).toFixed(2)),
      glowBoost: Math.random() > 0.45,
      tattoo: pick(STUDIO_TATTOOS).id,
      aura: pick(STUDIO_AURAS).id,
      hat: pick(STUDIO_HATS).id,
      eyewear: pick(STUDIO_EYEWEAR).id,
      backGear: pick(STUDIO_BACK_GEAR).id,
    });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-end justify-center p-2.5 sm:items-center sm:justify-start sm:p-5">
      <div className="pointer-events-auto flex max-h-[62dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-cyan-300/40 bg-slate-950/92 shadow-[0_20px_70px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:max-h-[86dvh] sm:w-[390px]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold tracking-[0.2em] text-cyan-300 uppercase">
              Ателье • Живое 3D-превью
            </div>
            <h2 className="truncate text-base font-black text-white sm:text-lg">
              Кастом своей рыбы
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={randomizeStyle}
              className="cursor-pointer rounded-xl border border-fuchsia-300/40 bg-fuchsia-500/20 px-2.5 py-1.5 text-[11px] font-black text-fuchsia-100 hover:bg-fuchsia-500/35"
            >
              Рандом
            </button>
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
              ✕ Готово
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="grid shrink-0 grid-cols-5 gap-1 border-b border-white/10 p-2">
          {(
            [
              ["color", "Цвет"],
              ["shape", "Форма"],
              ["tattoo", "Тату"],
              ["aura", "Аура"],
              ["accessories", "Одежда"],
            ] as [StudioTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`cursor-pointer rounded-xl py-2 text-[10px] font-black transition sm:text-[11px] ${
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
            <div className="space-y-4">
              {/* Custom Free Color Pickers */}
              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-cyan-300/30 bg-cyan-500/10 px-3 py-2.5">
                  <span className="text-xs font-black text-cyan-100">
                    Свой цвет тела
                  </span>
                  <input
                    type="color"
                    value={style.colorHex ?? "#38bdf8"}
                    onChange={(e) =>
                      onChangeStyle({ ...style, colorHex: e.target.value })
                    }
                    className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-amber-300/30 bg-amber-500/10 px-3 py-2.5">
                  <span className="text-xs font-black text-amber-100">
                    Цвет плавников
                  </span>
                  <input
                    type="color"
                    value={style.finColorHex ?? "#fbbf24"}
                    onChange={(e) =>
                      onChangeStyle({ ...style, finColorHex: e.target.value })
                    }
                    className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent"
                  />
                </label>
              </div>

              {style.finColorHex && (
                <button
                  type="button"
                  onClick={() => onChangeStyle({ ...style, finColorHex: null })}
                  className="w-full cursor-pointer rounded-xl border border-white/15 bg-white/5 py-1.5 text-[11px] font-bold text-white/75 hover:bg-white/12"
                >
                  Вернуть родной цвет плавников
                </button>
              )}

              <div>
                <div className="mb-1.5 text-[10px] font-extrabold tracking-widest text-cyan-200/75 uppercase">
                  Палитра чешуи ({STUDIO_COLOR_PRESETS.length})
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {STUDIO_COLOR_PRESETS.map((c) => {
                    const active = style.colorHex === c.hex;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() =>
                          onChangeStyle({ ...style, colorHex: c.hex })
                        }
                        className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition ${
                          active
                            ? "border-cyan-300 bg-cyan-400/20 text-white"
                            : "border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/10"
                        }`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-white/50"
                          style={{
                            background:
                              c.hex ??
                              "linear-gradient(135deg,#ff6b2b,#38bdf8,#34d399)",
                          }}
                        />
                        <span className="truncate text-xs font-bold">
                          {c.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === "shape" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-3.5">
                <div className="flex items-center justify-between text-xs font-black text-white">
                  <span>Размер плавников и хвоста</span>
                  <span className="font-mono text-cyan-300">
                    {Math.round(finScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.6}
                  step={0.05}
                  value={finScale}
                  onChange={(e) =>
                    onChangeStyle({
                      ...style,
                      finScale: parseFloat(e.target.value),
                    })
                  }
                  className="mt-2.5 w-full accent-cyan-400"
                />
                <div className="mt-1 flex justify-between text-[10px] font-bold text-white/55">
                  <span>Спортивные</span>
                  <span>Обычные</span>
                  <span>Королевская вуаль</span>
                </div>
              </div>

              <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-3.5">
                <div className="flex items-center justify-between text-xs font-black text-white">
                  <span>Телосложение рыбы</span>
                  <span className="font-mono text-amber-300">
                    {Math.round(bodyPlumpness * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.35}
                  step={0.05}
                  value={bodyPlumpness}
                  onChange={(e) =>
                    onChangeStyle({
                      ...style,
                      bodyPlumpness: parseFloat(e.target.value),
                    })
                  }
                  className="mt-2.5 w-full accent-amber-400"
                />
                <div className="mt-1 flex justify-between text-[10px] font-bold text-white/55">
                  <span>Стройная торпеда</span>
                  <span>Классика</span>
                  <span>Пухлая милашка</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onChangeStyle({ ...style, glowBoost: !glowBoost })
                }
                className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border p-3.5 text-left transition ${
                  glowBoost
                    ? "border-cyan-300 bg-cyan-400/20 text-white"
                    : "border-white/12 bg-white/[0.04] text-white/80 hover:bg-white/10"
                }`}
              >
                <div>
                  <div className="text-xs font-black">
                    Биолюминесцентное свечение
                  </div>
                  <div className="text-[10px] text-white/65">
                    Яркое неоновое сияние чешуи и плавников в глубине
                  </div>
                </div>
                <span
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-black ${
                    glowBoost
                      ? "bg-cyan-400 text-slate-950"
                      : "bg-white/10 text-white/60"
                  }`}
                >
                  {glowBoost ? "ВКЛ" : "ВЫКЛ"}
                </span>
              </button>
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
                  Головной убор и одежда ({STUDIO_HATS.length})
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
                  Очки и лицо ({STUDIO_EYEWEAR.length})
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
                  На спину ({STUDIO_BACK_GEAR.length})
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
