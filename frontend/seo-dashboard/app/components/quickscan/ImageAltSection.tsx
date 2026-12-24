"use client";

import { useState } from "react";
import { FiCheck, FiChevronDown, FiImage, FiX } from "react-icons/fi";
import { Alert, Badge, cn, scoreTone } from "../ui";
import type { ImageData } from "./technicalChecks";

function fileNameOf(src: string | undefined, fallback: string): string {
  if (!src) return fallback;
  return src.split("/").pop()?.split("?")[0] || src.slice(-40);
}

function Thumb({ src, alt }: { src?: string; alt?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-md border border-line bg-raised">
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- arbitrary third-party thumbnails: next/image would need every scanned domain whitelisted
        <img
          src={src}
          loading="lazy"
          referrerPolicy="no-referrer"
          alt={alt || "Anteprima"}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <FiImage className="h-4 w-4 text-ink-subtle" />
      )}
    </div>
  );
}

/** Collapsible table of the page images and their alt attributes. */
export function ImageAltSection({ images }: { images?: ImageData[] }) {
  const [open, setOpen] = useState(false);
  if (!images || images.length === 0) return null;

  const imageCount = images.length;
  const hasAlt = (img: ImageData) => Boolean(img.alt && img.alt.trim());
  const imagesWithAlt = images.filter(hasAlt).length;
  const missing = images.filter((img) => !hasAlt(img));
  const altPercentage = Math.round((imagesWithAlt / imageCount) * 100);

  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-raised/40"
      >
        <span className="flex items-center gap-2.5 text-sm font-medium text-ink">
          <FiImage className="h-4 w-4 text-ink-subtle" />
          Immagini
          <Badge>{imageCount}</Badge>
        </span>
        <span className="flex items-center gap-2">
          <Badge tone={scoreTone(altPercentage)}>
            {imagesWithAlt}/{imageCount} con ALT ({altPercentage}%)
          </Badge>
          <FiChevronDown className={cn("h-4 w-4 text-ink-subtle transition-transform", open && "rotate-180")} />
        </span>
      </button>

      {open && (
        <div className="space-y-4 border-t border-line p-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-ink-muted">
                <tr className="border-b border-line">
                  <th className="px-2 py-2 font-medium">ALT</th>
                  <th className="px-2 py-2 font-medium">Anteprima</th>
                  <th className="px-2 py-2 font-medium">File</th>
                  <th className="px-2 py-2 font-medium">Testo alternativo</th>
                </tr>
              </thead>
              <tbody>
                {images.slice(0, 12).map((img, idx) => {
                  const ok = hasAlt(img);
                  const fileName = fileNameOf(img.src, `Immagine ${idx + 1}`);
                  return (
                    <tr key={idx} className="border-b border-line last:border-b-0">
                      <td className="px-2 py-2">
                        {ok ? <FiCheck className="h-4 w-4 text-emerald-400" /> : <FiX className="h-4 w-4 text-rose-400" />}
                      </td>
                      <td className="px-2 py-2">
                        <Thumb src={img.src} alt={img.alt} />
                      </td>
                      <td className="px-2 py-2">
                        <p className="max-w-[200px] truncate font-medium text-ink" title={fileName}>
                          {fileName}
                        </p>
                        <p className="max-w-[200px] truncate text-[11px] text-ink-subtle" title={img.src || ""}>
                          {img.src || "URL non disponibile"}
                        </p>
                      </td>
                      <td className="px-2 py-2">
                        {ok ? (
                          <p className="max-w-[240px] truncate text-ink-muted" title={img.alt}>
                            {img.alt}
                          </p>
                        ) : (
                          <span className="text-rose-300">Mancante</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {images.length > 12 && <p className="text-center text-xs text-ink-subtle">+{images.length - 12} altre immagini non mostrate</p>}

          {missing.length > 0 ? (
            <Alert tone="warning" title={missing.length === 1 ? "1 immagine senza ALT" : `${missing.length} immagini senza ALT`}>
              <ul className="mb-2 max-h-32 space-y-0.5 overflow-y-auto font-mono text-xs">
                {missing.slice(0, 10).map((img, idx) => (
                  <li key={idx} className="truncate" title={img.src || ""}>
                    {fileNameOf(img.src, "Immagine sconosciuta")}
                  </li>
                ))}
                {missing.length > 10 && <li className="italic">+{missing.length - 10} altre</li>}
              </ul>
              Aggiungi <code className="rounded bg-raised px-1 font-mono text-ink">alt=&quot;descrizione&quot;</code> per migliorare
              accessibilità e SEO.
            </Alert>
          ) : (
            <Alert tone="success">Tutte le immagini hanno l&apos;attributo ALT.</Alert>
          )}
        </div>
      )}
    </div>
  );
}
