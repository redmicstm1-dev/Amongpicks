"use client";

import { useState } from "react";
import {
  ArrowRight,
  BatteryCharging,
  Briefcase,
  CheckCircle2,
  DollarSign,
  Laptop,
  Plane,
  Sparkles,
} from "lucide-react";
import { PersonaTag, RegionCode } from "@/types/product";

interface EditorialHeroProps {
  activeRegion: RegionCode;
  activePersona: PersonaTag;
  onSelectPersona: (persona: PersonaTag) => void;
  onLaunchAiWithPrompt: (prompt: string) => void;
  totalVerifiedCount: number;
}

const PERSONAS: {
  id: PersonaTag;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "all", label: "All Verified Picks", icon: CheckCircle2 },
  { id: "under-100", label: "Under $100 / Budget", icon: DollarSign },
  { id: "home-backup", label: "Home Office Backup", icon: BatteryCharging },
  { id: "creator-desk", label: "Creator Desk", icon: Briefcase },
  { id: "laptop-power", label: "100W+ Laptop Power", icon: Laptop },
  { id: "travel-edc", label: "Travel & Daily Carry", icon: Plane },
];

export function EditorialHero({
  activeRegion,
  activePersona,
  onSelectPersona,
  onLaunchAiWithPrompt,
  totalVerifiedCount,
}: EditorialHeroProps) {
  const [aiInput, setAiInput] = useState("");

  const handleAiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) {
      onLaunchAiWithPrompt(
        activeRegion === "NG"
          ? "Recommend the best fast-charging power bank available on Jumia Nigeria for phones and laptops."
          : "Recommend the best 100W power bank under $100 for laptop and travel."
      );
      return;
    }
    onLaunchAiWithPrompt(aiInput.trim());
    setAiInput("");
  };

  return (
    <section className="editorial-hero-surface">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="max-w-3xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-hairline bg-canvas px-3 py-1 font-mono text-xs text-ink-muted">
            <span className="h-2 w-2 rounded-full bg-verified" />
            <span>
              {totalVerifiedCount} LAB-VETTED PICKS ·{" "}
              {activeRegion === "NG"
                ? "🇳🇬 NIGERIA (JUMIA) + 🌍 GLOBAL"
                : "🌍 INTERNATIONAL (AMAZON) + 🇳🇬 NIGERIA"}
            </span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
            Skip the 4,000 Fake Reviews.{" "}
            <span className="text-accent">Shop Verified Top Picks.</span>
          </h1>

          <p className="mt-3.5 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
            Honest, spec-checked Tech &amp; Power gear without sponsored fluff.
            Compare side-by-side or ask our AI Concierge—with direct buying
            options for both{" "}
            <strong className="font-semibold text-ink">International</strong>{" "}
            and <strong className="font-semibold text-ink">Nigeria</strong>{" "}
            shoppers.
          </p>

          <form
            onSubmit={handleAiSubmit}
            className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Sparkles className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-accent" />
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder={
                  activeRegion === "NG"
                    ? 'Ask AI: "Best power bank under ₦60k for iPhone & MacBook..."'
                    : 'Ask AI: "Best portable power station for home office backup..."'
                }
                className="w-full rounded-xl border border-hairline-strong bg-canvas py-3 pl-10 pr-4 text-sm text-ink placeholder:text-ink-subtle focus:border-ink focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-ink/90"
            >
              <span>Match My Gear</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <div className="mt-7 border-t border-hairline pt-5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
              Filter by Use-Case
            </span>
            {activePersona !== "all" && (
              <button
                type="button"
                onClick={() => onSelectPersona("all")}
                className="font-mono text-xs text-accent hover:underline"
              >
                Reset use-case
              </button>
            )}
          </div>

          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {PERSONAS.map((persona) => {
              const Icon = persona.icon;
              const isActive = activePersona === persona.id;
              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => onSelectPersona(persona.id)}
                  className={`persona-chip shrink-0 ${
                    isActive ? "persona-chip-active" : ""
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{persona.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
