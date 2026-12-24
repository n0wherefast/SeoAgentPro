import Link from "next/link";
import { Alert } from "./ui";

/** Reasons that the user can fix by adding or changing the key in the Settings page. */
const FIXABLE_IN_SETTINGS = new Set(["no_key", "invalid_key", "quota", "api_disabled"]);

/** Explains why PageSpeed returned no score. Renders nothing when the score is there. */
export function PerformanceNotice({ performance }: { performance: any }) {
  if (!performance || typeof performance.performance_score === "number") return null;
  const reason: string = performance.reason ?? "error";
  const message: string = performance.error || performance.note || "PageSpeed non ha restituito un punteggio.";

  return (
    <Alert tone="warning" title="Punteggio performance non disponibile">
      <p>{message}</p>
      <p className="mt-1">
        Il punteggio SEO è calcolato senza la componente performance.
        {FIXABLE_IN_SETTINGS.has(reason) && (
          <>
            {" "}
            <Link href="/settings#pagespeed" className="font-medium text-accent hover:underline">
              Configura PageSpeed
            </Link>
          </>
        )}
      </p>
    </Alert>
  );
}
