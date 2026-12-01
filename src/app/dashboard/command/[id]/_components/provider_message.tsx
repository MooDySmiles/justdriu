import { appTime } from "@/utils/date";
import {
  MdsDetails,
  MdsIcon,
  MdsText,
} from "@maggioli-design-system/magma-react";

/**
 * The daily message of the food provider, as the organizer pasted it in the menu import:
 * the colleagues read it while they choose. Read only, closed until opened.
 */
export default function ProviderMessage({
  message,
  sharedAt,
  sharedBy,
}: Readonly<{
  message: string;
  sharedAt: string | null;
  /** who pasted it, the organizer */
  sharedBy: string;
}>) {
  const at = sharedAt ? appTime(sharedAt) : null;
  return (
    <MdsDetails className="rounded-md border border-solid border-border-muted bg-surface-raised px-400 py-300">
      <MdsIcon
        slot="icon"
        name="mi/outline/restaurant-menu"
        className="size-500 fill-current text-accent-fg"
      />
      <MdsText slot="title" typography="h6">
        Il messaggio del locale con il menù del giorno
      </MdsText>
      <div className="flex flex-col gap-y-200 pt-200">
        <MdsText variant="info" typography="detail">
          Condiviso da {sharedBy}
          {at ? ` il ${at.format("DD/MM")} alle ${at.format("HH.mm")}` : ""}. I
          piatti si scelgono qui sotto.
        </MdsText>
        {/* as received: blank lines between the dishes kept to one */}
        <div className="rounded-md bg-surface-sunken p-400 font-info whitespace-pre-wrap text-fg-default">
          {message
            .replace(/\r\n/g, "\n")
            .replace(/\n(?:[ \t]*\n){2,}/g, "\n\n")}
        </div>
      </div>
    </MdsDetails>
  );
}
