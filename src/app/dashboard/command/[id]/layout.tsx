import CommandStatusBadge from "@/components/command/command_status_badge";
import FlashPopup from "@/components/flash_popup";
import { commandState } from "@/utils/command_state";
import { appTime, orderDeadline } from "@/utils/date";
import { MdsIcon, MdsText } from "@maggioli-design-system/magma-react";
import Link from "next/link";
import CommandRealtime from "./_components/command_realtime";
import CommandShare from "./_components/command_share";
import CommandTabs from "./_components/command_tabs";
import { getPageCommand, getPageOrders } from "./_lib/data";

/** Header shared by the pages of a command: food provider, delivery, tabs */
export default async function CommandLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}>) {
  const { id } = await params;
  const commandId = Number(id);
  if (!Number.isInteger(commandId)) return children;

  const [{ data: command }, { data: orders }] = await Promise.all([
    getPageCommand(commandId),
    getPageOrders(commandId),
  ]);
  // no header: the pages answer with the "not found" of the command
  if (!command) return children;

  const people = (orders ?? []).filter(
    (order) => order.order_dish.length > 0,
  ).length;
  const delivery = appTime(command.delivery_datetime ?? undefined);
  const deadline = orderDeadline(command.delivery_datetime, command.end_hour);

  return (
    <div className="flex flex-col gap-y-400">
      <CommandRealtime
        commandId={commandId}
        deadline={deadline?.toISOString()}
      />
      <FlashPopup label="Ordine confermato" />

      <div className="flex flex-col gap-y-100">
        <Link
          href={"/dashboard"}
          className="inline-flex items-center gap-x-100 self-start text-accent-fg no-underline transition-colors hover:text-accent-emphasis-active"
        >
          <MdsIcon
            name="mi/baseline/arrow-back"
            className="size-500 fill-current"
          />
          <MdsText
            variant={"info"}
            typography={"detail"}
            className="font-semibold"
          >
            Tutte le comande
          </MdsText>
        </Link>
        <div className="flex items-center justify-between gap-x-200">
          <MdsText variant={"title"} typography={"h3"}>
            {command.food_provider?.name ?? "Locale"}
          </MdsText>
          <CommandStatusBadge state={commandState(command)} />
        </div>
        <MdsText variant={"info"} typography={"detail"}>
          Consegna {delivery.format("DD/MM")} alle {delivery.format("HH.mm")} ·{" "}
          {command.delivery_address}
          {deadline ? ` · scelte entro le ${deadline.format("HH.mm")}` : ""}
        </MdsText>
        <div className="pt-100">
          <CommandShare
            commandId={commandId}
            providerName={command.food_provider?.name ?? "il locale"}
          />
        </div>
      </div>

      <CommandTabs commandId={commandId} people={people}>
        {children}
      </CommandTabs>
    </div>
  );
}
