"use client";

import type { ComponentType } from "react";
import { FiDownload } from "react-icons/fi";
import { Alert, Badge, Button, CollapsibleCard } from "../ui";
import { Markdown } from "../ui/Markdown";

interface AiSectionProps {
  /** Markdown content to render */
  content: string;
  title: string;
  subtitle: string;
  icon: ComponentType<{ className?: string }>;
  /** Short explanation shown above the report */
  bannerText: string;
  downloadLabel: string;
  /** Filename for the downloaded JSON report */
  downloadFilename: string;
  /** JSON key used in the exported report */
  jsonKey: string;
}

export function AiSection({ content, title, subtitle, icon, bannerText, downloadLabel, downloadFilename, jsonKey }: AiSectionProps) {
  const downloadReport = () => {
    const blob = new Blob([JSON.stringify({ [jsonKey]: content }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = downloadFilename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <CollapsibleCard title={title} description={subtitle} icon={icon} defaultOpen={false} meta={<Badge tone="accent">AI</Badge>}>
      <Alert tone="info" className="mb-5">
        {bannerText}
      </Alert>
      <Markdown>{content}</Markdown>
      <div className="mt-6 border-t border-line pt-4">
        <Button size="sm" icon={FiDownload} onClick={downloadReport}>
          {downloadLabel}
        </Button>
      </div>
    </CollapsibleCard>
  );
}
