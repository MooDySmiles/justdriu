import { type PostgrestSingleResponse } from "@supabase/supabase-js";
import { type Tables, type TablesUpdate } from "types/database";
import { type JustDriuClient } from "../client";

/**
 * If not id given the function return info of current users
 * If not id given and not authenticated throw error "User not authenticated"
 *
 * @param client supabase client
 * @param id is a uuid of a user
 * @returns custom info of user
 */
export async function getUserProfile(
  client: JustDriuClient,
  id?: string,
): Promise<PostgrestSingleResponse<Tables<"profile">>> {
  const userId = id ?? (await client.auth.getUser()).data.user?.id;

  if (!userId) throw new Error("User not authenticated");

  return client
    .from("profile")
    .select("*")
    .eq("id", userId)
    .single()
    .throwOnError();
}

/**
 * The id of the signed-in user, read from the access token: the token is verified
 * against the signing keys of the project, cached, so with asymmetric keys no request
 * leaves the server. With a symmetric secret it asks the Auth server, like `getUser()`.
 *
 * @returns null without a valid session
 */
export async function getUserId(client: JustDriuClient) {
  const { data } = await client.auth.getClaims();
  return data?.claims.sub ?? null;
}

export async function updateUserProfile(
  client: JustDriuClient,
  data: TablesUpdate<"profile">,
) {
  const {
    data: { user },
  } = await client.auth.getUser();

  if (!user?.id) throw new Error("User not authenticated");

  const result = client
    .from("profile")
    .update({
      avatar_url: data.avatar_url ?? null,
      full_name: data.full_name ?? null,
      phone: data.phone ?? null,
      preferred_ship_address: data.preferred_ship_address ?? null,
      preferred_ship_hour: data.preferred_ship_hour ?? null,
      updated_at: new Date().toISOString(),
      username: data.username ?? null,
    })
    .eq("id", user.id)
    .throwOnError();

  return result;
}
