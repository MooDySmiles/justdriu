import { getCommandWithProvider } from "@utils/supabase/api/command";
import { getDayDishes, getMenu } from "@utils/supabase/api/menu";
import { getCommandOrders } from "@utils/supabase/api/order";
import { getUserId } from "@utils/supabase/api/user";
import { createClient } from "@utils/supabase/server";
import { cache } from "react";

// Read once per request, whoever asks: layout and pages start them together
// and await them with Promise.all, without waiting for each other.

/** Id of the user of the page, null without a valid session */
export const getPageUserId = cache(async () => {
  const client = await createClient();
  return getUserId(client);
});

/** Command of the page, with its food provider and the name of who created it */
export const getPageCommand = cache(async (commandId: number) => {
  const client = await createClient();
  return getCommandWithProvider(client, commandId);
});

/** Orders of the command of the page */
export const getPageOrders = cache(async (commandId: number) => {
  const client = await createClient();
  return getCommandOrders(client, commandId);
});

/**
 * Menu of the food provider of the command, with the dishes of the day of this
 * command at the price of that day. It starts as soon as the command is read.
 */
export const getPageMenu = cache(async (commandId: number) => {
  const [client, { data: command }] = await Promise.all([
    createClient(),
    getPageCommand(commandId),
  ]);
  return getMenu(client, command?.food_provider_id ?? 0, commandId);
});

/** Dishes of the day the food provider of the command already proposed */
export const getPageDayDishes = cache(async (commandId: number) => {
  const [client, { data: command }] = await Promise.all([
    createClient(),
    getPageCommand(commandId),
  ]);
  return getDayDishes(client, command?.food_provider_id ?? 0);
});
