import { appTime, orderDeadline } from "@/utils/date";
import { MdsText } from "@maggioli-design-system/magma-react";
import { getFoodProvider } from "@utils/supabase/api/food_provider";
import { getUserProfile } from "@utils/supabase/api/user";
import { createClient } from "@utils/supabase/server";
import Link from "next/link";
import { type Tables } from "types/database";
import CommandStatusBadge from "./command_status_badge";

/** "oggi", "domani" or the date */
function dayLabel(delivery: ReturnType<typeof appTime>) {
  const today = appTime().startOf("day");
  if (delivery.isSame(today, "day")) return "oggi";
  if (delivery.isSame(today.add(1, "day"), "day")) return "domani";
  return delivery.format("DD/MM/YY");
}

/**
 * A command in a list: delivery time, food provider, status.
 * It opens the menu while choices are open, the summary otherwise.
 */
export default async function CommandCard({
  command,
}: Readonly<{
  command: Tables<"command">;
}>) {
  const client = await createClient();

  const { data: user } = await getUserProfile(client);

  let organizer = user;

  if (command.organizer && user?.id !== command.organizer) {
    const { data: _organizer } = await getUserProfile(
      client,
      command.organizer,
    );

    if (_organizer) organizer = _organizer;
  }

  const { data: foodProvider } = command.food_provider_id
    ? await getFoodProvider(client, command.food_provider_id)
    : { data: null };

  const delivery = appTime(command.delivery_datetime ?? undefined);
  const deadline = orderDeadline(command.delivery_datetime, command.end_hour);
  const acceptsOrders =
    command.status === "open" && !deadline?.isBefore(appTime());
  const href = `/dashboard/command/${command.id}${acceptsOrders ? "/order" : ""}`;

  return (
    <Link href={href} className="text-inherit no-underline">
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-400 rounded-md border border-solid border-border-muted bg-surface-raised px-400 py-300 hover:border-accent-border">
        <div className="flex min-w-1200 flex-col items-center whitespace-nowrap">
          <MdsText
            variant={"title"}
            typography={"h4"}
            className="text-accent-fg"
          >
            {delivery.format("HH.mm")}
          </MdsText>
          <MdsText variant={"info"} typography={"detail"}>
            {dayLabel(delivery)}
          </MdsText>
        </div>
        <div className="flex min-w-0 flex-col">
          <MdsText className="font-semibold">
            {foodProvider?.name ?? "Locale"}
          </MdsText>
          <MdsText variant={"info"} typography={"detail"}>
            {command.delivery_address}
            {organizer?.full_name
              ? `, aperta da ${organizer.id === user?.id ? "te" : organizer.full_name}`
              : ""}
          </MdsText>
        </div>
        <CommandStatusBadge status={command.status} />
      </div>
    </Link>
  );
}
