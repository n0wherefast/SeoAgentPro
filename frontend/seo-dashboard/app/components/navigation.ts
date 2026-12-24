import { FiBookOpen, FiCpu, FiHome, FiLayers, FiMessageSquare, FiSettings, FiZap } from "react-icons/fi";

/** Single source for the app's sections: used by the sidebar and the header title. */
export const NAV_GROUPS = [
  {
    label: null,
    items: [{ href: "/", label: "Panoramica", icon: FiHome }],
  },
  {
    label: "Analisi",
    items: [
      { href: "/quick-scan", label: "Quick Scan", icon: FiZap },
      { href: "/full-scan", label: "Full Scan", icon: FiLayers },
      { href: "/graph-scan", label: "Audit avanzato AI", icon: FiCpu },
    ],
  },
  {
    label: "Strumenti",
    items: [
      { href: "/chat", label: "AI Chat", icon: FiMessageSquare },
      { href: "/knowledge-seo", label: "Knowledge SEO", icon: FiBookOpen },
    ],
  },
] as const;

export const SETTINGS_ITEM = { href: "/settings", label: "Impostazioni", icon: FiSettings } as const;

export function sectionTitle(pathname: string): string {
  if (pathname === SETTINGS_ITEM.href) return SETTINGS_ITEM.label;
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (item.href === pathname) return item.label;
    }
  }
  return "SEO Agent Pro";
}
