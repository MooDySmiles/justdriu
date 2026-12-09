"use server";

import {
  deleteOrder as deleteOrderQuery,
  getOrder,
  saveOrder as saveOrderQuery,
} from "@utils/supabase/api/order";
import { createClient } from "@utils/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const saveOrderSchema = z.object({
  commandId: z.number().int().positive(),
  orderId: z.number().int().positive().optional(),
  guestName: z.string().trim().min(1).max(40).optional(),
  confirmed: z.boolean(),
  lines: z
    .array(
      z.object({
        dishId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(99),
        note: z.string().trim().max(80),
      }),
    )
    .max(100),
});

export type SaveOrderInput = z.infer<typeof saveOrderSchema>;

/**
 * Saves the dishes chosen by the current user (or by a guest added by them).
 * Confirming goes back to the command summary; saving without confirming stays
 * on the menu, to go on choosing.
 */
export async function saveOrder(
  input: SaveOrderInput,
): Promise<{ error: string }> {
  const parsed = saveOrderSchema.safeParse(input);
  if (!parsed.success) return { error: "Ordine non valido" };

  const client = await createClient();
  const { data: orderId, error } = await saveOrderQuery(client, parsed.data);
  if (error) return { error: error.message };

  const commandPath = `/dashboard/command/${parsed.data.commandId}`;
  // summary and menu both show the order
  revalidatePath(commandPath, "layout");
  // without dishes the order is deleted (no id): nothing left to go on with.
  // The menu is opened on the saved order, so that saving again changes it
  // and does not add another one (an order for a guest has no other link)
  redirect(
    parsed.data.confirmed || orderId === null
      ? commandPath
      : `${commandPath}/order?order=${orderId}`,
  );
}

const deleteOrderSchema = z.object({
  commandId: z.number().int().positive(),
  orderId: z.number().int().positive(),
  /** the page the deletion is asked from, where the user stays */
  from: z.enum(["summary", "menu"]),
});

export type DeleteOrderInput = z.infer<typeof deleteOrderSchema>;

/**
 * Deletes an order of the current user (their own or one for a guest) and
 * stays on the page it was asked from. The database allows it only until the
 * deadline of the command, and not once the command is sent.
 */
export async function deleteOrder(
  input: DeleteOrderInput,
  /** `closed`: the command no longer accepts changes, the page on screen is out of date */
): Promise<{ error: string; closed?: boolean }> {
  const parsed = deleteOrderSchema.safeParse(input);
  if (!parsed.success) return { error: "Ordine non valido" };
  const { commandId, orderId, from } = parsed.data;

  const client = await createClient();
  const { data: deleted, error } = await deleteOrderQuery(
    client,
    commandId,
    orderId,
  );
  if (error) return { error: error.message };

  // nothing deleted: either the order is already gone (deleted from another
  // tab), and that is fine, or row level security refused
  if (deleted.length === 0) {
    const { data: order, error: orderError } = await getOrder(client, orderId);
    if (orderError) return { error: orderError.message };
    if (order)
      return {
        error:
          "L'ordine non si può più eliminare: la comanda è già stata inviata o le scelte sono chiuse.",
        closed: true,
      };
  }

  const commandPath = `/dashboard/command/${commandId}`;
  // summary and menu both show the order
  revalidatePath(commandPath, "layout");
  if (from === "summary") redirect(commandPath);
  // the menu, empty again: for the same guest, when the order was for one
  const guest = deleted[0]?.guest_name;
  redirect(
    guest
      ? `${commandPath}/order?guest=${encodeURIComponent(guest)}`
      : `${commandPath}/order`,
  );
}
