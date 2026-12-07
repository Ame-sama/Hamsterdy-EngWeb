"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { VideoSource } from "@/lib/courses";
import { loadYouTubeApi, type YTPlayer } from "@/components/video/youtube-api";

export type PlayerHandle = {
  /** Current playback position in milliseconds. */
  getTimeMs(): number;
  seekTo(ms: number): void;
  play(): void;
  pause(): void;
};

export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5] as const;

const VIDEO_LOAD_ERROR = "Không tải được video. Vui lòng thử lại sau.";

type Props = {
  source: VideoSource;
  ref?: React.Ref<PlayerHandle>;
  /** Rendered on top of the video (e.g. subtitles). */
  overlay?: React.ReactNode;
  onPlayingChange?: (playing: boolean) => void;
  /** Listening practice: play a media file without showing any picture. */
  audioOnly?: boolean;
};

export function VideoPlayer({ source, ref, overlay, onPlayingChange, audioOnly = false }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const ytHostRef = useRef<HTMLDivElement>(null);
  const ytRef = useRef<YTPlayer | null>(null);
  // YouTube reports time coarsely; extrapolate between reports for smooth sync.
  const ytClock = useRef({ lastSec: -1, at: 0 });

  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [ready, setReady] = useState(source.kind === "FILE");
  const [error, setError] = useState("");

  const playingRef = useRef(false);
  const rateRef = useRef(1);
  const onPlayingChangeRef = useRef(onPlayingChange);
  useEffect(() => {
    onPlayingChangeRef.current = onPlayingChange;
  }, [onPlayingChange]);

  // A load error can fire before hydration attaches onError, so also check
  // the element's state when the ref attaches.
  const attachVideo = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el;
    if (el && (el.error || el.networkState === HTMLMediaElement.NETWORK_NO_SOURCE)) {
      setError(VIDEO_LOAD_ERROR);
    }
  }, []);

  const updatePlaying = (value: boolean) => {
    playingRef.current = value;
    setPlaying(value);
    onPlayingChangeRef.current?.(value);
  };

  useImperativeHandle(
    ref,
    () => ({
      getTimeMs() {
        if (source.kind === "FILE") return (videoRef.current?.currentTime ?? 0) * 1000;
        const player = ytRef.current;
        if (!player?.getCurrentTime) return 0;
        const sec = player.getCurrentTime();
        const now = performance.now();
        const clock = ytClock.current;
        if (sec !== clock.lastSec) {
          clock.lastSec = sec;
          clock.at = now;
        }
        const drift = playingRef.current ? Math.min(now - clock.at, 1000) * rateRef.current : 0;
        return sec * 1000 + drift;
      },
      seekTo(ms) {
        if (source.kind === "FILE") {
          if (videoRef.current) videoRef.current.currentTime = ms / 1000;
        } else {
          ytRef.current?.seekTo(ms / 1000, true);
          ytClock.current = { lastSec: ms / 1000, at: performance.now() };
        }
      },
      play() {
        if (source.kind === "FILE") void videoRef.current?.play().catch(() => {});
        else ytRef.current?.playVideo();
      },
      pause() {
        if (source.kind === "FILE") videoRef.current?.pause();
        else ytRef.current?.pauseVideo();
      },
    }),
    [source.kind]
  );

  // Create / destroy the YouTube player.
  useEffect(() => {
    if (source.kind !== "YOUTUBE") return;
    let cancelled = false;
    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !ytHostRef.current) return;
        ytRef.current = new YT.Player(ytHostRef.current, {
          videoId: source.videoId,
          width: "100%",
          height: "100%",
          playerVars: { playsinline: 1, rel: 0, cc_load_policy: 0, iv_load_policy: 3 },
          events: {
            onReady: () => setReady(true),
            onStateChange: (e) => {
              if (e.data === YT.PlayerState.PLAYING) updatePlaying(true);
              else if (
                e.data === YT.PlayerState.PAUSED ||
                e.data === YT.PlayerState.ENDED ||
                e.data === YT.PlayerState.BUFFERING
              ) {
                updatePlaying(false);
              }
            },
            onError: () => setError("Không phát được video YouTube này."),
          },
        });
      })
      .catch(() => setError("Không tải được trình phát YouTube."));
    return () => {
      cancelled = true;
      ytRef.current?.destroy();
      ytRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recreate only when the video changes
  }, [source.kind, source.kind === "YOUTUBE" ? source.videoId : null]);

  function togglePlay() {
    if (source.kind === "FILE") {
      const v = videoRef.current;
      if (!v) return;
      if (v.paused) void v.play().catch(() => setError("Không phát được video."));
      else v.pause();
    } else {
      const player = ytRef.current;
      if (!player) return;
      if (playing) player.pauseVideo();
      else player.playVideo();
    }
  }

  function changeRate(value: number) {
    rateRef.current = value;
    setRate(value);
    if (source.kind === "FILE") {
      if (videoRef.current) videoRef.current.playbackRate = value;
    } else {
      ytRef.current?.setPlaybackRate(value);
    }
  }

  // Audio only (file sources; a YouTube player must stay visible under its terms).
  const hidePicture = audioOnly && source.kind === "FILE";

  return (
    <div>
      <div
        className={
          hidePicture
            ? "relative flex w-full items-center gap-3 overflow-hidden rounded-xl bg-blue-50 px-4 py-6 ring-1 ring-blue-100"
            : "relative aspect-video w-full overflow-hidden rounded-xl bg-black"
        }
      >
        {hidePicture && (
          <span aria-hidden className="text-3xl">
            🎧
          </span>
        )}
        {source.kind === "FILE" ? (
          <video
            ref={attachVideo}
            src={source.url}
            controls
            playsInline
            preload="metadata"
            className={hidePicture ? "h-12 min-w-0 flex-1" : "h-full w-full"}
            onPlay={() => updatePlaying(true)}
            onPause={() => updatePlaying(false)}
            onEnded={() => updatePlaying(false)}
            onError={() => setError(VIDEO_LOAD_ERROR)}
          />
        ) : (
          <div className="absolute inset-0">
            <div ref={ytHostRef} className="h-full w-full" />
          </div>
        )}

        {!ready && !error && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-white/70">
            Đang tải video...
          </div>
        )}
        {error && (
          <div
            role="alert"
            className={`absolute inset-0 flex items-center justify-center p-4 text-center text-sm ${hidePicture ? "bg-red-50 text-red-700" : "text-white"}`}
          >
            {hidePicture ? error.replace("video", "bài nghe") : error}
          </div>
        )}
        {!error && !hidePicture && overlay}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={togglePlay}
          disabled={!ready || !!error}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            {playing ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" /> : <path d="M7 4l13 8-13 8z" />}
          </svg>
          {playing ? "Tạm dừng" : "Phát"}
        </button>
        <div role="group" aria-label="Tốc độ phát" className="flex overflow-hidden rounded-lg ring-1 ring-gray-300">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => changeRate(s)}
              aria-pressed={rate === s}
              className={`px-2.5 py-2 text-xs font-medium sm:text-sm ${
                rate === s ? "bg-blue-600 text-white" : "bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
