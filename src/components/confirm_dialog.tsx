"use client";

import {
  MdsButton,
  MdsModal,
  MdsText,
} from "@maggioli-design-system/magma-react";

/**
 * Asks to confirm an action in a dialog over the page, in place of the `confirm`
 * of the browser. Esc, the backdrop and the cancel button dismiss it.
 */
export default function ConfirmDialog({
  opened,
  title,
  children,
  confirmLabel,
  cancelLabel = "Annulla",
  destructive = false,
  onConfirm,
  onCancel,
}: Readonly<{
  opened: boolean;
  /** Question of the dialog, also its name for the screen readers */
  title: string;
  /** What happens confirming */
  children?: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** The action can't be undone: the confirm button is red */
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}>) {
  return (
    <MdsModal
      opened={opened}
      position="center"
      accessibleName={title}
      onMdsModalClose={onCancel}
    >
      <div
        slot="window"
        className="box-border flex w-[calc(100vw-2rem)] max-w-[26rem] flex-col gap-y-300 rounded-lg bg-surface-overlay p-600"
      >
        <MdsText variant={"title"} typography={"h4"}>
          {title}
        </MdsText>
        {children && <MdsText variant={"info"}>{children}</MdsText>}
        <div className="flex flex-wrap justify-end gap-200 pt-200">
          <MdsButton variant="light" onClick={onCancel} label={cancelLabel} />
          <MdsButton
            variant={destructive ? "error" : "secondary"}
            tone={destructive ? undefined : "weak"}
            onClick={onConfirm}
            label={confirmLabel}
          />
        </div>
      </div>
    </MdsModal>
  );
}
