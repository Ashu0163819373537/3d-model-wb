"use client";

interface LogoItem {
  name: string;
  mark: "prism" | "orbit" | "spark" | "monolith" | "aperture" | "wave" | "diamond" | "frame";
}

const TOP_ROW_LOGOS: LogoItem[] = [
  { name: "LUMEN LABS", mark: "prism" },
  { name: "AETHERIA", mark: "orbit" },
  { name: "NOVA STUDIO", mark: "spark" },
  { name: "PRISM AI", mark: "diamond" },
  { name: "MONOLITH", mark: "monolith" },
  { name: "KINETIC VFX", mark: "wave" },
  { name: "SOLARIS", mark: "aperture" },
  { name: "VELVET", mark: "frame" },
];

const BOTTOM_ROW_LOGOS: LogoItem[] = [
  { name: "SYNTHESIS", mark: "aperture" },
  { name: "ORBITAL", mark: "orbit" },
  { name: "CHRONOS", mark: "diamond" },
  { name: "SPECTRUM", mark: "prism" },
  { name: "HYPERION", mark: "spark" },
  { name: "OBSIDIAN", mark: "monolith" },
  { name: "AURORA", mark: "wave" },
  { name: "VECTRA", mark: "frame" },
];

function LogoMark({ mark }: { mark: LogoItem["mark"] }) {
  switch (mark) {
    case "prism":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 3L21 19H3L12 3Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "orbit":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.5" />
          <ellipse
            cx="12"
            cy="12"
            rx="10"
            ry="4.5"
            transform="rotate(-28 12 12)"
            stroke="currentColor"
            strokeWidth="1.3"
          />
        </svg>
      );
    case "spark":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "monolith":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <rect x="6" y="3" width="5" height="18" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
          <rect x="13.5" y="7" width="4.5" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "aperture":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "wave":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M3 12C5.5 7 8.5 7 11 12C13.5 17 16.5 17 21 12"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "diamond":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 3L21 12L12 21L3 12L12 3Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "frame":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <rect x="4" y="4" width="16" height="16" rx="3" stroke="currentColor" strokeWidth="1.5" />
          <path d="M9 9H15V15H9V9Z" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
  }
}

function LogoPill({ item }: { item: LogoItem }) {
  return (
    <div className="group flex shrink-0 items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] px-6 py-3 backdrop-blur-md transition duration-300 hover:border-violet-400/35 hover:bg-white/[0.06] hover:shadow-[0_0_24px_rgba(167,139,250,0.16)]">
      <span className="text-violet-300/80 transition group-hover:text-pink-300">
        <LogoMark mark={item.mark} />
      </span>
      <span className="text-xs font-medium tracking-[0.18em] text-white/75 uppercase transition group-hover:text-white">
        {item.name}
      </span>
    </div>
  );
}

export default function LogoCarouselSection() {
  return (
    <section
      aria-label="Partner studios and AI teams"
      className="relative w-full overflow-hidden bg-[#06040b] py-20 sm:py-24"
    >
      {/* Subtle dark cosmic ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        <div className="absolute top-1/2 left-1/2 h-[320px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-violet-700/15 via-fuchsia-600/10 to-purple-700/15 blur-[130px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-9 lg:px-14">
        <p className="mb-10 text-center text-[11px] font-medium tracking-[0.22em] text-white/45 uppercase">
          Trusted by next-generation studios &amp; visual creators
        </p>
      </div>

      {/* Masked Marquee Container */}
      <div className="relative z-10 flex flex-col gap-5 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)] sm:gap-6">
        {/* Top Row: Right -> Left */}
        <div className="w-full overflow-hidden">
          <div className="animate-marquee-left flex w-max items-center gap-5 will-change-transform sm:gap-7">
            {[...TOP_ROW_LOGOS, ...TOP_ROW_LOGOS].map((item, idx) => (
              <LogoPill key={`top-${item.name}-${idx}`} item={item} />
            ))}
          </div>
        </div>

        {/* Bottom Row: Left -> Right (staggered spacing) */}
        <div className="w-full overflow-hidden pl-8 sm:pl-16">
          <div className="animate-marquee-right flex w-max items-center gap-6 will-change-transform sm:gap-9">
            {[...BOTTOM_ROW_LOGOS, ...BOTTOM_ROW_LOGOS].map((item, idx) => (
              <LogoPill key={`bottom-${item.name}-${idx}`} item={item} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
