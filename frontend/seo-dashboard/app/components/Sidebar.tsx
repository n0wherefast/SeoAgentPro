"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiHome, FiServer, FiBookOpen, FiZap, FiLayers, FiMessageCircle, FiSettings } from "react-icons/fi";

export const Sidebar = () => {
  const path = usePathname();

  const menu = [
    { href: "/", label: "Home", icon: FiHome },
    { href: "/quick-scan", label: "Quick Scan", icon: FiZap },
    { href: "/full-scan", label: "Full Scan", icon: FiLayers },
    { href: "/graph-scan", label: "Advanced AI Scan", icon: FiServer },
    { href: "/knowledge-seo", label: "SEO Knowledge ", icon: FiBookOpen },
    { href: "/chat", label: "AI Chat", icon: FiMessageCircle, FiSettings },
  ];

  return (
    <aside className="w-64 min-h-screen bg-slate-900/90 backdrop-blur-sm border-r border-slate-800 flex flex-col p-4 gap-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-slate-900 font-bold">S</div>
        <div>
          <div className="text-lg font-semibold">SEO Agent</div>
          <div className="text-xs text-slate-400">Dashboard</div>
        </div>
      </div>

      <nav className="flex flex-col gap-2">
        {menu.map((item) => {
          const active = path === item.href;
          const Icon = item.icon as any;
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
              <div
                className={`relative flex items-center gap-3 px-3 py-2 rounded-lg transition-colors duration-150 ease-in-out group
                  ${active ? "bg-slate-800/60" : "hover:bg-slate-800/50"}`}
              >
                <span
                  className={`absolute left-0 top-1/2 -translate-y-1/2 h-8 w-1 rounded-r-full transition-opacity duration-150
                    ${active ? "bg-emerald-400 opacity-100" : "opacity-0"}`}
                />

                <Icon className={`text-lg shrink-0 ${active ? "text-emerald-300" : "text-slate-300 group-hover:text-slate-100"}`} />

                <span className={`text-sm font-medium ${active ? "text-emerald-200" : "text-slate-300"}`}>{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto text-xs text-slate-500">v1.0.0 — AI-Powered SEO</div>
    </aside>
  );
};
