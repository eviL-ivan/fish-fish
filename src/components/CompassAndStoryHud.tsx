"use client";

import React from "react";
import {
  ComboHudState,
  ExpeditionMapId,
  FloatingPopup,
  SpeciesAbilityHudState,
  StoryChapterHudState,
} from "@/game/types";

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

const CARDINALS = [
  { label: "С", angle: Math.PI }, // -Z is North
  { label: "В", angle: Math.PI / 2 }, // +X is East
  { label: "Ю", angle: 0 }, // +Z is South
  { label: "З", angle: -Math.PI / 2 }, // -X is West
];

export function CompassBar({
  playerX,
  playerZ,
  playerYaw,
  activeMap,
  story,
}: {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  activeMap: ExpeditionMapId;
  story: StoryChapterHudState;
}) {
  const wp = story.waypoint;
  const sameMap = wp && wp.targetMap === activeMap;

  let wpOffsetPct: number | null = null;
  let wpDist = 0;
  if (sameMap && wp) {
    const dx = wp.x - playerX;
    const dz = wp.z - playerZ;
    wpDist = Math.round(Math.hypot(dx, dz));
    const targetYaw = Math.atan2(dx, dz);
    const diff = normalizeAngle(targetYaw - playerYaw);
    // Invert sign so turning left shifts target right across screen
    wpOffsetPct = Math.max(-46, Math.min(46, (-diff / (Math.PI * 0.65)) * 50));
  }

  return (
    <div className="pointer-events-none relative hidden h-8 w-64 overflow-hidden rounded-full border border-white/15 bg-slate-950/60 shadow-lg backdrop-blur-md lg:block">
      {/* Subtle center tick */}
      <div className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-cyan-300/35" />

      {CARDINALS.map((c) => {
        const diff = normalizeAngle(c.angle - playerYaw);
        if (Math.abs(diff) > Math.PI * 0.68) return null;
        const leftPct = 50 + (-diff / (Math.PI * 0.65)) * 50;
        return (
          <span
            key={c.label}
            style={{ left: `${leftPct}%` }}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-[10px] font-black tracking-widest text-white/55"
          >
            {c.label}
          </span>
        );
      })}

      {/* Active Story Waypoint Marker on Compass */}
      {wp && sameMap && wpOffsetPct !== null && (
        <div
          style={{ left: `${50 + wpOffsetPct}%` }}
          className="absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full border border-amber-300/60 bg-slate-950/90 px-2 py-0.5 text-[9px] font-black whitespace-nowrap text-amber-200 shadow-md"
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: wp.color }}
          />
          <span>{wpDist}м</span>
        </div>
      )}

      {wp && !sameMap && (
        <div className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full border border-violet-300/50 bg-slate-950/88 px-2.5 py-0.5 text-[9px] font-black whitespace-nowrap text-violet-200">
          <span>Атлас: {wp.label}</span>
        </div>
      )}
    </div>
  );
}

export function StoryChapterCard({
  story,
  onNavigate,
  onOpenJournal,
}: {
  story: StoryChapterHudState;
  onNavigate: () => void;
  onOpenJournal?: () => void;
}) {
  const pct = Math.min(
    100,
    Math.round((story.progress / Math.max(1, story.target)) * 100)
  );

  return (
    <div className="pointer-events-auto w-full max-w-[270px] rounded-2xl border border-amber-300/30 bg-slate-950/65 px-3.5 py-2.5 shadow-lg backdrop-blur-md">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onOpenJournal}
          className="cursor-pointer text-left text-[10px] font-black tracking-[0.18em] text-amber-300 uppercase hover:text-amber-200"
        >
          {story.completedCampaign
            ? "Легенда Океана"
            : `Сюжет • Глава ${story.chapterRoman}/${story.totalChapters}`}
        </button>
        {!story.completedCampaign && (
          <span className="font-mono text-[10px] font-bold text-amber-200">
            +{story.rewardPearls} ж.
          </span>
        )}
      </div>

      <div className="mt-0.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onOpenJournal}
          className="cursor-pointer truncate text-left text-xs font-black text-white hover:text-cyan-200"
        >
          {story.title}
        </button>
        {story.waypoint && (
          <button
            type="button"
            onClick={onNavigate}
            className="shrink-0 cursor-pointer rounded-lg border border-amber-300/45 bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-100 transition hover:bg-amber-400/35"
          >
            Курс
          </button>
        )}
      </div>

      {story.speakerName && (
        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-bold text-cyan-200/80">
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: story.speakerColor ?? "#fbbf24" }}
          />
          <span className="truncate">{story.speakerName}</span>
        </div>
      )}

      <p className="mt-1 text-[11px] leading-snug text-cyan-100/75">
        {story.objectiveText}
      </p>

      {!story.completedCampaign && (
        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-200 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="font-mono text-[10px] text-white/65">
            {story.progress}/{story.target}
          </span>
        </div>
      )}
    </div>
  );
}

export function SpeciesAbilityButton({
  ability,
  onTrigger,
}: {
  ability: SpeciesAbilityHudState;
  onTrigger: () => void;
}) {
  const isActive = ability.activeLeft > 0;
  const isReady = ability.ready;

  return (
    <button
      type="button"
      onClick={onTrigger}
      disabled={!isReady}
      title={`${ability.def.name}: ${ability.def.desc}`}
      className={`pointer-events-auto flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-left text-xs font-black shadow-lg backdrop-blur-md transition ${
        isActive
          ? "scale-105 border-amber-200 bg-amber-400/30 text-amber-50 shadow-[0_0_24px_rgba(251,191,36,0.5)]"
          : isReady
            ? "cursor-pointer border-cyan-300/50 bg-slate-950/75 text-white hover:scale-[1.03] hover:border-cyan-200"
            : "cursor-not-allowed border-white/15 bg-slate-950/55 text-white/45"
      }`}
    >
      <span
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{
          backgroundColor: isReady || isActive ? ability.def.color : "#475569",
          boxShadow: isReady ? `0 0 10px ${ability.def.color}` : "none",
        }}
      />
      <div className="leading-tight">
        <div className="text-[11px] font-black">{ability.def.name}</div>
        <div className="text-[9px] font-bold text-cyan-200/75">
          {isActive
            ? `Активно: ${ability.activeLeft}с`
            : isReady
              ? "Готово [E]"
              : `Перезарядка: ${ability.cooldownLeft}с`}
        </div>
      </div>
    </button>
  );
}

export function ComboAndPopupsOverlay({
  combo,
  popups,
}: {
  combo: ComboHudState;
  popups: FloatingPopup[];
}) {
  return (
    <div className="pointer-events-none flex flex-col items-center gap-1.5">
      {/* Combo Multiplier Badge */}
      {combo.multiplier >= 2 && combo.timerRatio > 0 && (
        <div className="flex flex-col items-center rounded-2xl border border-amber-300/50 bg-slate-950/80 px-4 py-1.5 shadow-[0_0_24px_rgba(251,191,36,0.35)] backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs font-black text-amber-200">
            <span className="text-sm text-amber-300">КОМБО ×{combo.multiplier}</span>
            <span className="text-[11px] font-bold text-white/85">
              {combo.lastAction}
            </span>
          </div>
          <div className="mt-1 h-1 w-32 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-400 transition-all duration-100"
              style={{ width: `${Math.round(combo.timerRatio * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Floating Reward / Level-Up / Story Popups */}
      {popups.length > 0 && (
        <div className="flex flex-col items-center gap-1">
          {popups.map((p) => (
            <div
              key={p.id}
              style={{ color: p.color }}
              className={`rounded-full border border-white/15 bg-slate-950/75 px-3.5 py-0.5 font-black shadow-lg backdrop-blur-md ${
                p.kind === "story" || p.kind === "level"
                  ? "border-amber-300/50 text-xs tracking-wider uppercase"
                  : "text-[11px]"
              }`}
            >
              {p.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
