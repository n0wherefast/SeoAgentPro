"use client";

import { LLMSelector } from "./LLMSelector";

export const Header = () => {
  return (
    <header className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/50 backdrop-blur-xl">
      <h1 className="text-xl font-semibold">SEO Dashboard</h1>
      <div className="flex items-center gap-4">
        <LLMSelector />
        <span className="text-sm text-slate-300">v1.0.0</span>
      </div>
    </header>
  );
};
