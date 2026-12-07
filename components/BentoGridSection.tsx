"use client";

import Image from "next/image";

export default function BentoGridSection() {
  return (
    <section
      aria-label="Dreamframe capabilities"
      className="relative w-full overflow-hidden bg-[#06040b] px-5 pt-6 pb-24 text-white sm:px-9 sm:pb-32 lg:px-14"
    >
      {/* Soft dark cosmic ambient glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute top-[12%] left-[18%] h-[420px] w-[420px] rounded-full bg-violet-700/15 blur-[140px]" />
        <div className="absolute right-[10%] bottom-[15%] h-[460px] w-[460px] rounded-full bg-fuchsia-600/12 blur-[150px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          {/* 1. Top-Left Wide Card */}
          <div className="relative flex min-h-[250px] items-center justify-between overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-br from-[#241047]/90 via-[#4c1d95]/75 to-[#86198f]/65 p-7 backdrop-blur-xl shadow-[0_0_50px_rgba(139,92,246,0.18)] sm:min-h-[280px] sm:p-9 lg:col-span-7">
            <div className="relative z-10">
              <h2 className="bg-gradient-to-b from-white via-[#f5efff] to-[#d8c4ff] bg-clip-text text-4xl leading-[0.94] font-bold tracking-[-0.03em] text-transparent uppercase sm:text-5xl lg:text-[3.35rem]">
                DREAM
                <br />
                ENGINE
                <br />
                V4.0
              </h2>
            </div>

            <div className="relative h-44 w-44 shrink-0 sm:h-56 sm:w-56 lg:h-64 lg:w-64">
              <Image
                src="/hero-visual.jpg"
                alt="Dreamframe optical neural engine"
                fill
                sizes="(max-width: 768px) 180px, 260px"
                className="object-contain object-center opacity-95 mix-blend-screen [mask-image:radial-gradient(circle_at_center,black_25%,transparent_68%)]"
              />
            </div>
          </div>

          {/* 2. Top-Right Framed Visual Card */}
          <div className="relative min-h-[250px] overflow-hidden rounded-[28px] border border-white/15 bg-white/[0.03] sm:min-h-[280px] lg:col-span-5">
            <Image
              src="/bento-stage.jpg"
              alt="Cosmic holographic projection stage"
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover object-center transition duration-700 hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25" />

            {/* Top-right 4-circle geometric mark */}
            <div
              aria-hidden="true"
              className="absolute top-5 right-5 grid grid-cols-2 gap-1.5"
            >
              <span className="h-3.5 w-3.5 rounded-full border-2 border-violet-300/85" />
              <span className="h-3.5 w-3.5 rounded-full border-2 border-violet-300/85" />
              <span className="h-3.5 w-3.5 rounded-full border-2 border-violet-300/85" />
              <span className="h-3.5 w-3.5 rounded-full border-2 border-violet-300/85" />
            </div>
          </div>

          {/* 3. Bottom-Left Tall Portrait Card */}
          <div className="relative min-h-[380px] overflow-hidden rounded-[28px] border border-white/15 bg-white/[0.03] lg:col-span-4 lg:row-span-2 lg:min-h-[460px]">
            <Image
              src="/bento-sculpture.jpg"
              alt="Surrealist obsidian sculpture in lavender light"
              fill
              sizes="(max-width: 1024px) 100vw, 33vw"
              className="object-cover object-center transition duration-700 hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />

            {/* Top-left glowing dot */}
            <span
              aria-hidden="true"
              className="absolute top-6 left-6 h-5 w-5 rounded-full bg-gradient-to-br from-violet-300 to-pink-400 shadow-[0_0_18px_rgba(216,180,254,0.9)]"
            />
          </div>

          {/* Right Sub-Grid */}
          <div className="flex flex-col gap-4 lg:col-span-8 lg:gap-5">
            {/* 4. Middle-Right Wide Card */}
            <div className="flex items-center justify-between gap-6 rounded-[28px] border border-white/15 bg-gradient-to-r from-[#2e1065]/90 via-[#581c87]/75 to-[#701a75]/75 p-7 backdrop-blur-xl shadow-[0_0_45px_rgba(168,85,247,0.16)] sm:p-9">
              <div>
                <p className="text-lg leading-[1.2] font-semibold tracking-tight text-white/95 uppercase sm:text-2xl">
                  NEURAL
                  <br />
                  RENDERING
                  <br />
                  PIPELINE
                </p>
                <p className="mt-3 text-2xl font-bold tracking-tight text-violet-200 uppercase sm:text-3xl">
                  0.8 SEC — ULTRA 4K
                </p>
              </div>

              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-white/35 bg-white/[0.04] text-white/90 sm:h-20 sm:w-20">
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M19 12H5M5 12L11 6M5 12L11 18"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {/* Bottom-Right Split Row */}
            <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-12 lg:gap-5">
              {/* 5. Bottom-Center Card with Angled Frame Mockup */}
              <div className="relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-br from-[#1e1b4b]/90 via-[#3b0764]/80 to-[#4c1d95]/75 p-6 backdrop-blur-xl sm:col-span-7 sm:p-7">
                <p className="relative z-10 text-base leading-[1.25] font-semibold tracking-wide text-white/90 uppercase sm:text-lg">
                  STYLE
                  <br />
                  TRANSFER &amp;
                  <br />
                  CONTROLNET
                </p>

                {/* Angled Floating Preview Card */}
                <div className="pointer-events-none absolute -right-4 -bottom-6 h-36 w-48 -rotate-12 overflow-hidden rounded-2xl border border-violet-300/35 bg-[#09080e] shadow-[0_18px_40px_rgba(0,0,0,0.7)] sm:h-40 sm:w-52">
                  <Image
                    src="/frames/frame_001.jpg"
                    alt="Dreamframe generated output preview"
                    fill
                    sizes="220px"
                    className="object-cover object-center opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 text-[10px] font-medium tracking-[0.16em] text-violet-200 uppercase">
                    RAW • 4096PX
                  </span>
                </div>
              </div>

              {/* 6 & 7. Bottom-Right Stacked Cards */}
              <div className="flex flex-col gap-4 sm:col-span-5 lg:gap-5">
                {/* 6. Upper Brand Monogram Card */}
                <div className="flex flex-1 items-center gap-4 rounded-[26px] border border-white/15 bg-gradient-to-r from-[#4c1d95]/85 via-[#6d28d9]/75 to-[#a21caf]/70 px-6 py-5 backdrop-blur-xl shadow-[0_0_32px_rgba(167,139,250,0.16)]">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-black/25 text-lg font-bold tracking-tighter text-white">
                    DF
                  </span>
                  <div className="leading-tight">
                    <p className="text-sm font-medium text-white">DreamFrame</p>
                    <p className="text-xs font-light text-violet-200/80">
                      Creative Studio
                    </p>
                  </div>
                </div>

                {/* 7. Lower Outlined Pill Card */}
                <a
                  href="#top"
                  className="flex items-center justify-center rounded-[26px] border border-violet-300/30 bg-white/[0.03] px-6 py-5 text-center text-xs font-medium tracking-[0.18em] text-white/90 uppercase backdrop-blur-md transition hover:border-pink-400/50 hover:bg-white/[0.06] hover:text-white"
                >
                  START GENERATING
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
