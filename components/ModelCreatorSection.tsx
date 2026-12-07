"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { CameraView, ClimateMode, RenderMode } from "./GlbModelViewer";

const GlbModelViewer = dynamic(() => import("./GlbModelViewer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-64 w-full max-w-[460px] items-center justify-center sm:h-72 lg:h-80">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800" />
    </div>
  ),
});

const SPOTIFY_PLAYLIST_URI = "spotify:playlist:0NRdCnUEgS0f6p4ItXz6rr";

interface SpotifyPlaybackUpdate {
  data: {
    isPaused: boolean;
    position: number;
    duration: number;
    playingURI?: string;
  };
}

interface SpotifyEmbedController {
  togglePlay: () => void;
  play: () => void;
  pause: () => void;
  destroy?: () => void;
  addListener: (
    event: string,
    cb: (e: SpotifyPlaybackUpdate) => void
  ) => void;
}

interface SpotifyIFrameAPI {
  createController: (
    element: HTMLElement,
    options: { uri: string; width?: string | number; height?: string | number },
    callback: (controller: SpotifyEmbedController) => void
  ) => void;
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyIFrameAPI) => void;
    SpotifyIframeApi?: SpotifyIFrameAPI;
  }
}

const publicAssetUrl = (path: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
const GLB_MODEL_URL = publicAssetUrl("/3D%20model/d3ecf20e-fbbf-4181-bed8-d1be157917ac_0.glb");
const JELLYFISH_GLB_URL = publicAssetUrl("/3D%20model/jellyfish_3d_model.glb");
const CAT_GLB_URL = publicAssetUrl("/3D%20model/orange_cat_textured.glb");
const OIIA_CAT_GLB_URL = publicAssetUrl("/3D%20model/oiiaioooooiai_cat.glb");
const COURAGE_GLB_URL = publicAssetUrl("/3D%20model/courage_smiling_textured.glb");
const DORAEMON_GLB_URL = publicAssetUrl("/3D%20model/doraemon.glb");
const LUCKY_DORAEMON_GLB_URL = publicAssetUrl("/3D%20model/doraemon_lucky_cat.glb");

function spotifyUrlFromUri(uriOrUrl: string): string | null {
  const trimmed = uriOrUrl.trim();
  if (trimmed.startsWith("https://open.spotify.com/")) return trimmed;
  const match = trimmed.match(/^spotify:(track|playlist|album|episode):([a-zA-Z0-9]+)$/);
  return match ? `https://open.spotify.com/${match[1]}/${match[2]}` : null;
}

const MODEL_COLOR_SWATCHES: { id: string; label: string; hex: string | null }[] = [
  { id: "original", label: "Original", hex: null },
  { id: "cyan", label: "Cyan", hex: "#0ea5e9" },
  { id: "violet", label: "Violet", hex: "#8b5cf6" },
  { id: "rose", label: "Rose", hex: "#f43f5e" },
  { id: "gold", label: "Gold", hex: "#f59e0b" },
  { id: "emerald", label: "Emerald", hex: "#10b981" },
  { id: "obsidian", label: "Obsidian", hex: "#1e293b" },
];

const MODEL_PRESETS = [
  { name: "Doraemon", meta: "3D Model • GLB", thumb: "from-sky-500 via-blue-500 to-cyan-200" },
  { name: "Orange Cat", meta: "3D Model • GLB", thumb: "from-amber-500 via-orange-400 to-amber-100" },
  { name: "Astronaut", meta: "86k Poly • SubD", thumb: "from-sky-900 via-slate-600 to-cyan-200" },
  { name: "Bio Jellyfish", meta: "72k Poly • Biolum", thumb: "from-indigo-950 via-cyan-600 to-fuchsia-300" },
  { name: "Courage", meta: "64k Poly • Toon", thumb: "from-pink-500 via-rose-400 to-amber-200" },
];

const TEXTURE_PRESETS = [
  { name: "Iridescent Glass", meta: "4K PBR • Roughness", thumb: "from-fuchsia-500 via-violet-500 to-cyan-300" },
  { name: "Brushed Titanium", meta: "4K PBR • Metallic", thumb: "from-slate-700 via-zinc-400 to-slate-200" },
  { name: "Frosted Quartz", meta: "4K PBR • Subsurface", thumb: "from-sky-400 via-indigo-200 to-white" },
  { name: "Matte Obsidian", meta: "4K PBR • Micro-bump", thumb: "from-zinc-950 via-slate-800 to-zinc-600" },
  { name: "Liquid Chrome", meta: "4K PBR • Specular", thumb: "from-slate-900 via-sky-200 to-white" },
];

const BACKGROUND_PRESETS = [
  {
    name: "Climate Auto",
    meta: "Dynamic • Synced",
    thumb: "from-sky-300 via-slate-200 to-amber-200",
    gradient: null as string | null,
    isDark: false,
  },
  {
    name: "Midnight Cosmos",
    meta: "Deep Space • Dark",
    thumb: "from-slate-950 via-indigo-950 to-violet-900",
    gradient: "from-[#090d1a] via-[#131836] to-[#1e1b4b]",
    isDark: true,
  },
  {
    name: "Obsidian Studio",
    meta: "Matte Dark • Pro",
    thumb: "from-zinc-950 via-zinc-800 to-slate-700",
    gradient: "from-[#0f172a] via-[#1e293b] to-[#0f172a]",
    isDark: true,
  },
  {
    name: "Aurora Mist",
    meta: "Emerald • Glass",
    thumb: "from-emerald-200 via-cyan-200 to-indigo-200",
    gradient: "from-[#d1fae5]/90 via-[#cffafe]/90 to-[#e0e7ff]/95",
    isDark: false,
  },
  {
    name: "Sunset Coral",
    meta: "Warm Glow • Studio",
    thumb: "from-rose-300 via-amber-200 to-orange-200",
    gradient: "from-[#fecdd3]/90 via-[#fde68a]/85 to-[#fed7aa]/90",
    isDark: false,
  },
  {
    name: "Cyber Neon",
    meta: "Synthwave • Dark",
    thumb: "from-fuchsia-900 via-purple-900 to-cyan-700",
    gradient: "from-[#1a0b2e] via-[#2d1052] to-[#083344]",
    isDark: true,
  },
  {
    name: "Velvet Crimson",
    meta: "Deep Ruby • Dark",
    thumb: "from-rose-950 via-red-900 to-amber-900",
    gradient: "from-[#1f070c] via-[#450a18] to-[#2e1012]",
    isDark: true,
  },
  {
    name: "Emerald Forest",
    meta: "Botanical • Dark",
    thumb: "from-emerald-950 via-teal-900 to-cyan-950",
    gradient: "from-[#042117] via-[#064e3b] to-[#083344]",
    isDark: true,
  },
  {
    name: "Lavender Dream",
    meta: "Soft Pastel • Light",
    thumb: "from-violet-200 via-fuchsia-200 to-pink-100",
    gradient: "from-[#ede9fe]/95 via-[#fae8ff]/90 to-[#fce7f3]/95",
    isDark: false,
  },
  {
    name: "Golden Hour",
    meta: "Amber Sun • Warm",
    thumb: "from-amber-300 via-orange-200 to-yellow-100",
    gradient: "from-[#fde68a]/90 via-[#fed7aa]/90 to-[#fef3c7]/95",
    isDark: false,
  },
  {
    name: "Pure Pearl",
    meta: "Clean White • Studio",
    thumb: "from-white via-slate-100 to-slate-200",
    gradient: "from-[#ffffff]/95 via-[#f8fafc]/95 to-[#e2e8f0]/95",
    isDark: false,
  },
];

function renderModelBadgeIcon(name: string) {
  switch (name) {
    case "Doraemon":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white drop-shadow-sm">
          <circle cx="12" cy="11.5" r="7" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="10.2" cy="9.2" r="1.4" fill="currentColor" />
          <circle cx="13.8" cy="9.2" r="1.4" fill="currentColor" />
          <circle cx="12" cy="11.6" r="1.2" fill="#ef4444" />
          <path d="M8.5 14.2C9.8 15.6 14.2 15.6 15.5 14.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="12" cy="19.2" r="1.6" fill="#facc15" stroke="currentColor" strokeWidth="1.1" />
        </svg>
      );
    case "Orange Cat":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white drop-shadow-sm">
          <path
            d="M5.5 10.5L6.5 4.8L10.2 7.6C11.3 7.3 12.7 7.3 13.8 7.6L17.5 4.8L18.5 10.5C19.2 11.7 19.5 13 19.2 14.5C18.6 17.5 15.6 19.2 12 19.2C8.4 19.2 5.4 17.5 4.8 14.5C4.5 13 4.8 11.7 5.5 10.5Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="9.6" cy="12.5" r="1.15" fill="currentColor" />
          <circle cx="14.4" cy="12.5" r="1.15" fill="currentColor" />
          <path d="M11 14.8L12 15.7L13 14.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "Astronaut":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white drop-shadow-sm">
          <circle cx="12" cy="11.5" r="6.8" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.6" />
          <rect x="7.8" y="8.6" width="8.4" height="5.2" rx="2.6" fill="currentColor" fillOpacity="0.85" />
          <path d="M9.4 10.1H11.6" stroke="#0284c7" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M7.5 18.8C8.6 17.3 10.2 16.6 12 16.6C13.8 16.6 15.4 17.3 16.5 18.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "Bio Jellyfish":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-cyan-100 drop-shadow-sm">
          <path
            d="M5.5 11.5C5.5 7.5 8.4 4.8 12 4.8C15.6 4.8 18.5 7.5 18.5 11.5C18.5 12.6 17.4 13.2 16.2 13.2H7.8C6.6 13.2 5.5 12.6 5.5 11.5Z"
            fill="currentColor"
            fillOpacity="0.28"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M8.5 13.5C8.2 16 9.3 17.5 8.8 19.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M12 13.5C12.3 16.2 11.4 18 12 20.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M15.5 13.5C15.8 16 14.7 17.5 15.2 19.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "Courage":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white drop-shadow-sm">
          <path d="M7.5 7.2L4.2 5.6C3.5 6.8 3.8 8.4 5 9.2L7.5 9.5" fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M16.5 7.2L19.8 5.6C20.5 6.8 20.2 8.4 19 9.2L16.5 9.5" fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <ellipse cx="12" cy="13" rx="5.2" ry="5.6" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="10.1" cy="11.2" r="1.25" fill="currentColor" />
          <circle cx="13.9" cy="11.2" r="1.25" fill="currentColor" />
          <path d="M10.7 14.1H13.3L12 15.7Z" fill="currentColor" />
        </svg>
      );
    default:
      return null;
  }
}

function renderTextureBadgeIcon(name: string) {
  switch (name) {
    case "Iridescent Glass":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white drop-shadow-sm">
          <path
            d="M12 3.5L19.5 9.5L12 20.5L4.5 9.5L12 3.5Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M4.5 9.5H19.5M12 3.5L9 9.5L12 20.5L15 9.5L12 3.5Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
        </svg>
      );
    case "Brushed Titanium":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white drop-shadow-sm">
          <path d="M5 7L17 5M4 12L20 10M7 17L19 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8 9.5L15 8.5M6 14.5L17 13" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" opacity="0.7" />
        </svg>
      );
    case "Frosted Quartz":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-sky-900 drop-shadow-sm">
          <path d="M12 3.5V20.5M4.6 7.8L19.4 16.2M19.4 7.8L4.6 16.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      );
    case "Matte Obsidian":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-slate-200 drop-shadow-sm">
          <path
            d="M12 3.5L18.5 8.5L16.5 18.5L7.5 19.5L5.5 10.5L12 3.5Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M12 3.5L11.5 12.5L16.5 18.5M11.5 12.5L5.5 10.5" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" opacity="0.75" />
        </svg>
      );
    case "Liquid Chrome":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-slate-900 drop-shadow-sm">
          <path
            d="M12 3.8C12 3.8 18 10.4 18 14.4C18 17.7 15.3 20.2 12 20.2C8.7 20.2 6 17.7 6 14.4C6 10.4 12 3.8 12 3.8Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M9.6 13.6C9.6 15.2 10.4 16.4 11.7 16.9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    default:
      return null;
  }
}

function isHexDark(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return r * 0.299 + g * 0.587 + b * 0.114 < 140;
}

const AMBIENCE_SWATCHES = [
  { id: "amber", color: "bg-[#9c4221]", ring: "ring-[#9c4221]/50", hex: "#9c4221" },
  { id: "magenta", color: "bg-[#db2777]", ring: "ring-[#db2777]/50", hex: "#db2777" },
  { id: "orange", color: "bg-[#ea580c]", ring: "ring-[#ea580c]/50", hex: "#ea580c" },
  { id: "cyan", color: "bg-[#06b6d4]", ring: "ring-[#06b6d4]/50", hex: "#06b6d4" },
  { id: "emerald", color: "bg-[#10b981]", ring: "ring-[#10b981]/50", hex: "#10b981" },
  { id: "navy", color: "bg-[#1e293b]", ring: "ring-[#1e293b]/50", hex: "#1e293b" },
];

const WAVEFORM_BARS = [
  24, 42, 30, 62, 48, 76, 36, 54, 84, 44, 68, 92, 52, 74, 38, 60, 82, 46, 58, 34, 70, 40, 28, 48, 32,
];

export default function ModelCreatorSection() {
  const [ambience, setAmbience] = useState(70);
  const [activeSwatch, setActiveSwatch] = useState("amber");
  const [customAmbienceColor, setCustomAmbienceColor] = useState<string | null>(null);
  const [tempMode, setTempMode] = useState<ClimateMode>("WIND");
  const [temperature, setTemperature] = useState(24);
  const [isDraggingTemp, setIsDraggingTemp] = useState(false);
  const tempDialRef = useRef<HTMLDivElement | null>(null);
  const [renderMode, setRenderMode] = useState<RenderMode>("PBR");
  const [modelColor, setModelColor] = useState<string | null>(null);
  const [orbitActive, setOrbitActive] = useState(true);
  const [cameraView, setCameraView] = useState<CameraView>("front");
  const [viewSignal, setViewSignal] = useState(0);
  const [activeTab, setActiveTab] = useState<"3D Models" | "Textures" | "Background">("3D Models");
  const [activeModel, setActiveModel] = useState("Astronaut");
  const [oiiaCatMode, setOiiaCatMode] = useState(false);
  const [luckyDoraemonMode, setLuckyDoraemonMode] = useState(false);
  const [activeTexture, setActiveTexture] = useState<string | null>(null);
  const [activeBackground, setActiveBackground] = useState("Climate Auto");
  const [customBgColor, setCustomBgColor] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [isMusicMuted, setIsMusicMuted] = useState(false);
  const wasPlayingBeforeMuteRef = useRef(false);
  const [musicTitle, setMusicTitle] = useState<string | null>(null);
  const [musicProgress, setMusicProgress] = useState(0);
  const [showSpotifyEmbed, setShowSpotifyEmbed] = useState(false);
  const spotifyMountRef = useRef<HTMLDivElement | null>(null);
  const spotifyControllerRef = useRef<SpotifyEmbedController | null>(null);
  const lastTrackUriRef = useRef<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [resetSignal, setResetSignal] = useState(0);
  const [isDraggingArc, setIsDraggingArc] = useState(false);
  const arcSvgRef = useRef<SVGSVGElement | null>(null);

  const selectedItem =
    activeTab === "3D Models"
      ? activeModel
      : activeTab === "Textures"
        ? (activeTexture ?? "Default PBR")
        : activeBackground;

  const activeSwatchHex =
    customAmbienceColor ??
    AMBIENCE_SWATCHES.find((s) => s.id === activeSwatch)?.hex ??
    "#9c4221";

  const sourceList =
    activeTab === "3D Models"
      ? MODEL_PRESETS
      : activeTab === "Textures"
        ? TEXTURE_PRESETS
        : BACKGROUND_PRESETS;

  const listItems = sourceList.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectItem = (name: string) => {
    if (activeTab === "3D Models") {
      setActiveModel(name);
    } else if (activeTab === "Textures") {
      setActiveTexture((prev) => (prev === name ? null : name));
    } else {
      setActiveBackground(name);
      setCustomBgColor(null);
    }
  };

  const handleStepItem = (direction: -1 | 1) => {
    if (listItems.length === 0) return;
    const currentIdx = listItems.findIndex((item) => item.name === selectedItem);
    const nextIdx =
      currentIdx === -1
        ? 0
        : (currentIdx + direction + listItems.length) % listItems.length;
    handleSelectItem(listItems[nextIdx].name);
  };

  useEffect(() => {
    let cancelled = false;
    let observer: IntersectionObserver | null = null;
    const mountEl = spotifyMountRef.current;
    if (!mountEl) return;

    const loadSpotify = () => {
      if (cancelled) return;
      if (window.SpotifyIframeApi) {
        initController(window.SpotifyIframeApi);
      } else {
        const prevReady = window.onSpotifyIframeApiReady;
        window.onSpotifyIframeApiReady = (api) => {
          window.SpotifyIframeApi = api;
          prevReady?.(api);
          initController(api);
        };

        if (!document.querySelector('script[src="https://open.spotify.com/embed/iframe-api/v1"]')) {
          const script = document.createElement("script");
          script.src = "https://open.spotify.com/embed/iframe-api/v1";
          script.async = true;
          document.body.appendChild(script);
        }
      }
    };

    const initController = (api: SpotifyIFrameAPI) => {
      if (cancelled || !spotifyMountRef.current || spotifyControllerRef.current) return;
      api.createController(
        spotifyMountRef.current,
        {
          uri: SPOTIFY_PLAYLIST_URI,
          width: "100%",
          height: 152,
        },
        (controller) => {
          if (cancelled) {
            controller.destroy?.();
            return;
          }
          spotifyControllerRef.current = controller;

          controller.addListener("playback_update", (e) => {
            if (cancelled) return;
            const { isPaused, position, duration, playingURI } = e.data;
            setIsMusicPlaying(!isPaused);
            if (!isPaused) {
              setIsMusicMuted(false);
            }
            if (duration > 0) {
              setMusicProgress(Math.min(1, Math.max(0, position / duration)));
            }
            if (playingURI && playingURI !== lastTrackUriRef.current) {
              lastTrackUriRef.current = playingURI;
              const spotifyUrl = spotifyUrlFromUri(playingURI);
              if (!spotifyUrl) return;
              fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`)
                .then((res) => (res.ok ? res.json() : null))
                .then((data: { title?: string | null } | null) => {
                  if (!cancelled && data?.title) {
                    setMusicTitle(data.title);
                  }
                })
                .catch(() => { });
            }
          });
        }
      );
    };

    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            observer?.disconnect();
            observer = null;
            loadSpotify();
          }
        },
        { rootMargin: "400px" }
      );
      observer.observe(mountEl);
    } else {
      loadSpotify();
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      spotifyControllerRef.current?.destroy?.();
      spotifyControllerRef.current = null;
    };
  }, []);

  // Horseshoe arc math (~230 deg sweep from 145 deg to 395 deg)
  const radius = 52;
  const cx = 75;
  const cy = 66;
  const startAngle = (145 * Math.PI) / 180;
  const endAngle = (395 * Math.PI) / 180;
  const totalSweep = endAngle - startAngle;
  const activeAngle = startAngle + totalSweep * (ambience / 100);

  const polarToCartesian = (angle: number) => ({
    x: cx + radius * Math.cos(angle),
    y: cy + radius * Math.sin(angle),
  });

  const startPt = polarToCartesian(startAngle);
  const endPt = polarToCartesian(endAngle);
  const knobPt = polarToCartesian(activeAngle);
  const largeArcTrack = totalSweep > Math.PI ? 1 : 0;
  const largeArcActive = activeAngle - startAngle > Math.PI ? 1 : 0;

  const updateAmbienceFromPointer = (clientX: number, clientY: number) => {
    const svg = arcSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 150;
    const y = ((clientY - rect.top) / rect.height) * 120;

    let deg = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    // Map [0, 145) into [360, 505) so the 145°..395° sweep is continuous
    if (deg < 90) deg += 360;

    let pct: number;
    if (deg <= 145) {
      pct = deg < 90 ? 100 : 0;
    } else if (deg >= 395) {
      pct = 100;
    } else {
      pct = Math.round(((deg - 145) / (395 - 145)) * 100);
    }
    setAmbience(Math.max(0, Math.min(100, pct)));
  };

  const updateTempFromPointer = (clientX: number, clientY: number) => {
    const dial = tempDialRef.current;
    if (!dial) return;
    const rect = dial.getBoundingClientRect();
    const cxDial = rect.left + rect.width / 2;
    const cyDial = rect.top + rect.height / 2;
    let deg = (Math.atan2(clientY - cyDial, clientX - cxDial) * 180) / Math.PI;
    // Start at bottom-left (135°) and sweep 270° clockwise to bottom-right (405°)
    if (deg < 90) deg += 360;
    const clamped = Math.max(135, Math.min(405, deg));
    const ratio = (clamped - 135) / 270;
    setTemperature(Math.round(12 + ratio * (36 - 12)));
  };

  const tempRatio = (temperature - 12) / (36 - 12);
  const tempDotAngleRad = ((135 + tempRatio * 270) * Math.PI) / 180;
  const tempDotX = 56 + 44 * Math.cos(tempDotAngleRad);
  const tempDotY = 56 + 44 * Math.sin(tempDotAngleRad);

  const climateLabel =
    tempMode === "COOL"
      ? "WINTER SNOW"
      : tempMode === "WIND"
        ? "STRONG WIND"
        : tempMode === "SAKURA"
          ? "CHERRY BLOSSOM"
          : "HEAVY RAIN";
  const climateDotColor =
    tempMode === "COOL"
      ? "bg-sky-500"
      : tempMode === "WIND"
        ? "bg-emerald-500"
        : tempMode === "SAKURA"
          ? "bg-pink-400"
          : "bg-blue-400";
  const stageClimateGradient =
    tempMode === "COOL"
      ? "from-[#64748b]/70 via-[#93c5fd]/75 to-[#cbd5e1]/85"
      : tempMode === "WIND"
        ? "from-[#99f6e4]/65 via-[#bae6fd]/80 to-[#cbd5e1]/90"
        : tempMode === "SAKURA"
          ? "from-[#fdf2f8]/95 via-[#fce7f3]/90 to-[#fbcfe8]/85"
          : "from-[#334155]/90 via-[#475569]/85 to-[#1e293b]/95";

  const selectedBgPreset = BACKGROUND_PRESETS.find((b) => b.name === activeBackground);
  const activeStageGradient = selectedBgPreset?.gradient ?? stageClimateGradient;
  const isDarkStage = customBgColor
    ? isHexDark(customBgColor)
    : selectedBgPreset?.gradient
      ? selectedBgPreset.isDark
      : tempMode === "RAIN";

  return (
    <section
      aria-label="3D Model Creator"
      className="w-full bg-[#e9ebf0] px-4 py-16 text-slate-800 sm:px-8 sm:py-24 lg:px-12"
    >
      <div className="mx-auto max-w-[1320px]">
        {/* Main Frosted Glass Dashboard Container */}
        <div className="relative overflow-hidden rounded-[28px] border border-white/80 bg-gradient-to-br from-[#e2d9ec] via-[#d7dce8] to-[#e9d8e6] p-4 shadow-[0_30px_80px_rgba(15,23,42,0.12)] sm:p-5 lg:p-6">
          {/* Subtle atmospheric pastel sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(232,200,235,0.55)_0%,transparent_45%),radial-gradient(circle_at_88%_82%,rgba(243,190,214,0.55)_0%,transparent_45%),radial-gradient(circle_at_55%_20%,rgba(191,210,238,0.5)_0%,transparent_55%)]"
          />

          <div className="relative z-10 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-4">
            {/* LEFT COLUMN */}
            <div className="flex flex-col gap-4 lg:col-span-3">
              {/* Top-Left Card: Customizable Ambience */}
              <div className="flex flex-1 flex-col items-center justify-between rounded-[22px] border border-white/65 bg-white/40 p-5 backdrop-blur-md">
                <div className="flex w-full items-center justify-between">
                  <p className="text-xs font-semibold tracking-tight text-slate-800">
                    Customizable Ambience
                  </p>
                  <span className="rounded-md bg-white/60 px-2 py-0.5 text-[9px] font-semibold tracking-wider text-slate-500 uppercase">
                    PBR LIGHT
                  </span>
                </div>

                {/* Horseshoe Arc Gauge */}
                <div className="relative my-2 flex flex-col items-center">
                  <div className="relative h-32 w-40">
                    <svg
                      ref={arcSvgRef}
                      viewBox="0 0 150 120"
                      className="h-full w-full cursor-pointer touch-none overflow-visible select-none"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setIsDraggingArc(true);
                        updateAmbienceFromPointer(e.clientX, e.clientY);
                      }}
                      onPointerMove={(e) => {
                        if (!isDraggingArc) return;
                        updateAmbienceFromPointer(e.clientX, e.clientY);
                      }}
                      onPointerUp={(e) => {
                        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                          e.currentTarget.releasePointerCapture(e.pointerId);
                        }
                        setIsDraggingArc(false);
                      }}
                      onPointerCancel={() => setIsDraggingArc(false)}
                    >
                      {/* Background Track */}
                      <path
                        d={`M ${startPt.x} ${startPt.y} A ${radius} ${radius} 0 ${largeArcTrack} 1 ${endPt.x} ${endPt.y}`}
                        fill="none"
                        stroke="rgba(148,163,184,0.28)"
                        strokeWidth="12"
                        strokeLinecap="round"
                      />
                      {/* Active Arc */}
                      {ambience > 0 && (
                        <path
                          d={`M ${startPt.x} ${startPt.y} A ${radius} ${radius} 0 ${largeArcActive} 1 ${knobPt.x} ${knobPt.y}`}
                          fill="none"
                          stroke={activeSwatchHex}
                          strokeOpacity="0.65"
                          strokeWidth="12"
                          strokeLinecap="round"
                        />
                      )}
                      {/* End Anchor Dots */}
                      <circle cx={startPt.x} cy={startPt.y} r="3" fill="#0f172a" />
                      <circle cx={endPt.x} cy={endPt.y} r="3" fill="#0f172a" />
                      {/* Active Handle Knob */}
                      <circle
                        cx={knobPt.x}
                        cy={knobPt.y}
                        r={isDraggingArc ? "7.5" : "6.5"}
                        fill="#ffffff"
                        stroke={activeSwatchHex}
                        strokeWidth="2.5"
                        className="cursor-grab active:cursor-grabbing"
                      />
                    </svg>

                    {/* Center Readout */}
                    <button
                      type="button"
                      onClick={() => setAmbience((prev) => (prev >= 100 ? 20 : prev + 20))}
                      title="Drag the arc or click to step lighting intensity"
                      className="absolute top-[54%] left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-center rounded-full bg-white/80 shadow-[0_6px_18px_rgba(15,23,42,0.08)] transition hover:scale-105"
                    >
                      <span className="text-sm leading-none font-bold text-slate-900">
                        {ambience}%
                      </span>
                      <span className="mt-0.5 text-[7px] font-semibold tracking-widest text-slate-400 uppercase">
                        LUMEN
                      </span>
                    </button>
                  </div>

                  {/* Ambience Color Swatches + Custom Picker */}
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                    {AMBIENCE_SWATCHES.map((swatch) => {
                      const active = !customAmbienceColor && activeSwatch === swatch.id;
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          onClick={() => {
                            setCustomAmbienceColor(null);
                            setActiveSwatch(swatch.id);
                          }}
                          aria-label={`Select ${swatch.id} ambience`}
                          className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full transition ${active
                            ? `border border-slate-500/70 bg-white/70 p-0.5 ring-2 ${swatch.ring}`
                            : "p-0.5 opacity-90 hover:opacity-100"
                            }`}
                        >
                          <span className={`h-full w-full rounded-full ${swatch.color}`} />
                        </button>
                      );
                    })}
                    <label
                      title="Pick custom ambience light color"
                      className={`relative h-6 w-6 cursor-pointer overflow-hidden rounded-full border border-white shadow-sm transition hover:scale-110 ${customAmbienceColor ? "ring-2 ring-slate-700/50 ring-offset-1" : ""
                        }`}
                      style={{
                        background:
                          customAmbienceColor ??
                          "conic-gradient(from 0deg, #f43f5e, #f59e0b, #10b981, #0ea5e9, #8b5cf6, #f43f5e)",
                      }}
                    >
                      <input
                        type="color"
                        value={customAmbienceColor ?? activeSwatchHex}
                        onChange={(e) => setCustomAmbienceColor(e.target.value)}
                        aria-label="Custom ambience light color"
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>
                  </div>
                </div>

                <p className="mt-2 text-center text-[9px] font-medium tracking-[0.14em] text-slate-500 uppercase">
                  DIFFUSE RAY TRACE AMBIENCE
                </p>
              </div>

              {/* Bottom-Left Card: Set Climate */}
              <div className="flex flex-1 flex-col items-center justify-between rounded-[22px] border border-white/65 bg-white/40 p-5 backdrop-blur-md">
                <div className="flex w-full items-center justify-between">
                  <p className="text-xs font-semibold tracking-tight text-slate-800">
                    Set Climate
                  </p>
                  <span className="text-[9px] font-semibold tracking-wider text-slate-400 uppercase">
                    CLIMATE V2
                  </span>
                </div>

                {/* Circular Dial */}
                <div
                  ref={tempDialRef}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setIsDraggingTemp(true);
                    updateTempFromPointer(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (!isDraggingTemp) return;
                    updateTempFromPointer(e.clientX, e.clientY);
                  }}
                  onPointerUp={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                    setIsDraggingTemp(false);
                  }}
                  onPointerCancel={() => setIsDraggingTemp(false)}
                  className="relative my-4 flex h-28 w-28 cursor-pointer touch-none items-center justify-center rounded-full border border-white/70 bg-white/45 shadow-inner select-none"
                >
                  <span
                    aria-hidden="true"
                    style={{ left: `${tempDotX - 4}px`, top: `${tempDotY - 4}px` }}
                    className={`absolute h-2.5 w-2.5 rounded-full shadow-sm transition-colors ${climateDotColor}`}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setTemperature((prev) => (prev >= 36 ? 12 : prev + 2));
                    }}
                    title="Drag the dial or click to adjust climate temperature"
                    className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-full bg-white/85 shadow-[0_8px_20px_rgba(15,23,42,0.06)] transition hover:scale-105"
                  >
                    <span className="text-[10px] leading-none text-slate-300">•••</span>
                    <span className="mt-0.5 text-sm font-bold text-slate-900">
                      {temperature}°C
                    </span>
                    <span className="mt-0.5 text-[7px] font-semibold tracking-widest text-slate-400 uppercase">
                      {climateLabel}
                    </span>
                  </button>
                </div>

                {/* Climate Mode Buttons */}
                <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      { id: "COOL", icon: "❄", presetTemp: 15 },
                      { id: "WIND", icon: "≋", presetTemp: 22 },
                      { id: "RAIN", icon: "🌧", presetTemp: 19 },
                      { id: "SAKURA", icon: "🌸", presetTemp: 20 },
                    ] as const
                  ).map((mode) => {
                    const active = tempMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          setTempMode(mode.id);
                          setTemperature(mode.presetTemp);
                          if (mode.id === "SAKURA") {
                            setActiveBackground("Climate Auto");
                            setCustomBgColor(null);
                          }
                        }}
                        className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-[9px] font-semibold tracking-wider uppercase transition ${active
                          ? "border-violet-500 bg-[#8b5cf6] text-white shadow-[0_6px_16px_rgba(139,92,246,0.35)]"
                          : "border-white/55 bg-white/35 text-slate-600 hover:bg-white/60"
                          }`}
                      >
                        <span className="text-xs leading-none">{mode.icon}</span>
                        <span>{mode.id}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Background Colour Change Tab (below Set Climate) */}
              <div className="flex items-center justify-between rounded-[22px] border border-white/65 bg-white/40 px-5 py-3.5 backdrop-blur-md">
                <div>
                  <p className="text-xs font-semibold tracking-tight text-slate-800">
                    Background Color
                  </p>
                  <p className="text-[9px] font-medium tracking-wider text-slate-400 uppercase">
                    {customBgColor ? customBgColor : activeBackground}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {customBgColor && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomBgColor(null);
                        setActiveBackground("Climate Auto");
                      }}
                      className="cursor-pointer text-[9px] font-semibold text-slate-500 hover:text-slate-900"
                    >
                      Reset
                    </button>
                  )}
                  <label
                    title="Pick custom 3D Interactive background color"
                    className="relative h-6 w-6 cursor-pointer overflow-hidden rounded-full border border-white shadow-sm transition hover:scale-110"
                    style={{
                      background:
                        customBgColor ??
                        "conic-gradient(from 0deg, #f43f5e, #f59e0b, #10b981, #0ea5e9, #8b5cf6, #f43f5e)",
                    }}
                  >
                    <input
                      type="color"
                      value={customBgColor ?? "#1e293b"}
                      onChange={(e) => {
                        setCustomBgColor(e.target.value);
                        setActiveBackground("Custom");
                      }}
                      aria-label="Custom 3D Interactive background color"
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* CENTER STAGE */}
            <div
              style={
                customBgColor
                  ? { backgroundColor: customBgColor }
                  : !selectedBgPreset?.gradient && tempMode === "SAKURA"
                    ? {
                      backgroundImage: `url('${publicAssetUrl("/images/cherry_blossom_bg.jpg")}')`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }
                    : undefined
              }
              className={`relative flex min-h-[420px] flex-col items-center justify-between rounded-[24px] border border-white/70 ${customBgColor || (!selectedBgPreset?.gradient && tempMode === "SAKURA")
                  ? ""
                  : `bg-gradient-to-b ${activeStageGradient}`
                } p-5 backdrop-blur-md transition-colors duration-500 lg:col-span-6 lg:min-h-[520px]`}
            >
              {/* Top Viewport Header */}
              <div className="flex w-full items-start justify-between">
                <div
                  className={`flex items-center gap-1.5 text-[9px] font-semibold tracking-[0.14em] uppercase ${isDarkStage ? "text-slate-300" : "text-slate-600"
                    }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${climateDotColor}`} />
                  <span>{temperature}°C • {climateLabel}</span>
                </div>

                <p
                  className={`text-[10px] font-bold tracking-[0.26em] uppercase ${isDarkStage ? "text-white" : "text-slate-700"
                    }`}
                >
                  3D INTERACTIVE
                </p>

                <div className="flex flex-col items-end gap-1.5">
                  <span className="rounded-md bg-cyan-400/35 px-2 py-0.5 text-[9px] font-bold text-slate-800">
                    60 FPS
                  </span>
                  <button
                    type="button"
                    onClick={() => setOrbitActive((prev) => !prev)}
                    className="cursor-pointer rounded-full border border-white/80 bg-white/60 px-2.5 py-0.5 text-[8px] font-semibold tracking-wider text-slate-600 uppercase shadow-sm transition hover:bg-white"
                  >
                    {orbitActive ? "↻ 360° ORBIT ACTIVE" : "⏸ ORBIT PAUSED"}
                  </button>
                </div>
              </div>

              {/* Center 3D Model Viewer */}
              <div className="relative my-2 flex w-full flex-1 flex-col items-center justify-center">
                {/* Dynamic Studio Ambience Glow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-all duration-300"
                  style={{
                    backgroundColor: activeSwatchHex,
                    opacity: Math.max(0.05, (ambience / 100) * 0.28),
                  }}
                />
                <GlbModelViewer
                  modelId={activeModel}
                  modelUrl={
                    activeModel === "Bio Jellyfish"
                      ? JELLYFISH_GLB_URL
                      : activeModel === "Orange Cat"
                        ? (oiiaCatMode ? OIIA_CAT_GLB_URL : CAT_GLB_URL)
                        : activeModel === "Courage"
                          ? COURAGE_GLB_URL
                          : activeModel === "Doraemon"
                            ? (luckyDoraemonMode ? LUCKY_DORAEMON_GLB_URL : DORAEMON_GLB_URL)
                            : GLB_MODEL_URL
                  }
                  autoRotate={orbitActive && isPlaying}
                  renderMode={renderMode}
                  particleStyle="Sand"
                  modelColor={modelColor}
                  texturePreset={activeTexture}
                  ambience={ambience}
                  ambienceColor={activeSwatchHex}
                  temperature={temperature}
                  climateMode={tempMode}
                  resetSignal={resetSignal}
                  cameraView={cameraView}
                  viewSignal={viewSignal}
                />

                {/* Quick camera views for inspecting the model */}
                <div className="mt-1 flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/80 bg-white/45 px-2.5 py-1 shadow-sm backdrop-blur-md">
                  <span className="mr-1 text-[9px] font-semibold tracking-wider text-slate-500 uppercase">
                    Quick View
                  </span>
                  {([
                    { id: "front", label: "Front" },
                    { id: "side", label: "Side" },
                    { id: "top", label: "Top" },
                  ] as const).map((view) => (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => {
                        setOrbitActive(false);
                        setCameraView(view.id);
                        setViewSignal((previous) => previous + 1);
                      }}
                      aria-label={`Show ${view.label.toLowerCase()} camera view`}
                      className="cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-medium text-slate-600 transition hover:bg-white hover:text-slate-900"
                    >
                      {view.label}
                    </button>
                  ))}
                </div>

                {/* Render Mode Pill: PBR / Hologram / Particles / Reset */}
                <div className="mt-1 inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/80 bg-white/55 px-2.5 py-1 shadow-sm backdrop-blur-md">
                  {(["PBR", "Hologram", "Particles"] as const).map((mode) => {
                    const active = renderMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setRenderMode(mode)}
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-medium transition ${active
                          ? "bg-slate-900 text-white shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                          }`}
                      >
                        {mode}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setRenderMode("PBR");
                      setModelColor(null);
                      setActiveTexture(null);
                      setActiveBackground("Climate Auto");
                      setCustomBgColor(null);
                      setOrbitActive(true);
                      setIsPlaying(true);
                      setCameraView("front");
                      setViewSignal((prev) => prev + 1);
                      setResetSignal((prev) => prev + 1);
                    }}
                    aria-label="Reset 3D view"
                    title="Reset view & style"
                    className="cursor-pointer rounded-full px-1.5 py-0.5 text-[11px] text-slate-600 transition hover:text-slate-900"
                  >
                    ↻
                  </button>
                  {activeModel === "Orange Cat" && (
                    <>
                      <span className="h-3 w-px bg-slate-300/80" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => setOiiaCatMode((prev) => !prev)}
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${oiiaCatMode
                          ? "bg-amber-500 text-white shadow-sm"
                          : "bg-white/80 text-slate-700 hover:bg-white hover:text-slate-900"
                          }`}
                      >
                        {oiiaCatMode ? "Switch: Orange Cat" : "Switch: OIIA Cat"}
                      </button>
                    </>
                  )}
                  {activeModel === "Doraemon" && (
                    <>
                      <span className="h-3 w-px bg-slate-300/80" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => setLuckyDoraemonMode((prev) => !prev)}
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${luckyDoraemonMode
                          ? "bg-sky-500 text-white shadow-sm"
                          : "bg-white/80 text-slate-700 hover:bg-white hover:text-slate-900"
                          }`}
                      >
                        {luckyDoraemonMode ? "Switch: Doraemon" : "Switch: Lucky Doraemon"}
                      </button>
                    </>
                  )}
                </div>

                {/* Model Color Swatches & Custom Picker */}
                <div className="mt-2.5 flex items-center gap-1.5 rounded-full border border-white/75 bg-white/45 px-3 py-1 backdrop-blur-md">
                  <span className="mr-1 text-[9px] font-semibold tracking-wider text-slate-500 uppercase">
                    Color
                  </span>
                  {MODEL_COLOR_SWATCHES.map((swatch) => {
                    const active = modelColor === swatch.hex;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() => setModelColor(swatch.hex)}
                        aria-label={`Set model color to ${swatch.label}`}
                        title={swatch.label}
                        className={`h-4 w-4 cursor-pointer rounded-full border transition hover:scale-110 ${active
                          ? "scale-110 border-slate-900 ring-2 ring-slate-900/30"
                          : "border-white/90"
                          }`}
                        style={{
                          background:
                            swatch.hex ??
                            "conic-gradient(from 0deg, #94a3b8, #e2e8f0, #64748b, #94a3b8)",
                        }}
                      />
                    );
                  })}
                  <label
                    title="Custom model color"
                    className="relative ml-0.5 flex h-4 w-4 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-white/90 bg-gradient-to-tr from-pink-500 via-amber-400 to-cyan-400 transition hover:scale-110"
                  >
                    <input
                      type="color"
                      value={modelColor ?? "#0ea5e9"}
                      onChange={(e) => setModelColor(e.target.value)}
                      aria-label="Pick custom model color"
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </label>
                </div>
              </div>

              {/* Bottom Title & Description */}
              <div className="text-center">
                <h2
                  className={`text-2xl font-extrabold tracking-[0.06em] uppercase sm:text-3xl ${isDarkStage ? "text-white" : "text-slate-900"
                    }`}
                >
                  {activeModel}
                </h2>
                <p
                  className={`mx-auto mt-1.5 max-w-md text-[10px] leading-relaxed ${isDarkStage ? "text-slate-300" : "text-slate-500"
                    }`}
                >
                  Drag to orbit 360°, scroll to zoom, and customize surface color, hologram
                  projection, or particle styles in real time.
                </p>
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div className="flex flex-col gap-4 lg:col-span-3">
              {/* Top-Right Search & 3D Cube Icon */}
              <div className="flex items-center gap-2">
                <div className="flex flex-1 items-center gap-2 rounded-full border border-white/70 bg-white/45 px-3.5 py-2 backdrop-blur-md">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search 3D models..."
                    aria-label="Search 3D models"
                    className="w-full bg-transparent text-xs text-slate-700 placeholder-slate-500 focus:outline-none"
                  />
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="shrink-0 text-slate-500"
                  >
                    <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                    <path
                      d="M20 20L16.5 16.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("3D Models")}
                  aria-label="3D Asset Cube"
                  title="Browse 3D Models"
                  className="group flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/80 bg-gradient-to-br from-white/75 to-slate-100/60 text-slate-800 shadow-sm backdrop-blur-md transition hover:scale-105 hover:from-white hover:to-cyan-50 hover:text-cyan-700"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" className="transition-transform duration-300 group-hover:rotate-12">
                    <path
                      d="M12 3L20 7.5L12 12L4 7.5L12 3Z"
                      fill="currentColor"
                      fillOpacity="0.16"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M12 12L20 7.5V16.5L12 21V12Z"
                      fill="currentColor"
                      fillOpacity="0.08"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M12 12L4 7.5V16.5L12 21V12Z"
                      fill="currentColor"
                      fillOpacity="0.24"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>

              {/* Middle-Right List Card */}
              <div className="flex flex-1 flex-col justify-between rounded-[22px] border border-white/65 bg-white/40 p-4 backdrop-blur-md">
                <div>
                  {/* Tabs */}
                  <div className="mb-3.5 flex items-center justify-center gap-2.5 border-b border-white/50 pb-2.5 text-[11px] font-semibold">
                    {(["3D Models", "Textures", "Background"] as const).map((tab, i) => (
                      <div key={tab} className="flex items-center gap-2.5">
                        {i > 0 && <span className="h-3 w-px bg-slate-300" aria-hidden="true" />}
                        <button
                          type="button"
                          onClick={() => setActiveTab(tab)}
                          className={`cursor-pointer transition ${activeTab === tab
                            ? "text-slate-900"
                            : "text-slate-500 hover:text-slate-700"
                            }`}
                        >
                          {tab}
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Preset Rows */}
                  <div className="max-h-[260px] space-y-2 overflow-y-auto pr-1">
                    {listItems.map((item) => {
                      const active = selectedItem === item.name;
                      return (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() => handleSelectItem(item.name)}
                          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-full border px-2.5 py-1.5 text-left transition ${active
                            ? "border-white bg-white/75 shadow-sm"
                            : "border-white/45 bg-white/30 hover:bg-white/55"
                            }`}
                        >
                          <span
                            className={`relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${item.thumb} ring-1 ring-white/80 shadow-md`}
                          >
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent"
                            />
                            {activeTab === "3D Models"
                              ? renderModelBadgeIcon(item.name)
                              : activeTab === "Textures"
                                ? renderTextureBadgeIcon(item.name)
                                : null}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11px] font-semibold text-slate-800">
                              {item.name}
                            </p>
                            <p className="truncate text-[9px] text-slate-500">{item.meta}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {activeTab === "Background" && (
                    <div className="mt-2.5 flex items-center justify-between rounded-full border border-white/60 bg-white/45 px-3 py-1.5">
                      <span className="text-[10px] font-semibold text-slate-700">
                        Custom Color
                      </span>
                      <div className="flex items-center gap-2">
                        {customBgColor && (
                          <button
                            type="button"
                            onClick={() => setCustomBgColor(null)}
                            className="cursor-pointer text-[9px] font-semibold text-slate-500 hover:text-slate-900"
                          >
                            Reset
                          </button>
                        )}
                        <label
                          title="Pick custom 3D Interactive background color"
                          className="relative h-5 w-5 cursor-pointer overflow-hidden rounded-full border border-white shadow-sm transition hover:scale-110"
                          style={{
                            background:
                              customBgColor ??
                              "conic-gradient(from 0deg, #f43f5e, #f59e0b, #10b981, #0ea5e9, #8b5cf6, #f43f5e)",
                          }}
                        >
                          <input
                            type="color"
                            value={customBgColor ?? "#1e293b"}
                            onChange={(e) => {
                              setCustomBgColor(e.target.value);
                              setActiveBackground("Custom");
                            }}
                            aria-label="Custom 3D Interactive background color"
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* Pagination Dots */}
                <div className="mt-4 flex items-center justify-center gap-1.5">
                  <span className="h-1 w-4 rounded-full bg-slate-800" />
                  <span className="h-1 w-1.5 rounded-full bg-slate-400/60" />
                  <span className="h-1 w-1.5 rounded-full bg-slate-400/60" />
                  <span className="h-1 w-1.5 rounded-full bg-slate-400/60" />
                </div>
              </div>

              {/* Bottom-Right Spotify Music Player */}
              <div className="rounded-[22px] border border-white/65 bg-white/40 p-4 backdrop-blur-md">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[9px] font-semibold tracking-wider text-emerald-700 uppercase">
                      {isMusicPlaying ? "Now Playing" : "Spotify Playlist"}
                    </p>
                    <p className="truncate text-xs font-semibold text-slate-800">
                      {isMusicPlaying
                        ? (musicTitle ?? "Playing from Spotify...")
                        : (musicTitle ?? "Tap Play or open playlist")}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (isMusicMuted) {
                          setIsMusicMuted(false);
                          if (wasPlayingBeforeMuteRef.current) {
                            spotifyControllerRef.current?.play();
                          }
                        } else {
                          wasPlayingBeforeMuteRef.current = isMusicPlaying;
                          setIsMusicMuted(true);
                          spotifyControllerRef.current?.pause();
                        }
                      }}
                      aria-label={isMusicMuted ? "Unmute music" : "Mute music"}
                      title={isMusicMuted ? "Unmute music" : "Mute music"}
                      className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-white/80 bg-white/60 transition hover:bg-white ${isMusicMuted ? "text-rose-600" : "text-slate-700"
                        }`}
                    >
                      {isMusicMuted ? (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 5L6 9H2v6h4l5 4V5z" />
                          <line x1="23" y1="9" x2="17" y2="15" />
                          <line x1="17" y1="9" x2="23" y2="15" />
                        </svg>
                      ) : (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 5L6 9H2v6h4l5 4V5z" />
                          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                        </svg>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSpotifyEmbed((prev) => !prev)}
                      className="cursor-pointer rounded-full border border-white/80 bg-white/60 px-2 py-0.5 text-[9px] font-semibold text-slate-700 transition hover:bg-white"
                    >
                      {showSpotifyEmbed ? "Hide" : "Playlist"}
                    </button>
                  </div>
                </div>

                {/* Waveform Bars */}
                <div
                  className="mt-3 flex h-5 items-center justify-center gap-[3px]"
                  aria-hidden="true"
                >
                  {WAVEFORM_BARS.map((height, idx) => {
                    const activeBars = Math.round(musicProgress * WAVEFORM_BARS.length);
                    const isActiveBar = isMusicPlaying
                      ? idx <= activeBars || idx < 14
                      : idx < 14;
                    return (
                      <span
                        key={idx}
                        style={{ height: `${Math.round((height / 100) * 18)}px` }}
                        className={`w-[2px] rounded-full transition-all duration-300 ${isMusicPlaying ? "animate-pulse " : ""
                          }${isActiveBar ? "bg-rose-400" : "bg-rose-300/50"}`}
                      />
                    );
                  })}
                </div>

                {/* 5 Playback Controls */}
                <div className="mt-3 flex items-center justify-center gap-3.5 text-slate-600">
                  <button
                    type="button"
                    onClick={() => handleStepItem(-1)}
                    aria-label="Previous asset"
                    className="cursor-pointer transition hover:text-slate-900"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOrbitActive(true)}
                    aria-label="Rewind rotation"
                    className="cursor-pointer text-xs transition hover:text-slate-900"
                  >
                    ↺
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (spotifyControllerRef.current) {
                        spotifyControllerRef.current.togglePlay();
                      } else {
                        setShowSpotifyEmbed(true);
                      }
                    }}
                    aria-label={isMusicPlaying ? "Pause Spotify music" : "Play Spotify music"}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-900 text-white shadow-md transition hover:scale-105"
                  >
                    {isMusicPlaying ? (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M7 5h3v14H7zm7 0h3v14h-3z" />
                      </svg>
                    ) : (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setOrbitActive((prev) => !prev)}
                    aria-label="Toggle repeat orbit"
                    className="cursor-pointer text-xs transition hover:text-slate-900"
                  >
                    ↻
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStepItem(1)}
                    aria-label="Next asset"
                    className="cursor-pointer transition hover:text-slate-900"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M16 6h2v12h-2zm-1.5 6L6 18V6z" />
                    </svg>
                  </button>
                </div>

                {/* Spotify Embed IFrame Container (kept mounted for playback & title updates) */}
                <div
                  className={`overflow-hidden rounded-xl transition-all duration-300 ${showSpotifyEmbed ? "mt-3 h-[152px] opacity-100" : "h-0 opacity-0 pointer-events-none"
                    }`}
                >
                  <div ref={spotifyMountRef} className="w-full" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
