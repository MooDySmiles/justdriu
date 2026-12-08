import { type JustDriuClient } from "../client";

export function getFoodProvider(client: JustDriuClient, id: number) {
  return client.from("food_provider").select().eq("id", id).maybeSingle();
}
