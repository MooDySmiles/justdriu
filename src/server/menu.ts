"use server";

import { importMenu as importMenuQuery } from "@utils/supabase/api/menu";
import { createClient } from "@utils/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const importMenuSchema = z.object({
  commandId: z.number().int().positive(),
  items: z
    .array(
      z
        .object({
          dishId: z.number().int().positive().nullable(),
          name: z.string().trim().max(120),
          description: z.string().trim().max(300),
          price: z.number().positive().lt(1000),
        })
        .refine((item) => item.dishId !== null || item.name.length > 0, {
          message: "Un piatto nuovo deve avere un nome",
        }),
    )
    .min(1, { message: "Nessun piatto selezionato" })
    .max(300),
});

export type ImportMenuInput = z.infer<typeof importMenuSchema>;

/**
 * Applies the dishes read from the daily message of the food provider
 * and goes back to the command summary.
 */
export async function importMenu(
  input: ImportMenuInput,
): Promise<{ error: string }> {
  const parsed = importMenuSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Menù non valido" };
  }

  const client = await createClient();
  const { error } = await importMenuQuery(
    client,
    parsed.data.commandId,
    parsed.data.items,
  );
  if (error) return { error: error.message };

  const commandPath = `/dashboard/command/${parsed.data.commandId}`;
  revalidatePath(commandPath, "layout");
  redirect(commandPath);
}
