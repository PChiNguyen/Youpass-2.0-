'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface AudioPlayerBarProps {
  audioUrl?: string | null;
}

const SPEED_OPTIONS: readonly number[] = [0.75, 1, 1.25, 1.5];

function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function AudioPlayerBar({ audioUrl }: AudioPlayerBarProps) {
  const cleanUrl = audioUrl?.trim() ?? '';
  const containerRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const [panelOpen, setPanelOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  useEffect(() => {
    if (!panelOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanelOpen(false);
    };
    const handleMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setPanelOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, [panelOpen]);

  if (!cleanUrl) {
    return (
      <span
        title="No audio file URL is attached to this test yet."
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 bg-gray-50 text-xs font-semibold text-gray-500 shrink-0"
      >
        <VolumeX className="w-3.5 h-3.5" />
        <span>Audio unavailable</span>
      </span>
    );
  }

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      setHasError(false);
      try {
        await audio.play();
      } catch {
        setHasError(true);
        setIsPlaying(false);
      }
      return;
    }

    audio.pause();
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    if (audioRef.current && Number.isFinite(nextTime)) {
      audioRef.current.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  };

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (audioRef.current) {
      audioRef.current.muted = nextMuted;
    }
  };

  const handleRetry = () => {
    setHasError(false);
    setIsLoading(true);
    audioRef.current?.load();
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <audio
        ref={audioRef}
        src={cleanUrl}
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onLoadedMetadata={(e) => {
          e.currentTarget.playbackRate = playbackRate;
          setDuration(e.currentTarget.duration);
          setIsLoading(false);
          setHasError(false);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onError={() => {
          setHasError(true);
          setIsPlaying(false);
          setIsLoading(false);
        }}
      />

      {hasError ? (
        <button
          type="button"
          onClick={handleRetry}
          title="Could not load audio. Check that audio_url is a direct .mp3/.wav link."
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-bold text-red-700 cursor-pointer"
        >
          <AlertCircle className="w-3.5 h-3.5" />
          <span>Audio error — Retry</span>
          <RotateCcw className="w-3 h-3" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setPanelOpen((prev) => !prev)}
          aria-expanded={panelOpen}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-colors cursor-pointer ${
            isPlaying
              ? 'border-amber-400 bg-amber-50 text-amber-900'
              : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-800'
          }`}
        >
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
          ) : isPlaying ? (
            <Volume2 className="w-3.5 h-3.5 text-amber-600" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-gray-600" />
          )}
          <span className="hidden sm:inline">Audio player</span>
          <span className="font-mono text-[11px] text-gray-500">
            {formatAudioTime(currentTime)}
          </span>
        </button>
      )}

      {panelOpen && !hasError && (
        <div className="absolute left-1/2 -translate-x-1/2 top-11 z-40 w-72 sm:w-80 bg-white border border-gray-200 rounded-2xl shadow-xl p-4 space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
              className="w-9 h-9 rounded-full bg-amber-500 hover:bg-amber-600 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" />
              )}
            </button>

            <div className="flex-1 min-w-0 space-y-1">
              <input
                type="range"
                aria-label="Seek audio position"
                min={0}
                max={duration > 0 ? duration : 1}
                step={0.5}
                disabled={duration <= 0}
                value={duration > 0 ? Math.min(currentTime, duration) : 0}
                onChange={handleSeek}
                className="w-full accent-amber-500 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              />
              <div className="flex justify-between text-[11px] font-mono text-gray-500">
                <span>{formatAudioTime(currentTime)}</span>
                <span>{formatAudioTime(duration)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="w-8 h-8 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 flex items-center justify-center shrink-0 cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Speed
            </span>
            <div className="flex items-center gap-1">
              {SPEED_OPTIONS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => handleSpeedChange(rate)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    playbackRate === rate
                      ? 'bg-amber-500 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}