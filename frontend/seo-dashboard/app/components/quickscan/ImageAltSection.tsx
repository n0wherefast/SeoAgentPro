"use client";

import { useState } from "react";
import type { ImageData } from "./technicalChecks";

/** Collapsible table of the page images and their alt attributes. */
export function ImageAltSection({ images }: { images?: ImageData[] }) {
  const [showImages, setShowImages] = useState(false);
  if (!images || images.length === 0) return null;

  const imageCount = images.length;
  const imagesWithAlt = images.filter(img => img.alt && img.alt.trim()).length;
  const imagesMissingAlt = imageCount - imagesWithAlt;
  const altPercentage = imageCount > 0 ? Math.round((imagesWithAlt / imageCount) * 100) : 100;

  return (
    <div className="space-y-3">
      <button 
        onClick={() => setShowImages(!showImages)}
        className="w-full flex items-center justify-between p-3 rounded-lg bg-slate-800/50 border border-slate-700/50 hover:bg-slate-800 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-xl">🖼️</span>
          <span className="font-semibold text-slate-200">Immagini</span>
          <span className="text-xs bg-slate-700 px-2 py-0.5 rounded-full">{imageCount}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-xs px-2 py-1 rounded-full ${
            altPercentage >= 80 
              ? "bg-emerald-500/20 text-emerald-400" 
              : altPercentage >= 50 
                ? "bg-amber-500/20 text-amber-400"
                : "bg-red-500/20 text-red-400"
          }`}>
            {imagesWithAlt}/{imageCount} con Alt ({altPercentage}%)
          </span>
          <span className={`transition-transform ${showImages ? "rotate-180" : ""}`}>▼</span>
        </div>
      </button>

      {showImages && (
        <div className="rounded-xl bg-slate-800/30 border border-slate-700/50 p-4 space-y-4">
          {/* Tabella immagini */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left py-2 px-2 text-slate-400 font-medium">Stato</th>
                  <th className="text-left py-2 px-2 text-slate-400 font-medium">Anteprima</th>
                  <th className="text-left py-2 px-2 text-slate-400 font-medium">File</th>
                  <th className="text-left py-2 px-2 text-slate-400 font-medium">Alt Text</th>
                </tr>
              </thead>
              <tbody>
                {images.slice(0, 12).map((img, idx) => {
                  const fileName = img.src 
                    ? img.src.split('/').pop()?.split('?')[0] || img.src.slice(-40)
                    : `Immagine ${idx + 1}`;
                  const hasAlt = img.alt && img.alt.trim().length > 0;

                  return (
                    <tr 
                      key={idx} 
                      className={`border-b border-slate-700/50 ${
                        hasAlt ? "bg-emerald-500/5" : "bg-red-500/5"
                      }`}
                    >
                      <td className="py-2 px-2">
                        <span className="text-base">{hasAlt ? "✅" : "❌"}</span>
                      </td>
                      <td className="py-2 px-2">
                        {img.src ? (
                          <div className="w-12 h-12 rounded border border-slate-600 overflow-hidden bg-slate-800 flex items-center justify-center">
                            {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary third-party
                                thumbnails: next/image would need every scanned domain whitelisted */}
                            <img 
                              src={img.src} 
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              alt={img.alt || "Preview"} 
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                                (e.target as HTMLImageElement).parentElement!.innerHTML = '<span class="text-slate-500 text-xs">🖼️</span>';
                              }}
                            />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded border border-slate-600 bg-slate-800 flex items-center justify-center">
                            <span className="text-slate-500 text-lg">🖼️</span>
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-2">
                        <div className="flex flex-col">
                          <p className="text-slate-300 truncate max-w-[180px] font-medium" title={fileName}>
                            {fileName}
                          </p>
                          <p className="text-slate-500 truncate max-w-[180px] text-[10px]" title={img.src || ""}>
                            {img.src ? img.src.slice(0, 50) + (img.src.length > 50 ? "..." : "") : "URL non disponibile"}
                          </p>
                        </div>
                      </td>
                      <td className="py-2 px-2">
                        {hasAlt ? (
                          <p className="text-emerald-400 truncate max-w-[200px]" title={img.alt}>
                            {img.alt}
                          </p>
                        ) : (
                          <p className="text-red-400 font-medium">
                            ⚠️ Alt mancante
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {images.length > 12 && (
            <p className="text-xs text-slate-500 text-center">
              +{images.length - 12} altre immagini non mostrate
            </p>
          )}

          {/* Lista immagini senza Alt */}
          {imagesMissingAlt > 0 && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
              <p className="text-sm font-semibold text-red-400 mb-2">
                ❌ Immagini senza Alt ({imagesMissingAlt})
              </p>
              <ul className="space-y-1 max-h-32 overflow-y-auto">
                {images
                  .filter(img => !img.alt || img.alt.trim().length === 0)
                  .slice(0, 10)
                  .map((img, idx) => {
                    const fileName = img.src 
                      ? img.src.split('/').pop()?.split('?')[0] || img.src.slice(-50)
                      : `Immagine sconosciuta`;
                    return (
                      <li key={idx} className="text-xs text-red-300 flex items-center gap-2">
                        <span>•</span>
                        <span className="truncate" title={img.src || ""}>{fileName}</span>
                      </li>
                    );
                  })}
                {imagesMissingAlt > 10 && (
                  <li className="text-xs text-red-400 italic">
                    +{imagesMissingAlt - 10} altre...
                  </li>
                )}
              </ul>
              <p className="text-xs text-amber-400 mt-3 bg-amber-500/10 p-2 rounded">
                💡 Aggiungi un attributo <code className="bg-slate-800 px-1 rounded">alt=&quot;descrizione&quot;</code> a queste immagini per migliorare accessibilità e SEO
              </p>
            </div>
          )}

          {altPercentage === 100 && (
            <p className="text-xs text-emerald-400 bg-emerald-500/10 p-2 rounded">
              ✅ Ottimo! Tutte le immagini hanno l&apos;attributo Alt
            </p>
          )}
        </div>
      )}
    </div>
  );
}
