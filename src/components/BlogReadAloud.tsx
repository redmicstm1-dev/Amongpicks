// File: src/components/BlogReadAloud.tsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Headphones,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
} from "lucide-react";

interface BlogReadAloudProps {
  sections: string[];
  estimatedMinutes: number;
}

const SPEED_OPTIONS = [0.9, 1.0, 1.15, 1.3];

function scoreEditorialVoice(voice: SpeechSynthesisVoice): number {
  const name = voice.name.toLowerCase();
  const lang = voice.lang.toLowerCase();

  if (!lang.startsWith("en")) return -100;

  let score = 0;
  if (/(natural|neural|online|enhanced|premium)/i.test(name)) score += 45;
  if (/(ryan|sonia|aria|guy|jenny|libby|daniel|samantha|serena|karen)/i.test(name)) {
    score += 30;
  }
  if (/google (uk|us) english/i.test(name)) score += 25;
  if (lang === "en-ng" || lang === "en-gb" || lang === "en-us") score += 12;
  if (!voice.localService) score += 8;
  if (/(espeak|compact|robot)/i.test(name)) score -= 35;

  return score;
}

export function BlogReadAloud({
  sections,
  estimatedMinutes,
}: BlogReadAloudProps) {
  const [isSupported, setIsSupported] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>("");

  const [playbackState, setPlaybackState] = useState<
    "idle" | "playing" | "paused"
  >("idle");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [speed, setSpeed] = useState(1.0);

  const isStoppedRef = useRef(true);
  const currentIndexRef = useRef(0);
  const speedRef = useRef(1.0);
  const voiceUriRef = useRef("");

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    voiceUriRef.current = selectedVoiceURI;
  }, [selectedVoiceURI]);

  // Detect Web Speech API & auto-pick the cleanest Editorial Host voice
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    setIsSupported(true);

    const loadVoices = () => {
      const available = window.speechSynthesis
        .getVoices()
        .filter((v) => v.lang.toLowerCase().startsWith("en"));

      if (available.length === 0) return;

      const sorted = [...available].sort(
        (a, b) => scoreEditorialVoice(b) - scoreEditorialVoice(a)
      );
      setVoices(sorted.slice(0, 12));

      setSelectedVoiceURI((prev) => {
        if (prev && sorted.some((v) => v.voiceURI === prev)) return prev;
        return sorted[0]?.voiceURI ?? "";
      });
    };

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);

    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      isStoppedRef.current = true;
      window.speechSynthesis.cancel();
    };
  }, []);

  const speakSection = useCallback(
    (index: number) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }

      if (index < 0 || index >= sections.length) {
        isStoppedRef.current = true;
        setPlaybackState("idle");
        setCurrentIndex(0);
        currentIndexRef.current = 0;
        return;
      }

      window.speechSynthesis.cancel();
      isStoppedRef.current = false;
      currentIndexRef.current = index;
      setCurrentIndex(index);
      setPlaybackState("playing");

      const utterance = new SpeechSynthesisUtterance(sections[index]);
      utterance.rate = speedRef.current;
      utterance.pitch = 1.0;

      const allVoices = window.speechSynthesis.getVoices();
      const matchedVoice = allVoices.find(
        (v) => v.voiceURI === voiceUriRef.current
      );
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onend = () => {
        if (isStoppedRef.current) return;
        const nextIdx = currentIndexRef.current + 1;
        if (nextIdx < sections.length) {
          speakSection(nextIdx);
        } else {
          isStoppedRef.current = true;
          setPlaybackState("idle");
          setCurrentIndex(0);
          currentIndexRef.current = 0;
        }
      };

      utterance.onerror = (event) => {
        if (event.error === "interrupted" || event.error === "canceled") {
          return;
        }
        isStoppedRef.current = true;
        setPlaybackState("idle");
      };

      window.speechSynthesis.speak(utterance);
    },
    [sections]
  );

  const handlePlayPause = () => {
    if (!isSupported || sections.length === 0) return;

    if (playbackState === "idle") {
      speakSection(currentIndex);
      return;
    }

    if (playbackState === "playing") {
      isStoppedRef.current = true;
      window.speechSynthesis.cancel();
      setPlaybackState("paused");
      return;
    }

    if (playbackState === "paused") {
      speakSection(currentIndex);
    }
  };

  const handleRestart = () => {
    if (!isSupported) return;
    isStoppedRef.current = true;
    window.speechSynthesis.cancel();
    setCurrentIndex(0);
    currentIndexRef.current = 0;
    setPlaybackState("idle");
  };

  const handleStep = (delta: number) => {
    if (!isSupported || sections.length === 0) return;
    const nextIdx = Math.min(
      sections.length - 1,
      Math.max(0, currentIndex + delta)
    );
    if (playbackState === "playing") {
      speakSection(nextIdx);
    } else {
      setCurrentIndex(nextIdx);
      currentIndexRef.current = nextIdx;
    }
  };

  const handleSpeedCycle = () => {
    const idx = SPEED_OPTIONS.indexOf(speed);
    const nextSpeed = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setSpeed(nextSpeed);
    speedRef.current = nextSpeed;
    if (playbackState === "playing") {
      speakSection(currentIndexRef.current);
    }
  };

  if (!isSupported || sections.length === 0) {
    return null;
  }

  const progressPct =
    sections.length > 0
      ? Math.round(((currentIndex + (playbackState === "playing" ? 0.5 : 0)) / sections.length) * 100)
      : 0;

  return (
    <div className="rounded-2xl border border-[#E4E4E7] bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Persona & Status */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handlePlayPause}
            aria-label={
              playbackState === "playing"
                ? "Pause article audio"
                : "Listen to article"
            }
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#18181B] text-white transition hover:bg-[#18181B]/90 active:scale-95"
          >
            {playbackState === "playing" ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="ml-0.5 h-4 w-4 fill-[#EA580C] text-[#EA580C]" />
            )}
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 font-display text-sm font-bold text-[#18181B]">
                <Headphones className="h-3.5 w-3.5 text-[#EA580C]" />
                <span>Listen to Briefing</span>
              </span>
              <span className="rounded border border-[#E4E4E7] bg-[#FAFAFA] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#52525B]">
                AmongPicks Host
              </span>
            </div>
            <p className="mt-0.5 font-mono text-[11px] text-[#71717A]">
              ~{estimatedMinutes} min audio · Section {currentIndex + 1} of{" "}
              {sections.length}
            </p>
          </div>
        </div>

        {/* Playback & Voice Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            disabled={currentIndex === 0}
            title="Previous section"
            aria-label="Previous section"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white text-[#52525B] transition hover:border-[#18181B] hover:text-[#18181B] disabled:opacity-40"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => handleStep(1)}
            disabled={currentIndex >= sections.length - 1}
            title="Next section"
            aria-label="Next section"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white text-[#52525B] transition hover:border-[#18181B] hover:text-[#18181B] disabled:opacity-40"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleSpeedCycle}
            title="Change playback speed"
            className="inline-flex h-8 items-center rounded-lg border border-[#E4E4E7] bg-white px-2.5 font-mono text-[11px] font-semibold text-[#18181B] transition hover:border-[#18181B]"
          >
            {speed.toFixed(speed % 1 === 0 ? 1 : 2).replace(/0$/, "")}x
          </button>

          {playbackState !== "idle" && (
            <button
              type="button"
              onClick={handleRestart}
              title="Reset audio"
              aria-label="Reset audio"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white text-[#52525B] transition hover:border-[#18181B] hover:text-[#18181B]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}

          {voices.length > 1 && (
            <div className="relative flex items-center">
              <Volume2 className="pointer-events-none absolute left-2.5 h-3 w-3 text-[#71717A]" />
              <select
                aria-label="Narrator voice"
                value={selectedVoiceURI}
                onChange={(e) => {
                  const nextUri = e.target.value;
                  setSelectedVoiceURI(nextUri);
                  voiceUriRef.current = nextUri;
                  if (playbackState === "playing") {
                    speakSection(currentIndexRef.current);
                  }
                }}
                className="h-8 max-w-[140px] truncate rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] pl-7 pr-2 font-mono text-[11px] text-[#52525B] focus:border-[#18181B] focus:outline-none"
              >
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name.replace(/Microsoft |Google /gi, "")}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Progress Bar & Active Line Preview */}
      <div className="mt-3 space-y-2">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F4F4F5]">
          <div
            className="h-full bg-[#EA580C] transition-all duration-300"
            style={{
              width: `${playbackState === "idle" && currentIndex === 0 ? 0 : Math.max(4, progressPct)}%`,
            }}
          />
        </div>

        {playbackState !== "idle" && (
          <p className="line-clamp-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs leading-relaxed text-[#52525B]">
            <span className="mr-1.5 font-mono text-[10px] font-semibold uppercase text-[#EA580C]">
              {playbackState === "playing" ? "Now Reading:" : "Paused:"}
            </span>
            {sections[currentIndex]}
          </p>
        )}
      </div>
    </div>
  );
}