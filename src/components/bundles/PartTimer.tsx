"use client";

import { useEffect, useState } from "react";

function clock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Countdown to a server deadline (skew-corrected); calls onExpire once at 0. */
export function PartTimer({ deadline, serverNow, onExpire }: { deadline: string; serverNow: string; onExpire?: () => void }) {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const offset = new Date(serverNow).getTime() - Date.now();
    const end = new Date(deadline).getTime();
    let fired = false;
    const tick = () => {
      const ms = end - (Date.now() + offset);
      setLeft(ms);
      if (ms <= 0 && !fired) {
        fired = true;
        onExpire?.();
      }
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [deadline, serverNow, onExpire]);

  return (
    <span
      role="timer"
      className={`rounded-lg px-3 py-1 font-mono text-lg font-semibold tabular-nums ${
        left !== null && left < 60_000 ? "bg-red-600 text-white" : "bg-gray-100 text-gray-900"
      }`}
    >
      {left === null ? "--:--" : clock(left)}
    </span>
  );
}
