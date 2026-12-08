"use server";

import { saveOrder as saveOrderQuery } from "@utils/supabase/api/order";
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
 * Saves the dishes chosen by the current user (or by a guest added by them)
 * and goes back to the command summary.
 */
export async function saveOrder(
  input: SaveOrderInput,
): Promise<{ error: string }> {
  const parsed = saveOrderSchema.safeParse(input);
  if (!parsed.success) return { error: "Ordine non valido" };

  const client = await createClient();
  const { error } = await saveOrderQuery(client, parsed.data);
  if (error) return { error: error.message };

  const commandPath = `/dashboard/command/${parsed.data.commandId}`;
  revalidatePath(commandPath);
  redirect(commandPath);
}
