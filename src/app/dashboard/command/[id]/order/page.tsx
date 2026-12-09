import { appTime, orderDeadline } from "@/utils/date";
import {
  getMyOrder,
  getOrder,
  type CommandOrder,
} from "@utils/supabase/api/order";
import { createClient } from "@utils/supabase/server";
import { notFound, redirect } from "next/navigation";
import ProviderMessage from "../_components/provider_message";
import { getPageCommand, getPageMenu, getPageUserId } from "../_lib/data";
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

  const guestParam = guest?.trim().substring(0, 40);
  const client = await createClient();
  const userId = getPageUserId();

  // the order to edit: the one of the link, none for a new guest, else the personal one
  const requestedOrder = orderParam
    ? getOrder(client, Number(orderParam)).then(({ data }) => data)
    : guestParam
      ? null
      : userId.then(async (profileId) =>
          profileId
            ? (await getMyOrder(client, commandId, profileId)).data
            : null,
        );

  const [
    profileId,
    { data: command, error },
    // the menu of the food provider plus the dishes of the day of this command
    { data: menu, error: menuError },
    foundOrder,
  ] = await Promise.all([
    userId,
    getPageCommand(commandId),
    getPageMenu(commandId),
    requestedOrder,
  ]);

  if (!profileId) throw new Error("Unauthorized");
  if (error) throw new Error(error.message);
  if (!command?.food_provider_id) notFound();
  if (menuError) throw new Error(menuError.message);

  // only the orders placed by the user can be edited: for another one, or one
  // deleted in the meantime (also by the user, from this page: the reload that
  // follows must not leave the menu), the menu on the personal order
  if (
    orderParam &&
    (foundOrder?.command_id !== commandId ||
      foundOrder.profile_id !== profileId)
  )
    redirect(`/dashboard/command/${commandId}/order`);

  const order: CommandOrder | null = foundOrder;
  const guestName = order ? order.guest_name : (guestParam ?? null);

  const deadline = orderDeadline(command.delivery_datetime, command.end_hour);

  let lockedReason: string | null = null;
  if (command.status !== "open")
    lockedReason = "La comanda è già stata inviata: le scelte sono bloccate.";
  else if (deadline?.isBefore(appTime()))
    lockedReason = `Le scelte si sono chiuse alle ${deadline.format("HH:mm")}.`;

  // who shared the message of the food provider: the organizer
  const isOrganizer = command.organizer === profileId;

  return (
    <>
      {command.menu_message && (
        <ProviderMessage
          message={command.menu_message}
          sharedAt={command.menu_message_at}
          sharedBy={
            isOrganizer
              ? "te"
              : (command.organizer_profile?.full_name ??
                "chi ha creato la comanda")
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
