import { type Json } from "types/database";
import { type JustDriuClient } from "../client";

export type OrderLine = {
  dishId: number;
  quantity: number;
  note: string;
};

const ORDER_COLUMNS =
  "id, command_id, profile_id, guest_name, confirmed, updated_at, profile (full_name, avatar_url), order_dish (dish_id, quantity, note)";

/**
 * @returns every order of a command, with the profile who placed it and its dishes
 */
export function getCommandOrders(client: JustDriuClient, commandId: number) {
  return (
    client
      .from("order")
      .select(ORDER_COLUMNS)
      .eq("command_id", commandId)
      .order("id")
      // stable order of the dishes, so summary and message don't reshuffle on refresh
      .order("dish_id", { referencedTable: "order_dish" })
  );
}

export type CommandOrder = NonNullable<
  Awaited<ReturnType<typeof getCommandOrders>>["data"]
>[number];

/**
 * @returns the personal order (not the ones placed for guests) of a user in a command
 */
export function getMyOrder(
  client: JustDriuClient,
  commandId: number,
  profileId: string,
) {
  return client
    .from("order")
    .select(ORDER_COLUMNS)
    .eq("command_id", commandId)
    .eq("profile_id", profileId)
    .is("guest_name", null)
    .maybeSingle();
}

export function getOrder(client: JustDriuClient, orderId: number) {
  return client
    .from("order")
    .select(ORDER_COLUMNS)
    .eq("id", orderId)
    .maybeSingle();
}

/**
 * Replaces the dishes of an order in a single transaction (see `save_order` in the migrations).
 * Without orderId and guestName it saves the personal order of the current user.
 * An empty list of lines deletes the order.
 */
export function saveOrder(
  client: JustDriuClient,
  order: {
    commandId: number;
    lines: OrderLine[];
    confirmed: boolean;
    orderId?: number;
    guestName?: string;
  },
) {
  const dishes = order.lines.map((line) => ({
    dish_id: line.dishId,
    quantity: line.quantity,
    note: line.note,
  })) satisfies Json;

  return client.rpc("save_order", {
    p_command_id: order.commandId,
    p_dishes: dishes,
    p_confirmed: order.confirmed,
    p_order_id: order.orderId,
    p_guest_name: order.guestName,
  });
}

/**
 * Deletes an order with its dishes. Row level security lets through only the
 * orders placed by the user, while the command accepts orders: the others are
 * left in place, and the returned list is empty.
 */
export function deleteOrder(
  client: JustDriuClient,
  commandId: number,
  orderId: number,
) {
  return client
    .from("order")
    .delete()
    .eq("id", orderId)
    .eq("command_id", commandId)
    .select("id, guest_name");
}
