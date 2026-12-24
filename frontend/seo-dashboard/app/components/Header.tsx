"use client";

import { usePathname } from "next/navigation";
import { LLMSelector } from "./LLMSelector";
import { sectionTitle } from "./navigation";

export const Header = () => {
  const path = usePathname();
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-canvas/80 px-6 backdrop-blur">
      <p className="text-sm font-medium text-ink">{sectionTitle(path)}</p>
      <LLMSelector />
    </header>
  );
};
