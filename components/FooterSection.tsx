"use client";

export default function FooterSection() {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer
      aria-label="Site footer"
      className="relative overflow-hidden border-t border-violet-300/15 bg-[#06040b] px-6 pt-16 pb-10 text-white sm:px-10 lg:px-16"
    >
      {/* Ambient Cosmic Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-56 w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.22)_0%,rgba(236,72,153,0.12)_45%,transparent_75%)] blur-3xl"
      />

      <div className="relative mx-auto max-w-[1320px]">
        <div className="grid grid-cols-1 gap-10 pb-12 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-violet-300/30 bg-gradient-to-br from-violet-500/30 to-pink-500/30 shadow-inner">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-violet-200">
                  <path
                    d="M12 3L20 7.5L12 12L4 7.5L12 3Z"
                    fill="currentColor"
                    fillOpacity="0.25"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12 12L20 7.5V16.5L12 21V12Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12 12L4 7.5V16.5L12 21V12Z"
                    fill="currentColor"
                    fillOpacity="0.12"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="bg-gradient-to-r from-white via-[#f5efff] to-[#d8c4ff] bg-clip-text text-lg font-bold tracking-[0.14em] text-transparent uppercase">
                DREAMFRAME
              </span>
            </div>

            <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-400">
              Interactive 3D creative studio with real-time PBR ray-trace ambience,
              hologram projection, dynamic climate particles, and curated audio.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => scrollToSection("top")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-violet-300/25 bg-white/[0.04] px-4 py-1.5 text-[11px] font-semibold tracking-wider text-violet-200 uppercase backdrop-blur-md transition hover:border-pink-400/50 hover:bg-white/[0.08] hover:text-white"
              >
                <span>Back to Top</span>
                <span aria-hidden="true">↑</span>
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5 text-[10px] font-semibold tracking-wider text-emerald-300 uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                WebGL 60 FPS
              </span>
            </div>
          </div>

          {/* Link Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.18em] text-violet-200 uppercase">
                3D Studio
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection("top")}
                    className="cursor-pointer transition hover:text-white"
                  >
                    Hero Showcase
                  </button>
                </li>
                <li>
                  <span className="text-slate-400">PBR Ray-Trace Light</span>
                </li>
                <li>
                  <span className="text-slate-400">Hologram Projection</span>
                </li>
                <li>
                  <span className="text-slate-400">Particle Cloud</span>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.18em] text-violet-200 uppercase">
                3D Models
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-400">
                <li>Doraemon &amp; Anywhere Door</li>
                <li>Orange Cat &amp; OIIA Beat</li>
                <li>Astronaut Zero-G</li>
                <li>Bio Jellyfish Swim</li>
                <li>Courage Toggle</li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.18em] text-violet-200 uppercase">
                Climates
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-400">
                <li>❄ Winter Snow</li>
                <li>≋ Strong Wind</li>
                <li>🌧 Heavy Rain</li>
                <li>🌸 Cherry Blossom</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Divider & Legal Bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-[11px] text-slate-500 sm:flex-row">
          <p>© 2026 DREAMFRAME 3D Interactive. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <span className="transition hover:text-slate-300">Three.js WebGL</span>
            <span className="h-3 w-px bg-white/15" aria-hidden="true" />
            <span className="transition hover:text-slate-300">Spotify Embed</span>
            <span className="h-3 w-px bg-white/15" aria-hidden="true" />
            <span className="transition hover:text-slate-300">Next.js Studio</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
