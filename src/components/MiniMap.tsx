"use client";

import React, { useEffect, useRef } from "react";
import { MinimapSnapshot, OCEAN_REGIONS, RegionInfo } from "@/game/types";
import { WORLD_RADIUS } from "@/game/worldBuilder";

interface MiniMapProps {
  data: MinimapSnapshot;
  currentRegion: RegionInfo;
}

export default function MiniMap({ data, currentRegion }: MiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = canvas.width;
    const half = size / 2;
    const scale = (half - 10) / Math.min(WORLD_RADIUS, 1120);

    ctx.clearRect(0, 0, size, size);

    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.clip();

    const bg = ctx.createRadialGradient(half, half, 8, half, half, half);
    bg.addColorStop(0, "rgba(7, 44, 68, 0.9)");
    bg.addColorStop(1, "rgba(2, 16, 32, 0.95)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric sonar rings
    ctx.strokeStyle = "rgba(125, 249, 255, 0.12)";
    ctx.lineWidth = 1;
    for (const frac of [0.33, 0.66, 0.96]) {
      ctx.beginPath();
      ctx.arc(half, half, (half - 4) * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 7 Ocean Regions rendered as genuinely distinct asymmetric archipelago shapes!
    const stretchByRegion: Record<string, [number, number, number]> = {
      lagoon: [1.18, 0.85, -0.3],
      fish_village: [1.16, 0.94, 0.25],
      ice_lagoon: [1.22, 0.88, -0.4],
      submarine_bay: [1.14, 0.92, 0.35],
      mushroom_grotto: [1.05, 1.12, -0.25],
      shipwreck_bay: [1.3, 0.78, 0.45],
      colosseum_ruins: [0.95, 1.15, -0.5],
      abyssal_trench: [1.65, 0.56, 0.08], // Long wide deep horizontal gorge!
      ancient_temple: [0.85, 1.25, 0.6],
      kelp_forest: [1.28, 0.92, -0.65],
      geyser_valley: [1.12, 0.88, 0.75],
      port_coral: [1.15, 0.9, 0.2],
      frost_town: [1.1, 1.0, -0.3],
      deep_citadel: [1.25, 0.85, 0.4],
      royal_kingdom: [1.05, 1.05, 0.0],
    };

    OCEAN_REGIONS.forEach((reg, idx) => {
      const rx = half + reg.x * scale;
      const rz = half + reg.z * scale;
      const baseR = reg.radius * scale;
      const [sx, sy, rot] = stretchByRegion[reg.id] ?? [1, 1, 0];
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const seed = idx * 2.3 + 0.5;
      const steps = 24;

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const wobble =
          1 +
          0.18 * Math.sin(a * 2 + seed) +
          0.11 * Math.cos(a * 3 - seed * 1.3) +
          0.06 * Math.sin(a * 5 + seed);
        const lx = Math.cos(a) * baseR * sx * wobble;
        const lz = Math.sin(a) * baseR * sy * wobble;
        const px = rx + lx * cosR - lz * sinR;
        const pz = rz + lx * sinR + lz * cosR;
        if (i === 0) ctx.moveTo(px, pz);
        else ctx.lineTo(px, pz);
      }
      ctx.closePath();

      ctx.fillStyle = reg.color + "22";
      ctx.fill();
      ctx.strokeStyle = reg.color + "60";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    });

    // Landmarks (clean typographic initials inside subtle circles)
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const lm of data.landmarks) {
      const lx = half + lm.x * scale;
      const lz = half + lm.z * scale;
      ctx.fillStyle = lm.color + "33";
      ctx.beginPath();
      ctx.arc(lx, lz, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lm.color;
      ctx.fillText(lm.label, lx, lz + 0.5);
    }

    // Player-built structures
    for (const b of data.buildings) {
      const bx = half + b.x * scale;
      const bz = half + b.z * scale;
      ctx.fillStyle = b.type === "reef_beacon" ? "#00f5d4" : "#34d399";
      ctx.fillRect(bx - 2, bz - 2, 4, 4);
    }

    // Fishing boats (small red warning triangles)
    for (const boat of data.boats) {
      const bx = half + boat.x * scale;
      const bz = half + boat.z * scale;
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.moveTo(bx, bz - 3.8);
      ctx.lineTo(bx + 3.2, bz + 2.8);
      ctx.lineTo(bx - 3.2, bz + 2.8);
      ctx.closePath();
      ctx.fill();
    }

    // Undiscovered rare crabs (subtle amber dots)
    for (const c of data.crabs) {
      if (c.found) continue;
      const cx = half + c.x * scale;
      const cz = half + c.z * scale;
      ctx.fillStyle = c.rare ? "rgba(251, 191, 36, 0.55)" : "rgba(248, 113, 113, 0.35)";
      ctx.beginPath();
      ctx.arc(cx, cz, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Relics (bright pulsing gold when pinged)
    for (const r of data.relics) {
      if (r.found) continue;
      const rx = half + r.x * scale;
      const rz = half + r.z * scale;
      if (r.pinged) {
        ctx.fillStyle = "#ffe66d";
        ctx.beginPath();
        ctx.arc(rx, rz, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 230, 109, 0.7)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(rx, rz, 6.8, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Regional NPCs (distinct ringed dots)
    for (const n of data.npcs) {
      const nx = half + n.x * scale;
      const nz = half + n.z * scale;
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(nx, nz, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // Personal Home Site / Built House Marker (crisp emerald/pink house badge!)
    if (data.homeSite) {
      const hx = half + data.homeSite.x * scale;
      const hz = half + data.homeSite.z * scale;
      ctx.fillStyle = data.homeSite.built ? "#f472b6" : "#34d399";
      ctx.beginPath();
      ctx.arc(hx, hz, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 7px sans-serif";
      ctx.fillText("Д", hx, hz + 0.5);
    }

    // Dungeon Portal pulsing violet-cyan vortex marker!
    if (data.dungeonPortal) {
      const px = half + data.dungeonPortal.x * scale;
      const pz = half + data.dungeonPortal.z * scale;
      ctx.fillStyle = "#a855f7";
      ctx.beginPath();
      ctx.arc(px, pz, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(px, pz, 7.0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ocean Traps (pulsing red warning diamonds!)
    if (data.traps) {
      for (const tr of data.traps) {
        const tx = half + tr.x * scale;
        const tz = half + tr.z * scale;
        ctx.fillStyle = "#f43f5e";
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tx, tz - 4.4);
        ctx.lineTo(tx + 4.4, tz);
        ctx.lineTo(tx, tz + 4.4);
        ctx.lineTo(tx - 4.4, tz);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Active Race Gate
    if (data.activeGate) {
      const gx = half + data.activeGate.x * scale;
      const gz = half + data.activeGate.z * scale;
      ctx.strokeStyle = "#ffd60a";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(gx, gz, 5.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player Fish Directional Arrow
    const px = half + data.playerX * scale;
    const pz = half + data.playerZ * scale;
    ctx.save();
    ctx.translate(px, pz);
    const angle = Math.atan2(Math.cos(data.playerYaw), Math.sin(data.playerYaw));
    ctx.rotate(angle);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#06b6d4";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(6.5, 0);
    ctx.lineTo(-4.5, -4);
    ctx.lineTo(-2.2, 0);
    ctx.lineTo(-4.5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    ctx.strokeStyle = "rgba(103, 232, 249, 0.45)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(half, half, half - 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }, [data]);

  return (
    <div className="pointer-events-none flex flex-col items-end gap-1.5">
      <div className="relative rounded-full shadow-[0_8px_28px_rgba(0,0,0,0.5)] backdrop-blur-md">
        <canvas
          ref={canvasRef}
          width={156}
          height={156}
          className="h-[104px] w-[104px] sm:h-[148px] sm:w-[148px]"
        />
        <span className="absolute top-1.5 left-1/2 -translate-x-1/2 text-[9px] font-black tracking-widest text-cyan-200/75">
          N
        </span>
      </div>

      <div className="flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/70 px-3 py-1 text-[11px] font-bold text-white shadow-md backdrop-blur-md">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: currentRegion.color }}
        />
        <span className="max-w-[168px] truncate">{currentRegion.name}</span>
      </div>
    </div>
  );
}
