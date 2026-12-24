import { FiExternalLink, FiUsers } from "react-icons/fi";
import { Badge, Card } from "../ui";

type Competitor = { name?: string; url?: string; snippet?: string; source?: string; compared?: boolean };

/** Competitors found by the search engine lookup; the compared one is marked. */
export function DiscoveredCompetitors({ competitors }: { competitors: Competitor[] }) {
  if (!competitors.length) return null;
  return (
    <Card title="Competitor individuati" description="Trovati in automatico dai risultati di ricerca" icon={FiUsers} actions={<Badge>{competitors.length}</Badge>}>
      <ul className="divide-y divide-line">
        {competitors.map((c, idx) => (
          <li key={idx} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-ink">{c.name || c.url}</span>
                {c.compared && <Badge tone="accent">Confrontato</Badge>}
              </div>
              {c.url && <p className="truncate font-mono text-xs text-ink-subtle">{c.url}</p>}
              {c.snippet && <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{c.snippet}</p>}
            </div>
            {c.url && (
              <a href={c.url} target="_blank" rel="noreferrer" className="text-ink-subtle hover:text-accent" aria-label={`Apri ${c.name || c.url}`}>
                <FiExternalLink className="h-4 w-4" />
              </a>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
