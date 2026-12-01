"use server";

import {
  deleteCommand,
  getAllMyCommands,
  newCommand,
  updateCommandStatus,
  type MyCommands,
} from "@utils/supabase/api/command";
import { fromAppTime } from "@/utils/date";
import { getUserProfile } from "@utils/supabase/api/user";
import { createClient } from "@utils/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { type Tables } from "types/database";
import { z } from "zod";

export async function getMyCommands(): Promise<MyCommands> {
  const client = await createClient();

  const { data: user } = await getUserProfile(client);

  if (!user) throw new Error("Unauthorized");

  // TODO retrieve commands where the user is the organizer OR where the user participate
  return getAllMyCommands(client, user.id, true)
}

export async function getCommand(
  commandId: string,
): Promise<Tables<"command">> {
  const client = await createClient();

  const { data: user } = await getUserProfile(client);

  if (!user) throw new Error("Unauthorized");

  const { data: command, error } = await client
    .from("command")
    .select("*")
    .eq("id", Number(commandId))
    .limit(1);

  if (error) throw new Error(error.message);

  if (!command || command.length === 0) throw new Error("Found no result");

  if (command.length > 1) throw new Error("More than a result returned");

  return command[0] as Tables<"command">;
}

const saveCommandScheme = z.object({
  commandDate: z.string().date("Giorno di consegna non è valido"),
  commandTime: z.string().time({ message: "Orario di consegna non è valido" }),
  commandAddress: z.string().min(1, {
    message: "Indirizzo di consegna deve essere almeno 1 carattere",
  }),
  commandFoodProvider: z.string().min(1, {message: 'Selezionare un ristorante'}),
  endHour: z.string().time({ message: "Scadenza non è valido" }),
  paymentMethod: z.enum(["satispay", "card", "cash"], {
    message: "Selezionare un metodo di pagamento",
  }),
  contactPhone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ]{6,20}$/, { message: "Telefono non valido" }),
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function saveCommand(_: any, formData: FormData) {
  const client = await createClient();

  const { data: user } = await getUserProfile(client);

  if (!user) throw new Error("Unauthorized");

  const validatedFields = saveCommandScheme.safeParse({
    commandDate: formData.get("commandDate"),
    commandTime: `${formData.get("commandTime") as string}:00`,
    commandAddress: formData.get("commandAddress"),
    commandFoodProvider: formData.get('commandFoodProvider'),
    endHour: `${formData.get("endHour") as string}:00`,
    paymentMethod: formData.get("paymentMethod"),
    contactPhone: formData.get("contactPhone"),
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { paymentMethod: payment_method, contactPhone: contact_phone } =
    validatedFields.data;

  const organizer = user.id;
  const food_provider_id = parseInt(formData.get("commandFoodProvider") as string);
  // the form is filled in Italian time, whatever the time zone of the server
  const delivery_datetime = fromAppTime(
    formData.get("commandDate") as string,
    formData.get("commandTime") as string,
  ).toISOString();
  const delivery_address = formData.get("commandAddress") as string;
  const end_hour = formData.get("endHour") as string;
  const createdUpdatedAt = new Date().toISOString();

  const { data: newC, error } = await newCommand(client,
    {
      organizer,
      food_provider_id: food_provider_id ?? 1,
      delivery_address,
      created_at: createdUpdatedAt,
      updated_at: createdUpdatedAt,
      delivery_datetime,
      end_hour,
      payment_method,
      contact_phone,
    },
  );

  if (error) throw new Error(error.message);

  redirect(`/dashboard/command/${newC[0]?.id}`);
}

type CommandActionResult = { error: string } | undefined;

/** Marks the command as sent to the food provider: choices are locked. */
export async function markCommandSent(commandId: number): Promise<CommandActionResult> {
  return setCommandStatus(commandId, "sent");
}

/** Unlocks the choices of a command already marked as sent. */
export async function reopenCommand(commandId: number): Promise<CommandActionResult> {
  return setCommandStatus(commandId, "open");
}

async function setCommandStatus(
  commandId: number,
  status: "open" | "sent",
): Promise<CommandActionResult> {
  const client = await createClient();
  const { data, error } = await updateCommandStatus(client, commandId, status);

  if (error) return { error: error.message };
  if (!data?.length) return { error: "Solo chi ha aperto la comanda può cambiarne lo stato" };

  revalidatePath(`/dashboard/command/${commandId}`);
  revalidatePath("/dashboard");
}

/** Deletes the command and every order in it. */
export async function removeCommand(commandId: number): Promise<CommandActionResult> {
  const client = await createClient();
  const { data, error } = await deleteCommand(client, commandId);

  if (error) return { error: error.message };
  if (!data?.length) return { error: "Solo chi ha aperto la comanda può eliminarla" };

  revalidatePath("/dashboard");
  redirect("/dashboard");
}
