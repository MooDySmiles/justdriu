import { appTime, orderDeadline } from "@/utils/date";
import { getMenu } from "@utils/supabase/api/menu";
import {
  getMyOrder,
  getOrder,
  type CommandOrder,
} from "@utils/supabase/api/order";
import { getUserProfile } from "@utils/supabase/api/user";
import { createClient } from "@utils/supabase/server";
import { notFound } from "next/navigation";
import ProviderMessage from "../_components/provider_message";
import { getPageCommand } from "../_lib/data";
import OrderMenu from "./_components/order_menu";

/**
 * "Scegli" tab: menu of the food provider of a command, where a user chooses their dishes.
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

  const { data: command, error } = await getPageCommand(commandId);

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

  const deadline = orderDeadline(command.delivery_datetime, command.end_hour);

  let lockedReason: string | null = null;
  if (command.status !== "open")
    lockedReason = "La comanda è già stata inviata: le scelte sono bloccate.";
  else if (deadline?.isBefore(appTime()))
    lockedReason = `Le scelte si sono chiuse alle ${deadline.format("HH:mm")}.`;

  // the menu of the food provider plus the dishes of the day of this command
  const { data: menu, error: menuError } = await getMenu(
    client,
    command.food_provider_id,
    commandId,
  );

  if (menuError) throw new Error(menuError.message);

  // who shared the message of the food provider: the organizer
  const isOrganizer = command.organizer === user.id;
  const organizer =
    command.menu_message && command.organizer && !isOrganizer
      ? (await getUserProfile(client, command.organizer)).data
      : null;

  return (
    <>
      {command.menu_message && (
        <ProviderMessage
          message={command.menu_message}
          sharedAt={command.menu_message_at}
          sharedBy={
            isOrganizer
              ? "te"
              : (organizer?.full_name ?? "chi ha creato la comanda")
          }
        />
      )}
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
    </>
  );
}
