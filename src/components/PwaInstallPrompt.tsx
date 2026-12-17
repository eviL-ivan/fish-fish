"use client";

import React, { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "fish_fish_live_pwa_dismissed_v1";

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [installedNow, setInstalledNow] = useState(false);

  const [isMobileView, setIsMobileView] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkMobile = () => {
      setIsMobileView(
        window.innerWidth < 900 ||
          window.matchMedia("(pointer: coarse)").matches
      );
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);

    // Register Service Worker for full PWA installability
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(
        (window.navigator as unknown as { standalone?: boolean }).standalone
      );
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent;
    const iosDevice =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setIsIos(iosDevice);

    try {
      if (window.localStorage.getItem(DISMISS_KEY) === "1") {
        setDismissed(true);
      }
    } catch {
      // Ignore storage errors
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setDeferredPrompt(null);
      setInstalledNow(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("resize", checkMobile);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (isStandalone || dismissed || installedNow) {
    return null;
  }

  const canShowNative = deferredPrompt !== null;
  const shouldShow = canShowNative || isIos || isMobileView;

  if (!shouldShow) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setInstalledNow(true);
        }
        setDeferredPrompt(null);
      } catch {
        // Ignore prompt cancellation
      }
    } else {
      setShowIosGuide((s) => !s);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    setShowIosGuide(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore
    }
  };

  return (
    <div className="pointer-events-auto relative z-20 flex flex-col items-center gap-1.5">
      <div className="flex items-center gap-2.5 rounded-2xl border border-cyan-300/35 bg-slate-950/75 px-3.5 py-2 shadow-xl backdrop-blur-xl">
        <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-400" />
        <span className="text-[11px] font-bold text-cyan-50 sm:text-xs">
          Установить «Fish Fish Live» как приложение
        </span>
        <button
          type="button"
          onClick={handleInstallClick}
          className="cursor-pointer rounded-xl bg-cyan-400 px-3 py-1 text-[11px] font-black text-slate-950 transition hover:brightness-110"
        >
          Установить
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Скрыть предложение установки"
          className="cursor-pointer rounded-lg px-1.5 py-0.5 text-xs font-bold text-white/50 hover:text-white"
        >
          ✕
        </button>
      </div>

      {showIosGuide && (
        <div className="max-w-xs rounded-2xl border border-white/15 bg-slate-950/92 px-4 py-3 text-center text-[11px] leading-relaxed text-cyan-50/90 shadow-2xl backdrop-blur-xl">
          {isIos ? (
            <>
              В Safari нажми <strong className="text-white">«Поделиться»</strong>{" "}
              внизу экрана, затем{" "}
              <strong className="text-cyan-300">«На экран „Домой“»</strong> —
              игра откроется на весь экран как приложение!
            </>
          ) : (
            <>
              Открой меню браузера (<strong className="text-white">⋮</strong>) и
              выбери{" "}
              <strong className="text-cyan-300">
                «Установить приложение»
              </strong>{" "}
              или{" "}
              <strong className="text-cyan-300">«Добавить на главный экран»</strong>.
            </>
          )}
        </div>
      )}
    </div>
  );
}
