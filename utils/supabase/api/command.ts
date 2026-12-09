import { type PostgrestError } from "@supabase/supabase-js";
import { type Enums, type Tables, type TablesInsert } from "types/database";
import { type JustDriuClient } from "../client";

export type MyCommands = {
  organizer: Tables<"command">[] | null;
  participant: Tables<"command">[] | null;
  error: PostgrestError | null;
};

/**
 * @param client
 * @param since ISO timestamp, commands delivered before it are excluded
 * @returns commands delivered from `since` on, the closest first
 */
export function getCommandsSince(client: JustDriuClient, since: string) {
  return client
    .from("command")
    .select()
    .gte("delivery_datetime", since)
    .order("delivery_datetime", { ascending: true });
}

/**
 * @returns the command with name and address of its food provider and the name of
 * who created it (`organizer_profile`)
 */
export function getCommandWithProvider(client: JustDriuClient, id: number) {
  return client
    .from("command")
    .select(
      "*, food_provider (name, address), organizer_profile:profile!order_organizer_fkey (full_name)",
    )
    .eq("id", id)
    .maybeSingle();
}

/**
 * Only the organizer can change the status (row level security).
 * @returns the updated rows, empty when the user is not the organizer
 */
export function updateCommandStatus(
  client: JustDriuClient,
  id: number,
  status: Enums<"command_status">,
) {
  return client
    .from("command")
    .update({
      status,
      sent_at: status === "sent" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id");
}

/**
 * Only the organizer can delete a command (row level security); its orders are deleted in cascade.
 * @returns the deleted rows, empty when the user is not the organizer
 */
export function deleteCommand(client: JustDriuClient, id: number) {
  return client.from("command").delete().eq("id", id).select("id");
}

export function getCommand(
  client: JustDriuClient,
  id: number,
  ascending = false,
) {
  return client
    .from("command")
    .select()
    .eq("id", id)
    .order("delivery_datetime", { ascending });
}

/**
 *
 * @param client
 * @param userid user id of user that organized command
 * @param all if true select all commands, if false select only open commands
 * @returns commands
 */
export function getCommandByOrganizer(
  client: JustDriuClient,
  userid: string,
  ascending = false,
  all = true,
) {
  const query = client.from("command").select().eq("organizer", userid);

  if (!all)
    query.filter("delivery_datetime", "gte", new Date().toISOString());

  query.order("delivery_datetime", { ascending });
  return query;
}

/**
 *
 * @param client
 * @param userid user id of user that partecipate at command
 * @param all if true select all commands, if false select only open commands
 * @returns commands
 */
export async function getCommandByParticipant(
  client: JustDriuClient,
  userid: string,
  all = true,
) {
  const query = client.rpc("command_by_participant", {
    participants_id: userid,
  });
  if (!all)
    query.filter("delivery_datetime", "gte", new Date().toISOString());
  return query;
}

/**
 *
 * @param client
 * @param userid user id
 * @param all if true select all commands, if false select only open commands
 * @returns an object where organized represents
 */
export async function getAllMyCommands(
  client: JustDriuClient,
  userid: string,
  all = true,
): Promise<MyCommands> {
  const org_c = getCommandByOrganizer(client, userid, false, all);
  const part_c = getCommandByParticipant(client, userid, all);
  return Promise.all([org_c, part_c]).then(([org_command, part_command]) => {
    return {
      organizer: org_command.data,
      participant: part_command.data,
      error: org_command.error ?? part_command.error,
    };
  });
}

export async function newCommand(
  client: JustDriuClient,
  command: TablesInsert<"command">,
) {
  return client.from("command").insert([command]).select();
}
