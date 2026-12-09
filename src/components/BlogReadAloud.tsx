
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

  if (/(natural|neural|online|enhanced|premium)/i.test(name)) {
    score += 45;
  }

  if (
    /(ryan|sonia|aria|guy|jenny|libby|daniel|samantha|serena|karen)/i.test(
      name
    )
  ) {
    score += 30;
  }

  if (/google (uk|us) english/i.test(name)) {
    score += 25;
  }

  if (lang === "en-ng" || lang === "en-gb" || lang === "en-us") {
    score += 12;
  }

  if (!voice.localService) {
    score += 8;
  }

  if (/(espeak|compact|robot)/i.test(name)) {
    score -= 35;
  }

  return score;
}

export function BlogReadAloud({
  sections,
  estimatedMinutes,
}: BlogReadAloudProps) {
  const [isSupported, setIsSupported] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("");

  const [playbackState, setPlaybackState] = useState<
    "idle" | "playing" | "paused"
  >("idle");

  const [currentIndex, setCurrentIndex] = useState(0);
  const [speed, setSpeed] = useState(1.0);

  const isStoppedRef = useRef(true);
  const currentIndexRef = useRef(0);
  const speedRef = useRef(1.0);
  const voiceUriRef = useRef("");
  const playbackGenerationRef = useRef(0);

  const sectionsKey = sections.join("\u0000");

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    voiceUriRef.current = selectedVoiceURI;
  }, [selectedVoiceURI]);

  // Detect speech synthesis and load available English voices.
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window)
    ) {
      return;
    }

    setIsSupported(true);

    const loadVoices = () => {
      const available = window.speechSynthesis
        .getVoices()
        .filter((voice) =>
          voice.lang.toLowerCase().startsWith("en")
        );

      if (available.length === 0) return;

      const sorted = [...available].sort(
        (a, b) =>
          scoreEditorialVoice(b) - scoreEditorialVoice(a)
      );

      setVoices(sorted.slice(0, 12));

      setSelectedVoiceURI((previous) => {
        const selected =
          previous &&
          sorted.some((voice) => voice.voiceURI === previous)
            ? previous
            : sorted[0]?.voiceURI ?? "";

        voiceUriRef.current = selected;

        return selected;
      });
    };

    loadVoices();

    window.speechSynthesis.addEventListener(
      "voiceschanged",
      loadVoices
    );

    return () => {
      window.speechSynthesis.removeEventListener(
        "voiceschanged",
        loadVoices
      );

      isStoppedRef.current = true;
      playbackGenerationRef.current += 1;
      window.speechSynthesis.cancel();
    };
  }, []);

  // Reset playback when the article content changes.
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "speechSynthesis" in window
    ) {
      isStoppedRef.current = true;
      playbackGenerationRef.current += 1;
      window.speechSynthesis.cancel();
    }

    currentIndexRef.current = 0;
    setCurrentIndex(0);
    setPlaybackState("idle");
  }, [sectionsKey]);

  const speakSection = useCallback(
    (index: number) => {
      if (
        typeof window === "undefined" ||
        !("speechSynthesis" in window)
      ) {
        return;
      }

      if (index < 0 || index >= sections.length) {
        isStoppedRef.current = true;
        setPlaybackState("idle");
        setCurrentIndex(0);
        currentIndexRef.current = 0;
        return;
      }

      const generation = ++playbackGenerationRef.current;

      window.speechSynthesis.cancel();

      isStoppedRef.current = false;
      currentIndexRef.current = index;

      setCurrentIndex(index);
      setPlaybackState("playing");

      const utterance = new SpeechSynthesisUtterance(
        sections[index]
      );

      utterance.rate = speedRef.current;
      utterance.pitch = 1.0;

      const matchedVoice = window.speechSynthesis
        .getVoices()
        .find(
          (voice) => voice.voiceURI === voiceUriRef.current
        );

      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onend = () => {
        if (
          isStoppedRef.current ||
          generation !== playbackGenerationRef.current
        ) {
          return;
        }

        const nextIndex = currentIndexRef.current + 1;

        if (nextIndex < sections.length) {
          speakSection(nextIndex);
        } else {
          isStoppedRef.current = true;
          setPlaybackState("idle");
          setCurrentIndex(0);
          currentIndexRef.current = 0;
        }
      };

      utterance.onerror = (event) => {
        if (
          generation !== playbackGenerationRef.current ||
          event.error === "interrupted" ||
          event.error === "canceled"
        ) {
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
      window.speechSynthesis.pause();
      setPlaybackState("paused");
      return;
    }

    if (playbackState === "paused") {
      window.speechSynthesis.resume();
      setPlaybackState("playing");
    }
  };

  const handleRestart = () => {
    if (!isSupported) return;

    isStoppedRef.current = true;
    playbackGenerationRef.current += 1;

    window.speechSynthesis.cancel();

    currentIndexRef.current = 0;
    setCurrentIndex(0);
    setPlaybackState("idle");
  };

  const handleStep = (delta: number) => {
    if (!isSupported || sections.length === 0) return;

    const nextIndex = Math.min(
      sections.length - 1,
      Math.max(0, currentIndexRef.current + delta)
    );

    if (nextIndex === currentIndexRef.current) return;

    if (playbackState === "playing") {
      speakSection(nextIndex);
      return;
    }

    if (playbackState === "paused") {
      isStoppedRef.current = true;
      playbackGenerationRef.current += 1;
      window.speechSynthesis.cancel();
      setPlaybackState("paused");
    }

    currentIndexRef.current = nextIndex;
    setCurrentIndex(nextIndex);
  };

  const handleSpeedCycle = () => {
    const index = SPEED_OPTIONS.indexOf(speed);
    const nextSpeed =
      SPEED_OPTIONS[(index + 1) % SPEED_OPTIONS.length];

    setSpeed(nextSpeed);
    speedRef.current = nextSpeed;

    if (playbackState === "playing") {
      speakSection(currentIndexRef.current);
    }
  };

  const handleVoiceChange = (nextURI: string) => {
    setSelectedVoiceURI(nextURI);
    voiceUriRef.current = nextURI;

    if (playbackState === "playing") {
      speakSection(currentIndexRef.current);
    } else if (playbackState === "paused") {
      isStoppedRef.current = true;
      playbackGenerationRef.current += 1;
      window.speechSynthesis.cancel();
    }
  };

  if (!isSupported || sections.length === 0) {
    return null;
  }

  const progressPct =
    playbackState === "idle"
      ? 0
      : Math.round(
          ((currentIndex + 1) / sections.length) * 100
        );

  return (
    <div className="rounded-2xl border border-[#E4E4E7] bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Playback Identity and Status */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handlePlayPause}
            aria-label={
              playbackState === "playing"
                ? "Pause article audio"
                : playbackState === "paused"
                  ? "Resume article audio"
                  : "Listen to article"
            }
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#18181B] text-white transition hover:bg-[#18181B]/90 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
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
                <span>Listen to Article</span>
              </span>

              <span className="rounded border border-[#E4E4E7] bg-[#FAFAFA] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#52525B]">
                Text-to-Speech
              </span>
            </div>

            <p className="mt-0.5 font-mono text-[11px] text-[#71717A]">
              ~{estimatedMinutes} min audio · Section{" "}
              {currentIndex + 1} of {sections.length}
            </p>
          </div>
        </div>

        {/* Playback and Voice Controls */}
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
            aria-label={`Playback speed ${speed} times`}
            className="inline-flex h-8 items-center rounded-lg border border-[#E4E4E7] bg-white px-2.5 font-mono text-[11px] font-semibold text-[#18181B] transition hover:border-[#18181B]"
          >
            {speed
              .toFixed(speed % 1 === 0 ? 1 : 2)
              .replace(/0$/, "")}
            x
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
                onChange={(event) =>
                  handleVoiceChange(event.target.value)
                }
                className="h-8 max-w-[140px] truncate rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] pl-7 pr-2 font-mono text-[11px] text-[#52525B] focus:border-[#18181B] focus:outline-none"
              >
                {voices.map((voice) => (
                  <option
                    key={voice.voiceURI}
                    value={voice.voiceURI}
                  >
                    {voice.name.replace(/Microsoft |Google /gi, "")}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Section Progress */}
      <div className="mt-3 space-y-2">
        <div
          role="progressbar"
          aria-label="Article reading progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          aria-valuetext={
            playbackState === "idle"
              ? "Not started"
              : `Section ${currentIndex + 1} of ${sections.length}`
          }
          className="h-1.5 w-full overflow-hidden rounded-full bg-[#F4F4F5]"
        >
          <div
            className="h-full bg-[#EA580C] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {playbackState !== "idle" && (
          <p className="line-clamp-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs leading-relaxed text-[#52525B]">
            <span className="mr-1.5 font-mono text-[10px] font-semibold uppercase text-[#EA580C]">
              {playbackState === "playing"
                ? "Now Reading:"
                : "Paused:"}
            </span>

            {sections[currentIndex]}
          </p>
        )}
      </div>
    </div>
  );
}
