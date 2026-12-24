"use client";

import { useState } from "react";
import { FiCheck, FiCopy, FiDownload, FiNavigation } from "react-icons/fi";
import { Alert, Badge, Button, CollapsibleCard } from "../ui";
import { Markdown } from "../ui/Markdown";

interface Props {
  content: string;
}

export function AiStrategy({ content }: Props) {
  const [copied, setCopied] = useState(false);

  const downloadReport = () => {
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "strategia-seo.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard not available (e.g. insecure context) */
    }
  };

  return (
    <CollapsibleCard
      title="Strategia per superare il competitor"
      description="Piano d'azione generato dall'AI confrontando i due siti"
      icon={FiNavigation}
      meta={<Badge tone="accent">AI</Badge>}
    >
      <Alert tone="info" className="mb-5">
        Strategia generata dall&apos;AI dall&apos;analisi del tuo sito e del competitor: segui il piano passo dopo passo.
      </Alert>
      <div className="max-h-[700px] overflow-y-auto pr-1">
        <Markdown>{content}</Markdown>
      </div>
      <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-4">
        <Button size="sm" icon={FiDownload} onClick={downloadReport}>
          Scarica strategia
        </Button>
        <Button size="sm" variant="ghost" icon={copied ? FiCheck : FiCopy} onClick={copyToClipboard}>
          {copied ? "Copiata" : "Copia"}
        </Button>
      </div>
    </CollapsibleCard>
  );
}
