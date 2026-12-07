"use client";

import { useEffect, useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "@/components/ui/Icons";

const STORAGE_KEY = "hamstudy-theme";
const EVENT_NAME = "hamstudy-theme-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT_NAME, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT_NAME, callback);
  };
}

function getSnapshot() {
  return localStorage.getItem(STORAGE_KEY) === "dark";
}

function getServerSnapshot() {
  return false;
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  function toggle() {
    localStorage.setItem(STORAGE_KEY, dark ? "light" : "dark");
    window.dispatchEvent(new Event(EVENT_NAME));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Chuyển sang nền sáng" : "Chuyển sang nền tối"}
      aria-pressed={dark}
      title={dark ? "Nền sáng" : "Nền tối"}
      className="ease-pro inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 transition duration-150 hover:bg-slate-100 hover:text-slate-900"
    >
      {dark ? <SunIcon size={18} className="text-amber-400" /> : <MoonIcon size={18} />}
    </button>
  );
}
