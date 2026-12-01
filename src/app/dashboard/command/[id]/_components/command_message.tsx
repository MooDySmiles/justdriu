"use client";

import {
  markCommandSent,
  removeCommand,
  reopenCommand,
} from "@/server/commands";
import {
  buildCommandMessage,
  type MessageHeader,
  type MessageOrder,
} from "@/utils/command_message";
import {
  MdsButton,
  MdsInputSwitch,
  MdsText,
} from "@maggioli-design-system/magma-react";
import { useState, useTransition } from "react";
import { type Enums } from "types/database";

/**
 * Message for the food provider, with the actions of the organizer:
 * WhatsApp, mark as sent (locks the choices), reopen and delete.
 */
export default function CommandMessage({
  commandId,
  status,
  isOrganizer,
  organizerName,
  unconfirmed,
  header,
  orders,
}: Readonly<{
  commandId: number;
  status: Enums<"command_status">;
  isOrganizer: boolean;
  organizerName: string;
  /** colleagues with dishes who did not confirm yet */
  unconfirmed: number;
  header: MessageHeader;
  orders: MessageOrder[];
}>) {
  const [byPerson, setByPerson] = useState(false);
  const [feedback, setFeedback] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const message = buildCommandMessage(header, orders, byPerson);
  const hasDishes = orders.length > 0;

  async function copy() {
    setError(undefined);
    try {
      await navigator.clipboard.writeText(message);
      setFeedback("Messaggio copiato: incollalo nella chat del locale.");
    } catch {
      setError("Copia non riuscita: seleziona il testo e copialo a mano.");
    }
  }

  function run(action: () => Promise<{ error: string } | undefined>) {
    setError(undefined);
    setFeedback(undefined);
    startTransition(async () => {
      const result = await action();
      if (result?.error) setError(result.error);
    });
  }

  function send() {
    if (
      unconfirmed > 0 &&
      !confirm(
        `${unconfirmed} ${unconfirmed === 1 ? "collega non ha" : "colleghi non hanno"} ancora confermato. Bloccare comunque le scelte?`,
      )
    )
      return;
    run(() => markCommandSent(commandId));
  }

  function remove() {
    if (!confirm("Eliminare la comanda e tutte le scelte dei colleghi?"))
      return;
    run(() => removeCommand(commandId));
  }

  return (
    <section className="flex flex-col gap-y-300">
      <MdsText variant={"title"} typography={"h4"}>
        Messaggio per il locale
      </MdsText>
      {/* the message as it will look in the chat with the food provider */}
      <div className="flex rounded-xl bg-tone-neutral-09 p-400">
        <div className="ml-auto max-w-[32rem] whitespace-pre-wrap rounded-[14px_14px_4px_14px] bg-variant-primary-10 px-400 py-300 font-info text-variant-primary-01 shadow-sm">
          {message}
        </div>
      </div>
      <MdsInputSwitch
        checked={byPerson}
        onMdsInputSwitchChange={(event) => setByPerson(event.detail.checked)}
      >
        Indica il nome di ogni collega accanto ai piatti
      </MdsInputSwitch>

      <div className="flex flex-wrap gap-200">
        <MdsButton
          icon="mi/outline/content-copy"
          variant={isOrganizer ? "light" : "primary"}
          disabled={!hasDishes}
          onClick={() => void copy()}
        >
          Copia il messaggio
        </MdsButton>
        {isOrganizer && (
          <MdsButton
            icon="mi/outline/send"
            variant="success"
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="blank"
            disabled={!hasDishes}
          >
            Apri WhatsApp
          </MdsButton>
        )}
      </div>

      {isOrganizer ? (
        <div className="flex flex-wrap gap-200">
          {status === "open" ? (
            <MdsButton
              variant="secondary"
              tone="weak"
              icon="mi/outline/lock"
              disabled={!hasDishes || pending}
              onClick={send}
            >
              Segna come inviata e blocca le scelte
            </MdsButton>
          ) : (
            <MdsButton
              icon="mi/outline/lock-open"
              variant="light"
              disabled={pending}
              onClick={() => run(() => reopenCommand(commandId))}
            >
              Riapri la comanda
            </MdsButton>
          )}
          <MdsButton
            icon="mi/outline/delete"
            variant="error"
            tone="weak"
            disabled={pending}
            onClick={remove}
          >
            Elimina comanda
          </MdsButton>
        </div>
      ) : (
        <MdsText variant={"info"} typography={"detail"}>
          Il messaggio lo invia {organizerName}, che ha aperto la comanda.
        </MdsText>
      )}

      {feedback && (
        <MdsText variant={"info"} typography={"detail"}>
          {feedback}
        </MdsText>
      )}
      {error && <MdsText className="text-status-error">{error}</MdsText>}
    </section>
  );
}
