"use client";

import { useState } from "react";

const NAV_ITEMS = [
  { label: "Studio", href: "#studio" },
  { label: "Models", href: "#models" },
  { label: "Showcase", href: "#showcase" },
  { label: "Pricing", href: "#pricing" },
];

export default function HeroSection() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);
  const [promptText, setPromptText] = useState("");
  const [submittedPrompt, setSubmittedPrompt] = useState<string | null>(null);

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptText.trim()) return;
    setSubmittedPrompt(promptText.trim());
  };

  return (
    <section className="relative z-10 flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden bg-transparent px-5 pt-5 pb-3 text-white sm:px-9 sm:pt-8 sm:pb-5 lg:px-14 lg:pt-10 lg:pb-6">
      {/* Smooth atmospheric dark shadow behind left text (strongest at 10–25%, fading out by 45–50%) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_56%_76%_at_16%_48%,rgba(4,2,10,0.82)_0%,rgba(4,2,10,0.52)_38%,rgba(4,2,10,0.18)_62%,transparent_84%),linear-gradient(90deg,rgba(4,2,10,0.72)_0%,rgba(4,2,10,0.62)_16%,rgba(4,2,10,0.42)_27%,rgba(4,2,10,0.16)_39%,transparent_50%),linear-gradient(0deg,rgba(4,2,10,0.62)_0%,rgba(4,2,10,0.24)_20%,transparent_40%)]"
      />

      {/* Top Row: Minimal Floating Pill Navbar */}
      <header className="relative z-30 flex items-start justify-between">
        <div className="relative">
          <div className="inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/[0.04] py-1.5 pr-3.5 pl-2.5">
            <span
              aria-hidden="true"
              className="relative inline-flex h-5 w-5 shrink-0 overflow-hidden rounded-full border border-white/20 bg-gradient-to-br from-violet-400 via-purple-600 to-orange-400"
            >
              <span className="h-full w-1/2 bg-black/45" />
            </span>

            <span className="text-sm font-normal tracking-tight text-white/90">
              Dreamframe
            </span>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
              className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"
            >
              <svg
                width="15"
                height="11"
                viewBox="0 0 16 12"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M1 1.5H15M1 6H15M1 10.5H15"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          {menuOpen && (
            <nav
              aria-label="Primary navigation"
              className="absolute top-13 left-0 w-44 rounded-2xl border border-white/12 bg-black/95 p-1.5 backdrop-blur-md"
            >
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-xl px-3.5 py-2 text-sm font-normal text-white/75 transition hover:bg-white/8 hover:text-white"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          )}
        </div>
      </header>

      {/* Middle Row: Minimal Two-Column Editorial Layout */}
      <div className="relative z-20 my-auto grid grid-cols-1 items-center gap-10 py-10 md:grid-cols-12 md:gap-6 md:py-0">
        {/* Left Column */}
        <div className="flex flex-col items-start md:col-span-5 lg:col-span-4">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5">
            <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#a78bfa]" />
            <span className="text-[11px] font-normal tracking-[0.1em] text-white/80 uppercase">
              AI Image Generator
            </span>
          </div>

          <h1 className="mt-5 max-w-[330px] bg-gradient-to-b from-white via-[#f5f0ff] to-[#d8c4ff] bg-clip-text text-3xl leading-[1.13] font-bold tracking-[-0.025em] text-transparent [filter:drop-shadow(0_4px_14px_rgba(0,0,0,0.85))] sm:text-4xl lg:text-[2.4rem]">
            Create breathtaking visuals with AI
          </h1>
        </div>

        {/* Center Negative Space */}
        <div className="hidden md:col-span-3 md:block lg:col-span-4" />

        {/* Right Column */}
        <div className="flex flex-col items-start md:col-span-4 md:items-start lg:col-span-4 lg:pl-8">
          <p className="max-w-[275px] text-sm leading-[1.65] font-light text-white/75 [text-shadow:0_2px_16px_rgba(0,0,0,0.85)]">
            Dreamframe turns your ideas into photorealistic scenes, concept art,
            and editorial imagery in seconds.
          </p>

          <button
            type="button"
            onClick={() => {
              setSubmittedPrompt(null);
              setPromptOpen(true);
            }}
            className="group mt-6 inline-flex cursor-pointer items-center gap-3.5 rounded-full bg-gradient-to-r from-violet-600 to-orange-500 py-1.5 pr-6 pl-1.5 text-sm font-normal text-white transition duration-200 hover:opacity-90 active:scale-[0.99]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white transition-transform duration-200 group-hover:translate-x-0.5">
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
                  stroke="#000000"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="whitespace-nowrap">Start Creating</span>
          </button>
        </div>
      </div>

      {/* Bottom Oversized Minimal Brand Wordmark */}
      <div className="relative z-20 mx-auto w-[90vw] select-none">
        <p
          aria-label="DREAMFRAME"
          className="w-full bg-gradient-to-b from-white via-[#f4edff] to-[#cdb0ff] bg-clip-text text-center text-[13vw] leading-[0.86] font-semibold tracking-[-0.02em] text-transparent uppercase [filter:drop-shadow(0_8px_18px_rgba(0,0,0,0.8))] sm:text-[13.2vw] lg:text-[13.3vw]"
        >
          DREAMFRAME
        </p>
      </div>

      {/* Minimal Quick-Prompt Modal */}
      {promptOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dreamframe-prompt-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-3xl border border-white/12 bg-black p-6">
            <div className="flex items-center justify-between">
              <h2
                id="dreamframe-prompt-title"
                className="text-base font-normal tracking-tight text-white"
              >
                Start Creating with Dreamframe
              </h2>
              <button
                type="button"
                onClick={() => setPromptOpen(false)}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePromptSubmit} className="mt-4 space-y-4">
              <textarea
                rows={3}
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder="Describe the image you want to generate..."
                className="w-full resize-none rounded-2xl border border-white/12 bg-white/[0.03] p-3.5 text-sm font-light text-white placeholder-white/35 focus:border-violet-500/70 focus:outline-none"
              />
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setPromptOpen(false)}
                  className="rounded-full px-4 py-2 text-sm font-normal text-white/60 transition hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-gradient-to-r from-violet-600 to-orange-500 px-5 py-2 text-sm font-normal text-white transition hover:opacity-90"
                >
                  Generate Frame
                </button>
              </div>
            </form>

            {submittedPrompt && (
              <div className="mt-4 rounded-2xl border border-violet-500/30 bg-violet-500/10 p-3.5 text-xs font-light text-violet-200">
                Queued prompt: <span>&ldquo;{submittedPrompt}&rdquo;</span>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
