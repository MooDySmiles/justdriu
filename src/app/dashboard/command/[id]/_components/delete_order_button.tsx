"use client";

import ConfirmDialog from "@/components/confirm_dialog";
import { deleteOrder } from "@/server/orders";
import { clearFlash } from "@/utils/flash";
import { MdsButton, MdsText } from "@maggioli-design-system/magma-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/**
 * Deletion of an order of the user (their own or one for a guest), confirmed
 * in a dialog. `ask` opens the dialog, `dialog` goes in the page outside any
 * other modal. To offer only while the command accepts orders: after the
 * deadline the database refuses anyway.
 */
export function useDeleteOrder({
  commandId,
  orderId,
  guestName,
  from,
}: Readonly<{
  commandId: number;
  /** the page with the button: the user stays there after the deletion */
  from: "summary" | "menu";
  /** null while the order is not saved yet: nothing to delete */
  orderId: number | null;
  /** the guest the order is for, null for the personal order */
  guestName: string | null;
}>) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function remove() {
    setConfirming(false);
    if (orderId === null) return;
    // no "order confirmed" message left by a save that did not complete
    clearFlash();
    startTransition(async () => {
      // on success the action reloads the page the user is on
      const result = await deleteOrder({ commandId, orderId, from });
      if (!result?.error) return;
      setError(result.error);
      // the page was opened before the command closed: read it again, so it
      // shows the closed state and no longer offers the deletion
      if (result.closed) router.refresh();
    });
  }

  return {
    pending,
    error,
    label: guestName
      ? `Elimina l'ordine di ${guestName}`
      : "Elimina il mio ordine",
    ask: () => {
      setError(undefined);
      setConfirming(true);
    },
    dialog: (
      <ConfirmDialog
        opened={confirming}
        title={
          guestName
            ? `Eliminare l'ordine di ${guestName}?`
            : "Eliminare il mio ordine?"
        }
        confirmLabel="Elimina l'ordine"
        destructive
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      >
        I piatti scelti vengono tolti dalla comanda. Finché la comanda è aperta
        si può ordinare di nuovo.
      </ConfirmDialog>
    ),
  };
}

/** "Elimina" button of an order in the command summary, with its confirmation */
export default function DeleteOrderButton({
  commandId,
  orderId,
  guestName,
}: Readonly<{
  commandId: number;
  orderId: number;
  guestName: string | null;
}>) {
  const removal = useDeleteOrder({
    commandId,
    orderId,
    guestName,
    from: "summary",
  });

  return (
    <>
      <MdsButton
        size="sm"
        variant="error"
        tone="weak"
        icon="mi/outline/delete"
        disabled={removal.pending}
        onClick={removal.ask}
        label="Elimina"
        aria-label={removal.label}
      />
      {removal.error && (
        <MdsText typography={"detail"} className="w-full text-danger-fg">
          {removal.error}
        </MdsText>
      )}
      {removal.dialog}
    </>
  );
}
