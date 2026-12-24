import { FiAlertTriangle } from "react-icons/fi";
import { Alert, Badge, Card } from "../components/ui";
import { IssueList } from "../components/ui/IssueList";

export const CATEGORY_LABELS: Record<string, string> = {
  critical: "Critico",
  security: "Sicurezza",
  technical: "Tecnica",
  content: "Contenuti",
  accessibility: "Accessibilità",
  performance: "Performance",
  social: "Social",
  structure: "Struttura",
};

export function IssuesTab({ data }: { data: any }) {
  const issues: any[] = Array.isArray(data?.issues) ? data.issues : [];

  return (
    <Card
      title="Problemi rilevati"
      description="Ordinati per gravità; espandi una riga per vedere come risolverlo"
      icon={FiAlertTriangle}
      actions={<Badge>{issues.length}</Badge>}
    >
      {issues.length > 0 ? (
        <IssueList
          issues={issues.map((issue, idx) => ({
            id: issue.id ?? String(idx),
            title: issue.description || issue.id || "Problema",
            severity: issue.severity ?? (issue.category === "critical" ? "error" : undefined),
            fix: issue.suggested_fix,
            code: issue.snippet_code,
            penalty: typeof issue.penalty === "number" ? issue.penalty : undefined,
            difficulty: issue.difficulty,
            meta: issue.category ? <Badge>{CATEGORY_LABELS[issue.category] ?? issue.category}</Badge> : undefined,
          }))}
        />
      ) : (
        <Alert tone="success" title="Nessun problema rilevato">
          Il sito non presenta problemi tra quelli controllati.
        </Alert>
      )}
    </Card>
  );
}
