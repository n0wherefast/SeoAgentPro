/** Data and pure helpers for the Technical Analysis panel (no React state). */

export interface TechnicalFlags {
  has_https?: boolean;
  has_robots_txt?: boolean;
  has_sitemap?: boolean;
  has_canonical?: boolean;
  has_viewport?: boolean;
  has_favicon?: boolean;
  has_opengraph?: boolean;
  has_twitter_card?: boolean;
  has_schema?: boolean;
  has_compression?: boolean;
  security_headers?: Record<string, boolean>;
  [key: string]: any;
}

export interface TechnicalError {
  id: string;
  severity: "error" | "warning" | "notice" | "info";
  description: string;
  suggested_fix: string;
  penalty: number;
  difficulty: string;
  snippet_code?: string;
}

export interface ImageData {
  alt?: string;
  src?: string;
}

export interface ConfigCheck {
  key: string;
  label: string;
  icon: string;
  critical: boolean;
  tip: string;
}

  // Configurazioni da controllare con suggerimenti
export const CONFIG_CHECKS: ConfigCheck[] = [
    { 
      key: "has_https", 
      label: "HTTPS", 
      icon: "🔒", 
      critical: true,
      tip: "Installa un certificato SSL sul tuo server. Molti hosting offrono certificati gratuiti con Let's Encrypt. Contatta il tuo provider o usa Cloudflare per HTTPS gratuito."
    },
    { 
      key: "has_robots_txt", 
      label: "Robots.txt", 
      icon: "🤖", 
      critical: true,
      tip: "Crea un file robots.txt nella root del sito. Esempio base:\nUser-agent: *\nAllow: /\nSitemap: https://tuosito.com/sitemap.xml"
    },
    { 
      key: "has_sitemap", 
      label: "Sitemap", 
      icon: "🗺️", 
      critical: true,
      tip: "Genera una sitemap XML con tutti gli URL del sito. Usa plugin come Yoast SEO (WordPress) o generatori online. Poi inviala a Google Search Console."
    },
    { 
      key: "has_canonical", 
      label: "Canonical", 
      icon: "🔗", 
      critical: true,
      tip: "Aggiungi il tag canonical nell'<head> di ogni pagina:\n<link rel=\"canonical\" href=\"https://tuosito.com/pagina\" />\nEvita contenuti duplicati indicando l'URL preferito."
    },
    { 
      key: "has_viewport", 
      label: "Viewport", 
      icon: "📱", 
      critical: false,
      tip: "Aggiungi il meta viewport nell'<head>:\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\nEssenziale per la visualizzazione su mobile."
    },
    { 
      key: "has_favicon", 
      label: "Favicon", 
      icon: "⭐", 
      critical: false,
      tip: "Crea un'icona 32x32 pixel (formato .ico o .png) e aggiungila:\n<link rel=\"icon\" href=\"/favicon.ico\" />\nUsa generatori online per creare tutte le dimensioni."
    },
    { 
      key: "has_opengraph", 
      label: "Open Graph", 
      icon: "📘", 
      critical: false,
      tip: "Aggiungi i meta tag Open Graph per condivisioni social:\n<meta property=\"og:title\" content=\"Titolo\" />\n<meta property=\"og:description\" content=\"Descrizione\" />\n<meta property=\"og:image\" content=\"url-immagine\" />"
    },
    { 
      key: "has_twitter_card", 
      label: "Twitter Card", 
      icon: "🐦", 
      critical: false,
      tip: "Aggiungi i meta tag Twitter Card:\n<meta name=\"twitter:card\" content=\"summary_large_image\" />\n<meta name=\"twitter:title\" content=\"Titolo\" />\n<meta name=\"twitter:image\" content=\"url-immagine\" />"
    },
    { 
      key: "has_schema", 
      label: "Schema.org", 
      icon: "📊", 
      critical: false,
      tip: "Implementa dati strutturati JSON-LD per rich snippets. Usa il generatore di Google o plugin. Schema comuni: Organization, LocalBusiness, Article, Product."
    },
    { 
      key: "has_compression", 
      label: "Compressione", 
      icon: "📦", 
      critical: false,
      tip: "Abilita la compressione GZIP/Brotli sul server. In Apache: mod_deflate. In Nginx: gzip on. Riduce il peso delle pagine del 70-90%."
    },
  ];

export function getSeverityConfig(severity: string) {
  switch (severity) {
    case "error":
      return {
        icon: "🔴",
        label: "Critico",
        border: "border-red-500/50",
        bg: "bg-red-500/10",
        badge: "bg-red-500/20 text-red-400",
        text: "text-red-400"
      };
    case "warning":
      return {
        icon: "⚠️",
        label: "Attenzione",
        border: "border-amber-500/50",
        bg: "bg-amber-500/10",
        badge: "bg-amber-500/20 text-amber-400",
        text: "text-amber-400"
      };
    default:
      return {
        icon: "ℹ️",
        label: "Info",
        border: "border-blue-500/50",
        bg: "bg-blue-500/10",
        badge: "bg-blue-500/20 text-blue-400",
        text: "text-blue-400"
      };
  }
}

export function getDifficultyConfig(difficulty: string) {
  const lower = difficulty?.toLowerCase() || "";
  if (lower.includes("facile") || lower.includes("easy")) {
    return { label: "🟢 Facile", color: "text-emerald-400 bg-emerald-500/20" };
  }
  if (lower.includes("medio") || lower.includes("medium")) {
    return { label: "🟡 Medio", color: "text-amber-400 bg-amber-500/20" };
  }
  if (lower.includes("difficile") || lower.includes("hard")) {
    return { label: "🔴 Difficile", color: "text-red-400 bg-red-500/20" };
  }
  return { label: difficulty, color: "text-slate-400 bg-slate-500/20" };
}
