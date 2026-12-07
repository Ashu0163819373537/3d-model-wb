"use client";

import { useRef } from "react";
import BentoGridSection from "@/components/BentoGridSection";
import FooterSection from "@/components/FooterSection";
import HeroSection from "@/components/HeroSection";
import LogoCarouselSection from "@/components/LogoCarouselSection";
import ModelCreatorSection from "@/components/ModelCreatorSection";
import ScrollSequenceCanvas from "@/components/ScrollSequenceCanvas";

export default function Home() {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  return (
    <main id="top" className="bg-[#06040b]">
      <div ref={scrollContainerRef} className="relative h-[400vh] w-full">
        <div className="sticky top-0 h-[100dvh] w-full overflow-hidden">
          <ScrollSequenceCanvas containerRef={scrollContainerRef} />
          <HeroSection />
        </div>
      </div>

      <LogoCarouselSection />
      <BentoGridSection />
      <ModelCreatorSection />
      <FooterSection />
    </main>
  );
}
