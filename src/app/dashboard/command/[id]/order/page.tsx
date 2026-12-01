import CommandStatusBadge from "@/components/command/command_status_badge";
import { appTime, orderDeadline } from "@/utils/date";
import { MdsText } from "@maggioli-design-system/magma-react";
import { getCommandWithProvider } from "@utils/supabase/api/command";
import { getMenu } from "@utils/supabase/api/menu";
import {
  getMyOrder,
  getOrder,
  type CommandOrder,
} from "@utils/supabase/api/order";
import { getUserProfile } from "@utils/supabase/api/user";
import { createClient } from "@utils/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import OrderMenu from "./_components/order_menu";

/**
 * Menu of the food provider of a command, where a user chooses their dishes.
 * `?order=<id>` edits an order of the user (their own or one for a guest),
 * `?guest=<name>` starts an order for a colleague without access.
 */
export default async function OrderPage({
  params,
  searchParams,
}: Readonly<{
  params: Promise<{ id: string }>;
  searchParams: Promise<{ order?: string; guest?: string }>;
}>) {
  const { id } = await params;
  const { order: orderParam, guest } = await searchParams;
  const commandId = Number(id);
  if (!Number.isInteger(commandId)) notFound();

  const client = await createClient();

  const { data: user } = await getUserProfile(client);

  if (!user) throw new Error("Unauthorized");

  const { data: command, error } = await getCommandWithProvider(
    client,
    commandId,
  );

  if (error) throw new Error(error.message);
  if (!command?.food_provider_id) notFound();

  let order: CommandOrder | null = null;
  let guestName: string | null = null;

  if (orderParam) {
    const { data } = await getOrder(client, Number(orderParam));
    // only the orders placed by the user can be edited
    if (data?.command_id !== commandId || data.profile_id !== user.id)
      notFound();
    order = data;
    guestName = data.guest_name;
  } else if (guest?.trim()) {
    guestName = guest.trim().substring(0, 40);
  } else {
    const { data } = await getMyOrder(client, commandId, user.id);
    order = data;
  }

  const delivery = appTime(command.delivery_datetime ?? undefined);
  const deadline = orderDeadline(command.delivery_datetime, command.end_hour);

  let lockedReason: string | null = null;
  if (command.status !== "open")
    lockedReason = "La comanda è già stata inviata: le scelte sono bloccate.";
  else if (deadline?.isBefore(appTime()))
    lockedReason = `Le scelte si sono chiuse alle ${deadline.format("HH:mm")}.`;

  // fixed dishes plus the dishes of the day of the delivery date
  const { data: menu, error: menuError } = await getMenu(
    client,
    command.food_provider_id,
    delivery.format("YYYY-MM-DD"),
  );

  if (menuError) throw new Error(menuError.message);

  return (
    <div className="flex flex-col gap-y-400">
      <div className="flex flex-col gap-y-100">
        <Link
          href={`/dashboard/command/${commandId}`}
          className="text-inherit no-underline"
        >
          <MdsText variant={"info"} typography={"detail"}>
            ← Torna alla comanda
          </MdsText>
        </Link>
        <div className="flex items-center justify-between gap-x-200">
          <MdsText variant={"title"} typography={"h3"}>
            {command.food_provider?.name ?? "Menu"}
          </MdsText>
          <CommandStatusBadge status={command.status} />
        </div>
        <MdsText variant={"info"} typography={"label"}>
          Consegna alle {delivery.format("HH:mm")}, {command.delivery_address}
          {deadline ? ` · Scelte entro le ${deadline.format("HH:mm")}` : ""}
        </MdsText>
      </div>

      <OrderMenu
        key={order?.id ?? guestName ?? "mine"}
        commandId={commandId}
        orderId={order?.id ?? null}
        guestName={guestName}
        lockedReason={lockedReason}
        menu={menu}
        initialConfirmed={order?.confirmed ?? false}
        initialLines={
          order?.order_dish.map((line) => ({
            dishId: line.dish_id,
            quantity: line.quantity ?? 1,
            note: line.note ?? "",
          })) ?? []
        }
      />
    </div>
  );
}
