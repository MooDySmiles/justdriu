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
import ConfirmDialog from "@/components/confirm_dialog";
import {
  MdsButton,
  MdsInputSwitch,
  MdsText,
} from "@maggioli-design-system/magma-react";
import { useState, useTransition } from "react";
import { type Enums } from "types/database";

/**
 * Message for the food provider, with the actions of the organizer: copy,
 * WhatsApp, mark as sent (locks the choices), reopen and delete.
 * Only for the organizer, who sends it.
 */
export default function CommandMessage({
  commandId,
  status,
  unconfirmed,
  header,
  orders,
}: Readonly<{
  commandId: number;
  status: Enums<"command_status">;
  /** colleagues with dishes who did not confirm yet */
  unconfirmed: number;
  header: MessageHeader;
  orders: MessageOrder[];
}>) {
  const [byPerson, setByPerson] = useState(false);
  const [feedback, setFeedback] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  // the action waiting for a confirmation in the dialog
  const [confirming, setConfirming] = useState<"send" | "remove">();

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
    if (unconfirmed > 0) setConfirming("send");
    else run(() => markCommandSent(commandId));
  }

  function confirmed() {
    const action = confirming;
    setConfirming(undefined);
    if (action === "send") run(() => markCommandSent(commandId));
    if (action === "remove") run(() => removeCommand(commandId));
  }

  return (
    <section className="flex flex-col gap-y-300">
      <MdsText variant={"title"} typography={"h4"}>
        Messaggio per il locale
      </MdsText>
      {/* the message as it will look in the chat with the food provider */}
      <div className="flex rounded-md bg-surface-sunken p-400">
        <div className="ml-auto max-w-[32rem] rounded-[14px_14px_4px_14px] bg-accent-surface-subtle px-400 py-300 font-info whitespace-pre-wrap text-fg-default shadow-xs">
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
          variant="light"
          disabled={!hasDishes}
          onClick={() => void copy()}
          label="Copia il messaggio"
        />
        <MdsButton
          icon="mi/outline/send"
          variant="success"
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="blank"
          disabled={!hasDishes}
          label="Apri WhatsApp"
        />
      </div>

      <div className="flex flex-wrap gap-200">
        {status === "open" ? (
          <MdsButton
            variant="secondary"
            tone="weak"
            icon="mi/outline/lock"
            disabled={!hasDishes || pending}
            onClick={send}
            label="Segna come inviata e blocca le scelte"
          />
        ) : (
          <MdsButton
            icon="mi/outline/lock-open"
            variant="light"
            disabled={pending}
            onClick={() => run(() => reopenCommand(commandId))}
            label="Riapri la comanda"
          />
        )}
        <MdsButton
          icon="mi/outline/delete"
          variant="error"
          tone="weak"
          disabled={pending}
          onClick={() => setConfirming("remove")}
          label="Elimina comanda"
        />
      </div>

      {feedback && (
        <MdsText variant={"info"} typography={"detail"}>
          {feedback}
        </MdsText>
      )}
      {error && <MdsText className="text-danger-fg">{error}</MdsText>}

      <ConfirmDialog
        opened={confirming === "send"}
        title="Bloccare comunque le scelte?"
        confirmLabel="Blocca le scelte"
        onConfirm={confirmed}
        onCancel={() => setConfirming(undefined)}
      >
        {unconfirmed === 1
          ? "1 collega non ha ancora confermato."
          : `${unconfirmed} colleghi non hanno ancora confermato.`}
      </ConfirmDialog>
      <ConfirmDialog
        opened={confirming === "remove"}
        title="Eliminare la comanda?"
        confirmLabel="Elimina comanda"
        destructive
        onConfirm={confirmed}
        onCancel={() => setConfirming(undefined)}
      >
        Vengono eliminate anche tutte le scelte dei colleghi.
      </ConfirmDialog>
    </section>
  );
}
