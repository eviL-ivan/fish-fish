"use client";

import React, { useCallback, useRef, useState } from "react";

export interface VirtualInputState {
  moveForward: number; // -1..1
  turn: number; // -1..1 (+1 left, -1 right to match engine yaw)
  pitch: number; // -1..1
  boost: boolean;
}

interface MobileControlsProps {
  onInputChange: (next: VirtualInputState) => void;
  stamina: number;
  aboveWater: boolean;
  inDungeon?: boolean;
  onAttack?: () => void;
}

const MAX_RADIUS = 42;

export default function MobileControls({
  onInputChange,
  stamina,
  aboveWater,
  inDungeon = false,
  onAttack,
}: MobileControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const stateRef = useRef<VirtualInputState>({
    moveForward: 0,
    turn: 0,
    pitch: 0,
    boost: false,
  });

  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const [holdingUp, setHoldingUp] = useState(false);
  const [holdingDown, setHoldingDown] = useState(false);
  const [holdingBoost, setHoldingBoost] = useState(false);

  const emit = useCallback(() => {
    onInputChange({ ...stateRef.current });
  }, [onInputChange]);

  const updateJoystick = useCallback(
    (clientX: number, clientY: number) => {
      const el = padRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > MAX_RADIUS) {
        dx = (dx / dist) * MAX_RADIUS;
        dy = (dy / dist) * MAX_RADIUS;
      }

      setKnob({ x: dx, y: dy });

      // Apply tiny deadzone for clean straight swimming
      const normX = Math.abs(dx) < 5 ? 0 : dx / MAX_RADIUS;
      const normY = Math.abs(dy) < 5 ? 0 : dy / MAX_RADIUS;

      // Engine convention: +turn steers left, -turn steers right; +forward swims forward (up on stick = negative dy)
      stateRef.current.turn = -normX;
      stateRef.current.moveForward = -normY;
      emit();
    },
    [emit]
  );

  const resetJoystick = useCallback(() => {
    activePointerId.current = null;
    setJoyActive(false);
    setKnob({ x: 0, y: 0 });
    stateRef.current.turn = 0;
    stateRef.current.moveForward = 0;
    emit();
  }, [emit]);

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerId.current = e.pointerId;
    setJoyActive(true);
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    resetJoystick();
  };

  const setPitch = (val: number, active: boolean) => {
    if (val > 0) setHoldingUp(active);
    if (val < 0) setHoldingDown(active);
    stateRef.current.pitch = active ? val : 0;
    emit();
  };

  const setBoost = (active: boolean) => {
    setHoldingBoost(active);
    stateRef.current.boost = active;
    emit();
  };

  return (
    <>
      {/* LEFT THUMB: Virtual Analog Swimming Joystick */}
      <div
        ref={padRef}
        onPointerDown={handleJoyDown}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyUp}
        onPointerCancel={handleJoyUp}
        className="pointer-events-auto fixed bottom-5 left-4 z-20 flex h-28 w-28 touch-none items-center justify-center rounded-full border border-cyan-200/30 bg-slate-950/40 shadow-[0_8px_28px_rgba(0,0,0,0.4)] backdrop-blur-md select-none"
      >
        {/* Crosshair guide dots */}
        <span className="pointer-events-none absolute top-2.5 h-1.5 w-1.5 rounded-full bg-cyan-200/45" />
        <span className="pointer-events-none absolute bottom-2.5 h-1.5 w-1.5 rounded-full bg-cyan-200/30" />
        <span className="pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full bg-cyan-200/30" />
        <span className="pointer-events-none absolute right-2.5 h-1.5 w-1.5 rounded-full bg-cyan-200/30" />

        {/* Movable analog thumbstick knob */}
        <div
          className={`pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border transition-colors ${
            joyActive
              ? "border-cyan-200 bg-cyan-400/55 shadow-[0_0_20px_rgba(34,211,238,0.6)]"
              : "border-white/35 bg-white/20"
          }`}
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
        >
          <span className="h-3 w-3 rounded-full bg-white/80" />
        </div>
      </div>

      {/* RIGHT THUMB: Depth (Up / Down) + Turbo Boost Cluster (above Mini-Map!) */}
      <div className="pointer-events-auto fixed right-3 bottom-36 z-20 flex touch-none items-end gap-2.5 select-none">
        {/* Vertical Depth Controls */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              setPitch(1, true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              setPitch(1, false);
            }}
            onPointerCancel={() => setPitch(1, false)}
            className={`flex h-12 w-14 flex-col items-center justify-center rounded-2xl border text-[10px] font-black tracking-wide uppercase backdrop-blur-md transition ${
              holdingUp
                ? "border-cyan-200 bg-cyan-400/50 text-white shadow-[0_0_16px_rgba(34,211,238,0.5)]"
                : "border-white/20 bg-slate-950/50 text-cyan-100"
            }`}
          >
            <span className="text-xs leading-none">▲</span>
            <span>{aboveWater ? "Небо" : "Вверх"}</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              setPitch(-1, true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              setPitch(-1, false);
            }}
            onPointerCancel={() => setPitch(-1, false)}
            className={`flex h-12 w-14 flex-col items-center justify-center rounded-2xl border text-[10px] font-black tracking-wide uppercase backdrop-blur-md transition ${
              holdingDown
                ? "border-indigo-200 bg-indigo-400/50 text-white shadow-[0_0_16px_rgba(129,140,248,0.5)]"
                : "border-white/20 bg-slate-950/50 text-sky-100"
            }`}
          >
            <span>Вниз</span>
            <span className="text-xs leading-none">▼</span>
          </button>
        </div>

        {/* Dedicated Combat Attack Button when inside the Dungeon (or fighting!) */}
        {inDungeon && onAttack && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onAttack();
            }}
            className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-rose-300/80 bg-gradient-to-br from-rose-500/85 to-amber-500/85 text-[11px] font-black tracking-wider text-white uppercase shadow-[0_0_24px_rgba(244,63,94,0.65)] backdrop-blur-md active:scale-90"
          >
            <span>Удар</span>
            <span className="text-[8px] opacity-90">Волна</span>
          </button>
        )}

        {/* Big Turbo Boost Thumb Button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            setBoost(true);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            setBoost(false);
          }}
          onPointerCancel={() => setBoost(false)}
          className={`flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 text-[10px] font-black tracking-wider uppercase backdrop-blur-md transition ${
            holdingBoost
              ? "scale-95 border-amber-200 bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.65)]"
              : "border-cyan-300/55 bg-slate-950/55 text-cyan-100"
          }`}
        >
          <span>Рывок</span>
          <span className="font-mono text-[9px] opacity-80">{stamina}%</span>
        </button>
      </div>
    </>
  );
}
