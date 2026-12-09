"use client";

import { MdsButton, MdsText } from "@maggioli-design-system/magma-react";
import { useState } from "react";

/**
 * Shares the link of the command with the colleagues: who opens it lands on
 * the menu of the command, after the login when not signed in yet.
 */
export default function CommandShare({
  commandId,
  providerName,
}: Readonly<{ commandId: number; providerName: string }>) {
  const [feedback, setFeedback] = useState<string>();
  const [error, setError] = useState<string>();

  async function share() {
    setFeedback(undefined);
    setError(undefined);
    // the "Scegli" tab: who receives the link is there to choose
    const url = `${window.location.origin}/dashboard/command/${commandId}/order`;

    // on a phone: the share sheet, to pick the chat with the colleagues
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `Comanda ${providerName}`,
          text: `Scegli cosa ordinare da ${providerName}`,
          url,
        });
        return;
      } catch (shareError) {
        // closed without sharing
        if (shareError instanceof Error && shareError.name === "AbortError")
          return;
        // not available here: copy the link instead
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setFeedback("Link copiato: mandalo ai colleghi.");
    } catch {
      setError(`Copia non riuscita: copia a mano ${url}`);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-200">
      <MdsButton
        size="sm"
        variant="light"
        icon="mi/outline/share"
        onClick={() => void share()}
        label="Condividi la comanda"
      />
      {feedback && (
        <MdsText variant={"info"} typography={"detail"} role="status">
          {feedback}
        </MdsText>
      )}
      {error && (
        <MdsText className="text-danger-fg" typography={"detail"} role="alert">
          {error}
        </MdsText>
      )}
    </div>
  );
}
