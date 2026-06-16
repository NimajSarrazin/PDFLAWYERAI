"use client";

import { useState } from "react";
import { Button } from "@/Components/ui/button";

type SubscriptionRetractionSettingsProps = {
  title: string;
  description: string;
  monthlyLabel: string;
  autoRenewLabel: string;
  autoRenewHint: string;
  retractationNotice: string;
  saveLabel: string;
  savedLabel: string;
};

export default function SubscriptionRetractionSettings({
  title,
  description,
  monthlyLabel,
  autoRenewLabel,
  autoRenewHint,
  retractationNotice,
  saveLabel,
  savedLabel,
}: SubscriptionRetractionSettingsProps) {
  const [autoRenewEnabled, setAutoRenewEnabled] = useState(true);
  const [saved, setSaved] = useState(false);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-base font-semibold text-foreground">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>

      <div className="rounded-lg border border-border bg-muted/30 p-4">
        <p className="text-sm font-medium text-foreground">{monthlyLabel}</p>
        <label className="mt-3 flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-pink-600"
            checked={autoRenewEnabled}
            onChange={(event) => {
              setAutoRenewEnabled(event.target.checked);
              setSaved(false);
            }}
          />
          <span className="text-sm text-foreground">
            {autoRenewLabel}
            <span className="mt-1 block text-xs text-muted-foreground">{autoRenewHint}</span>
          </span>
        </label>
        <p className="mt-3 text-xs text-muted-foreground">{retractationNotice}</p>
      </div>

      <div className="flex items-center gap-3">
        <Button size="sm" onClick={() => setSaved(true)}>
          {saveLabel}
        </Button>
        {saved ? <span className="text-xs text-green-600">{savedLabel}</span> : null}
      </div>
    </div>
  );
}
